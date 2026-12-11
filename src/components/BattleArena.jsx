import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Swords, Copy, Share2, Check, ArrowRight, Trophy, RotateCcw, Timer, Zap, Mic, Keyboard, Gauge } from 'lucide-react';
import { api } from '../lib/apiClient';
import { Kicker, Highlight } from './LandingStory';
import { readPendingClaim, savePendingClaim, clearPendingClaim } from '../lib/battleClaim';

// Free 1v1 reading battle on the landing page. The server owns the clock; this component
// only polls, draws the current phase and sends what the player typed.

const TOKENS_KEY = 'readimentary-battle-tokens';
const NAME_KEY = 'readimentary-battle-name';
const MODE_KEY = 'readimentary-battle-mode';
const PACES = [300, 400, 500, 650, 800];
// Typical silent reading speed for adults, from Brysbaert's 2019 review of 190 studies (about 238 WPM).
const TYPICAL_WPM = 240;
const SpeechRecognitionImpl = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition || null) : null;
export const voiceSupported = Boolean(SpeechRecognitionImpl);

const readTokens = () => { try { return JSON.parse(localStorage.getItem(TOKENS_KEY) || '{}'); } catch { return {}; } };
const saveToken = (id, token) => {
  const tokens = readTokens();
  tokens[id] = token;
  const recent = Object.entries(tokens).slice(-12);
  try { localStorage.setItem(TOKENS_KEY, JSON.stringify(Object.fromEntries(recent))); } catch { /* private mode */ }
};
const codeFromUrl = () => {
  if (typeof window === 'undefined') return null;
  const code = new URLSearchParams(window.location.search).get('battle');
  return code ? code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) : null;
};
const setUrlCode = (code) => {
  const url = new URL(window.location.href);
  if (code) url.searchParams.set('battle', code); else url.searchParams.delete('battle');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`);
};
const battleLink = (code) => `${window.location.origin}/?battle=${code}`;

const orpIndex = (word) => Math.max(0, Math.floor((word.replace(/[^\w]/g, '').length - 1) / 2));

const Panel = ({ children, className = '' }) => (
  <div className={`rounded-2xl border border-white/10 bg-[#0a0a0a] ${className}`}>{children}</div>
);

const PrimaryButton = ({ children, onClick, disabled, tone = 'amber', type = 'button' }) => {
  const styles = tone === 'pink' ? 'bg-pink-500 text-black hover:bg-pink-400' : tone === 'ghost' ? 'border border-white/15 text-white/80 hover:border-white/30 hover:text-white' : 'bg-amber-500 text-black hover:bg-amber-400';
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[13px] font-bold tracking-[0.04em] transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${styles}`}>
      {children}
    </button>
  );
};

function useServerClock() {
  const offset = useRef(0);
  const best = useRef(Infinity);
  const sync = useCallback((serverNow, sentAt) => {
    const receivedAt = Date.now();
    const rtt = receivedAt - sentAt;
    // Keep the sample with the shortest round trip; it carries the least error.
    if (rtt <= best.current + 40) { best.current = Math.min(best.current, rtt); offset.current = serverNow - (sentAt + rtt / 2); }
  }, []);
  const now = useCallback(() => Date.now() + offset.current, []);
  return useMemo(() => ({ sync, now }), [sync, now]);
}

function useTicker(active, ms = 50) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => setTick((value) => value + 1), ms);
    return () => clearInterval(timer);
  }, [active, ms]);
}

const Scoreboard = ({ state }) => {
  const me = state.players[state.you];
  const them = state.solo ? null : state.players[state.you === 'host' ? 'guest' : 'host'];
  return (
    <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-white/[0.06]">
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-[0.16em] text-white/35">You</div>
        <div className="flex items-baseline gap-2 min-w-0"><span className="truncate text-sm text-white/80">{me?.name}</span><span className="font-mono text-lg font-bold text-amber-400 tabular">{me?.points ?? 0}</span></div>
      </div>
      <div className="flex items-center gap-1.5" aria-label={`Round ${Math.min((state.current ?? state.roundCount - 1) + 1, state.roundCount)} of ${state.roundCount}`}>
        {PACES.map((pace, index) => {
          const done = state.rounds[index]?.ended;
          const live = state.current === index && !done;
          return <span key={pace} className={`h-1.5 rounded-full transition-all ${live ? 'w-6 bg-pink-400' : done ? 'w-3 bg-white/40' : 'w-3 bg-white/10'}`} />;
        })}
      </div>
      <div className="min-w-0 text-right">
        <div className="text-[11px] uppercase tracking-[0.16em] text-white/35">{state.solo ? 'Mode' : 'Opponent'}</div>
        {state.solo
          ? <div className="text-sm text-white/60">Solo practice</div>
          : <div className="flex items-baseline justify-end gap-2 min-w-0"><span className="font-mono text-lg font-bold text-teal-300 tabular">{them?.points ?? 0}</span><span className="truncate text-sm text-white/80">{them?.name || '…'}</span></div>}
      </div>
    </div>
  );
};

const FlashWord = ({ word }) => {
  if (!word) return <span className="text-white/25">•</span>;
  const orp = orpIndex(word);
  return (
    <span className="grid grid-cols-[1fr_auto_1fr] w-full font-serif tracking-tight">
      <span className="text-right text-white/85">{word.slice(0, orp)}</span>
      <span className="text-pink-400 font-bold">{word[orp]}</span>
      <span className="text-left text-white/85">{word.slice(orp + 1)}</span>
    </span>
  );
};

// Listens while the answer window is open and sends what was said once the player goes quiet.
function VoiceAnswer({ setText, onLock, onBlocked }) {
  const [listening, setListening] = useState(false);
  useEffect(() => {
    let stopped = false;
    let restarts = 0;
    let silence;
    let finalText = '';
    let recognition;
    const start = () => {
      recognition = new SpeechRecognitionImpl();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = true;
      recognition.onstart = () => setListening(true);
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result.isFinal) finalText = `${finalText} ${result[0].transcript}`.trim();
          else interim += result[0].transcript;
        }
        setText(`${finalText} ${interim}`.trim());
        clearTimeout(silence);
        if (finalText && !interim.trim()) {
          silence = setTimeout(() => { stopped = true; try { recognition.stop(); } catch { /* already stopped */ } onLock(finalText); }, 1400);
        }
      };
      recognition.onerror = (event) => {
        if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) { stopped = true; onBlocked(event.error); }
      };
      recognition.onend = () => {
        setListening(false);
        if (stopped) return;
        restarts += 1;
        if (restarts > 6) { stopped = true; onBlocked('ended'); return; }
        try { start(); } catch { stopped = true; onBlocked('ended'); }
      };
      try { recognition.start(); } catch { stopped = true; onBlocked('start'); }
    };
    start();
    return () => { stopped = true; clearTimeout(silence); try { recognition?.abort(); } catch { /* already stopped */ } };
    // Runs once per round; the parent remounts it with a new key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-pink-400/30 bg-pink-400/[0.05] px-4 py-3">
      <span className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${listening ? 'bg-pink-500 text-black' : 'bg-white/10 text-white/60'}`}>
        {listening && <span className="absolute inset-0 rounded-full bg-pink-500/50 animate-ping" />}
        <Mic size={16} className="relative" />
      </span>
      <span className="text-sm text-white/70">{listening ? 'Listening. Say the sentence, then pause.' : 'Starting the microphone…'}</span>
    </div>
  );
}

function RoundStage({ state, now, onSubmit, submitting, mode, onVoiceBlocked }) {
  const [text, setText] = useState('');
  const inputRef = useRef(null);
  const autoSent = useRef(-1);
  const index = state.current;
  const round = state.rounds[index];
  const t = now();
  const me = state.players[state.you];
  const mine = me?.rounds?.[index];
  const submitted = Boolean(mine?.submitted);
  const opponent = state.solo ? null : state.players[state.you === 'host' ? 'guest' : 'host'];

  let phase = state.phase;
  if (round && phase !== 'between') phase = t < round.flashStart ? 'countdown' : t < round.flashEnd ? 'flash' : 'typing';

  const voice = mode === 'voice' && voiceSupported;
  const send = (value) => { if (autoSent.current === index) return; autoSent.current = index; onSubmit(index, value); };

  useEffect(() => { setText(''); autoSent.current = -1; }, [index]);
  useEffect(() => { if (phase === 'typing' && !submitted && !voice) inputRef.current?.focus({ preventScroll: true }); }, [phase, submitted, voice]);

  // When the window closes, send whatever was typed or said so a near miss still scores.
  useEffect(() => {
    if (phase === 'typing' && !submitted && round?.deadline && t >= round.deadline - 250 && autoSent.current !== index) send(text);
  });

  if (phase === 'between') {
    const previous = state.rounds[index - 1];
    const myLast = me?.rounds?.[index - 1];
    const theirLast = opponent?.rounds?.[index - 1];
    const seconds = Math.max(0, Math.ceil((round.start - t) / 1000));
    return (
      <div className="px-4 sm:px-6 py-5 sm:py-6">
        <div className="text-[11px] uppercase tracking-[0.16em] text-white/35">Round {index} · {previous?.wpm} WPM</div>
        <p className="mt-2 text-base sm:text-lg text-white/85 leading-relaxed">{previous?.words?.join(' ')}</p>
        <div className={`mt-5 grid ${state.solo ? 'grid-cols-1' : 'grid-cols-2'} gap-2 sm:gap-3`}>
          <RoundResult label="You" result={myLast} tone="text-amber-400" />
          {!state.solo && <RoundResult label={opponent?.name || 'Opponent'} result={theirLast} tone="text-teal-300" />}
        </div>
        <div className="mt-5 flex items-center gap-2 font-mono text-[12px] text-white/45"><Timer size={13} /> Round {index + 1} at {round.wpm} WPM starts in {seconds}s</div>
      </div>
    );
  }

  if (!round) return null;

  if (phase === 'countdown') {
    const seconds = Math.max(1, Math.ceil((round.flashStart - t) / 1000));
    return (
      <div className="px-4 sm:px-6 py-8 sm:py-10 text-center">
        <div className="text-[11px] uppercase tracking-[0.16em] text-white/35">Round {index + 1} of {state.roundCount}</div>
        <div className="mt-2 text-sm text-white/60">Words flash at <span className="text-pink-300 font-semibold">{round.wpm} WPM</span>. Remember the sentence.</div>
        {seconds > 3
          ? <div className="mt-6 text-3xl sm:text-4xl font-bold text-white/80">Get ready</div>
          : <div key={seconds} className="mt-6 text-6xl sm:text-7xl font-bold tabular text-white animate-scale-in">{seconds}</div>}
      </div>
    );
  }

  if (phase === 'flash') {
    const words = round.words || [];
    const wordIndex = Math.min(words.length - 1, Math.floor((t - round.flashStart) / (60000 / round.wpm)));
    return (
      <div className="px-4 sm:px-6 py-6">
        <div className="relative h-32 sm:h-40 flex items-center justify-center border-y border-white/[0.07]">
          <div className="absolute inset-y-0 left-1/2 w-px bg-pink-400/40" aria-hidden="true" />
          <div className="relative w-full text-[2rem] sm:text-5xl"><FlashWord word={words[wordIndex]} /></div>
        </div>
        <div className="mt-4 h-1 rounded-full bg-white/[0.06] overflow-hidden">
          <div className="h-full bg-pink-400/70" style={{ width: `${words.length ? ((wordIndex + 1) / words.length) * 100 : 0}%` }} />
        </div>
      </div>
    );
  }

  const left = Math.max(0, round.deadline - t);
  const share = Math.min(1, left / state.typeWindowMs);
  return (
    <form className="px-4 sm:px-6 py-5 sm:py-6" onSubmit={(event) => { event.preventDefault(); if (!submitted) send(text); }}>
      <label htmlFor="battle-answer" className="text-sm text-white/70">{voice ? 'Say the sentence you just read.' : 'Type the sentence you just read.'}</label>
      {voice && !submitted && <VoiceAnswer key={index} setText={setText} onLock={send} onBlocked={onVoiceBlocked} />}
      {voice ? (
        <p className="mt-3 min-h-[3.25rem] rounded-xl border border-white/10 bg-black/40 px-4 py-3.5 text-base text-white/85">{text || <span className="text-white/25">{submitted ? 'Locked in' : 'Your words show here…'}</span>}</p>
      ) : (
      <input
        id="battle-answer"
        ref={inputRef}
        value={text}
        onChange={(event) => setText(event.target.value)}
        disabled={submitted}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={300}
        placeholder={submitted ? 'Locked in' : 'Start typing…'}
        className="mt-3 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3.5 text-base text-white placeholder:text-white/25 outline-none focus:border-amber-500/60 disabled:opacity-60"
      />
      )}
      <div className="mt-3 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
        <div className={`h-full ${share < 0.25 ? 'bg-pink-400' : 'bg-amber-500'}`} style={{ width: `${share * 100}%` }} />
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="font-mono text-[12px] text-white/45 tabular">{(left / 1000).toFixed(1)}s left</span>
        {submitted
          ? <span className="text-[13px] text-white/55">{state.solo ? 'Scoring…' : `Locked in. Waiting for ${opponent?.name || 'your opponent'}…`}</span>
          : <PrimaryButton type="submit" disabled={submitting}>Lock it in <ArrowRight size={14} /></PrimaryButton>}
      </div>
    </form>
  );
}

const RoundResult = ({ label, result, tone }) => (
  <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-3 min-w-0">
    <div className="truncate text-[11px] uppercase tracking-[0.14em] text-white/35">{label}</div>
    {result?.pts !== undefined
      ? <div className="mt-1 flex items-baseline gap-2"><span className={`text-xl font-bold tabular ${tone}`}>+{result.pts}</span><span className="font-mono text-[12px] text-white/45 tabular">{Math.round(result.acc * 100)}% right</span>{result.mode === 'voice' && <Mic size={12} className="text-pink-300/70" aria-label="Spoken" />}</div>
      : <div className="mt-1 text-sm text-white/45">{result?.missed ? 'Ran out of time' : '…'}</div>}
  </div>
);

function Results({ state, onRematch, onChallenge, onStart, onJoinRematch, rematchMine, user, claim, onSave }) {
  const me = state.players[state.you];
  const them = state.solo ? null : state.players[state.you === 'host' ? 'guest' : 'host'];
  const won = state.winner === state.you;
  const headline = state.solo ? (me?.bestWpm ? `You read at ${me.bestWpm} WPM.` : 'Test done.') : state.winner === 'draw' ? 'A draw.' : won ? 'You won.' : `${them?.name || 'Your opponent'} won.`;
  const best = me?.bestWpm || 0;
  const times = best ? Math.round((best / TYPICAL_WPM) * 10) / 10 : 0;
  return (
    <div className="px-4 sm:px-6 py-5 sm:py-7">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-white/35"><Trophy size={13} className={won || state.solo ? 'text-amber-400' : 'text-white/35'} /> {state.solo ? 'Your result' : 'Final score'}</div>
      <h3 className="mt-1.5 text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-white">{headline}</h3>
      {!state.solo && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-3">
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-2.5"><div className="text-[11px] uppercase tracking-[0.14em] text-white/40">You</div><div className="text-2xl font-bold text-amber-400 tabular">{me?.points ?? 0}</div></div>
          <div className="rounded-xl border border-teal-400/25 bg-teal-400/[0.06] px-4 py-2.5 min-w-0"><div className="truncate text-[11px] uppercase tracking-[0.14em] text-white/40">{them?.name}</div><div className="text-2xl font-bold text-teal-300 tabular">{them?.points ?? 0}</div></div>
        </div>
      )}
      <p className="mt-4 text-[15px] text-white/70 leading-relaxed">
        {best
          ? <>You read and recalled a full sentence at <Highlight tone="pink">{best} WPM</Highlight>. That is about {times}x the typical adult, who reads around {TYPICAL_WPM} words a minute.</>
          : <>The fast rounds are hard at first. A few minutes a day with your own books is how that changes.</>}
      </p>

      {best > 0 && !user && (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/[0.07] p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <div className="text-[15px] font-semibold text-white">Put {best} WPM on this week's board.</div>
            <div className="mt-0.5 text-[13px] text-white/55">Free account, one tap with Google. Guest scores are not kept.</div>
          </div>
          <PrimaryButton onClick={onSave}>Save my score <ArrowRight size={14} /></PrimaryButton>
        </div>
      )}
      {best > 0 && user && claim?.status === 'saved' && (
        <div className="mt-4 rounded-xl border border-teal-400/30 bg-teal-400/[0.07] px-4 py-3 text-[14px] text-white/85">
          Saved. You are <span className="font-bold text-teal-300">#{claim.rank}</span> this week{claim.bestWpm > best ? `, with your best of ${claim.bestWpm} WPM` : ''}.
        </div>
      )}
      {best > 0 && user && claim?.status === 'saving' && <p className="mt-4 text-[13px] text-white/45">Saving your score…</p>}

      {state.nextId && !rematchMine && (
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-pink-400/25 bg-pink-400/[0.06] px-4 py-3">
          <span className="flex-1 text-sm text-white/80">{them?.name || 'Your opponent'} wants a rematch.</span>
          <PrimaryButton tone="pink" onClick={onJoinRematch}>Accept rematch</PrimaryButton>
        </div>
      )}

      <div className="mt-4 flex flex-col sm:flex-row flex-wrap gap-2.5">
        {state.solo
          ? <PrimaryButton tone="pink" onClick={onChallenge}><Swords size={14} /> Challenge a friend to beat it</PrimaryButton>
          : (!state.nextId || rematchMine) && <PrimaryButton tone="pink" onClick={onRematch}><RotateCcw size={14} /> Rematch</PrimaryButton>}
        {state.solo
          ? <PrimaryButton tone="ghost" onClick={onRematch}><RotateCcw size={14} /> Try again</PrimaryButton>
          : <PrimaryButton tone="ghost" onClick={onChallenge}><Swords size={14} /> Challenge someone new</PrimaryButton>}
        {(user || !best) && <PrimaryButton onClick={onStart}>{user ? 'Open your library' : 'Train free with your PDFs'} <ArrowRight size={14} /></PrimaryButton>}
      </div>
    </div>
  );
}

function ModeToggle({ mode, onChange }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-[0.16em] text-white/35">Answer by</div>
      <div role="radiogroup" aria-label="Answer by" className="mt-2 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-black/40 p-1">
        {[['type', 'Typing', Keyboard], ['voice', 'Speaking', Mic]].map(([value, label, Icon]) => {
          const disabled = value === 'voice' && !voiceSupported;
          return (
            <button key={value} type="button" role="radio" aria-checked={mode === value} disabled={disabled} onClick={() => onChange(value)}
              className={`inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-semibold transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${mode === value ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}>
              <Icon size={14} /> {label}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-[11px] leading-4 text-white/35">
        {voiceSupported
          ? (mode === 'voice' ? 'Your browser turns speech into text, so it may send the audio to its speech service. Same scoring as typing.' : 'Speaking works in Chrome, Edge and Safari.')
          : 'Speaking needs Chrome, Edge or Safari. This browser can only type.'}
      </p>
    </div>
  );
}

function Leaderboard({ data }) {
  if (!data) return null;
  const { entries = [], you } = data;
  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-[#0a0a0a] overflow-hidden">
      <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 border-b border-white/[0.06]">
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-white/45"><Gauge size={13} className="text-amber-400" /> This week's fastest readers</span>
        {you && <span className="font-mono text-[12px] text-teal-300">You: #{you.rank}</span>}
      </div>
      {entries.length === 0 ? (
        <p className="px-4 sm:px-6 py-4 text-[13px] text-white/50">No saved scores yet this week. Take the test and the top spot is yours.</p>
      ) : (
        <ol>
          {entries.map((entry, index) => (
            <li key={`${entry.name}-${index}`} className={`grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-2 px-4 sm:px-6 py-2 border-b border-white/[0.04] last:border-b-0 ${entry.you ? 'bg-teal-400/[0.06]' : ''}`}>
              <span className={`font-mono text-[12px] tabular ${index === 0 ? 'text-amber-400' : 'text-white/35'}`}>{index + 1}</span>
              <span className="truncate text-sm text-white/80">{entry.name}{entry.you ? ' (you)' : ''}{entry.mode === 'voice' && <Mic size={11} className="inline ml-1.5 text-pink-300/70" aria-label="Spoken" />}</span>
              <span className="font-mono text-[13px] text-white/70 tabular">{entry.bestWpm} WPM</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function SharePanel({ code, hostName, onCancel }) {
  const link = battleLink(code);
  const [copied, setCopied] = useState(false);
  const message = `${hostName || 'I'} challenged you to a reading battle on Readimentary. Five sentences, faster each round. Think you can win?`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  };
  const share = async () => {
    try { await navigator.share({ title: 'Reading battle', text: message, url: link }); } catch { /* dismissed */ }
  };
  return (
    <div className="px-4 sm:px-6 py-5 sm:py-7">
      <div className="text-[11px] uppercase tracking-[0.16em] text-white/35">Battle {code}</div>
      <h3 className="mt-2 text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-white">Send this link to your opponent.</h3>
      <p className="mt-2 text-[15px] text-white/55">The battle starts the moment they open it and tap accept.</p>
      <div className="mt-5 flex items-stretch gap-2">
        <input readOnly value={link} onFocus={(event) => event.target.select()} aria-label="Battle link" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 font-mono text-[13px] text-white/80 outline-none" />
        <button type="button" onClick={copy} className="shrink-0 inline-flex items-center gap-2 rounded-xl border border-white/15 px-3.5 text-[13px] text-white/80 hover:border-white/30">{copied ? <Check size={15} className="text-teal-300" /> : <Copy size={15} />}<span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span></button>
      </div>
      <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
        {typeof navigator !== 'undefined' && navigator.share && <PrimaryButton tone="pink" onClick={share}><Share2 size={14} /> Share link</PrimaryButton>}
        <a href={`https://wa.me/?text=${encodeURIComponent(`${message} ${link}`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-[13px] font-bold text-white/80 hover:border-white/30">Send on WhatsApp</a>
      </div>
      <div className="mt-6 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[13px] text-white/50"><span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-pulse" /> Waiting for your opponent…</span>
        <button type="button" onClick={onCancel} className="text-[12px] text-white/40 hover:text-white/70">Cancel</button>
      </div>
    </div>
  );
}

export default function BattleArena({ user, onStart, onSignup = () => {}, testRequestKey = 0 }) {
  const [code, setCode] = useState(codeFromUrl);
  const [token, setToken] = useState(() => (codeFromUrl() ? readTokens()[codeFromUrl()] || '' : ''));
  const [state, setState] = useState(null);
  const [name, setName] = useState(() => { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } });
  const [mode, setModeState] = useState(() => { try { return voiceSupported && localStorage.getItem(MODE_KEY) === 'voice' ? 'voice' : 'type'; } catch { return 'type'; } });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rematchMine, setRematchMine] = useState(false);
  const [battlesToday, setBattlesToday] = useState(0);
  const [board, setBoard] = useState(null);
  const [claim, setClaim] = useState(null);
  const clock = useServerClock();
  const sectionRef = useRef(null);
  const claimed = useRef(new Set());

  const playing = state?.status === 'playing';
  useTicker(Boolean(playing), 50);

  useEffect(() => { try { localStorage.setItem(NAME_KEY, name); } catch { /* private mode */ } }, [name]);
  useEffect(() => { api.battleStats().then((data) => setBattlesToday(data.battlesToday || 0)).catch(() => {}); }, []);
  const loadBoard = useCallback(() => { api.battleLeaderboard().then(setBoard).catch(() => {}); }, []);
  useEffect(() => { loadBoard(); }, [loadBoard, user]);

  const scrollIntoView = useCallback(() => sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), []);

  // Arriving from a shared link: bring the battle into view.
  useEffect(() => {
    if (!codeFromUrl()) return undefined;
    const timer = setTimeout(scrollIntoView, 600);
    return () => clearTimeout(timer);
  }, [scrollIntoView]);

  const setMode = async (next) => {
    setNotice('');
    if (next === 'voice') {
      // Ask for the microphone now, on the tap, so the rounds can listen without another prompt.
      try {
        const stream = await navigator.mediaDevices?.getUserMedia?.({ audio: true });
        stream?.getTracks().forEach((track) => track.stop());
      } catch {
        setNotice('The microphone is blocked, so you will type. Allow it in your browser settings to speak.');
        return;
      }
    }
    setModeState(next);
    try { localStorage.setItem(MODE_KEY, next); } catch { /* private mode */ }
  };
  const voiceBlocked = useCallback(() => {
    setModeState('type');
    setNotice('The microphone stopped, so the rest of this battle is typed.');
  }, []);

  const apply = useCallback((data, sentAt) => {
    if (data?.state) { clock.sync(data.state.now, sentAt); setState(data.state); }
  }, [clock]);

  const enter = useCallback((nextCode, nextToken, data, sentAt) => {
    if (nextToken) saveToken(nextCode, nextToken);
    setCode(nextCode);
    setToken(nextToken || '');
    setUrlCode(nextCode);
    setRematchMine(false);
    setClaim(null);
    if (data) apply(data, sentAt);
  }, [apply]);

  // Poll the match. Fast while a round runs, slower while waiting or done.
  useEffect(() => {
    if (!code) return undefined;
    let cancelled = false;
    let timer;
    const poll = async () => {
      const sentAt = Date.now();
      let delay = 1500;
      try {
        const data = await api.battleGet(code, token);
        if (cancelled) return;
        apply(data, sentAt);
        setError('');
        delay = data.state.status === 'playing' ? 600 : data.state.status === 'done' ? 2500 : 1500;
      } catch (err) {
        if (cancelled) return;
        if (err.status === 404) { setError('That battle has ended or the link is wrong.'); setState(null); return; }
        setError('Connection hiccup. Retrying…');
      }
      timer = setTimeout(poll, delay);
    };
    poll();
    return () => { cancelled = true; clearTimeout(timer); };
  }, [code, token, apply]);

  const claimScore = useCallback(async (id, claimToken, claimName) => {
    if (claimed.current.has(id)) return;
    claimed.current.add(id);
    setClaim({ id, status: 'saving' });
    try {
      const result = await api.battleClaim(id, claimToken, claimName);
      setClaim(result.saved ? { id, status: 'saved', rank: result.rank, bestWpm: result.bestWpm } : null);
      loadBoard();
    } catch {
      claimed.current.delete(id);
      setClaim({ id, status: 'error' });
    }
  }, [loadBoard]);

  // Back from signing up to save a score: claim it and show the result again.
  useEffect(() => {
    if (!user) return;
    const pending = readPendingClaim();
    if (!pending) return;
    clearPendingClaim();
    saveToken(pending.id, pending.token);
    if (code !== pending.id) enter(pending.id, pending.token);
    claimScore(pending.id, pending.token, pending.name);
    setTimeout(scrollIntoView, 500);
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  // Signed-in players get their finished score saved without a tap.
  useEffect(() => {
    if (user && state?.status === 'done' && state.you && state.players[state.you]?.bestWpm && token) claimScore(state.id, token, state.players[state.you].name);
  }, [user, state, token, claimScore]);

  const create = async (solo) => {
    setBusy(true); setError('');
    const sentAt = Date.now();
    try {
      const data = await api.battleCreate(name, solo);
      enter(data.state.id, data.token, data, sentAt);
    } catch (err) {
      setError(err.status === 503 ? 'Battles are not available on this deployment yet.' : 'Could not start. Please try again.');
    } finally { setBusy(false); }
  };

  // The hero's "Test my reading speed" button starts a solo run here.
  useEffect(() => {
    if (!testRequestKey) return;
    scrollIntoView();
    if (!code || state?.status === 'done') create(true);
  }, [testRequestKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const join = async (joinCode = code) => {
    setBusy(true); setError('');
    const sentAt = Date.now();
    try {
      const data = await api.battleJoin(joinCode, name, readTokens()[joinCode] || '');
      enter(joinCode, data.token, data, sentAt);
    } catch (err) {
      setError(err.code === 'BATTLE_FULL' ? 'This battle already has two players.' : 'Could not join. Please try again.');
    } finally { setBusy(false); }
  };

  const submit = async (round, text) => {
    setBusy(true);
    const sentAt = Date.now();
    try { apply(await api.battleSubmit(code, token, round, text, mode), sentAt); } catch { /* the poll catches up */ } finally { setBusy(false); }
  };

  const rematch = async () => {
    setBusy(true);
    try {
      const data = await api.battleRematch(code, token);
      if (data.token) { saveToken(data.nextId, data.token); setRematchMine(true); }
      if (data.nextId && data.token) enter(data.nextId, data.token);
      else if (data.nextId) await join(data.nextId);
    } catch { setError('Could not set up a rematch.'); } finally { setBusy(false); }
  };

  const saveForLater = () => {
    savePendingClaim({ id: code, token, name: state?.players?.[state.you]?.name || name });
    onSignup('score');
  };

  const leave = () => { setCode(null); setToken(''); setState(null); setError(''); setClaim(null); setUrlCode(null); };

  const hostName = state?.players?.host?.name;
  const isPlayer = Boolean(state?.you);

  let body;
  if (!code) {
    body = (
      <div className="grid md:grid-cols-[1fr_1.1fr]">
        <div className="px-4 sm:px-6 py-5 sm:py-6 border-b md:border-b-0 md:border-r border-white/[0.06]">
          <div className="text-[11px] uppercase tracking-[0.16em] text-white/35">How it works</div>
          <ol className="mt-3 space-y-2.5">
            {[
              ['01', 'Words flash one at a time', 'Five sentences, faster each round: 300 up to 800 WPM.'],
              ['02', 'Type or say it back', 'You get 25 seconds. Accuracy scores most, speed adds a bonus.'],
              ['03', 'See your real speed', 'Your score is the fastest round you recalled at least 80% of.']
            ].map(([index, title, text]) => (
              <li key={index} className="grid grid-cols-[2rem_1fr] gap-2">
                <span className="font-mono text-[12px] text-pink-400 pt-0.5">{index}</span>
                <span><span className="block text-[15px] text-white/85">{title}</span><span className="block text-[13px] text-white/45 leading-snug">{text}</span></span>
              </li>
            ))}
          </ol>
        </div>
        <div className="px-4 sm:px-6 py-5 sm:py-6 flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="battle-name" className="text-[11px] uppercase tracking-[0.16em] text-white/35">Your name</label>
              <input id="battle-name" value={name} onChange={(event) => setName(event.target.value.slice(0, 20))} placeholder="Optional" autoComplete="nickname" className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-base text-white placeholder:text-white/25 outline-none focus:border-amber-500/60" />
            </div>
            <ModeToggle mode={mode} onChange={setMode} />
          </div>
          {notice && <p className="text-[12px] text-pink-300">{notice}</p>}
          <div className="grid gap-2">
            <PrimaryButton onClick={() => create(true)} disabled={busy}><Gauge size={15} /> Test my reading speed</PrimaryButton>
            <PrimaryButton tone="pink" onClick={() => create(false)} disabled={busy}><Swords size={15} /> Challenge a friend</PrimaryButton>
          </div>
          <p className="text-[12px] text-white/40">Free, about two minutes, no sign-up.{battlesToday >= 5 ? ` ${battlesToday} battles played today.` : ''}</p>
          {error && <p className="text-[12px] text-pink-300">{error}</p>}
        </div>
      </div>
    );
  } else if (!state) {
    body = (
      <div className="px-4 sm:px-6 py-8 text-center">
        <p className="text-white/60 text-sm">{error || 'Loading…'}</p>
        {error && <div className="mt-5"><PrimaryButton tone="pink" onClick={leave}>Start a new battle</PrimaryButton></div>}
      </div>
    );
  } else if (!isPlayer && state.status === 'waiting') {
    body = (
      <div className="px-4 sm:px-6 py-5 sm:py-7">
        <div className="text-[11px] uppercase tracking-[0.16em] text-pink-300/80">You've been challenged</div>
        <h3 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-[-0.03em] text-white">{hostName} wants a reading battle.</h3>
        <p className="mt-1.5 text-[15px] text-white/55">Five sentences, flashed faster each round. Read it, type or say it back, beat {hostName}. About two minutes, no sign-up.</p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="battle-join-name" className="text-[11px] uppercase tracking-[0.16em] text-white/35">Your name</label>
            <input id="battle-join-name" value={name} onChange={(event) => setName(event.target.value.slice(0, 20))} placeholder="Player 2" autoComplete="nickname" className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-base text-white placeholder:text-white/25 outline-none focus:border-pink-400/60" />
          </div>
          <ModeToggle mode={mode} onChange={setMode} />
        </div>
        {notice && <p className="mt-2 text-[12px] text-pink-300">{notice}</p>}
        <div className="mt-4"><PrimaryButton tone="pink" onClick={() => join()} disabled={busy}><Swords size={15} /> Accept challenge</PrimaryButton></div>
        {error && <p className="mt-3 text-[13px] text-pink-300">{error}</p>}
      </div>
    );
  } else if (!isPlayer) {
    body = (
      <div className="px-4 sm:px-6 py-8 text-center">
        <h3 className="text-xl font-bold text-white">This battle already has two players.</h3>
        <p className="mt-2 text-sm text-white/55">Start your own and send the link to a friend.</p>
        <div className="mt-5"><PrimaryButton tone="pink" onClick={leave}>Start a new battle</PrimaryButton></div>
      </div>
    );
  } else if (state.status === 'waiting') {
    body = <SharePanel code={code} hostName={hostName} onCancel={leave} />;
  } else if (state.status === 'playing') {
    body = (
      <>
        <Scoreboard state={state} />
        {notice && <p className="px-4 sm:px-6 pt-3 text-[12px] text-pink-300">{notice}</p>}
        <RoundStage state={state} now={clock.now} onSubmit={submit} submitting={busy} mode={mode} onVoiceBlocked={voiceBlocked} />
      </>
    );
  } else {
    body = (
      <>
        <Scoreboard state={state} />
        <Results
          state={state}
          user={user}
          claim={claim?.id === state.id ? claim : null}
          onSave={saveForLater}
          rematchMine={rematchMine}
          onRematch={state.solo ? () => { leave(); setTimeout(() => create(true), 0); } : rematch}
          onJoinRematch={() => join(state.nextId)}
          onChallenge={() => { leave(); setTimeout(() => create(false), 0); }}
          onStart={onStart}
        />
      </>
    );
  }

  return (
    <section ref={sectionRef} id="battle" className="order-[5] w-full px-4 md:px-6 py-8 md:py-12 border-t border-white/5 scroll-mt-20">
      <div className="max-w-5xl mx-auto text-center">
        <Kicker label="Speed test · 1v1 battle" center />
        <h2 className="mt-2 text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.05] text-white">How fast do you <Highlight tone="pink">really</Highlight> read?</h2>
        <p className="mt-2 text-[15px] md:text-base text-white/50">Find out in two minutes, then send one link and make a friend beat it.</p>
      </div>
      <div className="max-w-3xl mx-auto mt-5 md:mt-7">
        <Panel className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-2.5 border-b border-white/[0.06]">
            <div className="flex items-center gap-1.5" aria-hidden="true"><span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" /><span className="w-2.5 h-2.5 rounded-full bg-teal-400/80" /><span className="w-2.5 h-2.5 rounded-full bg-pink-400/80" /></div>
            <div className="flex items-center gap-2 font-mono text-[12px] text-white/40"><Zap size={12} className="text-pink-400" /> {code ? `${state?.solo ? 'test' : 'battle'} ${code}` : 'solo or 1v1 · 5 rounds'}</div>
            {code && state?.status !== 'playing' ? <button type="button" onClick={leave} className="text-[12px] text-white/40 hover:text-white/70">Leave</button> : <span className="w-8" />}
          </div>
          {body}
          {error && code && state && <p className="px-4 sm:px-6 pb-4 text-[12px] text-white/40">{error}</p>}
        </Panel>
        <Leaderboard data={board} />
      </div>
    </section>
  );
}

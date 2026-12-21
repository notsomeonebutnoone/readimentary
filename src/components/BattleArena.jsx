import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Swords, Copy, Share2, Check, ArrowRight, Trophy, RotateCcw, Timer, Mic, Keyboard, Gauge, Loader2, Download } from './icons';
import { api } from '../lib/apiClient';
import { OrpWord } from './LandingStory';
import { readPendingClaim, savePendingClaim, clearPendingClaim } from '../lib/battleClaim';
import { micSupported, useSpeechModel, loadSpeechModel, speechModelWasLoaded, requestMic, releaseMic, startRecording, transcribe, MODEL_SIZE_LABEL } from '../lib/speech';
import BattleCrew from './BattleCrew';

// The reading battle page: a solo speed test or a 1v1 race over one link.
// The server owns the clock; this page polls, draws the current phase and sends each answer.
// Spoken answers are turned into text on this device by a speech model that must finish
// downloading before a battle can start.

const TOKENS_KEY = 'readimentary-battle-tokens';
const NAME_KEY = 'readimentary-battle-name';
const MODE_KEY = 'readimentary-battle-mode';
const PACES = [300, 400, 500, 650, 800];
// Typical silent reading speed for adults, from Brysbaert's 2019 review of 190 studies (about 238 WPM).
const TYPICAL_WPM = 240;
// Stop listening this long before the round closes so there is time to turn speech into text.
const VOICE_CUTOFF_MS = 4000;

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
  window.history.replaceState(window.history.state, '', `/battle${url.search}`);
};
const battleLink = (code) => `${window.location.origin}/battle?battle=${code}`;
const megabytes = (bytes) => (bytes / 1e6).toFixed(1);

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
    <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4 px-4 sm:px-6 py-3 border-b border-line">
      <div className="min-w-0">
        <div className="text-[12px] text-muted">You</div>
        <div className="flex items-baseline gap-2 min-w-0"><span className="truncate text-[14px] text-ink-2">{me?.name}</span><span className="text-[18px] font-semibold text-ink tabular">{me?.points ?? 0}</span></div>
      </div>
      <div className="flex items-center gap-1.5" aria-label={`Round ${Math.min((state.current ?? state.roundCount - 1) + 1, state.roundCount)} of ${state.roundCount}`}>
        {PACES.map((pace, index) => {
          const done = state.rounds[index]?.ended;
          const live = state.current === index && !done;
          return <span key={pace} className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${live ? 'w-6 bg-ink' : done ? 'w-3 bg-muted' : 'w-3 bg-line-strong'}`} />;
        })}
      </div>
      <div className="min-w-0 text-right">
        <div className="text-[12px] text-muted">{state.solo ? 'Mode' : 'Opponent'}</div>
        {state.solo
          ? <div className="text-[14px] text-ink-2">Speed test</div>
          : <div className="flex items-baseline justify-end gap-2 min-w-0"><span className="text-[18px] font-semibold text-ink tabular">{them?.points ?? 0}</span><span className="truncate text-[14px] text-ink-2">{them?.name || '…'}</span></div>}
      </div>
    </div>
  );
};

const LevelMeter = ({ level }) => (
  <span className="flex items-end gap-[3px] h-5" aria-hidden="true">
    {[0.35, 0.7, 1, 0.7, 0.35].map((weight, index) => (
      <span key={index} className="w-[3px] rounded-full bg-ink-2 transition-[height] duration-100" style={{ height: `${Math.max(3, Math.min(20, 3 + level * weight * 24))}px` }} />
    ))}
  </span>
);

// Records one spoken answer, then turns it into text on this device.
function VoiceAnswer({ stream, deadline, now, onText, onLock, onFallback }) {
  const [phase, setPhase] = useState('listening');
  const [level, setLevel] = useState(0);
  const recorder = useRef(null);
  const finished = useRef(false);

  const finish = useCallback(async (manual) => {
    if (finished.current || !recorder.current) return;
    finished.current = true;
    const { audio, heard } = await recorder.current.stop();
    if (!heard) {
      if (manual) onFallback('quiet'); else onLock('');
      return;
    }
    setPhase('transcribing');
    try {
      const text = await transcribe(audio);
      onText(text);
      setPhase('done');
      onLock(text);
    } catch {
      onFallback('error');
    }
  }, [onFallback, onLock, onText]);

  useEffect(() => {
    try {
      recorder.current = startRecording(stream, { onLevel: setLevel, onSilence: () => finish(false) });
    } catch {
      onFallback('error');
      return undefined;
    }
    const timer = setTimeout(() => finish(false), Math.max(500, deadline - VOICE_CUTOFF_MS - now()));
    return () => {
      clearTimeout(timer);
      if (!finished.current) { finished.current = true; recorder.current?.stop(); }
    };
    // Runs once per round; the parent remounts it with a new key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'transcribing') {
    return <div className="mt-3 h-12 flex items-center gap-3 px-4 card-inset text-[14px] text-muted"><Loader2 size={18} className="animate-spin" /> Turning your answer into text…</div>;
  }
  if (phase === 'done') return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 px-4 py-3 card-inset">
      <Mic size={18} className="text-ink" />
      <LevelMeter level={level} />
      <span className="flex-1 min-w-[10rem] text-[14px] text-ink-2">Listening. Say the sentence, then pause.</span>
      <button type="button" onClick={() => finish(true)} className="btn btn-secondary btn-sm">Done</button>
      <button type="button" onClick={() => onFallback('manual')} className="btn btn-ghost btn-sm">Type instead</button>
    </div>
  );
}

function RoundStage({ state, now, onSubmit, submitting, voice, stream }) {
  const [text, setText] = useState('');
  const [typedRound, setTypedRound] = useState(-1);
  const [voiceNote, setVoiceNote] = useState('');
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

  const speaking = voice && Boolean(stream) && typedRound !== index;
  const send = (value, how) => { if (autoSent.current === index) return; autoSent.current = index; onSubmit(index, value, how); };

  useEffect(() => { setText(''); setVoiceNote(''); autoSent.current = -1; }, [index]);
  useEffect(() => { if (phase === 'typing' && !submitted && !speaking) inputRef.current?.focus({ preventScroll: true }); }, [phase, submitted, speaking]);

  // When the window closes, send whatever was typed so a near miss still scores.
  useEffect(() => {
    if (phase === 'typing' && !submitted && round?.deadline && t >= round.deadline - 250 && autoSent.current !== index) send(text, speaking ? 'voice' : 'type');
  });

  const lockVoice = useCallback((value) => send(value, 'voice'), [index]); // eslint-disable-line react-hooks/exhaustive-deps
  const fallback = useCallback((reason) => {
    setTypedRound(index);
    setVoiceNote(reason === 'quiet' ? 'No speech came through, so type this one.' : reason === 'error' ? 'The microphone stopped, so type this one.' : '');
  }, [index]);

  if (phase === 'between') {
    const previous = state.rounds[index - 1];
    const myLast = me?.rounds?.[index - 1];
    const theirLast = opponent?.rounds?.[index - 1];
    const seconds = Math.max(0, Math.ceil((round.start - t) / 1000));
    return (
      <div className="px-4 sm:px-6 py-6">
        <div className="text-[13px] text-muted">Round {index} · {previous?.wpm} WPM</div>
        <p className="mt-2 text-[17px] text-ink leading-relaxed">{previous?.words?.join(' ')}</p>
        <div className={`mt-5 grid ${state.solo ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
          <RoundResult label="You" result={myLast} />
          {!state.solo && <RoundResult label={opponent?.name || 'Opponent'} result={theirLast} />}
        </div>
        <div className="mt-5 flex items-center gap-2 text-[13px] text-muted tabular"><Timer size={16} /> Round {index + 1} at {round.wpm} WPM starts in {seconds}s</div>
      </div>
    );
  }

  if (!round) return null;

  if (phase === 'countdown') {
    const seconds = Math.max(1, Math.ceil((round.flashStart - t) / 1000));
    return (
      <div className="px-4 sm:px-6 py-10 text-center">
        <div className="text-[13px] text-muted">Round {index + 1} of {state.roundCount}</div>
        <div className="mt-1 text-[15px] text-ink-2">Words flash at <span className="text-ink font-semibold tabular">{round.wpm} WPM</span>. Remember the sentence.</div>
        {seconds > 3
          ? <div className="mt-8 text-[2rem] font-semibold text-ink-2">Get ready</div>
          : <div key={seconds} className="mt-6 text-[4.5rem] leading-none font-bold tabular text-ink animate-scale-in">{seconds}</div>}
      </div>
    );
  }

  if (phase === 'flash') {
    const words = round.words || [];
    const wordIndex = Math.min(words.length - 1, Math.floor((t - round.flashStart) / (60000 / round.wpm)));
    return (
      <div className="px-4 sm:px-6 py-6">
        <div className="relative h-40 sm:h-52 flex items-center justify-center card-inset">
          <span className="absolute top-0 left-1/2 h-4 w-px bg-line-strong" aria-hidden="true" />
          <span className="absolute bottom-0 left-1/2 h-4 w-px bg-line-strong" aria-hidden="true" />
          <div className="relative w-full px-3 text-[2.25rem] sm:text-[3.5rem] leading-none font-serif tracking-tight"><OrpWord word={words[wordIndex]} /></div>
        </div>
        <div className="mt-4 h-1 rounded-full bg-line overflow-hidden">
          <div className="h-full bg-ink-2" style={{ width: `${words.length ? ((wordIndex + 1) / words.length) * 100 : 0}%` }} />
        </div>
      </div>
    );
  }

  const left = Math.max(0, round.deadline - t);
  const share = Math.min(1, left / state.typeWindowMs);
  return (
    <form className="px-4 sm:px-6 py-6" onSubmit={(event) => { event.preventDefault(); if (!submitted) send(text, speaking ? 'voice' : 'type'); }}>
      <label htmlFor="battle-answer" className="text-[15px] text-ink">{speaking ? 'Say the sentence you just read.' : 'Type the sentence you just read.'}</label>
      {speaking && !submitted && <VoiceAnswer key={index} stream={stream} deadline={round.deadline} now={now} onText={setText} onLock={lockVoice} onFallback={fallback} />}
      {voiceNote && <p className="mt-2 text-[13px] text-muted">{voiceNote}</p>}
      {speaking ? (
        <p className="mt-3 min-h-12 px-4 py-3 card-inset text-[16px] text-ink">{text || <span className="text-faint">{submitted ? 'Locked in' : 'Your words show here'}</span>}</p>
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
          placeholder={submitted ? 'Locked in' : 'Start typing'}
          className="field mt-3 h-12 text-[16px]"
        />
      )}
      <div className="mt-4 h-1 rounded-full bg-line overflow-hidden">
        <div className={`h-full ${share < 0.25 ? 'bg-negative' : 'bg-ink-2'}`} style={{ width: `${share * 100}%` }} />
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-[13px] text-muted tabular">{(left / 1000).toFixed(1)}s left</span>
        {submitted
          ? <span className="text-[14px] text-muted">{state.solo ? 'Scoring…' : `Locked in. Waiting for ${opponent?.name || 'your opponent'}…`}</span>
          : !speaking && <button type="submit" disabled={submitting} className="btn btn-primary">Lock it in <ArrowRight size={18} /></button>}
      </div>
    </form>
  );
}

const RoundResult = ({ label, result }) => (
  <div className="card-inset px-4 py-3 min-w-0">
    <div className="truncate text-[13px] text-muted">{label}</div>
    {result?.pts !== undefined
      ? <div className="mt-1 flex items-baseline gap-2"><span className="text-[20px] font-semibold text-ink tabular">+{result.pts}</span><span className="text-[13px] text-muted tabular">{Math.round(result.acc * 100)}% right</span>{result.mode === 'voice' && <Mic size={14} className="text-muted" aria-label="Spoken" />}</div>
      : <div className="mt-1 text-[14px] text-muted">{result?.missed ? 'Ran out of time' : '…'}</div>}
  </div>
);

function Results({ state, onRematch, onChallenge, onStart, onJoinRematch, rematchMine, user, claim, onSave }) {
  const me = state.players[state.you];
  const them = state.solo ? null : state.players[state.you === 'host' ? 'guest' : 'host'];
  const won = state.winner === state.you;
  const headline = state.solo ? (me?.bestWpm ? `You read at ${me.bestWpm} WPM.` : 'Test done.') : state.winner === 'draw' ? 'A draw.' : won ? 'You won.' : `${them?.name || 'Your opponent'} won.`;
  const best = me?.bestWpm || 0;
  const times = best ? Math.round((best / TYPICAL_WPM) * 10) / 10 : 0;
  const scene = state.solo ? (best ? 'solo' : 'draw') : state.winner === 'draw' ? 'draw' : won ? 'win' : 'lose';
  return (
    <div className="px-4 sm:px-6 py-6 sm:py-8">
      <BattleCrew scene={scene} className="h-[140px] sm:h-[170px] -mt-2 mb-4" />
      <div className="flex items-center gap-2 text-[13px] text-muted"><Trophy size={16} /> {state.solo ? 'Your result' : 'Final score'}</div>
      <h3 className="mt-2 display text-[2rem] sm:text-[2.5rem]">{headline}</h3>
      {!state.solo && (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="card-inset px-4 py-3"><div className="text-[13px] text-muted">You</div><div className="text-[24px] font-semibold text-ink tabular">{me?.points ?? 0}</div></div>
          <div className="card-inset px-4 py-3 min-w-0"><div className="truncate text-[13px] text-muted">{them?.name}</div><div className="text-[24px] font-semibold text-ink tabular">{them?.points ?? 0}</div></div>
        </div>
      )}
      <p className="mt-4 max-w-xl text-[15px] text-ink-2 leading-relaxed">
        {best
          ? <>You read and recalled a full sentence at <span className="text-ink font-semibold tabular">{best} WPM</span>. That is about {times}x the typical adult, who reads around {TYPICAL_WPM} words a minute.</>
          : <>The fast rounds are hard at first. A few minutes a day with your own books is how that changes.</>}
      </p>

      {best > 0 && !user && (
        <div className="mt-5 card-inset p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <div className="text-[15px] font-semibold text-ink">Put {best} WPM on this week's board.</div>
            <div className="mt-0.5 text-[13px] text-muted">Free account, one tap with Google. Guest scores are not kept.</div>
          </div>
          <button type="button" onClick={onSave} className="btn btn-primary">Save my score <ArrowRight size={18} /></button>
        </div>
      )}
      {best > 0 && user && claim?.status === 'saved' && (
        <div className="mt-5 card-inset px-4 py-3 text-[15px] text-ink-2">
          Saved. You are <span className="font-semibold text-ink">#{claim.rank}</span> this week{claim.bestWpm > best ? `, with your best of ${claim.bestWpm} WPM` : ''}.
        </div>
      )}
      {best > 0 && user && claim?.status === 'saving' && <p className="mt-5 text-[14px] text-muted">Saving your score…</p>}

      {state.nextId && !rematchMine && (
        <div className="mt-5 card-inset px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="flex-1 text-[15px] text-ink-2">{them?.name || 'Your opponent'} wants a rematch.</span>
          <button type="button" onClick={onJoinRematch} className="btn btn-primary">Accept rematch</button>
        </div>
      )}

      <div className="mt-6 flex flex-col sm:flex-row flex-wrap gap-3">
        {state.solo
          ? <button type="button" onClick={onChallenge} className={`btn ${best > 0 && !user ? 'btn-secondary' : 'btn-primary'}`}><Swords size={18} /> Challenge a friend to beat it</button>
          : (!state.nextId || rematchMine) && <button type="button" onClick={onRematch} className="btn btn-primary"><RotateCcw size={18} /> Rematch</button>}
        {state.solo
          ? <button type="button" onClick={onRematch} className="btn btn-secondary"><RotateCcw size={18} /> Try again</button>
          : <button type="button" onClick={onChallenge} className="btn btn-secondary"><Swords size={18} /> Challenge someone new</button>}
        {(user || !best) && <button type="button" onClick={onStart} className="btn btn-ghost">{user ? 'Open your library' : 'Train free with your PDFs'} <ArrowRight size={18} /></button>}
      </div>
    </div>
  );
}

function SpeechModelStatus({ model, onRetry, onType }) {
  if (model.status === 'ready') {
    return <p className="mt-3 flex items-center gap-2 text-[13px] text-muted"><Check size={16} className="text-positive" /> Speech model ready. It runs on this device, so your voice stays here.</p>;
  }
  if (model.status === 'error') {
    return (
      <div className="mt-3 card-inset p-3">
        <p className="text-[13px] text-ink-2">The speech model did not finish loading. Try again to pick up where it stopped, or type your answers.</p>
        {model.error && <p className="mt-1 text-[12px] text-faint break-words">Details: {model.error}</p>}
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={onRetry} className="btn btn-secondary btn-sm"><RotateCcw size={16} /> Try again</button>
          <button type="button" onClick={onType} className="btn btn-ghost btn-sm">Type instead</button>
        </div>
      </div>
    );
  }
  const downloading = model.status === 'downloading' && model.total > 0;
  const share = downloading ? Math.min(1, model.loaded / model.total) : 0;
  const label = model.status === 'warming' ? 'Starting the speech engine…'
    : downloading && model.retrying ? `Connection dropped, resuming · ${megabytes(model.loaded)} of ${megabytes(model.total)} MB`
      : downloading ? `Downloading speech model · ${megabytes(model.loaded)} of ${megabytes(model.total)} MB`
        : 'Getting the speech model…';
  return (
    <div className="mt-3 card-inset p-3" role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-[13px] text-ink-2"><Download size={16} className="text-muted" /> <span className="tabular">{label}</span></div>
      <div className="mt-2.5 h-1 rounded-full bg-line overflow-hidden">
        <div className={`h-full rounded-full bg-ink-2 transition-[width] duration-200 ${downloading ? '' : model.status === 'warming' ? 'w-full animate-pulse' : 'w-1/3 animate-pulse'}`} style={downloading ? { width: `${Math.max(2, share * 100)}%` } : undefined} />
      </div>
      <p className="mt-2 text-[12px] text-faint">One-time download, {MODEL_SIZE_LABEL}. The battle starts once it is ready.</p>
    </div>
  );
}

function AnswerMode({ mode, onChange, model, onRetry }) {
  return (
    <div>
      <span className="label" id="answer-mode-label">Answer by</span>
      <div role="radiogroup" aria-labelledby="answer-mode-label" className="grid grid-cols-2 gap-1 rounded-[10px] bg-canvas p-1 border border-line">
        {[['type', 'Typing', Keyboard], ['voice', 'Speaking', Mic]].map(([value, label, Icon]) => (
          <button key={value} type="button" role="radio" aria-checked={mode === value} disabled={value === 'voice' && !micSupported} onClick={() => onChange(value)}
            className={`h-9 inline-flex items-center justify-center gap-2 rounded-md text-[14px] font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${mode === value ? 'bg-raised text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-muted hover:text-ink'}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>
      {mode === 'voice' && <SpeechModelStatus model={model} onRetry={onRetry} onType={() => onChange('type')} />}
      {!micSupported && <p className="mt-2 text-[12px] text-faint">This browser cannot record audio, so answers are typed.</p>}
    </div>
  );
}

function Leaderboard({ data }) {
  const entries = data?.entries || [];
  const you = data?.you;
  return (
    <div className="card overflow-hidden">
      <div className="h-12 flex items-center justify-between px-4 sm:px-5 border-b border-line">
        <span className="flex items-center gap-2 text-[14px] font-medium text-ink"><Gauge size={18} className="text-muted" /> This week's fastest</span>
        {you && <span className="text-[13px] text-muted tabular">You: #{you.rank}</span>}
      </div>
      {!data ? (
        <p className="px-4 sm:px-5 py-4 text-[14px] text-muted">Loading the board…</p>
      ) : entries.length === 0 ? (
        <p className="px-4 sm:px-5 py-4 text-[14px] text-muted">No saved scores yet this week. Take the test and the top spot is yours.</p>
      ) : (
        <ol>
          {entries.map((entry, index) => (
            <li key={`${entry.name}-${index}`} className={`h-11 grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 px-4 sm:px-5 border-b border-line last:border-b-0 ${entry.you ? 'bg-raised' : ''}`}>
              <span className="text-[13px] text-faint tabular">{index + 1}</span>
              <span className="truncate text-[14px] text-ink-2">{entry.name}{entry.you ? ' (you)' : ''}{entry.mode === 'voice' && <Mic size={14} className="inline ml-1.5 align-[-2px] text-faint" aria-label="Spoken" />}</span>
              <span className="text-[14px] text-ink tabular">{entry.bestWpm} WPM</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const HowItWorksCard = () => (
  <div className="card p-4 sm:p-5">
    <h2 className="text-[14px] font-medium text-ink">How it works</h2>
    <ol className="mt-4 space-y-4">
      {[
        ['Words flash one at a time', 'Five sentences, faster each round: 300 up to 800 WPM.'],
        ['Type or say it back', 'You get 25 seconds. Accuracy scores most, speed adds a bonus.'],
        ['See your real speed', 'Your score is the fastest round you recalled at least 80% of.']
      ].map(([title, text], index) => (
        <li key={title} className="grid grid-cols-[1.5rem_1fr] gap-2">
          <span className="text-[13px] text-faint tabular pt-px">{index + 1}</span>
          <span><span className="block text-[14px] text-ink-2">{title}</span><span className="block mt-0.5 text-[13px] leading-snug text-muted">{text}</span></span>
        </li>
      ))}
    </ol>
  </div>
);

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
    <div className="px-4 sm:px-6 py-6 sm:py-8">
      <BattleCrew scene="waiting" className="h-[140px] sm:h-[170px] -mt-2 mb-4" />
      <h3 className="display text-[1.75rem] sm:text-[2rem]">Send this link to your opponent.</h3>
      <p className="mt-2 text-[15px] text-muted">The battle starts the moment they open it and accept.</p>
      <div className="mt-6 flex items-stretch gap-2">
        <input readOnly value={link} onFocus={(event) => event.target.select()} aria-label="Battle link" className="field min-w-0 flex-1 text-[14px] text-ink-2" />
        <button type="button" onClick={copy} className="btn btn-secondary shrink-0">{copied ? <Check size={18} className="text-positive" /> : <Copy size={18} />}<span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span></button>
      </div>
      <div className="mt-3 flex flex-col sm:flex-row gap-2">
        {typeof navigator !== 'undefined' && navigator.share && <button type="button" onClick={share} className="btn btn-primary"><Share2 size={18} /> Share link</button>}
        <a href={`https://wa.me/?text=${encodeURIComponent(`${message} ${link}`)}`} target="_blank" rel="noreferrer" className="btn btn-secondary">Send on WhatsApp</a>
      </div>
      <div className="mt-8 flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[14px] text-muted"><Loader2 size={16} className="animate-spin" /> Waiting for your opponent…</span>
        <button type="button" onClick={onCancel} className="btn btn-ghost btn-sm">Cancel</button>
      </div>
    </div>
  );
}

export default function BattlePage({ user, onStart, onSignup = () => {}, testRequestKey = 0, challengeRequestKey = 0 }) {
  // Read once: the app tidies the address bar right after the first render.
  const [crewPreview] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('crew') === 'preview');
  const [code, setCode] = useState(codeFromUrl);
  const [token, setToken] = useState(() => (codeFromUrl() ? readTokens()[codeFromUrl()] || '' : ''));
  const [state, setState] = useState(null);
  const [name, setName] = useState(() => { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } });
  const [mode, setModeState] = useState(() => { try { return micSupported && localStorage.getItem(MODE_KEY) === 'voice' ? 'voice' : 'type'; } catch { return 'type'; } });
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rematchMine, setRematchMine] = useState(false);
  const [battlesToday, setBattlesToday] = useState(0);
  const [board, setBoard] = useState(null);
  const [claim, setClaim] = useState(null);
  const [stream, setStream] = useState(null);
  const model = useSpeechModel();
  const clock = useServerClock();
  const arenaRef = useRef(null);
  const claimed = useRef(new Set());
  const streamRef = useRef(null);

  const playing = state?.status === 'playing';
  useTicker(Boolean(playing), 50);

  const voiceReady = mode !== 'voice' || model.status === 'ready';

  useEffect(() => { try { localStorage.setItem(NAME_KEY, name); } catch { /* private mode */ } }, [name]);
  useEffect(() => { api.battleStats().then((data) => setBattlesToday(data.battlesToday || 0)).catch(() => {}); }, []);
  const loadBoard = useCallback(() => { api.battleLeaderboard().then(setBoard).catch(() => setBoard({ entries: [] })); }, []);
  useEffect(() => { loadBoard(); }, [loadBoard, user]);

  // A returning speaker already has the model cached, so get it ready straight away.
  useEffect(() => { if (mode === 'voice' && speechModelWasLoaded()) loadSpeechModel(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const holdStream = (next) => { streamRef.current = next; setStream(next); };
  const dropStream = useCallback(() => { releaseMic(streamRef.current); streamRef.current = null; setStream(null); }, []);
  useEffect(() => dropStream, [dropStream]);

  const scrollToArena = useCallback(() => arenaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), []);

  const setMode = async (next) => {
    setNotice('');
    if (next === 'voice') {
      // Ask for the microphone on the tap, then fetch the speech model.
      try {
        if (!streamRef.current) holdStream(await requestMic());
      } catch {
        setNotice('The microphone is blocked, so you will type. Allow it in your browser settings to speak.');
        return;
      }
      loadSpeechModel();
    } else {
      dropStream();
    }
    setModeState(next);
    try { localStorage.setItem(MODE_KEY, next); } catch { /* private mode */ }
  };

  // Speaking needs both a microphone and a loaded model before anyone starts.
  const readyToPlay = async () => {
    if (mode !== 'voice') return true;
    if (model.status !== 'ready') { setNotice('The speech model is still loading. The battle can start once it is ready.'); return false; }
    if (streamRef.current) return true;
    try { holdStream(await requestMic()); return true; } catch {
      setModeState('type');
      setNotice('The microphone is blocked, so this battle is typed.');
      return false;
    }
  };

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

  // The microphone stays open only while a battle is on.
  useEffect(() => { if (state?.status === 'done') dropStream(); }, [state?.status, dropStream]);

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
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  // Signed-in players get their finished score saved without a tap.
  useEffect(() => {
    if (user && state?.status === 'done' && state.you && state.players[state.you]?.bestWpm && token) claimScore(state.id, token, state.players[state.you].name);
  }, [user, state, token, claimScore]);

  const create = async (solo) => {
    setNotice('');
    if (!(await readyToPlay())) return;
    setBusy(true); setError('');
    const sentAt = Date.now();
    try {
      const data = await api.battleCreate(name, solo);
      enter(data.state.id, data.token, data, sentAt);
    } catch (err) {
      setError(err.status === 503 ? 'Battles are not available on this deployment yet.' : 'Could not start. Please try again.');
    } finally { setBusy(false); }
  };

  // The landing page's buttons ask for a solo test or a challenge here.
  useEffect(() => {
    if (!testRequestKey) return;
    scrollToArena();
    if ((!code || state?.status === 'done') && voiceReady) create(true);
  }, [testRequestKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!challengeRequestKey) return;
    scrollToArena();
    if ((!code || state?.status === 'done') && voiceReady) create(false);
  }, [challengeRequestKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const join = async (joinCode = code) => {
    setNotice('');
    if (!(await readyToPlay())) return;
    setBusy(true); setError('');
    const sentAt = Date.now();
    try {
      const data = await api.battleJoin(joinCode, name, readTokens()[joinCode] || '');
      enter(joinCode, data.token, data, sentAt);
    } catch (err) {
      setError(err.code === 'BATTLE_FULL' ? 'This battle already has two players.' : 'Could not join. Please try again.');
    } finally { setBusy(false); }
  };

  const submit = async (round, text, how) => {
    setBusy(true);
    const sentAt = Date.now();
    try { apply(await api.battleSubmit(code, token, round, text, how), sentAt); } catch { /* the poll catches up */ } finally { setBusy(false); }
  };

  const rematch = async () => {
    if (!(await readyToPlay())) return;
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
  const waitingForModel = mode === 'voice' && model.status !== 'ready';
  const startLabel = (label) => (waitingForModel ? 'Waiting for the speech model' : label);

  const setup = (nameId, placeholder) => (
    <div className="grid sm:grid-cols-2 gap-4">
      <div>
        <label htmlFor={nameId} className="label">Your name</label>
        <input id={nameId} value={name} onChange={(event) => setName(event.target.value.slice(0, 20))} placeholder={placeholder} autoComplete="nickname" className="field" />
      </div>
      <AnswerMode mode={mode} onChange={setMode} model={model} onRetry={loadSpeechModel} />
    </div>
  );

  let body;
  if (!code) {
    body = (
      <div className="px-4 sm:px-6 py-6 space-y-5">
        <BattleCrew scene="arena" className="h-[140px] sm:h-[170px] -mt-2" />
        {setup('battle-name', 'Optional')}
        {notice && <p className="text-[13px] text-ink-2">{notice}</p>}
        <div className="grid sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => create(true)} disabled={busy || waitingForModel} className="btn btn-primary btn-lg">{waitingForModel ? <Loader2 size={18} className="animate-spin" /> : <Gauge size={18} />} {startLabel('Test my reading speed')}</button>
          <button type="button" onClick={() => create(false)} disabled={busy || waitingForModel} className="btn btn-secondary btn-lg"><Swords size={18} /> Challenge a friend</button>
        </div>
        <p className="text-[13px] text-muted">Free, about two minutes, no sign-up.{battlesToday >= 5 ? ` ${battlesToday} battles played today.` : ''}</p>
        {error && <p className="text-[13px] text-negative">{error}</p>}
      </div>
    );
  } else if (!state) {
    body = (
      <div className="px-4 sm:px-6 py-12 text-center">
        <p className="text-[15px] text-muted">{error || 'Loading…'}</p>
        {error && <button type="button" onClick={leave} className="mt-5 btn btn-primary">Start a new battle</button>}
      </div>
    );
  } else if (!isPlayer && state.status === 'waiting') {
    body = (
      <div className="px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        <BattleCrew scene="arena" className="h-[140px] sm:h-[170px] -mt-2" />
        <div>
          <p className="eyebrow">You've been challenged</p>
          <h3 className="mt-1 display text-[1.75rem] sm:text-[2rem]">{hostName} wants a reading battle.</h3>
          <p className="mt-2 text-[15px] text-muted">Five sentences, flashed faster each round. Read it, type or say it back, beat {hostName}. About two minutes, no sign-up.</p>
        </div>
        {setup('battle-join-name', 'Player 2')}
        {notice && <p className="text-[13px] text-ink-2">{notice}</p>}
        <button type="button" onClick={() => join()} disabled={busy || waitingForModel} className="btn btn-primary btn-lg">{waitingForModel ? <Loader2 size={18} className="animate-spin" /> : <Swords size={18} />} {startLabel('Accept challenge')}</button>
        {error && <p className="text-[13px] text-negative">{error}</p>}
      </div>
    );
  } else if (!isPlayer) {
    body = (
      <div className="px-4 sm:px-6 py-12 text-center">
        <h3 className="text-[20px] font-semibold text-ink">This battle already has two players.</h3>
        <p className="mt-2 text-[15px] text-muted">Start your own and send the link to a friend.</p>
        <button type="button" onClick={leave} className="mt-6 btn btn-primary">Start a new battle</button>
      </div>
    );
  } else if (state.status === 'waiting') {
    body = <SharePanel code={code} hostName={hostName} onCancel={leave} />;
  } else if (state.status === 'playing') {
    body = (
      <>
        <Scoreboard state={state} />
        {notice && <p className="px-4 sm:px-6 pt-3 text-[13px] text-ink-2">{notice}</p>}
        <RoundStage state={state} now={clock.now} onSubmit={submit} submitting={busy} voice={mode === 'voice' && model.status === 'ready'} stream={stream} />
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

  const arenaLabel = code ? `${state?.solo ? 'Speed test' : 'Battle'} ${code}` : 'Solo or 1v1 · 5 rounds';

  // /battle?crew=preview shows every crew scene at once, for checking the animations.
  if (crewPreview) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 pb-20">
        <h1 className="display text-[2rem]">Battle crew animations</h1>
        <div className="mt-8 grid sm:grid-cols-2 gap-4">
          {[['arena', 'Before a battle'], ['waiting', 'Waiting for an opponent'], ['win', 'You won'], ['lose', 'They won'], ['draw', 'A draw'], ['solo', 'Solo test finished']].map(([scene, label]) => (
            <div key={scene} className="card p-4">
              <div className="text-[13px] text-muted">{label}</div>
              <BattleCrew scene={scene} className="mt-2 h-[170px]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-14 pb-20">
      <div className="max-w-2xl">
        <p className="eyebrow">Reading battle</p>
        <h1 className="mt-2 display text-[2.25rem] sm:text-[3rem]">How fast do you really read?</h1>
        <p className="mt-3 lead text-[16px]">Find out in two minutes, then send one link and make a friend beat it.</p>
      </div>
      <div className="mt-8 sm:mt-10 grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <section ref={arenaRef} id="battle" aria-label="Battle" className="card overflow-hidden scroll-mt-20">
          <div className="h-12 flex items-center justify-between gap-3 px-4 sm:px-6 border-b border-line">
            <span className="text-[14px] font-medium text-ink truncate">{arenaLabel}</span>
            {code && state?.status !== 'playing'
              ? <button type="button" onClick={leave} className="btn btn-ghost btn-sm -mr-2">Leave</button>
              : mode === 'voice' && <span className="chip"><Mic size={14} /> Speaking</span>}
          </div>
          <div className="min-h-[340px]">{body}</div>
          {error && code && state && <p className="px-4 sm:px-6 pb-4 text-[13px] text-muted">{error}</p>}
        </section>
        <aside className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
          <Leaderboard data={board} />
          <HowItWorksCard />
        </aside>
      </div>
    </div>
  );
}

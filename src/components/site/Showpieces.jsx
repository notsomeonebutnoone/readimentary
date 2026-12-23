import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Robot, RobotHead } from '../Robots';
import BattleCrew from '../BattleCrew';
import { OrpWord } from '../LandingStory';
import {
  AndroidLogo, AppleLogo, ArrowRight, BookOpenText, ChartLineUp, Check, ChromeLogo, Compass, Crown, DeviceMobile, Eye,
  FilePdf, Gauge, HandTap, Keyboard, Lightning, Mic, Pause, Play, Plus, Sparkle, StarFour, Swords, Timer, Upload, WindowsLogo, X,
  ArrowCounterClockwise
} from '../icons';
import { PLANS, TRIAL_DAYS, LIMITS_SUMMARY, isPro } from '../../lib/plans';
import { Reveal, useCountUp, useInView, useScrollProgress, clamp01, prefersReducedMotion } from './motion';

/* ---------- shared headers ---------- */

export function Eyebrow({ icon, children, dark = false }) {
  return (
    <span className="eyebrow-row">
      <span className={`eyebrow-tile ${dark ? '!bg-raised !shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]' : ''}`}>{icon}</span>
      <span className={`eyebrow ${dark ? '!text-white/80' : ''}`}>{children}</span>
    </span>
  );
}

export function Heading({ eyebrow, icon, title, text, center = false, dark = false, side = null }) {
  if (side) {
    return (
      <div className="grid lg:grid-cols-[1.1fr_1fr] gap-6 lg:gap-16 items-end">
        <Reveal>
          {eyebrow && <Eyebrow icon={icon} dark={dark}>{eyebrow}</Eyebrow>}
          <h2 className={`mt-5 display-2 text-[2.4rem] sm:text-[3.4rem] ${dark ? '!text-white' : ''}`}>{title}</h2>
        </Reveal>
        <Reveal delay={120}><p className={`lead text-[16px] sm:text-[17px] lg:max-w-md lg:ml-auto ${dark ? '!text-white/60' : ''}`}>{side}</p></Reveal>
      </div>
    );
  }
  return (
    <Reveal className={center ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl'}>
      {eyebrow && <Eyebrow icon={icon} dark={dark}>{eyebrow}</Eyebrow>}
      <h2 className={`mt-5 display-2 text-[2.4rem] sm:text-[3.4rem] ${dark ? '!text-white' : ''}`}>{title}</h2>
      {text && <p className={`mt-4 lead text-[16px] sm:text-[18px] ${center ? 'mx-auto max-w-2xl' : 'max-w-2xl'} ${dark ? '!text-white/60' : ''}`}>{text}</p>}
    </Reveal>
  );
}

/* ---------- 1. What happens to every page (black panel) ---------- */

const LAYERS = [
  { kind: 'amber', title: 'Import', text: 'Finds every chapter', icon: Upload, more: ['Drop a PDF up to 100 MB', 'Chapters show up in seconds', 'Page one opens while the rest loads'] },
  { kind: 'teal', title: 'Focus', text: 'One spot, one letter', icon: Eye, more: ['Every word lands in one place', 'The amber letter is where your eye goes', 'Pause or rewind with one tap'] },
  { kind: 'pink', title: 'Pace', text: 'Up to 900 a minute', icon: Gauge, more: ['Slide from 100 to 900 a minute', 'Change speed mid-chapter', 'Your place is always kept'] },
  { kind: 'amber', title: 'Track', text: 'Minutes and speed', icon: ChartLineUp, more: ['Set a daily goal', 'See minutes, words and speed', 'Watch your pace climb week by week'] }
];

// Tilts a card toward the pointer. Off for touch and reduced motion.
function useTilt(max = 7) {
  const ref = useRef(null);
  const onPointerMove = (event) => {
    const element = ref.current;
    if (!element || event.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const rect = element.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    element.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateY(-3px)`;
  };
  const onPointerLeave = () => { if (ref.current) ref.current.style.transform = ''; };
  return { ref, onPointerMove, onPointerLeave };
}

function LayerCard({ layer, index, inView, reduced, open, onToggle }) {
  const Icon = layer.icon;
  const tilt = useTilt();
  return (
    <div className={inView ? 'animate-pop' : 'opacity-0'} style={{ animationDelay: `${index * 120}ms` }}>
      <button type="button" ref={tilt.ref} onPointerMove={tilt.onPointerMove} onPointerLeave={tilt.onPointerLeave} onClick={onToggle} aria-expanded={open}
        className="tilt group relative w-full text-left rounded-[22px] bg-surface overflow-hidden shadow-[inset_0_0_0_1px_rgb(255_255_255/0.04)] hover:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]">
        <div className="relative h-48 sm:h-60 flex items-end justify-center bg-[radial-gradient(circle_at_50%_85%,rgb(255_255_255/0.07),transparent_60%)]">
          {/* The first three robots arrive here from the sentence above; until then this spot is empty. */}
          <span data-robot-target={index < 3 ? layer.kind : undefined} className="block h-[88%] aspect-[200/340]">
            {(reduced || index >= 3) && <Robot kind={layer.kind} className="w-full h-full" />}
          </span>
          <span className="absolute top-3 left-3 w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-white/80"><Icon size={16} /></span>
          <span className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${open ? 'bg-accent text-[#0b0b0c] rotate-45' : 'bg-white/[0.06] text-white/70 group-hover:bg-white/[0.12]'}`} aria-hidden="true"><Plus size={14} /></span>
          {/* Tap a card and its details slide up over the picture. */}
          <div className={`absolute inset-0 z-[2] p-4 sm:p-5 pt-14 bg-raised/95 backdrop-blur-sm transition-all duration-400 ease-[cubic-bezier(0.23,1,0.32,1)] ${open ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
            <ul className="space-y-2.5">
              {layer.more.map((line, i) => (
                <li key={line} className="flex items-start gap-2 text-[13.5px] sm:text-[14px] text-white/85 transition-all duration-500" style={{ transitionDelay: open ? `${80 + i * 60}ms` : '0ms', opacity: open ? 1 : 0, transform: open ? 'none' : 'translateY(6px)' }}>
                  <Check size={15} className="mt-0.5 shrink-0 text-accent" /> {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="p-4 sm:p-5 border-t border-white/[0.06]">
          <div className="text-[16px] font-semibold text-white tracking-[-0.01em]">{layer.title}</div>
          <div className="mt-0.5 text-[13.5px] text-white/55">{open ? 'Tap to close' : layer.text}</div>
        </div>
      </button>
    </div>
  );
}

export function LayersPanel() {
  const [ref, inView] = useInView({ threshold: 0.25 });
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const [open, setOpen] = useState(-1);
  return (
    <section id="features" className="relative z-10 -mt-[22vh] scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-10">
      <div ref={ref} className="showpiece theme-dark">
        <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
          <span className="inline-flex items-center gap-3 text-[14px] text-white">
            <span className="w-9 h-9 rounded-lg bg-raised flex items-center justify-center"><RobotHead kind="pink" className="w-6 h-5" /></span>
            What happens to every PDF.
          </span>
          <span className="inline-flex items-center gap-2 h-8 px-3 rounded-full text-[13px] text-white/80 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]"><HandTap size={14} className="text-accent" /> Tap a card</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 px-2 sm:px-3">
          {LAYERS.map((layer, index) => (
            <LayerCard key={layer.title} layer={layer} index={index} inView={inView} reduced={reduced} open={open === index} onToggle={() => setOpen((value) => (value === index ? -1 : index))} />
          ))}
        </div>
        <div className="mt-3 h-14 flex items-center justify-center gap-2 bg-accent text-[14px] sm:text-[15px] font-medium text-[#0b0b0c] px-4 text-center">
          <StarFour size={16} fill /> Every book gets all four, the moment you drop it in.
        </div>
      </div>
    </section>
  );
}

/* ---------- 2. Works on ---------- */

export function WorksOn() {
  const items = [[ChromeLogo, 'Chrome'], [Compass, 'Safari'], [AppleLogo, 'Mac and iPhone'], [AndroidLogo, 'Android'], [WindowsLogo, 'Windows'], [DeviceMobile, 'Any phone browser']];
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-12">
      <Reveal>
        <p className="text-[13.5px] text-muted">Works in the browser you already use. Nothing to install.</p>
        <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
          {items.map(([Icon, label]) => (
            <li key={label} className="inline-flex items-center gap-2 h-11 px-3.5 -mx-1 rounded-full text-[16px] sm:text-[17px] text-ink-2 transition-all duration-300 hover:bg-surface hover:text-ink hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_var(--color-line),0_8px_20px_-12px_rgb(0_0_0/0.3)]"><Icon size={20} className="text-ink" /> {label}</li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

/* ---------- 3. See it read: app window demo on a black band ---------- */

const DEMO_CHAPTERS = [
  { title: 'Introduction', words: 2140, text: 'Most of reading is not reading. It is your eyes hopping along a line, landing, missing and going back. Take the hopping away and what is left is the story.' },
  { title: 'The shape of attention', words: 6410, text: 'Attention is a muscle. The less your eyes travel, the more your mind can do. Readimentary keeps every word in one place, so the only thing that moves is the story.' },
  { title: 'Reading at speed', words: 5880, text: 'Speed comes from rhythm, not strain. Set a pace a little past comfortable, hold it for ten minutes, and the next session that pace feels easy.' },
  { title: 'Memory and recall', words: 7215, text: 'You remember what you finish. A chapter read in one sitting beats three half chapters, and a steady pace is how you get to the end.' },
  { title: 'Practice', words: 4930, text: 'Twenty minutes a day is enough. Pick a book you want to read, start slow, and let the dashboard show you how far you have come.' },
  { title: 'Notes', words: 1820, text: 'Pause any time. Your place is kept to the word, on every device you sign in on, so you can pick up exactly where you stopped.' }
];
const DEMO_SPEEDS = [250, 450, 700];
const DEMO_LOG = [
  'Opened field-notes.pdf on this device',
  'Found 12 chapters and 61,240 words',
  'Chapter 1 ready while the rest loads',
  'Lined every word up on its focus letter',
  'Set your pace',
  'Saved your place and today\u2019s minutes'
];

export function DemoWindow() {
  const [chapter, setChapter] = useState(1);
  const words = useMemo(() => DEMO_CHAPTERS[chapter].text.split(' '), [chapter]);
  const [ref, inView] = useInView({ threshold: 0.3 });
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [logCount, setLogCount] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [wpm, setWpm] = useState(450);

  useEffect(() => { if (inView) setPlaying(true); }, [inView]);
  useEffect(() => {
    if (!inView) return undefined;
    const timer = setInterval(() => setLogCount((value) => Math.min(DEMO_LOG.length, value + 1)), 650);
    return () => clearInterval(timer);
  }, [inView]);
  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => setIndex((value) => (value + 1) % words.length), 60000 / wpm);
    const clock = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => { clearInterval(timer); clearInterval(clock); };
  }, [playing, words.length, wpm]);

  const pickChapter = (i) => { setChapter(i); setIndex(0); setSeconds(0); setPlaying(true); };
  const progress = Math.round(((index + 1) / words.length) * 100);
  const done = logCount >= DEMO_LOG.length;
  const time = (value) => `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
  const current = DEMO_CHAPTERS[chapter];
  const minutes = Math.max(1, Math.round(current.words / wpm));
  const windowStart = Math.max(0, Math.min(index - 6, words.length - 14));

  return (
    <section id="demo" className="scroll-mt-16 theme-dark bg-showpiece py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Heading center dark eyebrow="See it read" icon={<RobotHead kind="amber" className="w-6 h-5" />} title={<>Drop a PDF. Watch the words<br className="hidden sm:block" /> come to you.</>} text="Pick a chapter, change the speed, or tap any word below to jump to it. This is the reader, running right here." />
        <Reveal delay={150} className="mt-10">
          <figure ref={ref} className="rounded-[20px] border border-white/10 bg-canvas overflow-hidden shadow-[0_40px_120px_-30px_rgb(245_158_11/0.18)]">
            <div className="h-12 px-3 flex items-center gap-2 border-b border-white/[0.07] text-[12.5px] text-white/60">
              <span className="w-6 h-6 rounded-md flex items-center justify-center bg-white/[0.06]"><span className="w-2 h-2 bg-accent" /></span>
              <span className="hidden sm:inline px-2 h-7 rounded-md inline-flex items-center bg-white/[0.05]">Library</span>
              <span className="px-2 h-7 rounded-md inline-flex items-center gap-1.5 bg-white/[0.09] text-white/85"><FilePdf size={14} /> field-notes.pdf</span>
              <div role="radiogroup" aria-label="Demo speed" className="ml-auto inline-flex p-0.5 rounded-lg shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]">
                {DEMO_SPEEDS.map((speed) => (
                  <button key={speed} type="button" role="radio" aria-checked={wpm === speed} onClick={() => setWpm(speed)}
                    className={`h-7 px-2 sm:px-2.5 rounded-md inline-flex items-center gap-1 tabular transition-colors ${wpm === speed ? 'bg-accent text-[#0b0b0c] font-semibold' : 'text-white/60 hover:text-white'}`}>
                    {wpm === speed && <Lightning size={12} fill />}{speed}
                  </button>
                ))}
              </div>
              <span className="hidden sm:inline-flex px-2.5 h-7 rounded-md items-center bg-white text-[#0b0b0c] font-medium">Pro</span>
            </div>
            <div className="grid lg:grid-cols-[220px_minmax(0,1fr)_300px]">
              <aside className="border-b lg:border-b-0 lg:border-r border-white/[0.07] p-2 lg:p-3">
                <div className="hidden lg:block px-2 pb-2 text-[13px] font-medium text-white/85">Chapters</div>
                <div className="flex lg:flex-col gap-1 overflow-x-auto [scrollbar-width:none]">
                  {DEMO_CHAPTERS.map((item, i) => (
                    <button key={item.title} type="button" onClick={() => pickChapter(i)} aria-pressed={i === chapter}
                      className={`shrink-0 h-9 px-2 rounded-lg flex items-center gap-2 text-[13px] text-left transition-colors ${i === chapter ? 'bg-white/[0.09] text-white' : 'text-white/50 hover:text-white/85 hover:bg-white/[0.04]'}`}>
                      <span className="w-4 text-white/30 tabular">{i + 1}</span><span className="truncate max-w-[11rem]">{item.title}</span>
                      {i === chapter && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />}
                    </button>
                  ))}
                </div>
              </aside>
              <div className="relative">
                <button type="button" onClick={() => setPlaying((value) => !value)} className="relative w-full h-56 sm:h-72 flex items-center justify-center" aria-label={playing ? 'Pause demo' : 'Play demo'}>
                  <span className="absolute top-8 left-1/2 h-5 w-px bg-white/15" aria-hidden="true" />
                  <span className="absolute bottom-8 left-1/2 h-5 w-px bg-white/15" aria-hidden="true" />
                  <span className="w-full px-4 text-[2.4rem] sm:text-[3.6rem] leading-none font-serif tracking-tight text-white"><OrpWord word={words[index]} /></span>
                  {!playing && <span className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[12px] text-white/45">Paused. Tap to play.</span>}
                </button>
                <div className="px-4 pb-4 flex items-center gap-3">
                  <button type="button" onClick={() => setPlaying((value) => !value)} className="w-9 h-9 rounded-full bg-accent text-[#0b0b0c] flex items-center justify-center transition-transform hover:scale-105 active:scale-95" aria-label={playing ? 'Pause demo' : 'Play demo'}>
                    {playing ? <Pause size={16} fill /> : <Play size={16} fill />}
                  </button>
                  <button type="button" onClick={() => { setIndex(0); setSeconds(0); }} className="w-9 h-9 rounded-full bg-white/[0.06] text-white/70 hover:text-white flex items-center justify-center" aria-label="Start the chapter again"><ArrowCounterClockwise size={16} /></button>
                  <span className="text-[12px] text-white/50 tabular w-16">{time(seconds)} read</span>
                  <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-white/70 transition-[width] duration-150" style={{ width: `${progress}%` }} /></div>
                  <span className="text-[12px] text-white/50 tabular w-9 text-right">{progress}%</span>
                </div>
                <div className="border-t border-white/[0.07] px-4 py-3 flex gap-1 overflow-hidden">
                  {words.slice(windowStart, windowStart + 14).map((word, offset) => {
                    const i = windowStart + offset;
                    return (
                      <button key={`${word}-${i}`} type="button" onClick={() => setIndex(i)} aria-label={`Jump to ${word.replace(/[.,]/g, '')}`}
                        className={`shrink-0 h-7 px-2 rounded-md text-[11.5px] transition-colors ${i === index ? 'bg-accent text-[#0b0b0c]' : i < index ? 'bg-white/[0.07] text-white/60 hover:bg-white/[0.12]' : 'bg-white/[0.04] text-white/40 hover:bg-white/[0.1] hover:text-white/80'}`}>{word.replace(/[.,]/g, '')}</button>
                    );
                  })}
                </div>
              </div>
              <aside className="border-t lg:border-t-0 lg:border-l border-white/[0.07] p-4 text-[13px]">
                <div className="rounded-xl bg-white/[0.05] p-3 text-white/80 leading-relaxed">Read chapter {chapter + 1} at {wpm} and keep my place if I stop.</div>
                <div className="mt-4 flex items-center gap-2 text-white/55">
                  <Sparkle size={14} className={done ? 'text-accent' : 'animate-spin [animation-duration:2.4s] text-white/60'} />
                  {done ? 'Ready in 3.9 s' : `Working ${Math.min(logCount * 0.65, 3.9).toFixed(1)} s`}
                </div>
                <ul className="mt-3 ml-1.5 pl-3 border-l border-white/10 space-y-2">
                  {DEMO_LOG.map((line, i) => (
                    <li key={line} className={`flex items-start gap-2 transition-all duration-500 ${i < logCount ? 'opacity-100 translate-y-0 text-white/75' : 'opacity-0 translate-y-1 text-white/40'}`}>
                      <Check size={14} className="mt-0.5 shrink-0 text-[#3ccf7f]" /> {line === 'Set your pace' ? `Set your pace to ${wpm} words a minute` : line}
                    </li>
                  ))}
                </ul>
                {done && <p key={`${chapter}-${wpm}`} className="animate-rise mt-4 text-white/85 leading-relaxed">Chapter {chapter + 1} is playing. {current.words.toLocaleString('en-US')} words at {wpm} is about {minutes} minutes.</p>}
              </aside>
            </div>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------- 4. Battle: steps light up as you scroll ---------- */

const BATTLE_STEPS = [
  { title: 'Send a link', text: 'Your friend opens it. No account needed.' },
  { title: 'Five rounds, faster each time', text: 'Words flash from 300 to 800 a minute. Type or say each sentence back.', chips: [['Type', Keyboard], ['Say', Mic]] },
  { title: 'The best reader wins', text: 'Accuracy first, then speed. Rematch with one tap.' }
];

// A tiny playable round: a sentence flashes one word at a time, then you pick what you saw.
const ROUNDS = [
  { text: 'The fox slept under the bridge.', decoys: ['The fox jumped over the bridge.', 'The dog slept under the bridge.'] },
  { text: 'Rain kept the market quiet today.', decoys: ['Rain kept the market busy today.', 'Snow kept the market quiet today.'] },
  { text: 'She read the last page twice.', decoys: ['She read the first page twice.', 'She tore the last page twice.'] },
  { text: 'Every robot here loves a good book.', decoys: ['Every robot here loves a long book.', 'Every reader here loves a good book.'] },
  { text: 'Slow pages hide the fastest stories.', decoys: ['Slow pages hide the longest stories.', 'Short pages hide the fastest stories.'] }
];
const shuffle = (list, seed) => list.map((item, i) => [item, Math.sin(seed * 9.13 + i * 3.7)]).sort((a, b) => a[1] - b[1]).map(([item]) => item);

function MiniRound({ onChallenge }) {
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState('idle');
  const [word, setWord] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const wpm = 300 + round * 125;
  const item = ROUNDS[round % ROUNDS.length];
  const words = item.text.split(' ');
  const options = useMemo(() => shuffle([item.text, ...item.decoys], round + 1), [item, round]);

  useEffect(() => {
    if (phase !== 'flash') return undefined;
    if (word >= words.length) { setPhase('pick'); return undefined; }
    const timer = setTimeout(() => setWord((value) => value + 1), 60000 / wpm);
    return () => clearTimeout(timer);
  }, [phase, word, words.length, wpm]);

  const start = () => { setWord(0); setPicked(null); setPhase('flash'); };
  const choose = (option) => { setPicked(option); if (option === item.text) setScore((value) => value + 1); setPhase('result'); };
  const next = () => { if (round >= 4) { setPhase('done'); return; } setRound((value) => value + 1); setWord(0); setPicked(null); setPhase('flash'); };
  const reset = () => { setRound(0); setScore(0); setPicked(null); setPhase('idle'); };
  const right = picked === item.text;

  return (
    <div className="rounded-[22px] bg-surface p-4 sm:p-5">
      <div className="flex items-center justify-between text-[13px] text-white/60">
        <span className="inline-flex items-center gap-2 font-medium text-white"><Lightning size={14} className="text-accent" fill /> Try a round</span>
        <span className="tabular">{phase === 'done' ? 'Finished' : `Round ${round + 1} of 5 · ${wpm} WPM`}</span>
      </div>
      <div className="mt-3 min-h-[148px] rounded-2xl bg-canvas flex flex-col items-center justify-center p-4 text-center">
        {phase === 'idle' && (
          <>
            <p className="text-[14px] text-white/60 max-w-xs">A sentence flashes one word at a time. Then pick the one you saw. Each round gets faster.</p>
            <button type="button" onClick={start} className="mt-4 btn btn-accent"><Play size={16} fill /> Flash a sentence</button>
          </>
        )}
        {phase === 'flash' && <p className="w-full text-[2rem] sm:text-[2.4rem] leading-none font-serif tracking-tight text-white"><OrpWord word={words[Math.min(word, words.length - 1)]} /></p>}
        {phase === 'pick' && (
          <div className="w-full grid gap-2">
            <p className="text-[13px] text-white/55 mb-1">Which one did you see?</p>
            {options.map((option) => (
              <button key={option} type="button" onClick={() => choose(option)} className="w-full min-h-11 px-3 py-2 rounded-xl text-left text-[14px] text-white/85 bg-white/[0.05] hover:bg-white/[0.1] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] transition-colors">{option}</button>
            ))}
          </div>
        )}
        {phase === 'result' && (
          <div className="animate-scale-in">
            <span className={`inline-flex w-10 h-10 rounded-full items-center justify-center ${right ? 'bg-[#3ccf7f] text-[#0b0b0c]' : 'bg-[#f06a6a] text-[#0b0b0c]'}`}>{right ? <Check size={20} /> : <X size={18} />}</span>
            <p className="mt-2 text-[15px] text-white">{right ? `Got it at ${wpm} words a minute.` : 'Close. It was:'}</p>
            {!right && <p className="mt-1 text-[14px] text-white/65">{item.text}</p>}
            <button type="button" onClick={next} className="mt-3 btn btn-sm btn-accent">{round >= 4 ? 'See my score' : 'Next round, faster'} <ArrowRight size={14} className="btn-arrow" /></button>
          </div>
        )}
        {phase === 'done' && (
          <div className="animate-scale-in">
            <div className="text-[2.4rem] font-semibold tracking-[-0.03em] text-white tabular">{score}/5</div>
            <p className="text-[14px] text-white/60">{score >= 4 ? `You kept up at ${300 + 4 * 125} words a minute.` : 'Faster than it looks, right?'}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={onChallenge} className="btn btn-sm btn-accent"><Swords size={14} /> Race a friend</button>
              <button type="button" onClick={reset} className="btn btn-sm !bg-white/[0.06] !text-white"><ArrowCounterClockwise size={14} /> Play again</button>
            </div>
          </div>
        )}
      </div>
      <div className="mt-3 flex gap-1" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i < round || phase === 'done' ? 'bg-accent' : i === round && phase !== 'idle' ? 'bg-white/50' : 'bg-white/10'}`} />)}
      </div>
    </div>
  );
}

export function BattleStepper({ onTest, onChallenge }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const [score, setScore] = useState(0);
  useScrollProgress(ref, (p, rect) => {
    const vh = window.innerHeight;
    const local = clamp01((vh * 0.6 - rect.top) / rect.height);
    const step = local < 0.3 ? 0 : local < 0.62 ? 1 : 2;
    setActive((value) => (value === step ? value : step));
    const pct = Math.round(local * 100);
    setScore((value) => (value === pct ? value : pct));
  });
  const scene = active === 2 ? 'win' : active === 1 ? 'arena' : 'waiting';
  return (
    <section id="battle-teaser" className="scroll-mt-24 mx-auto max-w-7xl px-3 sm:px-6 py-6">
      <div ref={ref} className="showpiece theme-dark grid lg:grid-cols-[1fr_1.05fr] gap-10 p-6 sm:p-12">
        <div>
          <Eyebrow dark icon={<Swords size={16} className="text-accent" />}>Reading battle</Eyebrow>
          <h2 className="mt-6 display-2 text-[2.4rem] sm:text-[3.3rem] text-white">
            <span className="block">Same sentence.</span>
            <span className="block text-white/45">Faster every round.</span>
            <span className="block text-amber-gradient">One winner.</span>
          </h2>
          <ol className="mt-8 relative">
            <span className="absolute left-[15px] top-4 bottom-4 w-px bg-white/10" aria-hidden="true" />
            <span className="absolute left-[15px] top-4 w-px bg-accent transition-[height] duration-500" style={{ height: `${Math.min(100, (active / 2) * 100) * 0.82}%` }} aria-hidden="true" />
            {BATTLE_STEPS.map((step, index) => (
              <li key={step.title} className="relative pl-12 pb-6 last:pb-0">
                <span className={`absolute left-0 top-0 w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-semibold transition-all duration-500 ${index <= active ? 'bg-white text-[#0b0b0c] shadow-[0_0_0_5px_rgb(255_255_255/0.08)]' : 'bg-raised text-white/40'}`}>{index + 1}</span>
                <div className={`transition-opacity duration-500 ${index <= active ? 'opacity-100' : 'opacity-40'}`}>
                  <div className="text-[17px] font-semibold text-white">{step.title}</div>
                  <p className="mt-1 text-[14px] text-white/55">{step.text}</p>
                  {step.chips && (
                    <div className="mt-3 flex gap-2">{step.chips.map(([label, Icon]) => <span key={label} className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[12px] text-white/80 bg-white/[0.06]"><Icon size={13} /> {label}</span>)}</div>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-9 flex flex-col sm:flex-row gap-3">
            <button type="button" onClick={onTest} className="btn btn-lg !bg-white !text-[#0b0b0c] hover:!bg-white/90">Test my speed <ArrowRight size={18} className="btn-arrow" /></button>
            <button type="button" onClick={onChallenge} className="btn btn-lg !bg-white/[0.06] !text-white !shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)] hover:!bg-white/10"><Swords size={18} /> Challenge a friend</button>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div className="rounded-[22px] bg-surface p-4 sm:p-5">
            <div className="flex items-center justify-between text-[13px] text-white/60"><span className="font-medium text-white">You vs. a friend</span><span>Round {Math.max(1, Math.min(5, Math.ceil(score / 20)))} of 5</span></div>
            <BattleCrew scene={scene} className="mt-3 h-[150px] sm:h-[190px]" />
          </div>
          <MiniRound onChallenge={onChallenge} />
        </div>
      </div>
    </section>
  );
}

/* ---------- 5. Compare ---------- */

const YES = 'yes'; const PART = 'part'; const NO = 'no';
const COMPARE_COLS = [
  { name: 'Readimentary', note: `Free, or ${PLANS.lifetime.price} once` },
  { name: 'PDF reader', note: 'The usual way' },
  { name: 'Speed-reading course', note: 'Lessons and drills' },
  { name: 'Text-to-speech app', note: 'Listen instead' }
];
const COMPARE_ROWS = [
  { label: 'Reads your own PDFs', icon: FilePdf, cells: [[YES, 'Any PDF with real text'], [YES, 'Yes'], [NO, 'Its own exercises'], [YES, 'Yes, out loud']] },
  { label: 'Your eyes stay still', icon: Eye, cells: [[YES, 'One spot, one focus letter'], [NO, 'You scan every line'], [PART, 'Drills to train it'], [PART, 'You listen instead']] },
  { label: 'Pace you set, word by word', icon: Gauge, cells: [[YES, '100 to 900 a minute'], [NO, 'No'], [PART, 'In lessons'], [PART, 'Playback speed']] },
  { label: 'Tracks how much you read', icon: ChartLineUp, cells: [[YES, 'Minutes, words, speed'], [NO, 'No'], [PART, 'Test scores'], [PART, 'Depends on the app']] },
  { label: 'A game to play with friends', icon: Swords, cells: [[YES, 'Reading battle'], [NO, 'No'], [NO, 'No'], [NO, 'No']] }
];
const Mark = ({ value }) => (
  <span className={`shrink-0 w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${value === YES ? 'bg-[#16a34a] text-white' : value === PART ? 'bg-raised text-muted shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'bg-negative/15 text-negative'}`} aria-label={value === YES ? 'Yes' : value === PART ? 'Partly' : 'No'}>
    {value === YES ? <Check size={12} /> : value === PART ? '~' : <X size={11} />}
  </span>
);

export function Compare({ onPricing }) {
  const [rival, setRival] = useState(1);
  const highlight = (i) => (i === 0 || i === rival);
  return (
    <section id="compare" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
      <Heading eyebrow="Compare" icon={<Crown size={16} className="text-accent-strong" />} title={<>Why not just open the PDF<br className="hidden sm:block" /> and read faster?</>} side="Because your eyes spend most of their time moving, not reading. Readimentary keeps them still and lets the words come to you." />
      <Reveal delay={100} className="mt-8 flex flex-wrap items-center gap-2">
        <span className="text-[14px] text-muted mr-1">Compare with</span>
        {COMPARE_COLS.slice(1).map((col, offset) => {
          const i = offset + 1;
          return (
            <button key={col.name} type="button" onClick={() => setRival(i)} aria-pressed={rival === i}
              className={`h-9 px-3.5 rounded-full text-[14px] transition-all duration-300 ${rival === i ? 'bg-ink text-canvas shadow-[0_6px_16px_-8px_rgb(0_0_0/0.5)]' : 'bg-surface text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)]'}`}>{col.name}</button>
          );
        })}
      </Reveal>
      <Reveal delay={150} className="mt-4 tray">
        <div className="hidden md:grid grid-cols-[1.25fr_repeat(4,minmax(0,1fr))]">
          <div />
          {COMPARE_COLS.map((col, i) => (
            <button key={col.name} type="button" onClick={() => i > 0 && setRival(i)} disabled={i === 0}
              className={`p-4 text-left transition-all duration-300 ${i === 0 ? 'rounded-t-[20px] bg-surface shadow-[0_0_0_1px_var(--color-line)] cursor-default' : 'rounded-t-[20px] hover:bg-surface/60'} ${highlight(i) ? 'opacity-100' : 'opacity-45 hover:opacity-80'} ${i === rival ? 'bg-surface/60' : ''}`}>
              {i === 0 && <span className="chip chip-dark mb-2 !h-6 !text-[11px]">Best for books</span>}
              <div className="text-[15px] font-semibold text-ink">{col.name}</div>
              <div className="text-[12.5px] text-muted">{col.note}</div>
            </button>
          ))}
          {COMPARE_ROWS.map((row, r) => (
            <React.Fragment key={row.label}>
              <div className="p-4 flex items-center gap-2.5 text-[14px] font-medium text-ink border-t border-line"><row.icon size={18} className="text-muted" /> {row.label}</div>
              {row.cells.map(([value, text], i) => (
                <div key={i} className={`p-4 flex items-start gap-2 text-[13.5px] border-t border-line transition-opacity duration-300 ${i === 0 ? `bg-surface shadow-[0_0_0_1px_var(--color-line)] text-ink ${r === COMPARE_ROWS.length - 1 ? 'rounded-b-[20px]' : ''}` : `text-muted ${i === rival ? 'bg-surface/60' : ''} ${i === rival && r === COMPARE_ROWS.length - 1 ? 'rounded-b-[20px]' : ''}`} ${highlight(i) ? 'opacity-100' : 'opacity-40'}`}>
                  <Mark value={value} /> <span>{text}</span>
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
        <div className="md:hidden grid gap-2">
          {COMPARE_ROWS.map((row) => (
            <div key={row.label} className="rounded-[20px] bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)]">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-ink"><row.icon size={18} className="text-muted" /> {row.label}</div>
              <ul className="mt-3 space-y-2">
                {[0, rival].map((i) => (
                  <li key={i} className="flex items-start gap-2 text-[13.5px]"><Mark value={row.cells[i][0]} /><span className={i === 0 ? 'text-ink font-medium' : 'text-muted'}>{COMPARE_COLS[i].name}: {row.cells[i][1]}</span></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-[20px] bg-surface p-4 shadow-[0_0_0_1px_var(--color-line)]">
          <p className="text-[14px] text-muted">Start free on one book. Pro is {PLANS.yearly.price} a year, or {PLANS.lifetime.price} once.</p>
          <button type="button" onClick={onPricing} className="btn btn-primary">See pricing <ArrowRight size={16} className="btn-arrow" /></button>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- 6. Pricing: lifetime is the hero ---------- */

// How Lifetime compares with Yearly over the years you expect to read. Prices come from the plan list.
const priceNumber = (price) => Number(String(price).replace(/[^0-9.]/g, '')) || 0;
function LifetimeMath() {
  const [years, setYears] = useState(3);
  const yearly = priceNumber(PLANS.yearly.price);
  const lifetime = priceNumber(PLANS.lifetime.price);
  const yearlyTotal = yearly * years;
  const saved = yearlyTotal - lifetime;
  const fill = `${((years - 1) / 4) * 100}%`;
  return (
    <div className="mt-6 rounded-2xl bg-white/[0.05] p-4 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor="lifetime-years" className="text-[13.5px] text-white/70">If you read with it for</label>
        <span className="text-[15px] font-semibold text-white tabular">{years} {years === 1 ? 'year' : 'years'}</span>
      </div>
      <input id="lifetime-years" type="range" min="1" max="5" step="1" value={years} onChange={(event) => setYears(Number(event.target.value))} className="range mt-2" style={{ '--fill': fill }} />
      <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
        <div className="rounded-xl bg-white/[0.04] p-3"><div className="text-white/50">Yearly</div><div className="mt-0.5 text-[18px] font-semibold text-white tabular">${yearlyTotal}</div></div>
        <div className="rounded-xl bg-accent/15 p-3 shadow-[inset_0_0_0_1px_rgb(245_158_11/0.35)]"><div className="text-accent">Lifetime</div><div className="mt-0.5 text-[18px] font-semibold text-white tabular">${lifetime}</div></div>
      </div>
      <p className="mt-3 text-[13px] text-white/60">{saved > 0 ? <>Lifetime saves you <span className="font-semibold text-accent tabular">${saved}</span>, and every year after that is free.</> : saved === 0 ? 'Lifetime pays for itself here, then every year after is free.' : <>Yearly costs <span className="tabular">${-saved}</span> less over {years === 1 ? 'one year' : `${years} years`}. From year three, Lifetime is cheaper.</>}</p>
    </div>
  );
}

export function PricingSection({ user, onChoose, onTerms }) {
  const lifetimeMember = isPro(user) && user?.plan !== 'yearly';
  const pro = isPro(user);
  const small = [
    { ...PLANS.free, key: 'free', cta: user ? 'Open your library' : 'Start reading free', note: 'No card needed.' },
    { ...PLANS.yearly, key: 'yearly', cta: pro ? 'Pro is active' : `Start ${TRIAL_DAYS}-day free trial`, note: `Then ${PLANS.yearly.price} a year. Cancel anytime.`, disabled: pro }
  ];
  return (
    <section id="pricing" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
      <Heading center eyebrow="Pricing" icon={<Crown size={16} className="text-accent-strong" fill />} title={<>Start free. <span className="text-dim">Lifetime is the deal.</span></>} text={`Try it on a real book first. Pro Yearly starts with a ${TRIAL_DAYS}-day free trial, or pay once and keep Pro for good.`} />
      <div className="mt-10 grid lg:grid-cols-[1fr_1.2fr] gap-3 items-stretch">
        <div className="grid gap-3">
          {small.map((plan, index) => (
            <Reveal key={plan.key} delay={index * 100} className="card card-lift p-6 sm:p-7 flex flex-col">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[16px] font-semibold text-ink">{plan.name}</h3>
                {plan.badge && <span className="chip chip-accent">{plan.badge}</span>}
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-[2.6rem] leading-none font-semibold tracking-[-0.04em] text-ink tabular">{plan.price}</span>
                <span className="text-[14px] text-muted">{plan.cadence}</span>
              </div>
              <ul className="mt-5 grid sm:grid-cols-2 gap-x-4 gap-y-2.5 flex-1">
                {plan.features.map((feature) => <li key={feature} className="flex items-start gap-2 text-[14px] text-ink-2"><Check size={16} className="mt-0.5 shrink-0 text-positive" />{feature}</li>)}
              </ul>
              <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
                <button type="button" onClick={() => onChoose(plan.key)} disabled={Boolean(plan.disabled)} className="btn btn-secondary">{plan.cta}</button>
                <span className="text-[13px] text-faint">{plan.note}</span>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={180} className="showpiece theme-dark relative flex flex-col">
          <div className="relative h-40 sm:h-44 bg-[radial-gradient(ellipse_at_50%_120%,rgb(245_158_11/0.35),transparent_65%)] flex items-end justify-center gap-4 overflow-hidden">
            {['teal', 'amber', 'pink'].map((kind, i) => <Robot key={kind} kind={kind} className={`w-auto ${i === 1 ? 'h-[92%]' : 'h-[74%]'} translate-y-4`} />)}
          </div>
          <div className="relative p-6 sm:p-9 flex-1 flex flex-col">
            <span className="chip chip-dark !bg-white/10 self-start"><span className="badge-dot" /> Best deal</span>
            <h3 className="mt-4 text-[20px] font-semibold text-white">{PLANS.lifetime.name}</h3>
            <p className="text-[14px] text-white/55">{PLANS.lifetime.description}</p>
            <div className="mt-5 flex items-start gap-1">
              <span className="mt-2 text-[22px] text-white/70">$</span>
              <span className="text-[5rem] leading-[0.9] font-semibold tracking-[-0.05em] text-white tabular">{PLANS.lifetime.price.replace('$', '')}</span>
              <span className="self-end mb-2 text-[15px] text-white/55">/once</span>
            </div>
            <ul className="mt-6 grid sm:grid-cols-2 gap-x-4 gap-y-2.5 flex-1">
              {[...PLANS.lifetime.features, ...PLANS.yearly.features.slice(1, 3)].map((feature) => <li key={feature} className="flex items-start gap-2 text-[14px] text-white/80"><Check size={16} className="mt-0.5 shrink-0 text-accent" />{feature}</li>)}
            </ul>
            <LifetimeMath />
            <button type="button" onClick={() => onChoose('lifetime')} disabled={lifetimeMember} className="mt-6 btn btn-lg btn-accent w-full">{lifetimeMember ? 'Pro is active' : `Get Lifetime for ${PLANS.lifetime.price}`} {!lifetimeMember && <ArrowRight size={18} className="btn-arrow" />}</button>
            <p className="mt-3 text-center text-[13px] text-white/45">One payment. Every update, for good.</p>
          </div>
        </Reveal>
      </div>
      <p className="mt-6 mx-auto max-w-2xl text-center text-[13px] leading-relaxed text-muted">{LIMITS_SUMMARY} <button type="button" onClick={onTerms} className="underline underline-offset-4 hover:text-ink">See all limits</button></p>
      <p className="mt-2 text-center text-[13px] text-faint">Taxes are calculated at checkout.</p>
    </section>
  );
}

/* ---------- 7. Lifetime offer window ---------- */

export function LifetimeOffer({ open, onClaim, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[190] flex items-center justify-center p-4" data-lenis-prevent>
      <div className="absolute inset-0 bg-black/25 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="offer-title" className="animate-scale-in relative w-full max-w-[440px] rounded-[26px] bg-surface overflow-hidden floating">
        <button type="button" onClick={onClose} className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full flex items-center justify-center bg-surface/80 text-ink-2 hover:bg-surface shadow-[0_0_0_1px_var(--color-line)]" aria-label="Close"><X size={18} /></button>
        <div className="h-28 bg-accent/10 flex items-end justify-center gap-3 overflow-hidden">
          {['teal', 'amber', 'pink'].map((kind, i) => <Robot key={kind} kind={kind} className={`w-auto ${i === 1 ? 'h-[96%]' : 'h-[80%]'} translate-y-3 animate-pop`} style={{ animationDelay: `${120 + i * 90}ms` }} />)}
        </div>
        <div className="p-6 sm:p-7 text-center">
          <span className="chip chip-dark"><span className="badge-dot" /> Lifetime deal</span>
          <h2 id="offer-title" className="mt-4 text-[24px] font-semibold tracking-[-0.03em] text-ink">Readimentary Pro Lifetime</h2>
          <div className="mt-2 text-[3rem] leading-none font-semibold tracking-[-0.05em] text-ink tabular">{PLANS.lifetime.price}</div>
          <p className="mt-1 text-[14px] text-muted">one payment, yours for good</p>
          <p className="mt-5 rounded-xl bg-accent/10 px-4 py-2.5 text-[13.5px] text-accent-strong">Up to 1,000 books on 5 devices, every future feature. No renewals.</p>
          <button type="button" onClick={onClaim} className="mt-5 btn btn-primary btn-lg w-full">Get Lifetime for {PLANS.lifetime.price}</button>
          <button type="button" onClick={onClose} className="mt-2 h-10 w-full text-[14px] text-muted hover:text-ink">Maybe later</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- 8. Closing call to action ---------- */

export function ClosingCta({ user, onStart, onTest }) {
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-16">
      <Reveal className="text-center">
        <div className="flex justify-center gap-2 mb-6">{['teal', 'amber', 'pink'].map((kind) => (
          <button key={kind} type="button" aria-label={`Wave at the ${kind} robot`} onClick={(event) => { const el = event.currentTarget; el.classList.remove('robot-hop'); void el.offsetWidth; el.classList.add('robot-hop'); }}
            className="w-12 h-12 rounded-2xl bg-solid flex items-center justify-center rotate-[-6deg] odd:rotate-[6deg] shadow-[0_10px_24px_-10px_rgb(0_0_0/0.5)] transition-transform hover:scale-110"><RobotHead kind={kind} className="w-8 h-6" /></button>
        ))}</div>
        <h2 className="display text-[2.6rem] sm:text-[4.2rem] mx-auto max-w-4xl">Read your next book<br /><span className="text-dim">one word at a time.</span></h2>
        <p className="mt-5 lead text-[16px] sm:text-[18px]">Free to start. Your PDFs stay on your device.</p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button type="button" onClick={onStart} className="btn btn-primary btn-lg w-full sm:w-auto">{user ? 'Open your library' : 'Start reading free'} <ArrowRight size={18} className="btn-arrow" /></button>
          <button type="button" onClick={onTest} className="btn btn-secondary btn-lg w-full sm:w-auto"><Gauge size={18} /> Test my reading speed</button>
        </div>
      </Reveal>
    </section>
  );
}


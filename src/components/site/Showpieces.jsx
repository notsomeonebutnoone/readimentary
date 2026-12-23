import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Robot, RobotHead } from '../Robots';
import BattleCrew from '../BattleCrew';
import { OrpWord } from '../LandingStory';
import {
  AndroidLogo, AppleLogo, ArrowRight, BookOpenText, ChartLineUp, Check, ChromeLogo, Compass, Crown, DeviceMobile, Eye,
  FilePdf, Gauge, Keyboard, Lightning, Mic, Pause, Play, Sparkle, StarFour, Swords, Timer, Upload, WindowsLogo, X
} from '../icons';
import { PLANS, TRIAL_DAYS, LIMITS_SUMMARY, isPro } from '../../lib/plans';
import { Reveal, useCountUp, useInView, useScrollProgress, clamp01, prefersReducedMotion } from './motion';

/* ---------- shared headers ---------- */

export function Eyebrow({ icon, children, dark = false }) {
  return (
    <span className="eyebrow-row">
      <span className={`eyebrow-tile ${dark ? '!bg-[#18181a] !shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]' : ''}`}>{icon}</span>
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
  { kind: 'amber', title: 'Import', text: 'Finds every chapter', icon: Upload },
  { kind: 'teal', title: 'Focus', text: 'One spot, one letter', icon: Eye },
  { kind: 'pink', title: 'Pace', text: 'Up to 900 a minute', icon: Gauge },
  { kind: 'amber', title: 'Track', text: 'Minutes and speed', icon: ChartLineUp }
];

export function LayersPanel() {
  const [ref, inView] = useInView({ threshold: 0.25 });
  const reduced = useMemo(() => prefersReducedMotion(), []);
  return (
    <section id="features" className="relative z-10 -mt-[22vh] scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-10">
      <div ref={ref} className="showpiece theme-dark">
        <div className="flex items-center justify-between gap-3 p-4 sm:p-5">
          <span className="inline-flex items-center gap-3 text-[14px] text-white">
            <span className="w-9 h-9 rounded-lg bg-[#18181a] flex items-center justify-center"><RobotHead kind="pink" className="w-6 h-5" /></span>
            What happens to every PDF.
          </span>
          <span className="inline-flex items-center gap-2 h-8 px-3 rounded-full text-[13px] text-white/80 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]"><span className="w-1.5 h-1.5 rounded-full bg-accent" /> 4 steps</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 px-2 sm:px-3">
          {LAYERS.map((layer, index) => {
            const Icon = layer.icon;
            return (
              <figure key={layer.title} className={`relative rounded-[22px] bg-[#131315] overflow-hidden ${inView ? 'animate-pop' : 'opacity-0'}`} style={{ animationDelay: `${index * 120}ms` }}>
                <div className="relative h-48 sm:h-60 flex items-end justify-center bg-[radial-gradient(circle_at_50%_85%,rgb(255_255_255/0.07),transparent_60%)]">
                  {/* The first three robots arrive here from the sentence above; until then this spot is empty. */}
                  <span data-robot-target={index < 3 ? layer.kind : undefined} className="block h-[88%] aspect-[200/340]">
                    {(reduced || index >= 3) && <Robot kind={layer.kind} className="w-full h-full" />}
                  </span>
                  <span className="absolute top-3 left-3 w-8 h-8 rounded-lg bg-white/[0.06] flex items-center justify-center text-white/80"><Icon size={16} /></span>
                </div>
                <figcaption className="p-4 sm:p-5 border-t border-white/[0.06]">
                  <div className="text-[16px] font-semibold text-white tracking-[-0.01em]">{layer.title}</div>
                  <div className="mt-0.5 text-[13.5px] text-white/55">{layer.text}</div>
                </figcaption>
              </figure>
            );
          })}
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
        <ul className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
          {items.map(([Icon, label]) => (
            <li key={label} className="inline-flex items-center gap-2 text-[16px] sm:text-[17px] text-ink-2"><Icon size={20} className="text-ink" /> {label}</li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

/* ---------- 3. See it read: app window demo on a black band ---------- */

const DEMO_TEXT = 'Attention is a muscle. The less your eyes travel, the more your mind can do. Readimentary keeps every word in one place, so the only thing that moves is the story.';
const DEMO_LOG = [
  'Opened field-notes.pdf on this device',
  'Found 12 chapters and 61,240 words',
  'Chapter 1 ready while the rest loads',
  'Lined every word up on its focus letter',
  'Set your pace to 450 words a minute',
  'Saved your place and today\u2019s minutes'
];

export function DemoWindow() {
  const words = useMemo(() => DEMO_TEXT.split(' '), []);
  const [ref, inView] = useInView({ threshold: 0.3 });
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [logCount, setLogCount] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const wpm = 450;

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
  }, [playing, words.length]);

  const progress = Math.round(((index + 1) / words.length) * 100);
  const done = logCount >= DEMO_LOG.length;
  const time = (value) => `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;

  return (
    <section id="demo" className="scroll-mt-16 theme-dark bg-[#0b0b0c] py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Heading center dark eyebrow="See it read" icon={<RobotHead kind="amber" className="w-6 h-5" />} title={<>Drop a PDF. Watch the words<br className="hidden sm:block" /> come to you.</>} text="A book becomes a focused session: chapters found, every word lined up, your pace set and your place saved." />
        <Reveal delay={150} className="mt-10">
          <figure ref={ref} className="rounded-[20px] border border-white/10 bg-[#111113] overflow-hidden shadow-[0_40px_120px_-30px_rgb(245_158_11/0.18)]">
            <div className="h-11 px-3 flex items-center gap-2 border-b border-white/[0.07] text-[12.5px] text-white/60">
              <span className="w-6 h-6 rounded-md flex items-center justify-center bg-white/[0.06]"><span className="w-2 h-2 bg-accent" /></span>
              <span className="hidden sm:inline px-2 h-7 rounded-md inline-flex items-center bg-white/[0.05]">Library</span>
              <span className="px-2 h-7 rounded-md inline-flex items-center gap-1.5 bg-white/[0.09] text-white/85"><FilePdf size={14} /> field-notes.pdf</span>
              <span className="ml-auto px-2 h-7 rounded-md inline-flex items-center gap-1.5 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1)]"><Lightning size={13} className="text-accent" fill /> {wpm} WPM</span>
              <span className="hidden sm:inline-flex px-2.5 h-7 rounded-md items-center bg-white text-[#0b0b0c] font-medium">Pro</span>
            </div>
            <div className="grid lg:grid-cols-[220px_minmax(0,1fr)_300px]">
              <aside className="hidden lg:block border-r border-white/[0.07] p-3">
                <div className="px-2 pb-2 text-[13px] font-medium text-white/85">Chapters</div>
                {['Introduction', 'The shape of attention', 'Reading at speed', 'Memory and recall', 'Practice', 'Notes'].map((chapter, i) => (
                  <div key={chapter} className={`h-9 px-2 rounded-lg flex items-center gap-2 text-[13px] ${i === 1 ? 'bg-white/[0.07] text-white' : 'text-white/50'}`}>
                    <span className="w-4 text-white/30 tabular">{i + 1}</span><span className="truncate">{chapter}</span>
                    {i < 3 && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#3ccf7f]" />}
                  </div>
                ))}
              </aside>
              <div className="relative">
                <div className="relative h-56 sm:h-72 flex items-center justify-center">
                  <span className="absolute top-8 left-1/2 h-5 w-px bg-white/15" aria-hidden="true" />
                  <span className="absolute bottom-8 left-1/2 h-5 w-px bg-white/15" aria-hidden="true" />
                  <p className="w-full px-4 text-[2.4rem] sm:text-[3.6rem] leading-none font-serif tracking-tight text-white"><OrpWord word={words[index]} /></p>
                </div>
                <div className="px-4 pb-4 flex items-center gap-3">
                  <button type="button" onClick={() => setPlaying((value) => !value)} className="w-9 h-9 rounded-full bg-accent text-[#0b0b0c] flex items-center justify-center" aria-label={playing ? 'Pause demo' : 'Play demo'}>
                    {playing ? <Pause size={16} fill /> : <Play size={16} fill />}
                  </button>
                  <span className="text-[12px] text-white/50 tabular w-24">{time(seconds)} read</span>
                  <div className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-white/70 transition-[width] duration-150" style={{ width: `${progress}%` }} /></div>
                  <span className="text-[12px] text-white/50 tabular w-9 text-right">{progress}%</span>
                </div>
                <div className="border-t border-white/[0.07] px-4 py-3 flex gap-1 overflow-hidden" aria-hidden="true">
                  {words.slice(0, 18).map((word, i) => (
                    <span key={`${word}-${i}`} className={`shrink-0 h-6 px-2 rounded-md text-[11px] leading-6 transition-colors ${i === index % 18 ? 'bg-accent text-[#0b0b0c]' : 'bg-white/[0.05] text-white/40'}`}>{word.replace(/[.,]/g, '')}</span>
                  ))}
                </div>
              </div>
              <aside className="border-t lg:border-t-0 lg:border-l border-white/[0.07] p-4 text-[13px]">
                <div className="rounded-xl bg-white/[0.05] p-3 text-white/80 leading-relaxed">Read chapter 2 at 450 and keep my place if I stop.</div>
                <div className="mt-4 flex items-center gap-2 text-white/55">
                  <Sparkle size={14} className={done ? 'text-accent' : 'animate-spin [animation-duration:2.4s] text-white/60'} />
                  {done ? 'Ready in 3.9 s' : `Working ${Math.min(logCount * 0.65, 3.9).toFixed(1)} s`}
                </div>
                <ul className="mt-3 ml-1.5 pl-3 border-l border-white/10 space-y-2">
                  {DEMO_LOG.map((line, i) => (
                    <li key={line} className={`flex items-start gap-2 transition-all duration-500 ${i < logCount ? 'opacity-100 translate-y-0 text-white/75' : 'opacity-0 translate-y-1 text-white/40'}`}>
                      <Check size={14} className="mt-0.5 shrink-0 text-[#3ccf7f]" /> {line}
                    </li>
                  ))}
                </ul>
                {done && <p className="animate-rise mt-4 text-white/85 leading-relaxed">Chapter 2 is playing. 6,410 words at 450 is about 14 minutes.</p>}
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
                <span className={`absolute left-0 top-0 w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-semibold transition-all duration-500 ${index <= active ? 'bg-white text-[#0b0b0c] shadow-[0_0_0_5px_rgb(255_255_255/0.08)]' : 'bg-[#18181a] text-white/40'}`}>{index + 1}</span>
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
          <div className="rounded-[22px] bg-[#131315] p-4 sm:p-5">
            <div className="flex items-center justify-between text-[13px] text-white/60"><span className="font-medium text-white">You vs. a friend</span><span>Round {Math.max(1, Math.min(5, Math.ceil(score / 20)))} of 5</span></div>
            <BattleCrew scene={scene} className="mt-3 h-[150px] sm:h-[190px]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[['You', Math.round(score * 0.96), '#fbbf24'], ['Friend', Math.round(score * 0.81), '#2dd4bf']].map(([label, value, colour]) => (
              <div key={label} className="rounded-[22px] bg-[#131315] p-4 sm:p-5">
                <div className="text-[13px] text-white/55">{label}</div>
                <div className="mt-1 text-[2rem] font-semibold tracking-[-0.03em] text-white tabular">{value}%</div>
                <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full transition-[width] duration-300" style={{ width: `${value}%`, background: colour }} /></div>
                <div className="mt-2 text-[12px] text-white/40">accuracy</div>
              </div>
            ))}
          </div>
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
  <span className={`shrink-0 w-5 h-5 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${value === YES ? 'bg-[#16a34a] text-white' : value === PART ? 'bg-[#f4f4f5] text-[#6b6b73] shadow-[inset_0_0_0_1px_#d4d4d8]' : 'bg-[#fee2e2] text-[#dc2626]'}`} aria-label={value === YES ? 'Yes' : value === PART ? 'Partly' : 'No'}>
    {value === YES ? <Check size={12} /> : value === PART ? '~' : <X size={11} />}
  </span>
);

export function Compare({ onPricing }) {
  return (
    <section id="compare" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
      <Heading eyebrow="Compare" icon={<Crown size={16} className="text-accent-strong" />} title={<>Why not just open the PDF<br className="hidden sm:block" /> and read faster?</>} side="Because your eyes spend most of their time moving, not reading. Readimentary keeps them still and lets the words come to you." />
      <Reveal delay={150} className="mt-10 tray">
        <div className="hidden md:grid grid-cols-[1.25fr_repeat(4,minmax(0,1fr))]">
          <div />
          {COMPARE_COLS.map((col, i) => (
            <div key={col.name} className={`p-4 ${i === 0 ? 'rounded-t-[20px] bg-white shadow-[0_0_0_1px_var(--color-line)]' : ''}`}>
              {i === 0 && <span className="chip chip-dark mb-2 !h-6 !text-[11px]">Best for books</span>}
              <div className="text-[15px] font-semibold text-ink">{col.name}</div>
              <div className="text-[12.5px] text-muted">{col.note}</div>
            </div>
          ))}
          {COMPARE_ROWS.map((row, r) => (
            <React.Fragment key={row.label}>
              <div className="p-4 flex items-center gap-2.5 text-[14px] font-medium text-ink border-t border-black/[0.05]"><row.icon size={18} className="text-muted" /> {row.label}</div>
              {row.cells.map(([value, text], i) => (
                <div key={i} className={`p-4 flex items-start gap-2 text-[13.5px] border-t border-black/[0.05] ${i === 0 ? `bg-white shadow-[0_0_0_1px_var(--color-line)] text-ink ${r === COMPARE_ROWS.length - 1 ? 'rounded-b-[20px]' : ''}` : 'text-muted'}`}>
                  <Mark value={value} /> <span>{text}</span>
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
        <div className="md:hidden grid gap-2">
          {COMPARE_ROWS.map((row) => (
            <div key={row.label} className="rounded-[20px] bg-white p-4 shadow-[0_0_0_1px_var(--color-line)]">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-ink"><row.icon size={18} className="text-muted" /> {row.label}</div>
              <ul className="mt-3 space-y-2">
                {row.cells.map(([value, text], i) => (
                  <li key={i} className="flex items-start gap-2 text-[13.5px]"><Mark value={value} /><span className={i === 0 ? 'text-ink font-medium' : 'text-muted'}>{COMPARE_COLS[i].name}: {text}</span></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-2 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-[20px] bg-white p-4 shadow-[0_0_0_1px_var(--color-line)]">
          <p className="text-[14px] text-muted">Start free on one book. Pro is {PLANS.yearly.price} a year, or {PLANS.lifetime.price} once.</p>
          <button type="button" onClick={onPricing} className="btn btn-primary">See pricing <ArrowRight size={16} className="btn-arrow" /></button>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- 6. Pricing: lifetime is the hero ---------- */

export function PricingSection({ user, onChoose, onTerms }) {
  const lifetimeMember = isPro(user) && user?.plan !== 'yearly';
  const pro = isPro(user);
  const small = [
    { ...PLANS.free, key: 'free', cta: user ? 'Open your library' : 'Start reading free', note: 'No card needed.' },
    { ...PLANS.yearly, key: 'yearly', cta: pro ? 'Pro is active' : `Start ${TRIAL_DAYS}-day free trial`, note: `Then ${PLANS.yearly.price} a year. Cancel anytime.`, disabled: pro }
  ];
  return (
    <section id="pricing" className="scroll-mt-24 mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
      <Heading center eyebrow="Pricing" icon={<Crown size={16} className="text-accent-strong" fill />} title={<>Start free. <span className="text-[#8d8d93]">Lifetime is the deal.</span></>} text={`Try it on a real book first. Pro Yearly starts with a ${TRIAL_DAYS}-day free trial, or pay once and keep Pro for good.`} />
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
            <button type="button" onClick={() => onChoose('lifetime')} disabled={lifetimeMember} className="mt-8 btn btn-lg btn-accent w-full">{lifetimeMember ? 'Pro is active' : `Get Lifetime for ${PLANS.lifetime.price}`} {!lifetimeMember && <ArrowRight size={18} className="btn-arrow" />}</button>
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
      <div role="dialog" aria-modal="true" aria-labelledby="offer-title" className="animate-scale-in relative w-full max-w-[440px] rounded-[26px] bg-white overflow-hidden floating">
        <button type="button" onClick={onClose} className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full flex items-center justify-center bg-white/80 text-ink-2 hover:bg-white shadow-[0_0_0_1px_var(--color-line)]" aria-label="Close"><X size={18} /></button>
        <div className="h-28 bg-[#f6efe3] flex items-end justify-center gap-3 overflow-hidden">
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
        <div className="flex justify-center gap-2 mb-6">{['teal', 'amber', 'pink'].map((kind) => <span key={kind} className="w-12 h-12 rounded-2xl bg-[#0b0b0c] flex items-center justify-center rotate-[-6deg] odd:rotate-[6deg] shadow-[0_10px_24px_-10px_rgb(0_0_0/0.5)]"><RobotHead kind={kind} className="w-8 h-6" /></span>)}</div>
        <h2 className="display text-[2.6rem] sm:text-[4.2rem] mx-auto max-w-4xl">Read your next book<br /><span className="text-[#8d8d93]">one word at a time.</span></h2>
        <p className="mt-5 lead text-[16px] sm:text-[18px]">Free to start. Your PDFs stay on your device.</p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button type="button" onClick={onStart} className="btn btn-primary btn-lg w-full sm:w-auto">{user ? 'Open your library' : 'Start reading free'} <ArrowRight size={18} className="btn-arrow" /></button>
          <button type="button" onClick={onTest} className="btn btn-secondary btn-lg w-full sm:w-auto"><Gauge size={18} /> Test my reading speed</button>
        </div>
      </Reveal>
    </section>
  );
}


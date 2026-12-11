import React, { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';

// Lower landing page: one idea per block, a calm two-column rhythm,
// a small "window" demo on the right of each step. Same dark theme,
// amber / teal / pink palette.

export const tones = {
  amber: { text: 'text-amber-500', chip: 'border-amber-500/25 bg-amber-500/10 text-amber-300', dot: 'bg-amber-500' },
  teal: { text: 'text-teal-400', chip: 'border-teal-400/25 bg-teal-400/10 text-teal-200', dot: 'bg-teal-400' },
  pink: { text: 'text-pink-400', chip: 'border-pink-400/25 bg-pink-400/10 text-pink-200', dot: 'bg-pink-400' }
};

export const Highlight = ({ children, tone = 'amber' }) => (
  <span className={`story-highlight ${tones[tone].text}`}>{children}</span>
);

export const Kicker = ({ index, label, tone = 'amber', center = false }) => (
  <div className={`flex items-center gap-3 font-mono text-[12px] tracking-[0.18em] uppercase text-white/40 ${center ? 'justify-center' : ''}`}>
    {index && <span className={tones[tone].text}>{index}</span>}
    <span>{label}</span>
  </div>
);

// A small app-like window: three dots, a typed command, chips and a status line.
const DemoWindow = ({ command, chips = [], status, tone = 'amber', children }) => (
  <div className="rounded-2xl border border-white/10 bg-[#0a0a0a] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] overflow-hidden">
    <div className="px-4 sm:px-5 pt-4 pb-4 sm:pb-5 border-b border-white/[0.06]">
      <div className="flex items-center gap-1.5 mb-4" aria-hidden="true">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-teal-400/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-pink-400/80" />
      </div>
      <p className="font-mono text-sm sm:text-base text-white/85 flex items-center min-w-0">
        <span className="text-white/35 mr-2 shrink-0">&gt;</span>
        <span className="type-line overflow-hidden whitespace-nowrap" style={{ '--chars': command.length }}>{command}</span>
        <span className="type-caret ml-0.5 w-[2px] h-[1.1em] bg-white/70 shrink-0" aria-hidden="true" />
      </p>
      {chips.length > 0 && (
        <div className="after-type flex flex-wrap gap-2 mt-4">
          {chips.map((chip) => <span key={chip} className={`rounded-full border px-3 py-1 text-[12px] font-medium tabular ${tones[tone].chip}`}>{chip}</span>)}
        </div>
      )}
      {status && (
        <div className="after-type-late flex items-center gap-2 mt-4 font-mono text-[12px] text-white/40">
          <span className="w-3 h-3 shrink-0 border border-amber-500/60 flex items-center justify-center" aria-hidden="true"><span className="w-1 h-1 bg-amber-500" /></span>
          {status}
        </div>
      )}
    </div>
    <div className="after-type-late p-4 sm:p-6">{children}</div>
  </div>
);

const Step = ({ index, label, tone, title, text, checks, demo }) => (
  <article className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-6 lg:gap-12 items-start py-8 md:py-12 first:pt-2 border-t border-white/[0.06] first:border-t-0">
    <div className="lg:pt-2">
      <Kicker index={index} label={label} tone={tone} />
      <h3 className="mt-3 text-[1.75rem] sm:text-3xl md:text-4xl font-bold tracking-[-0.03em] leading-[1.1] text-white">{title}</h3>
      <p className="mt-3 text-[15px] md:text-base leading-relaxed text-white/55 max-w-md">{text}</p>
      <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] max-w-md overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-white/[0.06] font-mono text-[11px] tracking-[0.18em] uppercase text-white/35">What you get</div>
        <ul className="p-3 flex flex-wrap gap-2">
          {checks.map((item) => (
            <li key={item} className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 pl-3 pr-3.5 py-1.5 text-[13px] text-white/75">
              {item}<Check size={13} className={tones[tone].text} aria-hidden="true" />
            </li>
          ))}
        </ul>
      </div>
    </div>
    {demo}
  </article>
);

/* ---------- demos ---------- */

const chapters = [
  { title: 'Introduction', words: 2140 },
  { title: 'The shape of attention', words: 6410 },
  { title: 'Reading at speed', words: 5880 },
  { title: 'Memory and recall', words: 7215 },
  { title: 'Practice', words: 4930 }
];

const ImportDemo = () => (
  <DemoWindow command="import field-notes.pdf" chips={['214 pages', '61,840 words', '12 chapters']} status="Indexing on this device…" tone="amber">
    <div className="font-mono text-[13px] divide-y divide-white/[0.06]">
      {chapters.map((chapter, index) => (
        <div key={chapter.title} className="story-row grid grid-cols-[1.5rem_minmax(0,1fr)_auto_auto] sm:grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-center gap-2.5 sm:gap-3 py-3" style={{ '--row': index }}>
          <span className="text-white/25 tabular">{String(index + 1).padStart(2, '0')}</span>
          <span className="text-white/75 truncate font-sans text-sm">{chapter.title}</span>
          <span className="text-white/35 tabular">{chapter.words.toLocaleString('en-US')}</span>
          <span className={`w-2 h-2 rounded-full ${index < 3 ? 'bg-teal-400' : 'bg-white/15'}`} aria-label={index < 3 ? 'Ready' : 'Loading'} />
        </div>
      ))}
    </div>
    <p className="mt-4 text-[12px] text-white/35">Chapter 1 is ready to read while the rest finishes.</p>
  </DemoWindow>
);

const focusWords = ['Every', 'word', 'lands', 'in', 'the', 'same', 'place,', 'so', 'your', 'eyes', 'can', 'stay', 'still', 'and', 'your', 'mind', 'can', 'move.'];

const FocusDemo = () => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setIndex((value) => (value + 1) % focusWords.length), 340);
    return () => clearInterval(timer);
  }, []);
  const word = focusWords[index];
  const orp = Math.max(0, Math.floor((word.replace(/[^\w]/g, '').length - 1) / 2));
  const progress = Math.round(((index + 1) / focusWords.length) * 100);
  return (
    <DemoWindow command="play chapter 2" chips={['450 WPM', 'Chapter 2', 'Focus point on']} status="Reading “The shape of attention”" tone="teal">
      <div className="relative h-36 sm:h-40 rounded-xl border-y border-white/[0.07] flex items-center justify-center" aria-live="off">
        <div className="absolute inset-y-0 left-1/2 w-px bg-teal-400/40" aria-hidden="true" />
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 border border-teal-400/60" aria-hidden="true" />
        <p className="relative text-[2rem] sm:text-5xl font-serif tracking-tight grid grid-cols-[1fr_auto_1fr] w-full">
          <span className="text-right text-white/80">{word.slice(0, orp)}</span>
          <span className="text-teal-400 font-bold">{word[orp]}</span>
          <span className="text-left text-white/80">{word.slice(orp + 1)}</span>
        </p>
      </div>
      <div className="mt-5 flex items-center gap-4 font-mono text-[12px] text-white/40">
        <div className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden"><div className="h-full rounded-full bg-teal-400 transition-[width] duration-300" style={{ width: `${progress}%` }} /></div>
        <span className="tabular">{progress}%</span>
      </div>
    </DemoWindow>
  );
};

const paces = [
  { wpm: 250, label: 'Study' },
  { wpm: 400, label: 'Everyday', mine: true },
  { wpm: 600, label: 'Review' },
  { wpm: 900, label: 'Sprint' }
];

const formatMinutes = (minutes) => {
  if (minutes < 1) return '<1 min';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes - hours * 60);
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
};

const PaceDemo = () => (
  <DemoWindow command="pace for chapter 2" chips={['6,410 words', 'Slider any time']} status="Your place stays put when you change speed" tone="pink">
    <div className="space-y-3">
      {paces.map((pace, index) => {
        const minutes = 6410 / pace.wpm;
        return (
          <div key={pace.wpm} className="grid grid-cols-[4.75rem_minmax(0,1fr)_3.75rem] sm:grid-cols-[5.5rem_minmax(0,1fr)_4.5rem] items-center gap-2.5 sm:gap-4">
            <div>
              <div className="text-sm text-white/80">{pace.label}</div>
              <div className="font-mono text-[12px] text-white/35 tabular">{pace.wpm} WPM</div>
            </div>
            <div className="h-7 rounded-lg bg-white/[0.04] overflow-hidden">
              <div className={`data-bar h-full rounded-lg ${pace.mine ? 'bg-gradient-to-r from-pink-500/70 to-amber-500/70' : 'bg-white/15'}`} style={{ width: `${Math.round((minutes / (6410 / 250)) * 100)}%`, '--row': index }} />
            </div>
            <div className={`text-right font-mono text-sm tabular ${pace.mine ? 'text-pink-300' : 'text-white/55'}`}>{formatMinutes(minutes)}</div>
          </div>
        );
      })}
    </div>
    <p className="mt-5 text-[12px] text-white/35">Time to finish one 6,410-word chapter at each pace.</p>
  </DemoWindow>
);

const week = [
  { day: 'Mon', minutes: 22 }, { day: 'Tue', minutes: 18 }, { day: 'Wed', minutes: 25 },
  { day: 'Thu', minutes: 12 }, { day: 'Fri', minutes: 27 }, { day: 'Sat', minutes: 30 }, { day: 'Sun', minutes: 8 }
];

const TrackDemo = () => {
  const goal = 20;
  const total = week.reduce((sum, item) => sum + item.minutes, 0);
  return (
    <DemoWindow command="show this week" chips={['20 min daily goal', 'Target 450 WPM']} status="Example week" tone="amber">
      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
        {[['Time read', `${total} min`], ['Words read', '51,300'], ['Avg pace', '362 WPM']].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-2.5 sm:px-3 py-2.5 sm:py-3">
            <div className="text-base sm:text-2xl font-bold text-white tabular leading-tight whitespace-nowrap">{value}</div>
            <div className="mt-1 text-[10px] sm:text-[11px] uppercase tracking-[0.1em] sm:tracking-[0.14em] text-white/35">{label}</div>
          </div>
        ))}
      </div>
      <div className="relative h-32 flex items-end gap-2 sm:gap-3">
        <div className="absolute left-0 right-0 border-t border-dashed border-amber-500/40" style={{ bottom: `${(goal / 30) * 100}%` }} aria-hidden="true">
          <span className="absolute right-0 -top-5 font-mono text-[11px] text-amber-500/70">goal</span>
        </div>
        {week.map((item, index) => (
          <div key={item.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
            <div className={`story-bar w-full rounded-md ${item.minutes >= goal ? 'bg-amber-500/80' : 'bg-white/15'}`} style={{ height: `${(item.minutes / 30) * 100}%`, '--row': index }} title={`${item.minutes} min`} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">{week.map((item) => <span key={item.day} className="flex-1 text-center font-mono text-[11px] text-white/35">{item.day}</span>)}</div>
    </DemoWindow>
  );
};

/* ---------- sections ---------- */

const materials = [
  { name: 'Blog post', words: 1500 },
  { name: 'Research paper', words: 6000 },
  { name: 'Textbook chapter', words: 9000 },
  { name: 'Business book', words: 60000 },
  { name: 'Novel', words: 90000 }
];

export function ReadingMath() {
  const [active, setActive] = useState(1);
  const pace = paces[active];
  const equation = useMemo(() => paces.map((item) => ({ ...item, words: item.wpm * 10 })), []);

  return (
    <section className="order-[10] w-full px-4 md:px-6 py-12 md:py-16 border-t border-white/5">
      <div className="max-w-5xl mx-auto text-center">
        <Kicker label="The math" center />
        <h2 className="mt-3 text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.05] text-white">What ten minutes gets you.</h2>
      </div>

      <div className="max-w-6xl mx-auto mt-8 md:mt-10 flex flex-col lg:flex-row lg:items-center justify-center gap-6 lg:gap-8">
        <div className="flex items-baseline justify-center gap-3 shrink-0">
          <span className="text-4xl md:text-5xl font-bold tracking-[-0.04em] text-amber-500 tabular">10 min</span>
          <span className="text-3xl text-white/30">=</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5 sm:gap-y-6">
          {equation.map((item, index) => (
            <div key={item.wpm} className="relative text-left sm:pl-6">
              {index > 0 && <span className="hidden sm:block absolute left-0 top-3 text-[12px] text-white/25">or</span>}
              <div className="text-[1.75rem] sm:text-3xl md:text-4xl font-bold tracking-[-0.03em] text-white tabular">{item.words.toLocaleString('en-US')}</div>
              <div className="mt-1 text-[13px] text-white/45">words</div>
              <div className="mt-1 font-mono text-[12px] text-teal-400/80 tabular">at {item.wpm} WPM</div>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-3xl mx-auto mt-8 md:mt-10">
        <div role="tablist" aria-label="Reading pace" className="flex flex-wrap justify-center gap-2 mb-4">
          {paces.map((item, index) => (
            <button
              key={item.wpm}
              type="button"
              role="tab"
              aria-selected={index === active}
              onClick={() => setActive(index)}
              className={`rounded-full px-3.5 sm:px-4 py-2 text-[13px] transition-colors ${index === active ? 'bg-white text-black font-semibold' : 'border border-white/10 text-white/60 hover:text-white hover:border-white/25'}`}
            >
              {item.label} <span className="tabular opacity-60">· {item.wpm}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" className="rounded-2xl border border-white/10 bg-[#0a0a0a] overflow-hidden">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_5rem] sm:grid-cols-[minmax(0,1fr)_auto_6.5rem] gap-3 sm:gap-4 px-4 sm:px-5 py-3 border-b border-white/[0.06] font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] sm:tracking-[0.16em] text-white/35">
            <span>Material</span><span className="text-right">Length</span><span className="text-right"><span className="hidden sm:inline">At </span>{pace.wpm} WPM</span>
          </div>
          {materials.map((item) => (
            <div key={item.name} className="grid grid-cols-[minmax(0,1fr)_auto_5rem] sm:grid-cols-[minmax(0,1fr)_auto_6.5rem] gap-3 sm:gap-4 px-4 sm:px-5 py-3 sm:py-3.5 border-b border-white/[0.04] last:border-b-0 items-baseline">
              <span className="text-sm text-white/80 leading-snug">{item.name}</span>
              <span className="text-right font-mono text-[13px] text-white/40 tabular">{item.words.toLocaleString('en-US')}</span>
              <span className="text-right font-mono text-[13px] text-teal-300 tabular">{formatMinutes(item.words / pace.wpm)}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-[12px] text-white/35">Typical lengths, rounded. Your pace is yours to set.</p>
      </div>
    </section>
  );
}

export function HowItWorks({ highlighted = false }) {
  return (
    <section id="features" className={`order-[20] w-full px-4 md:px-6 py-12 md:py-16 border-t border-white/5 transition-colors duration-500 ${highlighted ? 'bg-amber-500/[0.03]' : ''}`}>
      <div className="max-w-6xl mx-auto">
        <div className="max-w-2xl">
          <Kicker label="How it works" />
          <h2 className="mt-3 text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.05] text-white">From PDF to focus in four steps.</h2>
        </div>
        <div className="mt-4 md:mt-6">
          <Step index="01" label="Import" tone="amber" title={<>Drop in a <Highlight tone="amber">PDF</Highlight>.</>}
            text="Readimentary reads the file in your browser, finds the chapters and counts every word. You can start on page one while the rest loads."
            checks={['Parsed on your device', 'Chapters found for you', 'Saved in your browser']}
            demo={<ImportDemo />} />
          <Step index="02" label="Focus" tone="teal" title={<>Read one <Highlight tone="teal">word</Highlight> at a time.</>}
            text="Each word lands in the same spot, lined up on the letter your eye reads first. No line hunting, no drifting back up the page."
            checks={['Focus point on every word', 'Pause and rewind', 'Distraction-free reader']}
            demo={<FocusDemo />} />
          <Step index="03" label="Pace" tone="pink" title={<>Set the <Highlight tone="pink">pace</Highlight> you can hold.</>}
            text="Slow down for a dense chapter, speed up for review. One slider changes the speed, and you never lose your place."
            checks={['Speed slider', 'Keeps your place', 'Restart any chapter']}
            demo={<PaceDemo />} />
          <Step index="04" label="Track" tone="amber" title={<>Watch the <Highlight tone="amber">minutes</Highlight> add up.</>}
            text="Set a daily goal and a target pace. Your dashboard shows time read, words read and how your speed changes."
            checks={['Daily goal', 'Target pace', 'Progress per chapter']}
            demo={<TrackDemo />} />
        </div>
        <p className="mt-4 max-w-2xl text-[13px] leading-6 text-white/40 border-l-2 border-amber-500/40 pl-4">
          Word-at-a-time reading suits articles, nonfiction and review. For poetry or heavy technical work, slow it down or read the page.
        </p>
      </div>
    </section>
  );
}

export function FinalCta({ user, onStart, Button }) {
  const [on, setOn] = useState(true);
  return (
    <section className="order-[40] w-full px-4 md:px-6 py-14 md:py-20 border-t border-white/5">
      <div className="max-w-4xl mx-auto text-center">
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.15] text-white">
          Turn{' '}
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="Focus switch"
            onClick={() => setOn((value) => !value)}
            className={`relative inline-flex align-middle items-center h-[1.05em] w-[2.6em] rounded-full border transition-colors duration-300 mx-1 ${on ? 'bg-amber-500 border-amber-400' : 'bg-white/10 border-white/20'}`}
          >
            <span className={`absolute top-1/2 -translate-y-1/2 h-[0.8em] w-[0.8em] rounded-full bg-[#050505] transition-[left] duration-300 ${on ? 'left-[calc(100%-0.92em)]' : 'left-[0.12em]'}`} />
          </button>{' '}
          focus on for your next PDF.
        </h2>
        <p className="mt-3 md:mt-4 text-[15px] md:text-base text-white/50">Free to start. Your PDFs stay on your device.</p>
        <div className="mt-6 md:mt-7 flex justify-center">
          <Button onClick={onStart}>{user ? 'Open your library' : 'Start reading free'}</Button>
        </div>
      </div>
    </section>
  );
}

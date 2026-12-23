import React, { useEffect, useState } from 'react';
import { Check, MagnifyingGlass as Search, Pause, Play, Plus } from './icons';
import { Reveal } from './site/motion';

// Lower landing page sections. One idea per block, greyscale, amber only where the eye lands.

export const SectionHeader = ({ eyebrow, title, text, center = false, icon = null }) => (
  <Reveal className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
    {eyebrow && (
      <span className="eyebrow-row">
        <span className="eyebrow-tile">{icon || <span className="w-2 h-2 bg-accent" />}</span>
        <span className="eyebrow">{eyebrow}</span>
      </span>
    )}
    <h2 className="mt-5 display-2 text-[2.3rem] sm:text-[3.2rem]">{title}</h2>
    {text && <p className="mt-4 lead text-[16px] sm:text-[17px]">{text}</p>}
  </Reveal>
);

export const Section = ({ id, children, className = '' }) => (
  <section id={id} className={`scroll-mt-20 ${className}`}>
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">{children}</div>
  </section>
);

const orpOf = (word) => Math.max(0, Math.floor((word.replace(/[^\w]/g, '').length - 1) / 2));

export const OrpWord = ({ word, className = '' }) => {
  if (!word) return <span className={`block text-center text-faint ${className}`}>·</span>;
  const orp = orpOf(word);
  return (
    <span className={`grid grid-cols-[1fr_auto_1fr] w-full ${className}`}>
      <span className="text-right text-ink">{word.slice(0, orp)}</span>
      <span className="text-accent">{word[orp]}</span>
      <span className="text-left text-ink">{word.slice(orp + 1)}</span>
    </span>
  );
};

const Demo = ({ label, children }) => (
  <div className="card card-lift overflow-hidden">
    <div className="h-11 px-4 sm:px-5 flex items-center border-b border-line text-[13px] text-muted">{label}</div>
    <div className="p-4 sm:p-5">{children}</div>
  </div>
);

const chapters = [
  { title: 'Introduction', words: 2140 },
  { title: 'The shape of attention', words: 6410 },
  { title: 'Reading at speed', words: 5880 },
  { title: 'Memory and recall', words: 7215 },
  { title: 'Practice', words: 4930 }
];

const ImportDemo = () => {
  const [picked, setPicked] = useState(0);
  const [ready, setReady] = useState(3);
  useEffect(() => {
    if (ready >= chapters.length) return undefined;
    const timer = setTimeout(() => setReady((value) => value + 1), 1400);
    return () => clearTimeout(timer);
  }, [ready]);
  const chapter = chapters[picked];
  return (
    <Demo label="field-notes.pdf · 214 pages · 12 chapters">
      <ul className="-my-1">
        {chapters.map((item, index) => (
          <li key={item.title}>
            <button type="button" onClick={() => setPicked(index)} aria-pressed={picked === index}
              className={`w-full h-11 -mx-2 px-2 rounded-lg grid grid-cols-[1.5rem_minmax(0,1fr)_auto_auto] items-center gap-3 text-[14px] text-left transition-colors ${picked === index ? 'bg-raised' : 'hover:bg-raised/60'}`}>
              <span className="text-faint tabular">{index + 1}</span>
              <span className={`truncate ${picked === index ? 'text-ink font-medium' : 'text-ink-2'}`}>{item.title}</span>
              <span className="text-muted tabular">{item.words.toLocaleString('en-US')}<span className="hidden sm:inline"> words</span></span>
              <span className={`h-2 w-2 rounded-full transition-colors duration-500 ${index < ready ? 'bg-positive' : 'bg-line-strong animate-pulse'}`} aria-label={index < ready ? 'Ready' : 'Loading'} />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px] text-faint">{picked < ready ? `${chapter.title} is ready. About ${Math.round(chapter.words / 400)} minutes at 400 WPM.` : `${chapter.title} is still loading. Chapter 1 is ready now.`}</p>
    </Demo>
  );
};

const focusWords = ['Every', 'word', 'lands', 'in', 'the', 'same', 'place,', 'so', 'your', 'eyes', 'can', 'stay', 'still', 'and', 'your', 'mind', 'can', 'move.'];

const FocusDemo = () => {
  const [index, setIndex] = useState(0);
  const [wpm, setWpm] = useState(180);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setIndex((value) => (value + 1) % focusWords.length), 60000 / wpm);
    return () => clearInterval(timer);
  }, [wpm, playing]);
  const progress = Math.round(((index + 1) / focusWords.length) * 100);
  const fill = `${((wpm - 100) / 800) * 100}%`;
  return (
    <Demo label={`Chapter 2 · ${wpm} WPM`}>
      <button type="button" onClick={() => setPlaying((value) => !value)} aria-label={playing ? 'Pause' : 'Play'} className="relative w-full h-36 flex items-center justify-center card-inset">
        <span className="absolute top-3 bottom-3 left-1/2 w-px bg-line-strong" aria-hidden="true" />
        <span className="relative w-full text-[2rem] sm:text-[2.5rem] font-serif tracking-tight"><OrpWord word={focusWords[index]} /></span>
        <span className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-surface text-ink-2 flex items-center justify-center shadow-[0_0_0_1px_var(--color-line)]">{playing ? <Pause size={12} fill /> : <Play size={12} fill />}</span>
      </button>
      <div className="mt-4 flex items-center gap-3 text-[13px] text-muted">
        <label htmlFor="focus-wpm" className="shrink-0">Speed</label>
        <input id="focus-wpm" type="range" min="100" max="900" step="50" value={wpm} onChange={(event) => setWpm(Number(event.target.value))} className="range flex-1" style={{ '--fill': fill }} />
        <span className="tabular w-16 text-right text-ink">{wpm} WPM</span>
      </div>
      <div className="mt-2 flex items-center gap-3 text-[13px] text-muted">
        <div className="flex-1 h-1 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full bg-ink-2" style={{ width: `${progress}%` }} /></div>
        <span className="tabular w-9 text-right">{progress}%</span>
      </div>
    </Demo>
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

const PaceDemo = () => {
  const [mine, setMine] = useState(1);
  return (
    <Demo label="Time to finish a 6,410-word chapter · tap a pace">
      <div className="space-y-1.5">
        {paces.map((pace, index) => {
          const minutes = 6410 / pace.wpm;
          const active = index === mine;
          return (
            <button key={pace.wpm} type="button" onClick={() => setMine(index)} aria-pressed={active}
              className={`w-full -mx-2 px-2 py-1.5 rounded-lg grid grid-cols-[5rem_minmax(0,1fr)_3.5rem] sm:grid-cols-[5.5rem_minmax(0,1fr)_3.5rem] items-center gap-3 text-left transition-colors ${active ? 'bg-raised' : 'hover:bg-raised/60'}`}>
              <span className="leading-tight">
                <span className={`block text-[14px] ${active ? 'text-ink font-medium' : 'text-ink-2'}`}>{pace.label}</span>
                <span className="block text-[12px] text-faint tabular">{pace.wpm} WPM</span>
              </span>
              <span className="block h-6 rounded-md bg-raised overflow-hidden">
                <span className={`block h-full rounded-md transition-all duration-500 ${active ? 'bg-accent' : 'bg-line-strong'}`} style={{ width: `${Math.round((minutes / (6410 / 250)) * 100)}%` }} />
              </span>
              <span className={`text-right text-[14px] tabular ${active ? 'text-ink font-semibold' : 'text-muted'}`}>{formatMinutes(minutes)}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[13px] text-faint">At {paces[mine].label.toLowerCase()} pace you save {formatMinutes(6410 / 250 - 6410 / paces[mine].wpm)} on this chapter compared with study pace.</p>
    </Demo>
  );
};

const week = [
  { day: 'Mon', minutes: 22 }, { day: 'Tue', minutes: 18 }, { day: 'Wed', minutes: 25 },
  { day: 'Thu', minutes: 12 }, { day: 'Fri', minutes: 27 }, { day: 'Sat', minutes: 30 }, { day: 'Sun', minutes: 8 }
];

const TrackDemo = () => {
  const [goal, setGoal] = useState(20);
  const [day, setDay] = useState(5);
  const total = week.reduce((sum, item) => sum + item.minutes, 0);
  const hit = week.filter((item) => item.minutes >= goal).length;
  return (
    <Demo label={`Example week · ${goal} minute daily goal`}>
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[['Time read', `${total} min`], ['Words read', '51,300'], ['Average', '362 WPM']].map(([label, value]) => (
          <div key={label}>
            <div className="text-[18px] sm:text-[22px] font-semibold text-ink tabular leading-tight whitespace-nowrap">{value}</div>
            <div className="mt-0.5 text-[12px] text-muted">{label}</div>
          </div>
        ))}
      </div>
      <div className="relative h-28 flex items-end gap-2 sm:gap-3">
        <div className="absolute left-0 right-0 border-t border-dashed border-line-strong transition-[bottom] duration-300" style={{ bottom: `${(goal / 30) * 100}%` }} aria-hidden="true" />
        {week.map((item, index) => (
          <button key={item.day} type="button" onClick={() => setDay(index)} aria-pressed={day === index} aria-label={`${item.day}: ${item.minutes} minutes`}
            className={`relative flex-1 rounded-[4px] transition-all duration-300 hover:opacity-80 ${item.minutes >= goal ? (day === index ? 'bg-accent' : 'bg-ink-2') : (day === index ? 'bg-accent/60' : 'bg-line-strong')}`} style={{ height: `${(item.minutes / 30) * 100}%` }}>
            {day === index && <span className="absolute -top-7 left-1/2 -translate-x-1/2 px-1.5 h-5 rounded-md bg-ink text-canvas text-[11px] leading-5 whitespace-nowrap tabular animate-fade-in">{item.minutes} min</span>}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">{week.map((item) => <span key={item.day} className="flex-1 text-center text-[12px] text-faint">{item.day}</span>)}</div>
      <div className="mt-4 flex items-center gap-3 text-[13px] text-muted">
        <label htmlFor="track-goal" className="shrink-0">Daily goal</label>
        <input id="track-goal" type="range" min="5" max="30" step="5" value={goal} onChange={(event) => setGoal(Number(event.target.value))} className="range flex-1" style={{ '--fill': `${((goal - 5) / 25) * 100}%` }} />
        <span className="tabular w-24 text-right text-ink">{hit} of 7 days</span>
      </div>
    </Demo>
  );
};

const steps = [
  { title: 'Drop in a PDF', text: 'Readimentary reads the file in your browser, finds the chapters and counts every word. Start on page one while the rest loads.', checks: ['Parsed on your device', 'Chapters found for you'], demo: <ImportDemo /> },
  { title: 'Read one word at a time', text: 'Each word lands in the same spot, lined up on the letter your eye reads first. No line hunting, no drifting back up the page.', checks: ['Focus letter on every word', 'Pause and rewind'], demo: <FocusDemo /> },
  { title: 'Set a pace you can hold', text: 'Slow down for a dense chapter, speed up for review. One slider changes the speed and you never lose your place.', checks: ['Up to 900 WPM', 'Keeps your place'], demo: <PaceDemo /> },
  { title: 'Watch the minutes add up', text: 'Set a daily goal and a target pace. Your dashboard shows time read, words read and how your speed changes.', checks: ['Daily goal', 'Progress per chapter'], demo: <TrackDemo /> }
];

export function HowItWorks() {
  return (
    <Section id="how">
      <SectionHeader eyebrow="How it works" title={<>From PDF to focused reading. <span className="text-dim">Four steps.</span></>} />
      <div className="mt-10 sm:mt-12 space-y-12 sm:space-y-16">
        {steps.map((step, index) => (
          <Reveal as="article" key={step.title} className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            <div className={index % 2 ? 'lg:order-2' : ''}>
              <span className="inline-flex w-8 h-8 rounded-full bg-ink text-canvas text-[13px] font-semibold items-center justify-center tabular">{index + 1}</span>
              <h3 className="mt-4 text-[1.7rem] sm:text-[2.1rem] font-semibold tracking-[-0.035em] leading-tight text-ink">{step.title}</h3>
              <p className="mt-3 max-w-md text-[16px] leading-relaxed text-muted">{step.text}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {step.checks.map((item) => <li key={item} className="chip"><Check size={14} className="text-positive" /> {item}</li>)}
              </ul>
            </div>
            <div className={index % 2 ? 'lg:order-1' : ''}>{step.demo}</div>
          </Reveal>
        ))}
      </div>
      <p className="mt-12 max-w-2xl text-[14px] leading-relaxed text-faint">Word-at-a-time reading suits articles, nonfiction and review. For poetry or heavy technical work, slow it down or read the page.</p>
    </Section>
  );
}

const materials = [
  { name: 'Blog post', words: 1500 },
  { name: 'Research paper', words: 6000 },
  { name: 'Textbook chapter', words: 9000 },
  { name: 'Business book', words: 60000 },
  { name: 'Novel', words: 90000 }
];

export function ReadingMath() {
  const [wpm, setWpm] = useState(400);
  const active = paces.findIndex((item) => item.wpm === wpm);
  const novelSaved = 90000 / 250 - 90000 / wpm;
  return (
    <Section id="math">
      <div className="grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-16 items-start">
        <div>
          <SectionHeader eyebrow="The math" title="What a faster pace gives back." text="Pick a pace, or drag to your own, and see how long common reads take." />
          <div role="tablist" aria-label="Reading pace" className="mt-6 inline-flex flex-wrap gap-1 rounded-xl bg-surface p-1 border border-line">
            {paces.map((item, index) => (
              <button key={item.wpm} type="button" role="tab" aria-selected={index === active} onClick={() => setWpm(item.wpm)}
                className={`h-9 px-3 sm:px-3.5 rounded-lg text-[14px] transition-colors ${index === active ? 'bg-ink text-canvas' : 'text-muted hover:text-ink'}`}>
                {item.label} <span className={`tabular ${index === active ? 'opacity-60' : 'text-faint'}`}>{item.wpm}</span>
              </button>
            ))}
          </div>
          <div className="mt-5 max-w-md">
            <div className="flex items-baseline justify-between text-[14px]">
              <label htmlFor="math-wpm" className="text-muted">Your pace</label>
              <span className="text-[22px] font-semibold tracking-[-0.03em] text-ink tabular">{wpm} <span className="text-[13px] font-normal text-muted">WPM</span></span>
            </div>
            <input id="math-wpm" type="range" min="150" max="900" step="25" value={wpm} onChange={(event) => setWpm(Number(event.target.value))} className="range mt-2" style={{ '--fill': `${((wpm - 150) / 750) * 100}%` }} />
            <p className="mt-3 text-[14px] text-muted">{novelSaved > 1 ? <>Against study pace, that's <span className="font-semibold text-ink tabular">{formatMinutes(novelSaved)}</span> back on a single novel.</> : 'Study pace: slow and careful, for dense pages.'}</p>
          </div>
        </div>
        <Reveal delay={120} role="tabpanel" className="card overflow-hidden">
          <div className="h-11 grid grid-cols-[minmax(0,1fr)_auto_5.5rem] sm:grid-cols-[minmax(0,1fr)_auto_6.5rem] gap-4 px-4 sm:px-5 items-center border-b border-line text-[13px] text-muted">
            <span>Material</span><span className="text-right">Words</span><span className="text-right tabular">At {wpm} WPM</span>
          </div>
          {materials.map((item) => (
            <div key={item.name} className="relative h-12 grid grid-cols-[minmax(0,1fr)_auto_5.5rem] sm:grid-cols-[minmax(0,1fr)_auto_6.5rem] gap-4 px-4 sm:px-5 items-center border-b border-line last:border-b-0 text-[14px] transition-colors hover:bg-raised">
              <span className="absolute left-0 bottom-0 h-[2px] bg-accent/70 transition-[width] duration-500" style={{ width: `${Math.min(100, (item.words / wpm) / (90000 / 150) * 100)}%` }} aria-hidden="true" />
              <span className="text-ink-2 truncate">{item.name}</span>
              <span className="text-right text-muted tabular">{item.words.toLocaleString('en-US')}</span>
              <span className="text-right text-ink tabular">{formatMinutes(item.words / wpm)}</span>
            </div>
          ))}
        </Reveal>
      </div>
    </Section>
  );
}

export function Faq({ items }) {
  const [open, setOpen] = useState(0);
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const shown = needle ? items.filter(([q, a]) => `${q} ${a}`.toLowerCase().includes(needle)) : items;
  return (
    <Section id="faq">
      <div className="grid lg:grid-cols-[1fr_1.5fr] gap-10 lg:gap-16">
        <div>
          <SectionHeader eyebrow="FAQ" title="Questions, answered." />
          <Reveal delay={80} className="mt-6 relative max-w-sm">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setOpen(0); }} placeholder="Search questions" aria-label="Search questions" className="field !h-11 !pl-10 !rounded-full" />
          </Reveal>
          <Reveal delay={100}><p className="mt-4 text-[15px] text-muted">Can't find it? Email <a className="text-ink underline underline-offset-4" href="mailto:support@readimentary.app">support@readimentary.app</a>.</p></Reveal>
        </div>
        <Reveal delay={120} className="tray">
          {shown.length === 0 && <p className="px-5 py-6 text-[15px] text-muted">Nothing matches "{query}". Try another word, or email us.</p>}
          {shown.map(([question, answer], index) => {
            const isOpen = open === index;
            return (
              <div key={question} className={`rounded-[20px] transition-colors duration-300 ${isOpen ? 'bg-surface shadow-[0_0_0_1px_var(--color-line),0_8px_24px_-14px_rgb(0_0_0/0.18)]' : ''}`}>
                <button type="button" onClick={() => setOpen(isOpen ? -1 : index)} aria-expanded={isOpen}
                  className="w-full min-h-14 px-5 py-4 flex items-center justify-between gap-4 text-left text-[16px] font-semibold tracking-[-0.01em] text-ink">
                  {question}
                  <span className={`shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 ${isOpen ? 'bg-ink text-canvas rotate-45' : 'bg-surface text-ink-2 shadow-[0_0_0_1px_var(--color-line)]'}`} aria-hidden="true"><Plus size={14} /></span>
                </button>
                <div className={`grid transition-[grid-template-rows] duration-400 ease-[cubic-bezier(0.23,1,0.32,1)] ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                  <div className="overflow-hidden">
                    <p className="px-5 pb-5 -mt-1 max-w-xl text-[15px] leading-relaxed text-muted">{answer}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </Section>
  );
}

export function FinalCta({ user, onStart, onTest }) {
  return (
    <Section id="start">
      <div className="text-center">
        <h2 className="display text-[2.25rem] sm:text-[3.25rem] mx-auto max-w-3xl">Your next PDF, one word at a time.</h2>
        <p className="mt-4 lead text-[16px]">Free to start. Your PDFs stay on your device.</p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button type="button" onClick={onStart} className="btn btn-primary btn-lg w-full sm:w-auto">{user ? 'Open your library' : 'Start reading free'}</button>
          <button type="button" onClick={onTest} className="btn btn-secondary btn-lg w-full sm:w-auto">Test my reading speed</button>
        </div>
      </div>
    </Section>
  );
}

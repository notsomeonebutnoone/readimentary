import React, { useEffect, useState } from 'react';
import { Check } from './icons';

// Lower landing page sections. One idea per block, greyscale, amber only where the eye lands.

export const SectionHeader = ({ eyebrow, title, text, center = false }) => (
  <div className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h2 className="mt-2 display text-[2rem] sm:text-[2.5rem]">{title}</h2>
    {text && <p className="mt-3 lead text-[16px]">{text}</p>}
  </div>
);

export const Section = ({ id, children, className = '' }) => (
  <section id={id} className={`scroll-mt-20 ${className}`}>
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">{children}</div>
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
  <div className="card overflow-hidden">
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

const ImportDemo = () => (
  <Demo label="field-notes.pdf · 214 pages · 12 chapters">
    <ul className="-my-1">
      {chapters.map((chapter, index) => (
        <li key={chapter.title} className="h-11 grid grid-cols-[1.5rem_minmax(0,1fr)_auto_auto] items-center gap-3 text-[14px]">
          <span className="text-faint tabular">{index + 1}</span>
          <span className="truncate text-ink-2">{chapter.title}</span>
          <span className="text-muted tabular">{chapter.words.toLocaleString('en-US')}<span className="hidden sm:inline"> words</span></span>
          <span className={`h-2 w-2 rounded-full ${index < 3 ? 'bg-positive' : 'bg-line-strong'}`} aria-label={index < 3 ? 'Ready' : 'Loading'} />
        </li>
      ))}
    </ul>
    <p className="mt-3 text-[13px] text-faint">Chapter 1 is ready while the rest finishes.</p>
  </Demo>
);

const focusWords = ['Every', 'word', 'lands', 'in', 'the', 'same', 'place,', 'so', 'your', 'eyes', 'can', 'stay', 'still', 'and', 'your', 'mind', 'can', 'move.'];

const FocusDemo = () => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setIndex((value) => (value + 1) % focusWords.length), 340);
    return () => clearInterval(timer);
  }, []);
  const progress = Math.round(((index + 1) / focusWords.length) * 100);
  return (
    <Demo label="Chapter 2 · 450 WPM">
      <div className="relative h-36 flex items-center justify-center card-inset">
        <div className="absolute top-3 bottom-3 left-1/2 w-px bg-line-strong" aria-hidden="true" />
        <p className="relative w-full text-[2rem] sm:text-[2.5rem] font-serif tracking-tight"><OrpWord word={focusWords[index]} /></p>
      </div>
      <div className="mt-4 flex items-center gap-3 text-[13px] text-muted">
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

const PaceDemo = () => (
  <Demo label="Time to finish a 6,410-word chapter">
    <div className="space-y-3">
      {paces.map((pace) => {
        const minutes = 6410 / pace.wpm;
        return (
          <div key={pace.wpm} className="grid grid-cols-[5rem_minmax(0,1fr)_3.5rem] sm:grid-cols-[5.5rem_minmax(0,1fr)_3.5rem] items-center gap-3">
            <div className="leading-tight">
              <div className="text-[14px] text-ink-2">{pace.label}</div>
              <div className="text-[12px] text-faint tabular">{pace.wpm} WPM</div>
            </div>
            <div className="h-6 rounded-md bg-raised overflow-hidden">
              <div className={`h-full rounded-md ${pace.mine ? 'bg-ink-2' : 'bg-line-strong'}`} style={{ width: `${Math.round((minutes / (6410 / 250)) * 100)}%` }} />
            </div>
            <div className={`text-right text-[14px] tabular ${pace.mine ? 'text-ink' : 'text-muted'}`}>{formatMinutes(minutes)}</div>
          </div>
        );
      })}
    </div>
  </Demo>
);

const week = [
  { day: 'Mon', minutes: 22 }, { day: 'Tue', minutes: 18 }, { day: 'Wed', minutes: 25 },
  { day: 'Thu', minutes: 12 }, { day: 'Fri', minutes: 27 }, { day: 'Sat', minutes: 30 }, { day: 'Sun', minutes: 8 }
];

const TrackDemo = () => {
  const goal = 20;
  const total = week.reduce((sum, item) => sum + item.minutes, 0);
  return (
    <Demo label="Example week · 20 minute daily goal">
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[['Time read', `${total} min`], ['Words read', '51,300'], ['Average', '362 WPM']].map(([label, value]) => (
          <div key={label}>
            <div className="text-[18px] sm:text-[22px] font-semibold text-ink tabular leading-tight whitespace-nowrap">{value}</div>
            <div className="mt-0.5 text-[12px] text-muted">{label}</div>
          </div>
        ))}
      </div>
      <div className="relative h-28 flex items-end gap-2 sm:gap-3">
        <div className="absolute left-0 right-0 border-t border-dashed border-line-strong" style={{ bottom: `${(goal / 30) * 100}%` }} aria-hidden="true" />
        {week.map((item) => (
          <div key={item.day} className={`flex-1 rounded-[4px] ${item.minutes >= goal ? 'bg-ink-2' : 'bg-line-strong'}`} style={{ height: `${(item.minutes / 30) * 100}%` }} title={`${item.minutes} min`} />
        ))}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">{week.map((item) => <span key={item.day} className="flex-1 text-center text-[12px] text-faint">{item.day}</span>)}</div>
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
    <Section id="features">
      <SectionHeader eyebrow="How it works" title="From PDF to focused reading in four steps." />
      <div className="mt-12 sm:mt-16 space-y-16 sm:space-y-24">
        {steps.map((step, index) => (
          <article key={step.title} className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
            <div className={index % 2 ? 'lg:order-2' : ''}>
              <p className="text-[13px] text-faint tabular">Step {index + 1}</p>
              <h3 className="mt-2 text-[1.5rem] sm:text-[1.75rem] font-semibold tracking-[-0.02em] leading-tight text-ink">{step.title}</h3>
              <p className="mt-3 max-w-md text-[16px] leading-relaxed text-muted">{step.text}</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {step.checks.map((item) => <li key={item} className="chip"><Check size={14} className="text-positive" /> {item}</li>)}
              </ul>
            </div>
            <div className={index % 2 ? 'lg:order-1' : ''}>{step.demo}</div>
          </article>
        ))}
      </div>
      <p className="mt-16 max-w-2xl text-[14px] leading-relaxed text-faint">Word-at-a-time reading suits articles, nonfiction and review. For poetry or heavy technical work, slow it down or read the page.</p>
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
  const [active, setActive] = useState(1);
  const pace = paces[active];
  return (
    <Section id="math">
      <div className="grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-16 items-start">
        <div>
          <SectionHeader eyebrow="The math" title="What a faster pace gives back." text="Pick a pace to see how long common reads take." />
          <div role="tablist" aria-label="Reading pace" className="mt-6 inline-flex flex-wrap gap-1 rounded-xl bg-surface p-1 border border-line">
            {paces.map((item, index) => (
              <button key={item.wpm} type="button" role="tab" aria-selected={index === active} onClick={() => setActive(index)}
                className={`h-9 px-3 sm:px-3.5 rounded-lg text-[14px] transition-colors ${index === active ? 'bg-raised text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-muted hover:text-ink'}`}>
                {item.label} <span className="tabular text-faint">{item.wpm}</span>
              </button>
            ))}
          </div>
        </div>
        <div role="tabpanel" className="card overflow-hidden">
          <div className="h-11 grid grid-cols-[minmax(0,1fr)_auto_5.5rem] sm:grid-cols-[minmax(0,1fr)_auto_6.5rem] gap-4 px-4 sm:px-5 items-center border-b border-line text-[13px] text-muted">
            <span>Material</span><span className="text-right">Words</span><span className="text-right tabular">At {pace.wpm} WPM</span>
          </div>
          {materials.map((item) => (
            <div key={item.name} className="h-12 grid grid-cols-[minmax(0,1fr)_auto_5.5rem] sm:grid-cols-[minmax(0,1fr)_auto_6.5rem] gap-4 px-4 sm:px-5 items-center border-b border-line last:border-b-0 text-[14px]">
              <span className="text-ink-2 truncate">{item.name}</span>
              <span className="text-right text-muted tabular">{item.words.toLocaleString('en-US')}</span>
              <span className="text-right text-ink tabular">{formatMinutes(item.words / pace.wpm)}</span>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function Faq({ items }) {
  return (
    <Section id="faq">
      <div className="grid lg:grid-cols-[1fr_1.6fr] gap-10 lg:gap-16">
        <SectionHeader eyebrow="FAQ" title="Questions people ask first." />
        <div className="divide-y divide-line border-y border-line">
          {items.map(([question, answer]) => (
            <details key={question} className="group">
              <summary className="min-h-14 py-4 flex items-center justify-between gap-4 cursor-pointer list-none text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                {question}
                <span className="shrink-0 text-faint transition-transform duration-200 group-open:rotate-45 text-[20px] leading-none" aria-hidden="true">+</span>
              </summary>
              <p className="pb-5 -mt-1 max-w-xl text-[15px] leading-relaxed text-muted">{answer}</p>
            </details>
          ))}
        </div>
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

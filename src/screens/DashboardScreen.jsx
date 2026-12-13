import React, { useMemo, useState } from 'react';
import { BarChart3, BookCheck, ChevronLeft, Clock3, Flame, Gauge } from '../components/icons';
import AppBar, { PageHeader } from '../components/app/AppBar';

const BASE_WPM = 200;
const WORDS_PER_PAGE = 250;
const STANDARD_BOOK_WORDS = 50000;

const formatDuration = (minutes) => {
  const safeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safeMinutes / 60);
  const remainder = safeMinutes % 60;
  if (hours === 0) return `${remainder} min`;
  return `${hours} hr${hours === 1 ? '' : 's'} ${remainder} min`;
};

const StatCard = ({ icon: Icon, label, value, detail, progress }) => (
  <article className="card p-4 sm:p-5">
    <div className="flex items-center gap-2 text-[13px] text-muted">
      {React.createElement(Icon, { size: 16 })} {label}
    </div>
    <div className="mt-3 text-[1.625rem] leading-none font-semibold tracking-tight text-ink tabular">{value}</div>
    <p className="mt-2 text-[13px] text-muted leading-snug">{detail}</p>
    {Number.isFinite(progress) && (
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-ink-2 transition-[width] duration-500" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
      </div>
    )}
  </article>
);

const shortDate = (key) => new Date(`${key}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const ActivityGraph = ({ days, selected, onSelect }) => {
  const recent = days.slice(-14);
  const max = Math.max(1, ...recent.map((day) => day.minutes));
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px] font-medium text-ink">Last 14 days</h2>
        <span className="text-[13px] text-muted">Minutes read</span>
      </div>
      {recent.length === 0 ? (
        <p className="mt-6 h-32 flex items-center justify-center text-[14px] text-muted">Your daily minutes show here after your first session.</p>
      ) : (
        <div className="mt-5 h-32 flex items-end gap-1.5" role="list">
          {recent.map((day) => {
            const active = selected?.key === day.key;
            return (
              <button
                key={day.key}
                type="button"
                role="listitem"
                onClick={() => onSelect(active ? null : day)}
                aria-label={`${shortDate(day.key)}: ${day.minutes} minutes`}
                className="group flex-1 h-full flex items-end"
              >
                <span
                  className={`block w-full rounded-t-[3px] transition-colors ${active ? 'bg-accent' : day.minutes ? 'bg-line-strong group-hover:bg-muted' : 'bg-line'}`}
                  style={{ height: `${day.minutes ? Math.max(6, (day.minutes / max) * 100) : 3}%` }}
                />
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-2 flex justify-between text-[12px] text-faint">
        <span>{recent[0] ? shortDate(recent[0].key) : ''}</span><span>Today</span>
      </div>
    </div>
  );
};

export default function DashboardScreen({ navigateTo, dashboardStats, readingStats, library }) {
  const [targetWpm, setTargetWpm] = useState(() => Number(localStorage.getItem('readimentary-target-wpm')) || 400);
  const [dailyGoal, setDailyGoal] = useState(() => Number(localStorage.getItem('readimentary-daily-goal')) || 20);
  const [finishPace, setFinishPace] = useState('target');
  const [selectedDay, setSelectedDay] = useState(null);

  const setTarget = (value) => {
    const next = Math.max(100, Math.min(1000, Number(value) || 100));
    setTargetWpm(next);
    localStorage.setItem('readimentary-target-wpm', String(next));
  };

  const setGoal = (value) => {
    const next = Math.max(5, Math.min(180, Number(value) || 5));
    setDailyGoal(next);
    localStorage.setItem('readimentary-daily-goal', String(next));
  };

  const metrics = useMemo(() => {
    const currentWpm = Math.round(dashboardStats.averageWpm || 0);
    const projectionWpm = targetWpm;
    const standardBookMinutes = STANDARD_BOOK_WORDS / projectionWpm;
    const booksPerMonth = (projectionWpm * dailyGoal * 30) / STANDARD_BOOK_WORDS;
    const pagesPerHour = (projectionWpm * 60) / WORDS_PER_PAGE;
    const comparisonWpm = currentWpm || BASE_WPM;
    const savedPerBook = Math.max(0, (STANDARD_BOOK_WORDS / comparisonWpm) - standardBookMinutes);
    const totalTimeSavedMinutes = Math.max(0, (readingStats.totalWordsAdvanced || 0) / BASE_WPM - (readingStats.totalReadingMs || 0) / 60000);
    const todayKey = new Date().toISOString().slice(0, 10);
    const todayMinutes = Math.round((readingStats.dailyMs?.[todayKey] || 0) / 60000);

    let streak = 0;
    for (let offset = 0; offset < 365; offset += 1) {
      const date = new Date();
      date.setDate(date.getDate() - offset);
      const key = date.toISOString().slice(0, 10);
      if ((readingStats.dailyMs?.[key] || 0) <= 0) break;
      streak += 1;
    }

    const completed = dashboardStats.completedBooks;
    const inProgress = library.filter((book) => {
      const count = book.words?.length || 0;
      return count > 0 && (book.currentIndex || 0) > 0 && (book.currentIndex || 0) < count - 1;
    }).length;

    return { currentWpm, standardBookMinutes, booksPerMonth, pagesPerHour, savedPerBook, totalTimeSavedMinutes, todayMinutes, streak, completed, inProgress };
  }, [dashboardStats, dailyGoal, library, readingStats, targetWpm]);

  const presets = [
    { value: 300, label: 'Focused' },
    { value: 400, label: 'Speed Reader' },
    { value: 600, label: 'Master' }
  ];

  const heatmap = useMemo(() => {
    const days = dashboardStats.heatmapDays || [];
    const first = days[0] ? new Date(`${days[0].key}T00:00:00`) : new Date();
    const leading = first.getDay();
    const cells = [...Array(leading).fill(null), ...days];
    while (cells.length % 7) cells.push(null);
    const weeks = Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
    const months = weeks.map((week, index) => {
      const day = week.find(Boolean);
      if (!day) return '';
      const label = new Date(`${day.key}T00:00:00`).toLocaleDateString(undefined, { month: 'short' });
      return index === 0 || label !== new Date(`${weeks[index - 1].find(Boolean)?.key || day.key}T00:00:00`).toLocaleDateString(undefined, { month: 'short' }) ? label : '';
    });
    return { weeks, months };
  }, [dashboardStats.heatmapDays]);

  const selectedLabel = selectedDay
    ? new Date(`${selectedDay.key}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
    : 'Today';
  const selectedMinutes = selectedDay ? selectedDay.minutes : metrics.todayMinutes;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <AppBar onHome={() => navigateTo('home')}>
        <button type="button" onClick={() => navigateTo('library')} className="btn btn-ghost btn-sm"><ChevronLeft size={16} /> Library</button>
      </AppBar>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-14 pb-20">
        <PageHeader eyebrow="Dashboard" title="Your reading" text="Pace, time saved and where each book stands." />

        <section className="mt-8 sm:mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={Gauge} label="Average pace" value={metrics.currentWpm ? `${metrics.currentWpm} WPM` : '—'} detail={metrics.currentWpm ? `${Math.round((metrics.currentWpm / targetWpm) * 100)}% of your ${targetWpm} WPM target` : 'Read a chapter to set your average.'} progress={metrics.currentWpm ? (metrics.currentWpm / targetWpm) * 100 : 0} />
          <StatCard icon={Clock3} label="Time saved" value={formatDuration(metrics.totalTimeSavedMinutes)} detail={`Compared with reading at ${BASE_WPM} WPM`} />
          <StatCard icon={BookCheck} label="Books" value={`${metrics.completed} finished`} detail={`${metrics.inProgress} in progress · ${library.length} in library`} />
          <StatCard icon={Flame} label="Today" value={`${metrics.todayMinutes} of ${dailyGoal} min`} detail={metrics.streak ? `${metrics.streak} day streak` : 'Read today to start a streak'} progress={(metrics.todayMinutes / dailyGoal) * 100} />
        </section>

        <section className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <ActivityGraph days={dashboardStats.heatmapDays || []} selected={selectedDay} onSelect={setSelectedDay} />
          <div className="card p-4 sm:p-5 flex flex-col">
            <div className="flex items-center gap-2 text-[13px] text-muted"><BarChart3 size={16} /> {selectedDay ? 'Selected day' : 'Today'}</div>
            <div className="mt-3 text-[2.5rem] leading-none font-semibold text-ink tabular">{selectedMinutes} min</div>
            <p className="mt-2 text-[14px] text-muted">{selectedLabel}{selectedDay?.averageWpm ? ` · ${Math.round(selectedDay.averageWpm)} WPM average` : ''}</p>
            <p className="mt-auto pt-6 text-[13px] text-faint">Tap a bar or a square in the calendar to see that day.</p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-[18px] font-semibold text-ink">Set a target</h2>
          <p className="mt-1 text-[14px] text-muted">See what a faster pace means for your reading.</p>
          <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <div className="card p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[14px] text-ink-2">Target pace</span>
                <span className="text-[1.75rem] leading-none font-semibold text-ink tabular">{targetWpm} <span className="text-[14px] font-normal text-muted">WPM</span></span>
              </div>
              <input aria-label="Target words per minute" type="range" min="100" max="1000" step="10" value={targetWpm} onChange={(event) => setTarget(event.target.value)} className="wpm-slider mt-4 w-full" />
              <div className="mt-4 grid grid-cols-3 gap-1 rounded-[10px] bg-canvas p-1 border border-line" role="radiogroup" aria-label="Pace presets">
                {presets.map((preset) => (
                  <button key={preset.value} type="button" role="radio" aria-checked={targetWpm === preset.value} onClick={() => setTarget(preset.value)}
                    className={`rounded-md py-2 text-center transition-colors ${targetWpm === preset.value ? 'bg-raised text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-muted hover:text-ink'}`}>
                    <span className="block text-[14px] font-medium tabular">{preset.value}</span>
                    <span className="block text-[12px]">{preset.label}</span>
                  </button>
                ))}
              </div>
              <label className="mt-5 flex items-center justify-between gap-4 text-[14px] text-ink-2">
                Daily reading goal
                <span className="flex items-center gap-2 text-muted"><input type="number" min="5" max="180" value={dailyGoal} onChange={(event) => setGoal(event.target.value)} className="field h-9 w-20 text-right tabular" /> min</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ['A 50,000-word book', formatDuration(metrics.standardBookMinutes), 'About 200 printed pages'],
                ['Books a month', metrics.booksPerMonth.toFixed(1), `At ${dailyGoal} minutes a day`],
                ['Pages an hour', Math.round(metrics.pagesPerHour), `At ${WORDS_PER_PAGE} words a page`],
                ['Saved per book', formatDuration(metrics.savedPerBook), `Against your ${metrics.currentWpm ? `${metrics.currentWpm} WPM average` : `${BASE_WPM} WPM baseline`}`]
              ].map(([label, value, note]) => (
                <div key={label} className="card-inset p-4">
                  <div className="text-[13px] text-muted">{label}</div>
                  <div className="mt-2 text-[1.5rem] leading-none font-semibold text-ink tabular">{value}</div>
                  <div className="mt-2 text-[13px] text-faint">{note}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-12">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-[18px] font-semibold text-ink">Reading calendar</h2>
            <span className="text-[13px] text-muted">Last 8 weeks</span>
          </div>
          <div className="mt-5 card p-4 sm:p-5">
            <div className="overflow-x-auto"><div className="min-w-[560px]">
              <div className="mb-2 grid gap-1.5 pl-10" style={{ gridTemplateColumns: `repeat(${heatmap.weeks.length}, minmax(14px,1fr))` }}>{heatmap.months.map((month, index) => <span key={index} className="text-[12px] text-faint">{month}</span>)}</div>
              <div className="flex gap-2">
                <div className="grid w-8 grid-rows-7 gap-1.5 text-right text-[12px] text-faint">{['Sun', '', 'Tue', '', 'Thu', '', 'Sat'].map((day, index) => <span key={index} className="leading-[18px]">{day}</span>)}</div>
                <div className="grid flex-1 grid-flow-col grid-rows-7 gap-1.5">
                  {heatmap.weeks.flat().map((day, cellIndex) => {
                    if (!day) return <span key={`empty-${cellIndex}`} className="h-[18px]" />;
                    const intensity = day.minutes >= 60 ? 'bg-accent' : day.minutes >= 30 ? 'bg-accent/70' : day.minutes >= 15 ? 'bg-accent/45' : day.minutes > 0 ? 'bg-accent/25' : 'bg-raised';
                    const dateLabel = new Date(`${day.key}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
                    return (
                      <button type="button" onClick={() => setSelectedDay(day)} key={day.key} aria-label={`${dateLabel}: ${day.minutes} minutes`} className="group relative h-[18px]">
                        <span className={`block h-[18px] rounded-[3px] ${intensity} ${selectedDay?.key === day.key ? 'ring-1 ring-ink' : ''}`} />
                        <span className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden w-max -translate-x-1/2 floating rounded-lg bg-raised px-3 py-2 text-[12px] text-ink-2 group-hover:block group-focus-visible:block">
                          <strong className="block text-ink font-medium">{dateLabel}</strong>{day.minutes} min · {day.averageWpm ? `${Math.round(day.averageWpm)} WPM` : 'no pace recorded'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div></div>
            <div className="mt-4 flex items-center gap-2 text-[12px] text-faint"><span>Less</span>{['bg-raised', 'bg-accent/25', 'bg-accent/45', 'bg-accent/70', 'bg-accent'].map((color) => <span key={color} className={`h-2.5 w-5 rounded-sm ${color}`} />)}<span>More</span></div>
          </div>
        </section>

        <section className="mt-12">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-[18px] font-semibold text-ink">Book progress</h2>
              <p className="mt-1 text-[14px] text-muted">Time left uses the pace you pick.</p>
            </div>
            <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-canvas p-1 border border-line text-[13px]" role="radiogroup" aria-label="Pace for time left">
              {[['target', 'Target pace'], ['current', 'Your average']].map(([pace, label]) => (
                <button key={pace} type="button" role="radio" aria-checked={finishPace === pace} onClick={() => setFinishPace(pace)} className={`h-8 px-3 rounded-md transition-colors ${finishPace === pace ? 'bg-raised text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-muted hover:text-ink'}`}>{label}</button>
              ))}
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {library.length === 0 && <p className="rounded-2xl border border-dashed border-line-strong p-8 text-center text-[14px] text-muted">Import a PDF and its progress shows here.</p>}
            {library.map((book) => {
              const totalWords = book.words?.length || 0;
              const readWords = Math.max(0, Math.min(totalWords, book.currentIndex || 0));
              const remainingWords = Math.max(0, totalWords - readWords);
              const percentage = totalWords > 0 ? (readWords / totalWords) * 100 : 0;
              const pace = finishPace === 'target' ? targetWpm : (metrics.currentWpm || targetWpm);
              return (
                <article key={book.id} className="card p-4 sm:p-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                    <div className="min-w-0">
                      <h3 className="truncate text-[15px] font-medium text-ink">{book.title}</h3>
                      <p className="mt-1 text-[13px] text-muted tabular">{remainingWords.toLocaleString()} words · {Math.ceil(remainingWords / WORDS_PER_PAGE).toLocaleString()} pages left</p>
                    </div>
                    <div className="flex items-end gap-6 sm:text-right">
                      <div><span className="block text-[12px] text-faint">Time to finish</span><span className="text-[14px] text-ink-2 tabular">{formatDuration(remainingWords / pace)}</span></div>
                      <span className="text-[20px] font-semibold text-ink tabular">{Math.round(percentage)}%</span>
                    </div>
                  </div>
                  <div className="mt-4 h-1 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-ink-2 transition-[width] duration-500" style={{ width: `${percentage}%` }} /></div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

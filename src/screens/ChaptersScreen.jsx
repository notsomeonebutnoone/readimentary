import React from 'react';
import { ArrowRight, BookOpen, Check, ChevronLeft, FileWarning } from '../components/icons';
import AppBar from '../components/app/AppBar';

const WaitingCharacter = ({ color, delay, accessory }) => (
  <div
    className="chapter-wait-character"
    style={{ '--wait-color': color, '--wait-delay': `${delay}s` }}
    aria-hidden="true"
  >
    <svg viewBox="0 0 108 132" role="presentation">
      <ellipse className="chapter-wait-shadow" cx="54" cy="124" rx="30" ry="5" />
      <g className="chapter-wait-body">
        <path d="M29 59h50l8 62H21z" fill="#171717" stroke={color} strokeOpacity=".28" />
        <path d="M49 62h10l5 56H44z" fill={color} fillOpacity=".08" />
        <path d="M27 69 14 91M81 69l13 22" fill="none" stroke="#252525" strokeWidth="7" strokeLinecap="round" />
        {accessory === 'book' && (
          <g className="chapter-wait-prop">
            <path d="M34 82c8-3 14-1 20 4v25c-6-5-12-7-20-4z" fill="#78350f" stroke={color} strokeOpacity=".65" />
            <path d="M74 82c-8-3-14-1-20 4v25c6-5 12-7 20-4z" fill="#78350f" stroke={color} strokeOpacity=".65" />
          </g>
        )}
        {accessory === 'scanner' && (
          <g className="chapter-wait-prop">
            <rect x="31" y="84" width="46" height="25" rx="5" fill={color} fillOpacity=".08" stroke={color} strokeOpacity=".45" />
            <path className="chapter-wait-scan" d="M37 91h34" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <path d="M38 98h22M38 103h29" stroke={color} strokeOpacity=".25" />
          </g>
        )}
        {accessory === 'tablet' && (
          <g className="chapter-wait-prop">
            <rect x="33" y="80" width="42" height="32" rx="5" fill="#080808" stroke={color} strokeOpacity=".55" />
            <circle className="chapter-wait-ping" cx="54" cy="96" r="8" fill="none" stroke={color} strokeOpacity=".65" />
            <circle cx="54" cy="96" r="2.5" fill={color} />
          </g>
        )}
      </g>
      <g className="chapter-wait-head">
        <path d="M54 14V7M48 7h12" stroke={color} strokeOpacity=".5" strokeLinecap="round" />
        <rect x="22" y="17" width="64" height="48" rx="11" fill="#242424" stroke={color} strokeOpacity=".55" />
        <rect x="31" y="27" width="46" height="28" rx="7" fill="#050505" />
        <g className="chapter-wait-eyes" fill={color}>
          <rect x="39" y="39" width="9" height="4" rx="2" />
          <rect x="60" y="39" width="9" height="4" rx="2" />
        </g>
      </g>
    </svg>
  </div>
);

const ChapterParsingScene = ({ currentBook }) => {
  const parsedPages = Math.max(0, Number(currentBook.parsedPages) || 0);
  const totalPages = Math.max(0, Number(currentBook.totalPages) || 0);
  const progress = totalPages > 0
    ? Math.min(100, Math.max(0, (parsedPages / totalPages) * 100))
    : null;

  return (
    <div className="chapter-wait-panel card overflow-hidden">
      <style>{`
        @keyframes chapter-head-wait {
          0%, 16%, 72%, 100% { transform: translateY(0) rotate(0deg); }
          28% { transform: translateY(-4px) rotate(-3deg); }
          43% { transform: translateY(-2px) rotate(3deg); }
          57% { transform: translateY(-4px) rotate(-1deg); }
        }
        @keyframes chapter-body-breathe {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-2px); }
        }
        @keyframes chapter-eye-blink {
          0%, 42%, 47%, 76%, 81%, 100% { transform: scaleY(1); opacity: 1; }
          44%, 45%, 78%, 79% { transform: scaleY(.12); opacity: .65; }
        }
        @keyframes chapter-prop-wait {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-2px) rotate(1deg); }
        }
        @keyframes chapter-scan-pass {
          0% { transform: translateY(0); opacity: .2; }
          50% { transform: translateY(12px); opacity: 1; }
          100% { transform: translateY(0); opacity: .2; }
        }
        @keyframes chapter-ping {
          0%, 100% { transform: scale(.45); opacity: .85; }
          70% { transform: scale(1.35); opacity: 0; }
        }
        @keyframes chapter-progress-glow {
          0%, 100% { opacity: .65; }
          50% { opacity: 1; }
        }
        .chapter-wait-character { width: 72px; filter: drop-shadow(0 12px 18px rgba(0,0,0,.45)); }
        .chapter-wait-character svg { display: block; width: 100%; overflow: visible; }
        .chapter-wait-shadow { fill: #000; opacity: .52; animation: chapter-progress-glow 2.4s ease-in-out infinite; animation-delay: var(--wait-delay); }
        .chapter-wait-body { transform-box: fill-box; transform-origin: center bottom; animation: chapter-body-breathe 2.4s ease-in-out infinite; animation-delay: var(--wait-delay); }
        .chapter-wait-head { transform-box: fill-box; transform-origin: center bottom; animation: chapter-head-wait 3.2s ease-in-out infinite; animation-delay: var(--wait-delay); }
        .chapter-wait-eyes { transform-box: fill-box; transform-origin: center; animation: chapter-eye-blink 4.8s linear infinite; animation-delay: var(--wait-delay); }
        .chapter-wait-prop { transform-box: fill-box; transform-origin: center; animation: chapter-prop-wait 2.8s ease-in-out infinite; animation-delay: var(--wait-delay); }
        .chapter-wait-scan { animation: chapter-scan-pass 1.8s ease-in-out infinite; animation-delay: var(--wait-delay); }
        .chapter-wait-ping { transform-box: fill-box; transform-origin: center; animation: chapter-ping 1.8s ease-out infinite; animation-delay: var(--wait-delay); }
        @media (prefers-reduced-motion: reduce) {
          .chapter-wait-panel * { animation-duration: 1ms !important; animation-iteration-count: 1 !important; }
        }
      `}</style>
      <div className="grid md:grid-cols-[1fr_auto] gap-5 items-center p-5 sm:p-6">
        <div>
          <p className="flex items-center gap-2 text-[13px] text-muted"><span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" /> Finding chapters</p>
          <h2 className="mt-2 text-[18px] font-semibold text-ink">The reading crew is working ahead.</h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-muted">We are pulling out the text and looking for chapter headings. You can start reading the parts that are ready below.</p>
        </div>
        <div className="flex items-end justify-center gap-1.5 px-3" aria-label="Three characters waiting while the PDF is read">
          <WaitingCharacter color="#fbbf24" delay={0} accessory="book" />
          <WaitingCharacter color="#2dd4bf" delay={0.35} accessory="scanner" />
          <WaitingCharacter color="#f472b6" delay={0.7} accessory="tablet" />
        </div>
      </div>
      <div className="border-t border-line px-5 sm:px-6 py-4">
        <div className="flex items-center justify-between gap-4 mb-2 text-[13px] tabular">
          <span className="text-muted">Page {parsedPages.toLocaleString()} of {totalPages ? totalPages.toLocaleString() : '…'}</span>
          <span className="text-ink-2">{progress === null ? 'Scanning' : `${Math.round(progress)}%`}</span>
        </div>
        <div
          className="h-1 rounded-full bg-line overflow-hidden"
          role="progressbar"
          aria-label="PDF reading progress"
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={progress === null ? undefined : Math.round(progress)}
          aria-valuetext={progress === null ? 'Scanning document pages' : undefined}
        >
          {progress !== null && <div className="h-full rounded-full bg-ink-2 transition-[width] duration-500 ease-out" style={{ width: `${progress}%` }} />}
        </div>
      </div>
    </div>
  );
};

export default function ChaptersScreen({ currentBook, chapterProgressMap, startChapter, navigateTo }) {
  if (!currentBook) return null;

  const chapters = currentBook.chapters || [];
  const isProcessing = currentBook.status === 'processing';
  const isLegacyFallback = chapters.length === 1
    && String(chapters[0]?.id || '') === 'ch-0'
    && String(chapters[0]?.title || '').trim().toLowerCase() === 'start of document';
  const hasDetectedChapters = !isLegacyFallback
    && chapters.some((chapter) => !String(chapter?.id || '').endsWith('-live'));
  const readFullDocument = () => startChapter({
    id: `${currentBook.id}-full-document`,
    title: currentBook.title,
    startIndex: 0,
    wordCount: currentBook.words?.length || 0
  });

  const wordCount = (currentBook.words?.length || 0).toLocaleString();

  return (
    <div className="min-h-screen bg-canvas">
      <AppBar onHome={() => navigateTo('home')}>
        <button type="button" onClick={() => navigateTo('library')} className="btn btn-ghost btn-sm"><ChevronLeft size={16} /> Library</button>
      </AppBar>

      <main className="mx-auto max-w-3xl px-4 sm:px-6 pt-10 sm:pt-14 pb-20">
        <p className="eyebrow">{isProcessing ? 'Finding chapters' : hasDetectedChapters ? `${chapters.length} chapters` : 'Ready to read'}</p>
        <h1 className="mt-1 display text-[1.75rem] sm:text-[2.25rem] break-words">{currentBook.title}</h1>
        <p className="mt-2 text-[14px] text-muted tabular">
          {isProcessing
            ? `Reading page ${currentBook.parsedPages || 1} of ${currentBook.totalPages || '…'} · ${wordCount} words ready`
            : `${wordCount} words · ${currentBook.totalPages || currentBook.parsedPages || '—'} pages`}
        </p>

        {isProcessing && <div className="mt-8"><ChapterParsingScene currentBook={currentBook} /></div>}

        {!isProcessing && !hasDetectedChapters ? (
          <div className="mt-8 card p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row gap-5 sm:items-start">
              <span className="w-11 h-11 shrink-0 rounded-lg bg-raised flex items-center justify-center text-ink-2"><FileWarning size={20} /></span>
              <div className="flex-1">
                <h2 className="text-[18px] font-semibold text-ink">No chapter headings found in this PDF.</h2>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">The import worked. Scanned pages, image-only pages and headings that are not stored as text can hide chapters. You can still read the whole document from the start.</p>
                <button type="button" onClick={readFullDocument} disabled={!currentBook.words?.length} className="mt-5 btn btn-primary">
                  <BookOpen size={18} /> Read the whole document <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <ol className="mt-8 card overflow-hidden">
            {chapters.map((ch, idx) => {
              const chapterProgress = chapterProgressMap[ch.id] || 0;
              const isCompleted = chapterProgress >= 100;
              return (
                <li key={ch.id} className="border-b border-line last:border-b-0">
                  <button type="button" onClick={() => startChapter(ch)} aria-label={`Read ${ch.title}`} className="group w-full text-left px-4 sm:px-5 py-4 flex items-center gap-4 hover:bg-raised transition-colors">
                    <span className="w-7 shrink-0 text-[13px] text-faint tabular">{(idx + 1).toString().padStart(2, '0')}</span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-[15px] ${isCompleted ? 'text-muted' : 'text-ink'}`} title={ch.title}>{ch.title}</span>
                      {chapterProgress > 0 && !isCompleted && (
                        <span className="mt-2 flex items-center gap-3">
                          <span className="flex-1 max-w-xs h-1 rounded-full bg-line overflow-hidden"><span className="block h-full rounded-full bg-ink-2" style={{ width: `${chapterProgress}%` }} /></span>
                          <span className="text-[12px] text-muted tabular">{Math.round(chapterProgress)}%</span>
                        </span>
                      )}
                    </span>
                    {isCompleted
                      ? <span className="chip chip-positive shrink-0"><Check size={14} /> Read</span>
                      : <ArrowRight size={18} className="shrink-0 text-faint group-hover:text-ink transition-colors" />}
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </main>
    </div>
  );
}

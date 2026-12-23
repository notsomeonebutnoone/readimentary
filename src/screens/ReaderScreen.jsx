import React, { useRef, useState } from 'react';
import { ChevronLeft, Settings, RotateCcw, Pause, Play, Home } from '../components/icons';
import PDFViewer from '../components/app/PDFViewer';

export default function ReaderScreen({
  currentBook,
  currentChapter,
  currentIndex,
  words,
  fontSize,
  fontFamily,
  wpm,
  setWpm,
  progress,
  parsedContext,
  isPlaying,
  setIsPlaying,
  setShowSettings,
  setCurrentIndexWithTracking,
  onSeekWord,
  navigateTo,
  renderWord
}) {
  const splitContainerRef = useRef(null);
  const [pdfPanePercent, setPdfPanePercent] = useState(() => {
    const saved = Number(window.localStorage.getItem('readimentary-reader-split'));
    return Number.isFinite(saved) && saved >= 25 && saved <= 75 ? saved : 55;
  });
  const [playerHeight, setPlayerHeight] = useState(() => {
    const saved = Number(window.localStorage.getItem('readimentary-player-height'));
    const phone = window.innerWidth < 768;
    const preferred = Number.isFinite(saved) && saved >= 230 ? saved : (phone ? 260 : 410);
    return Math.max(phone ? 200 : 230, Math.min(window.innerHeight * (phone ? 0.42 : 0.7), preferred));
  });

  const setSplit = (nextPercent) => {
    const clamped = Math.max(25, Math.min(75, nextPercent));
    setPdfPanePercent(clamped);
    window.localStorage.setItem('readimentary-reader-split', String(clamped));
  };

  const beginSplitResize = (event) => {
    if (window.innerWidth < 768) return;
    event.preventDefault();
    const container = splitContainerRef.current;
    if (!container) return;

    const resize = (pointerEvent) => {
      const bounds = container.getBoundingClientRect();
      setSplit(((pointerEvent.clientX - bounds.left) / bounds.width) * 100);
    };
    const stop = () => {
      window.removeEventListener('pointermove', resize);
      window.removeEventListener('pointerup', stop);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', resize);
    window.addEventListener('pointerup', stop, { once: true });
  };

  const handleSplitKeyDown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    setSplit(pdfPanePercent + (event.key === 'ArrowRight' ? 2 : -2));
  };

  const setPlayerSize = (nextHeight) => {
    const phone = window.innerWidth < 768;
    const maximum = Math.max(260, window.innerHeight * (phone ? 0.6 : 0.7));
    const clamped = Math.max(phone ? 200 : 230, Math.min(maximum, nextHeight));
    setPlayerHeight(clamped);
    window.localStorage.setItem('readimentary-player-height', String(clamped));
  };

  const beginPlayerResize = (event) => {
    event.preventDefault();
    const resize = (pointerEvent) => setPlayerSize(window.innerHeight - pointerEvent.clientY);
    const stop = () => {
      window.removeEventListener('pointermove', resize);
      window.removeEventListener('pointerup', stop);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('pointermove', resize);
    window.addEventListener('pointerup', stop, { once: true });
  };

  const handlePlayerResizeKeyDown = (event) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    setPlayerSize(playerHeight + (event.key === 'ArrowUp' ? 20 : -20));
  };

  const hasPdf = Boolean(currentBook?.pdfUrl || currentBook?.pdfData);

  return (
    <div className="theme-dark h-dvh flex flex-col bg-canvas overflow-hidden">
      <header className="h-14 sm:h-16 flex-none px-2 sm:px-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-line">
        <button type="button" onClick={() => navigateTo('chapters')} aria-label="Back to chapters" className="btn btn-ghost btn-sm">
          <ChevronLeft size={16} /> <span className="hidden sm:inline">Chapters</span>
        </button>
        <div className="min-w-0 text-center">
          <div className="text-[12px] text-muted truncate">{currentBook?.title}</div>
          <h1 className="text-[14px] font-medium text-ink truncate" title={currentChapter?.title}>{currentChapter?.title}</h1>
        </div>
        <button type="button" onClick={() => setShowSettings(true)} aria-label="Reader settings" className="btn btn-ghost btn-icon btn-sm">
          <Settings size={18} />
        </button>
      </header>

      <div ref={splitContainerRef} className="flex-1 flex flex-col md:flex-row overflow-hidden min-h-0">
        {hasPdf && (
          <div
            className="h-[34%] sm:h-[42%] md:h-full w-full md:w-[var(--pdf-pane-width)] md:flex-none min-h-0 border-b md:border-b-0 border-line bg-surface"
            style={{ '--pdf-pane-width': `${pdfPanePercent}%` }}
          >
            <PDFViewer
              pdfUrl={currentBook.pdfUrl}
              pdfData={currentBook.pdfData}
              currentWordIndex={currentIndex}
              totalWords={words.length}
              pageWordMap={currentBook.pageWordMap}
              wordToPage={currentBook.wordToPage}
              onSeekWord={onSeekWord}
            />
          </div>
        )}

        {hasPdf && (
          <div
            role="separator"
            aria-label="Resize PDF and speed reader panes"
            aria-orientation="vertical"
            aria-valuemin={25}
            aria-valuemax={75}
            aria-valuenow={Math.round(pdfPanePercent)}
            tabIndex={0}
            onPointerDown={beginSplitResize}
            onKeyDown={handleSplitKeyDown}
            className="group relative z-30 hidden md:flex w-2 flex-none cursor-col-resize items-center justify-center border-x border-line hover:bg-raised focus-visible:bg-raised"
            title="Drag to resize panels"
          >
            <span className="h-8 w-1 rounded-full bg-line-strong transition-colors group-hover:bg-muted group-focus-visible:bg-muted" />
          </div>
        )}

        <main className={`min-w-0 min-h-0 flex-1 flex flex-col items-center justify-center relative ${hasPdf ? '' : 'w-full'}`}>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
            <div className="relative w-full max-w-4xl h-[120px]">
              <span className="absolute top-0 left-1/2 h-4 w-px bg-line-strong" />
              <span className="absolute bottom-0 left-1/2 h-4 w-px bg-line-strong" />
            </div>
          </div>

          <div style={{ fontSize: `min(${fontSize}px, 13vw)`, fontFamily }} className="relative z-10 w-full max-w-5xl text-center leading-none tracking-tighter px-4 sm:px-8">
            {renderWord()}
          </div>
        </main>
      </div>

      <div
        role="separator"
        aria-label="Resize player controls"
        aria-orientation="horizontal"
        aria-valuemin={230}
        aria-valuemax={Math.round(window.innerHeight * 0.7)}
        aria-valuenow={Math.round(playerHeight)}
        tabIndex={0}
        onPointerDown={beginPlayerResize}
        onKeyDown={handlePlayerResizeKeyDown}
        className="group relative z-40 flex h-4 flex-none touch-none cursor-row-resize items-center justify-center border-t border-line hover:bg-raised focus-visible:bg-raised"
        title="Drag to resize player"
      >
        <span className="h-1 w-8 rounded-full bg-line-strong transition-colors group-hover:bg-muted group-focus-visible:bg-muted" />
      </div>

      <footer
        className="safe-bottom flex-none overflow-y-auto overscroll-contain bg-surface"
        style={{ height: `${playerHeight}px` }}
      >
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 pt-4 pb-6 space-y-5">
          <div>
            <div className="flex items-baseline justify-between text-[13px]">
              <span className="text-muted">Chapter progress</span>
              <span className="text-ink tabular">{Math.round(progress)}%</span>
            </div>
            <div className="mt-2 h-1 bg-line rounded-full overflow-hidden">
              <div className="h-full bg-ink-2 rounded-full transition-[width] duration-300" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="flex justify-end">
              <button type="button" onClick={() => setCurrentIndexWithTracking(currentChapter.startIndex)} className="btn btn-ghost btn-icon" title="Restart chapter" aria-label="Restart chapter">
                <RotateCcw size={20} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-16 h-16 shrink-0 rounded-full bg-ink text-canvas flex items-center justify-center transition-transform duration-150 active:scale-[0.96] hover:bg-white"
            >
              {isPlaying ? <Pause size={28} fill /> : <Play size={28} fill className="ml-0.5" />}
            </button>
            <div>
              <button type="button" onClick={() => { setIsPlaying(false); navigateTo('library'); }} className="btn btn-ghost btn-icon" title="Back to library" aria-label="Back to library">
                <Home size={20} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label htmlFor="reader-wpm" className="text-[13px] text-muted shrink-0">Pace</label>
            <input id="reader-wpm" type="range" min="100" max="1000" step="10" value={wpm} onChange={(e) => setWpm(parseInt(e.target.value, 10))} className="wpm-slider flex-1" aria-label="Words per minute" />
            <span className="w-20 text-right text-[15px] text-ink tabular">{wpm} <span className="text-[12px] text-muted">WPM</span></span>
          </div>

          <div className="card-inset p-4">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-muted">Source text</span>
              {!hasPdf && <span className="text-faint">PDF not available</span>}
            </div>
            <p className="mt-2 text-[14px] leading-relaxed text-ink-2">{parsedContext || 'No text yet.'}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

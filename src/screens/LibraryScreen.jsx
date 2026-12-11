import React from 'react';
import { Upload, Loader2, Book, Trash2, ArrowRight, LayoutDashboard, Zap } from 'lucide-react';
import { FREE_BOOK_LIMIT, isPro, isServerAccount } from '../lib/plans';
import ReadimentaryButton from '../components/app/ReadimentaryButton';
import { BrandLockup } from '../components/BrandMark';

export default function LibraryScreen({
  isTransitioning,
  isImporting,
  fileInputRef,
  onUploadClick,
  onDashboardClick,
  onHomeClick,
  onFileUpload,
  library,
  onBookClick,
  onDeleteBook,
  user = null,
  onUpgrade = () => {}
}) {
  const showPlan = isServerAccount(user);
  const pro = isPro(user);
  return (
    <div className={`min-h-screen bg-[#050505] transition-opacity duration-400 ${isTransitioning ? 'opacity-0' : 'opacity-100'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-20">
        <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-5 mb-10 sm:mb-16">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 flex-1 min-w-0">
            <button type="button" onClick={onHomeClick} className="flex items-center" aria-label="Return to home">
              <BrandLockup size={22} />
            </button>
            {showPlan && (pro ? (
              <span className="rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-300">Pro</span>
            ) : (
              <button onClick={onUpgrade} className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-teal-300 hover:bg-teal-500/20 transition-colors" title="Upgrade to Pro">
                <Zap size={11} /> Free · {Math.min(library.length, FREE_BOOK_LIMIT)}/{FREE_BOOK_LIMIT} book · Upgrade
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-3 sm:gap-4">
            <div className="relative block sm:inline-block group">
              <button
                onClick={onUploadClick}
                disabled={isImporting}
                className="relative z-10 w-full flex items-center justify-center gap-2 sm:gap-3 backdrop-blur-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 px-3 sm:px-8 py-3 sm:py-4 font-bold tracking-[0.14em] sm:tracking-[0.2em] transition-all duration-300 hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 text-[11px] sm:text-xs uppercase"
              >
                {isImporting ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}
                IMPORT
              </button>
              <div className="absolute inset-0 border border-amber-500/10 translate-x-1.5 translate-y-1.5 z-0 transition-transform duration-300 group-hover:translate-x-2 group-hover:translate-y-2" />
            </div>

            <div className="relative block sm:inline-block group">
              <button
                onClick={onDashboardClick}
                className="relative z-10 w-full flex items-center justify-center gap-2 sm:gap-3 backdrop-blur-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 px-3 sm:px-8 py-3 sm:py-4 font-bold tracking-[0.14em] sm:tracking-[0.2em] transition-all duration-300 hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 text-[11px] sm:text-xs uppercase"
                title="Open dashboard"
              >
                <LayoutDashboard size={16} className="shrink-0" />
                <span className="hidden min-[380px]:inline">DASHBOARD</span><span className="min-[380px]:hidden">STATS</span>
              </button>
              <div className="absolute inset-0 border border-amber-500/10 translate-x-1.5 translate-y-1.5 z-0 transition-transform duration-300 group-hover:translate-x-2 group-hover:translate-y-2" />
            </div>

            <div className="relative block sm:inline-block group">
              <button
                onClick={onHomeClick}
                className="relative z-10 w-full flex items-center justify-center gap-2 sm:gap-3 backdrop-blur-xl border border-amber-500/30 bg-amber-500/10 text-amber-500 px-3 sm:px-8 py-3 sm:py-4 font-bold tracking-[0.14em] sm:tracking-[0.2em] transition-all duration-300 hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 text-[11px] sm:text-xs uppercase"
                title="Return to home"
              >
                HOME
              </button>
              <div className="absolute inset-0 border border-amber-500/10 translate-x-1.5 translate-y-1.5 z-0 transition-transform duration-300 group-hover:translate-x-2 group-hover:translate-y-2" />
            </div>
          </div>
          <input type="file" ref={fileInputRef} className="hidden" accept=".pdf" onChange={onFileUpload} />
        </header>

        <div className="mb-10 sm:mb-16 text-center pt-4 sm:pt-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[0.3em] sm:tracking-[0.4em] text-white mb-4 uppercase">Library</h2>
          <div className="w-24 h-[1px] bg-amber-500 mx-auto mb-6" />
          <p className="text-white/40 text-[11px] tracking-[0.3em] uppercase">Your document collection</p>
        </div>

        <div className="space-y-4">
          {library.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32">
              <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center text-amber-500/50 mb-6 border border-amber-500/20">
                <Book size={40} />
              </div>
              <h3 className="text-xl font-bold text-white/60 mb-2 tracking-[0.2em] uppercase">No documents yet</h3>
              <p className="text-sm text-white/40 mb-8 tracking-[0.2em] uppercase">Import a PDF to start reading</p>
              <ReadimentaryButton onClick={onUploadClick}>
                <Upload size={18} /> UPLOAD PDF <ArrowRight size={18} />
              </ReadimentaryButton>
            </div>
          ) : (
            library.map((book) => (
              <div
                key={book.id}
                onClick={() => onBookClick(book)}
                onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onBookClick(book); } }}
                role="button"
                tabIndex={0}
                aria-label={`Open ${book.title}`}
                className="group bg-white/[0.04] backdrop-blur-xl border border-white/10 hover:border-amber-500/30 p-4 sm:p-6 rounded-2xl cursor-pointer transition-all duration-300 flex justify-between items-center gap-3 hover:bg-white/[0.07]"
              >
                <div className="flex items-center gap-4 sm:gap-6 min-w-0">
                  <div className="w-11 h-11 sm:w-14 sm:h-14 shrink-0 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500 transition-all group-hover:bg-amber-500/20 group-hover:scale-105 border border-amber-500/20">
                    <Book size={22} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-semibold leading-snug group-hover:text-amber-400 transition-colors text-white break-words line-clamp-2">{book.title}</h3>
                    <p className="text-[11px] text-white/45 font-mono tabular tracking-[0.16em] uppercase mt-2">
                      {(book.words?.length || 0).toLocaleString()} words
                      {book.status === 'processing' && ` · parsing ${book.parsedPages || 0}/${book.totalPages || '…'} pages`}
                    </p>
                  </div>
                </div>
                <button
                  onClick={(e) => onDeleteBook(e, book.id)}
                  className="hover-reveal shrink-0 p-3 text-white/40 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 border border-transparent hover:border-red-500/20"
                  aria-label={`Delete ${book.title}`}
                >
                  <Trash2 size={20} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

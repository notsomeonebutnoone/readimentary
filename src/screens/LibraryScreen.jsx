import React from 'react';
import { Upload, Loader2, Book, Trash2, ArrowRight, LayoutDashboard, Zap, Swords } from '../components/icons';
import { FREE_BOOK_LIMIT, isPro, isServerAccount } from '../lib/plans';
import AppBar, { PageHeader } from '../components/app/AppBar';

export default function LibraryScreen({
  isTransitioning,
  isImporting,
  fileInputRef,
  onUploadClick,
  onDashboardClick,
  onHomeClick,
  onBattleClick,
  onFileUpload,
  library,
  onBookClick,
  onDeleteBook,
  user = null,
  onUpgrade = () => {}
}) {
  const showPlan = isServerAccount(user);
  const pro = isPro(user);
  const used = Math.min(library.length, FREE_BOOK_LIMIT);

  return (
    <div className={`min-h-screen bg-canvas transition-opacity duration-400 ${isTransitioning ? 'opacity-0' : 'opacity-100'}`}>
      <AppBar onHome={onHomeClick}>
        {onBattleClick && <button type="button" onClick={onBattleClick} className="btn btn-ghost btn-sm hidden sm:inline-flex"><Swords size={16} /> Battle</button>}
        <button type="button" onClick={onDashboardClick} className="btn btn-ghost btn-sm"><LayoutDashboard size={16} /> <span className="hidden min-[420px]:inline">Dashboard</span></button>
        <button type="button" onClick={onUploadClick} disabled={isImporting} className="btn btn-primary btn-sm">
          {isImporting ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} Import PDF
        </button>
      </AppBar>
      <input type="file" ref={fileInputRef} className="hidden" accept=".pdf" onChange={onFileUpload} />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-14 pb-20">
        <PageHeader
          eyebrow="Library"
          title="Your books"
          text={library.length ? `${library.length} ${library.length === 1 ? 'document' : 'documents'}` : 'Import a PDF to start reading.'}
          action={showPlan && (pro
            ? <span className="chip">Pro</span>
            : (
              <button type="button" onClick={onUpgrade} className="card-inset px-4 py-3 flex items-center gap-3 text-left hover:bg-hover transition-colors">
                <span>
                  <span className="block text-[13px] text-muted">Free plan · <span className="tabular">{used} of {FREE_BOOK_LIMIT}</span> book</span>
                  <span className="mt-1.5 block h-1 w-40 rounded-full bg-line overflow-hidden"><span className="block h-full bg-ink-2" style={{ width: `${(used / FREE_BOOK_LIMIT) * 100}%` }} /></span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink"><Zap size={16} className="text-accent" /> Upgrade</span>
              </button>
            ))}
        />

        <div className="mt-8 sm:mt-10">
          {library.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line-strong px-6 py-16 sm:py-20 flex flex-col items-center text-center">
              <span className="w-12 h-12 rounded-xl bg-raised flex items-center justify-center text-muted"><Book size={24} /></span>
              <h2 className="mt-5 text-[18px] font-semibold text-ink">No documents yet</h2>
              <p className="mt-1.5 max-w-sm text-[15px] text-muted">Drop in a book, paper or report as a PDF. It stays on this device.</p>
              <button type="button" onClick={onUploadClick} disabled={isImporting} className="mt-6 btn btn-primary">
                {isImporting ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />} Import a PDF <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {library.map((book) => {
                const total = book.words?.length || 0;
                const done = total ? Math.min(100, Math.round(((book.currentIndex || 0) / total) * 100)) : 0;
                return (
                  <li key={book.id} className="group relative card hover:bg-raised transition-colors">
                    <button type="button" onClick={() => onBookClick(book)} aria-label={`Open ${book.title}`} className="w-full text-left p-4 sm:p-5 pr-16 flex items-center gap-4 min-w-0">
                      <span className="w-11 h-11 shrink-0 rounded-lg bg-raised group-hover:bg-hover flex items-center justify-center text-ink-2 transition-colors"><Book size={20} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium text-ink leading-snug line-clamp-2 break-words">{book.title}</span>
                        <span className="mt-1 block text-[13px] text-muted tabular">
                          {book.status === 'processing'
                            ? `Reading pages ${book.parsedPages || 0} of ${book.totalPages || '…'}`
                            : `${total.toLocaleString()} words${done ? ` · ${done}% read` : ''}`}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(event) => onDeleteBook(event, book.id)}
                      className="btn btn-ghost btn-icon btn-sm absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-negative sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
                      aria-label={`Delete ${book.title}`}
                    >
                      <Trash2 size={18} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}

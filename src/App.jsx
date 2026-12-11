import React, { useEffect, useMemo, useRef, useState } from 'react';
import Landing from './Landing';
import LibraryScreen from './screens/LibraryScreen';
import DashboardScreen from './screens/DashboardScreen';
import ChaptersScreen from './screens/ChaptersScreen';
import ReaderScreen from './screens/ReaderScreen';
import SettingsModal from './components/app/SettingsModal';
import UpgradeModal from './components/app/UpgradeModal';
import { api } from './lib/apiClient';
import { hasPendingClaim } from './lib/battleClaim';
import { takePendingUpgrade } from './lib/pendingUpgrade';
import { FREE_BOOK_LIMIT, isServerAccount } from './lib/plans';
import { ensurePdfJsLoaded } from './lib/pdfEngine';
import { parsePdfProgressively } from './lib/progressivePdfParser';
import { savePdfBlob, loadPdfBlob, deletePdfBlob } from './lib/pdfBlobStore';
import {
  getUserId,
  loadSettings,
  saveSettings,
  loadLibrary,
  saveLibrary,
  createDefaultAnalytics,
  loadAnalytics,
  saveAnalytics
} from './lib/appStorage';

export default function App() {
  const [screen, setScreen] = useState('home');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [library, setLibrary] = useState([]);
  const [currentBook, setCurrentBook] = useState(null);
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentChapter, setCurrentChapter] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [chapterProgressMap, setChapterProgressMap] = useState({});
  const [readingStats, setReadingStats] = useState(createDefaultAnalytics());
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [authStatus, setAuthStatus] = useState('unauthenticated');
  const [loginRequestKey, setLoginRequestKey] = useState(0);
  const [authProviders, setAuthProviders] = useState(null);
  const [upgradeState, setUpgradeState] = useState({ open: false, reason: '' });
  const [notice, setNotice] = useState('');

  const [wpm, setWpm] = useState(350);
  const [fontSize, setFontSize] = useState(56);
  const [fontFamily, setFontFamily] = useState('ui-serif');
  const [showORP, setShowORP] = useState(true);

  const intervalRef = useRef(null);
  const fileInputRef = useRef(null);
  const userIdRef = useRef(null);
  const statsBufferRef = useRef({ ms: 0, words: 0 });
  const prevReaderPlayingRef = useRef(false);

  const fonts = [
    { name: 'Classic Serif', value: 'ui-serif, Georgia, serif' },
    { name: 'Modern Sans', value: 'ui-sans-serif, system-ui, sans-serif' },
    { name: 'Monospace', value: 'ui-monospace, SFMono-Regular, monospace' },
    { name: 'Elegant', value: '"Times New Roman", serif' }
  ];

  const setCurrentIndexWithTracking = (nextIndex) => {
    setCurrentIndex((prevIndex) => (typeof nextIndex === 'function' ? nextIndex(prevIndex) : nextIndex));
  };

  const flushStatsBuffer = () => {
    const { ms, words: advancedWords } = statsBufferRef.current;
    if (ms <= 0 && advancedWords <= 0) return;
    const dayKey = new Date().toISOString().slice(0, 10);
    setReadingStats((prev) => ({
      ...prev,
      totalReadingMs: prev.totalReadingMs + ms,
      totalWordsAdvanced: prev.totalWordsAdvanced + advancedWords,
      dailyMs: {
        ...(prev.dailyMs || {}),
        [dayKey]: (prev.dailyMs?.[dayKey] || 0) + ms
      },
      dailyWords: {
        ...(prev.dailyWords || {}),
        [dayKey]: (prev.dailyWords?.[dayKey] || 0) + advancedWords
      }
    }));
    statsBufferRef.current = { ms: 0, words: 0 };
  };

  const navigateTo = (nextScreen, { replace = false } = {}) => {
    setScreen(nextScreen);
    const state = { screen: nextScreen };
    if (replace) {
      window.history.replaceState(state, '', window.location.pathname);
    } else {
      window.history.pushState(state, '', window.location.pathname);
    }
  };

  useEffect(() => {
    ensurePdfJsLoaded().catch(() => {});

    const s = loadSettings();
    setWpm(s.wpm);
    setFontSize(s.fontSize);
    setFontFamily(s.fontFamily);
    setShowORP(s.showORP);
  }, []);

  useEffect(() => {
    // Keep a shared reading-battle link in the address bar so a refresh rejoins it.
    const battle = new URLSearchParams(window.location.search).get('battle');
    window.history.replaceState({ screen: 'home' }, '', `${window.location.pathname}${battle ? `?battle=${encodeURIComponent(battle)}` : ''}`);
  }, []);

  const openUpgrade = (reason = '') => setUpgradeState({ open: true, reason });

  const loadWorkspaceFor = (nextUser) => {
    setUser(nextUser);
    setAuthStatus('authenticated');
    userIdRef.current = nextUser.id;
    const localLibrary = loadLibrary(nextUser.id);
    setLibrary(localLibrary);
    setReadingStats(loadAnalytics(nextUser.id));
    if (isServerAccount(nextUser)) {
      // Free a server-side slot for any book that no longer exists on this device.
      const localIds = new Set(localLibrary.map((book) => book.id));
      api.listBooks()
        .then(({ books }) => Promise.all(books.filter((book) => !localIds.has(book.id)).map((book) => api.deleteBook(book.id))))
        .catch(() => {});
    }
  };

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const checkoutResult = params.get('checkout');
    const paymentId = params.get('payment_id');
    const authResult = params.get('auth');
    if (params.has('checkout') || params.has('auth')) window.history.replaceState({ screen: 'home' }, '', window.location.pathname);
    if (authResult === 'error') { setAuthError('Google sign-in did not complete. Please try again.'); setLoginRequestKey((key) => key + 1); }

    api.providers().then(({ providers }) => { if (!cancelled) setAuthProviders(providers); }).catch(() => {});

    const restore = async () => {
      // Back from checkout: confirm the payment with the server straight away rather than waiting for the webhook.
      if (checkoutResult === 'success' && paymentId) await api.verifyPayment(paymentId).catch(() => {});
      let attempts = checkoutResult === 'success' ? 6 : 1;
      while (attempts > 0 && !cancelled) {
        attempts -= 1;
        try {
          const { user: serverUser } = await api.me();
          if (cancelled) return;
          loadWorkspaceFor(serverUser);
          if (authResult === 'success') {
            if (takePendingUpgrade() && !serverUser.isPaid) { openUpgrade(); return; }
            if (!hasPendingClaim()) navigateTo('library');
            return;
          }
          if (checkoutResult === 'success') {
            if (serverUser.isPaid) { setNotice('Pro is active. Your library is now unlimited.'); return; }
            if (attempts === 0) setNotice('We are still confirming your payment. Pro switches on as soon as it clears; refresh in a minute.');
          } else return;
        } catch {
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    };
    restore();
    if (checkoutResult === 'cancelled') setNotice('Checkout cancelled. You have not been charged.');
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(''), 6000);
    return () => clearTimeout(id);
  }, [notice]);

  useEffect(() => {
    const onPopState = (event) => {
      const nextScreen = event.state?.screen;
      if (!nextScreen) return;
      if (nextScreen !== 'home' && !user) {
        setScreen('home');
        setLoginRequestKey((key) => key + 1);
        return;
      }
      setIsPlaying(false);
      setShowSettings(false);
      setScreen(nextScreen);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [user]);

  useEffect(() => {
    const defaultTitle = 'Readimentary';
    if (screen === 'home') {
      document.title = 'Readimentary | Landing';
      return;
    }
    if (screen === 'library') {
      document.title = 'Readimentary | Library';
      return;
    }
    if (screen === 'dashboard') {
      document.title = 'Readimentary | Dashboard';
      return;
    }
    if (screen === 'chapters') {
      const bookTitle = currentBook?.title ? ` - ${currentBook.title}` : '';
      document.title = `Readimentary | Chapters${bookTitle}`;
      return;
    }
    if (screen === 'reader') {
      const chapterTitle = currentChapter?.title || currentBook?.title || 'Reader';
      document.title = `Readimentary | Reading: ${chapterTitle}`;
      return;
    }
    document.title = defaultTitle;
  }, [screen, currentBook?.title, currentChapter?.title]);

  useEffect(() => {
    if (screen !== 'reader') return;
    const onKeyDown = (event) => {
      if (event.code !== 'Space') return;
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || event.target?.isContentEditable) return;
      event.preventDefault();
      setIsPlaying((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen]);

  useEffect(() => {
    saveSettings({ wpm, fontSize, fontFamily, showORP });
  }, [wpm, fontSize, fontFamily, showORP]);

  useEffect(() => {
    if (userIdRef.current) saveAnalytics(userIdRef.current, readingStats);
  }, [readingStats]);

  useEffect(() => {
    if (userIdRef.current) saveLibrary(userIdRef.current, library);
  }, [library]);

  useEffect(() => {
    if (!currentBook || !userIdRef.current) return;
    const updatedBook = { ...currentBook, currentIndex, chapterProgressMap };
    setLibrary((prevLibrary) => prevLibrary.map((book) => (book.id === currentBook.id ? updatedBook : book)));
  }, [currentIndex, chapterProgressMap, currentBook]);

  useEffect(() => {
    if (!currentChapter || words.length === 0) return;
    const chapterStart = currentChapter.startIndex;
    const chapterEnd = currentChapter.startIndex + currentChapter.wordCount;
    if (currentIndex < chapterStart || currentIndex > chapterEnd) return;

    const pct = Math.max(0, Math.min(100, ((currentIndex - chapterStart) / currentChapter.wordCount) * 100));
    setChapterProgressMap((prev) => {
      const prevPct = prev[currentChapter.id] || 0;
      const nextPct = Math.max(prevPct, pct);
      return nextPct === prevPct ? prev : { ...prev, [currentChapter.id]: nextPct };
    });
  }, [currentIndex, currentChapter, words.length]);

  const msPerWord = 60000 / wpm;
  useEffect(() => {
    if (!isPlaying || words.length === 0) return;
    let lastTime = performance.now();
    let accumulated = 0;

    const advance = (currentTime) => {
      const delta = currentTime - lastTime;
      lastTime = currentTime;
      accumulated += delta;
      if (accumulated >= msPerWord) {
        accumulated -= msPerWord;
        setCurrentIndexWithTracking((prev) => {
          const chapterEnd = currentChapter ? currentChapter.startIndex + currentChapter.wordCount : words.length;
          if (prev >= chapterEnd - 1) {
            setIsPlaying(false);
            return prev;
          }
          statsBufferRef.current.ms += msPerWord;
          statsBufferRef.current.words += 1;
          return prev + 1;
        });
      }
      if (isPlaying) intervalRef.current = requestAnimationFrame(advance);
    };

    intervalRef.current = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(intervalRef.current);
  }, [isPlaying, msPerWord, words.length, currentChapter]);

  useEffect(() => {
    if (screen === 'reader' && isPlaying && !prevReaderPlayingRef.current) {
      setReadingStats((prev) => ({ ...prev, totalSessions: prev.totalSessions + 1 }));
    }
    prevReaderPlayingRef.current = isPlaying;
  }, [isPlaying, screen]);

  useEffect(() => {
    if (!(screen === 'reader' && isPlaying)) {
      flushStatsBuffer();
      return;
    }
    const flushId = setInterval(() => flushStatsBuffer(), 1000);
    return () => {
      clearInterval(flushId);
      flushStatsBuffer();
    };
  }, [screen, isPlaying]);

  const handleFileUpload = async (e) => {
    if (!user) {
      setScreen('home');
      setLoginRequestKey((key) => key + 1);
      if (e.target) e.target.value = '';
      return;
    }
    const file = e.target.files?.[0];
    if (!file) return;
    const bookId = crypto.randomUUID?.() || Date.now().toString();
    const title = file.name.replace(/\.pdf$/i, '');
    if (isServerAccount(user)) {
      try {
        await api.registerBook({ id: bookId, title });
      } catch (err) {
        if (e.target) e.target.value = '';
        if (err.code === 'PAYMENT_REQUIRED') {
          openUpgrade(`The free plan holds ${FREE_BOOK_LIMIT} book at a time. Go Pro to keep your whole library here.`);
        } else {
          setAuthError(err.message || 'The book could not be added.');
        }
        return;
      }
    }
    setIsImporting(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const bufferForViewer = arrayBuffer.slice(0);
      const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(blob);
      await savePdfBlob(bookId, blob).catch(() => {});
      let opened = false;
      const applySnapshot = (snapshot, final = false) => {
        const chapters = final ? snapshot.chapters : [{ id: `${bookId}-live`, title: 'Live extraction', startIndex: 0, wordCount: snapshot.words.length }];
        const bookData = { id: bookId, title, ...snapshot, chapters, pdfUrl, pdfData: bufferForViewer, currentIndex: 0, chapterProgressMap: {} };
        setLibrary((prev) => prev.some((book) => book.id === bookId) ? prev.map((book) => book.id === bookId ? { ...book, ...bookData } : book) : [...prev, bookData]);
        setCurrentBook((current) => current?.id === bookId || !current ? bookData : current);
        setWords(snapshot.words);
        setCurrentChapter((chapter) => chapter?.id === `${bookId}-live` ? chapters[0] : chapter);
        if (!opened) {
          opened = true;
          setCurrentIndexWithTracking(0);
          setChapterProgressMap({});
          setIsImporting(false);
          navigateTo('chapters');
        }
      };
      const result = await parsePdfProgressively(arrayBuffer.slice(0), {
        onReady: (snapshot) => applySnapshot(snapshot),
        onProgress: (snapshot) => {
          if (opened) applySnapshot(snapshot);
        }
      });
      applySnapshot(result, true);
      if (isServerAccount(user)) api.updateBook(bookId, { status: 'ready', totalWords: result.words?.length || 0 }).catch(() => {});
    } catch (err) {
      if (isServerAccount(user)) api.deleteBook(bookId).catch(() => {});
      console.error('PDF error:', err);
      setAuthError(err.message || 'The PDF could not be imported.');
    } finally {
      setIsImporting(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleBookSelect = async (book) => {
    let hydratedBook = book;
    if (!book.pdfUrl) {
      const blob = await loadPdfBlob(book.id).catch(() => null);
      if (blob) {
        const arrayBuffer = await blob.arrayBuffer();
        hydratedBook = { ...book, pdfUrl: URL.createObjectURL(blob), pdfData: arrayBuffer };
      }
    }
    setCurrentBook(hydratedBook);
    setWords(hydratedBook.words);
    setCurrentIndexWithTracking(hydratedBook.currentIndex || 0);
    setChapterProgressMap(hydratedBook.chapterProgressMap || {});
    navigateTo('chapters');
  };

  const deleteBook = (e, bookId) => {
    e.stopPropagation();
    setLibrary((prev) => prev.filter((b) => b.id !== bookId));
    deletePdfBlob(bookId).catch(() => {});
    if (isServerAccount(user)) api.deleteBook(bookId).catch(() => {});
    if (currentBook?.id === bookId) {
      setCurrentBook(null);
      navigateTo('library');
    }
  };

  const startChapter = (chapter) => {
    setCurrentChapter(chapter);
    setCurrentIndexWithTracking(chapter.startIndex);
    setIsPlaying(false);
    navigateTo('reader');
  };

  const renderWord = () => {
    const word = words[currentIndex];
    if (!word) return null;
    if (!showORP) return <span className="transition-opacity duration-0 text-white">{word.text}</span>;
    return (
      <div className="flex justify-center items-center w-full transition-opacity duration-0">
        <span className="text-right flex-1 opacity-40 transition-opacity duration-0 text-white">{word.text.slice(0, word.orp)}</span>
        <span className="text-amber-500 font-bold px-[1px] orp-highlight">{word.text[word.orp]}</span>
        <span className="text-left flex-1 opacity-40 transition-opacity duration-0 text-white">{word.text.slice(word.orp + 1)}</span>
      </div>
    );
  };

  const progress = currentChapter ? ((currentIndex - currentChapter.startIndex) / currentChapter.wordCount) * 100 : 0;
  const parsedContext = useMemo(() => {
    if (!words.length) return '';
    const start = Math.max(0, currentIndex - 18);
    const end = Math.min(words.length, currentIndex + 20);
    return words.slice(start, end).map((w) => w.text).join(' ');
  }, [words, currentIndex]);

  const dashboardStats = useMemo(() => {
    const booksRead = library.filter((book) => {
      const hasProgressByIndex = (book.currentIndex || 0) > 0;
      const hasChapterProgress = Object.values(book.chapterProgressMap || {}).some((v) => v > 0);
      return hasProgressByIndex || hasChapterProgress;
    }).length;

    const completedBooks = library.filter((book) => {
      if (!book?.words?.length) return false;
      if ((book.currentIndex || 0) >= book.words.length - 1) return true;
      const chapters = book.chapters || [];
      if (chapters.length === 0) return false;
      const progressMap = book.chapterProgressMap || {};
      return chapters.every((ch) => (progressMap[ch.id] || 0) >= 100);
    }).length;

    const totalHours = readingStats.totalReadingMs / 3600000;
    const averageWpm = readingStats.totalReadingMs > 0 ? readingStats.totalWordsAdvanced / (readingStats.totalReadingMs / 60000) : 0;

    const heatmapDays = [];
    const today = new Date();
    for (let i = 55; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const milliseconds = readingStats.dailyMs?.[key] || 0;
      const minutes = Math.round(milliseconds / 60000);
      const dailyWords = readingStats.dailyWords?.[key] || 0;
      const averageWpm = milliseconds > 0 ? dailyWords / (milliseconds / 60000) : 0;
      heatmapDays.push({ key, minutes, averageWpm });
    }

    return { booksRead, completedBooks, totalHours, averageWpm, totalSessions: readingStats.totalSessions, heatmapDays };
  }, [library, readingStats]);

  const handleEnterLibrary = () => {
    if (!user) {
      setAuthError('Sign in to open your reading workspace.');
      setLoginRequestKey((key) => key + 1);
      return;
    }
    setIsTransitioning(true);
    setTimeout(() => {
      navigateTo('library');
      setIsTransitioning(false);
    }, 400);
  };

  const enterWorkspace = (nextUser) => {
    loadWorkspaceFor(nextUser);
    // A guest who signed up to save a battle score stays on the page to see their rank.
    if (hasPendingClaim()) return;
    // A visitor who tapped "Get Pro" goes straight on to checkout.
    if (!nextUser.isLocal && takePendingUpgrade() && !nextUser.isPaid) { openUpgrade(); return; }
    setIsTransitioning(true);
    setTimeout(() => {
      navigateTo('library');
      setIsTransitioning(false);
    }, 300);
  };

  const startLocalPreview = (email) => {
    const localId = getUserId();
    enterWorkspace({ id: localId, email: email || 'local-preview@readimentary.app', isLocal: true, isPaid: false, tier: 'preview' });
  };

  // Sign in, or create the account when the email is new. Falls back to the local preview
  // when this deployment has no API, so the live site keeps working until accounts launch.
  const handleEmailAuth = async ({ email, password }) => {
    setAuthError('');
    const apiMissing = (err) => err.code === 'API_UNAVAILABLE' || err.code === 'ACCOUNTS_NOT_CONFIGURED' || err.status === 404;
    try {
      const { user: serverUser } = await api.login(email, password);
      return enterWorkspace(serverUser);
    } catch (err) {
      if (apiMissing(err)) return startLocalPreview(email);
      if (!(err.code === 'INVALID_CREDENTIALS' && err.status === 401)) {
        setAuthError(err.message);
        throw err;
      }
    }
    try {
      const { user: serverUser } = await api.register(email, password);
      return enterWorkspace(serverUser);
    } catch (err) {
      setAuthError(err.code === 'EMAIL_EXISTS' ? 'Email or password is incorrect.' : err.message);
      throw err;
    }
  };

  const seekToPdfWord = (wordIndex) => {
    const safeIndex = Math.max(0, Math.min(words.length - 1, Number(wordIndex) || 0));
    const matchingChapter = currentBook?.chapters?.find((chapter) => (
      safeIndex >= chapter.startIndex && safeIndex < chapter.startIndex + chapter.wordCount
    ));
    if (matchingChapter) setCurrentChapter(matchingChapter);
    setIsPlaying(false);
    setCurrentIndexWithTracking(safeIndex);
  };

  const handleGoHome = () => {
    setIsTransitioning(true);
    setTimeout(() => {
      navigateTo('home');
      setIsTransitioning(false);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-amber-500/30 flex flex-col relative">
      {screen === 'home' && (
        <div
          id="landing-scroll-container"
          className={`fixed inset-0 z-[100] overflow-y-auto transition-opacity duration-400 ${isTransitioning ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
          style={{ pointerEvents: isTransitioning ? 'none' : 'auto' }}
        >
          <Landing onEnter={handleEnterLibrary} onEmailAuth={handleEmailAuth} onUpgrade={() => openUpgrade()} authProviders={authProviders} user={user} authError={authError} loginRequestKey={loginRequestKey} />
        </div>
      )}

      {screen === 'library' && user && (
        <LibraryScreen
          isTransitioning={isTransitioning}
          isImporting={isImporting}
          fileInputRef={fileInputRef}
          onUploadClick={() => user ? fileInputRef.current?.click() : handleEnterLibrary()}
          onDashboardClick={() => navigateTo('dashboard')}
          onHomeClick={handleGoHome}
          onFileUpload={handleFileUpload}
          library={library}
          onBookClick={handleBookSelect}
          onDeleteBook={deleteBook}
          user={user}
          onUpgrade={() => openUpgrade()}
        />
      )}

      {authStatus !== 'loading' && screen === 'dashboard' && user && <DashboardScreen navigateTo={navigateTo} dashboardStats={dashboardStats} readingStats={readingStats} library={library} />}

      {screen === 'chapters' && user && <ChaptersScreen currentBook={currentBook} chapterProgressMap={chapterProgressMap} startChapter={startChapter} navigateTo={navigateTo} />}

      {screen === 'reader' && user && (
        <ReaderScreen
          currentBook={currentBook}
          currentChapter={currentChapter}
          currentIndex={currentIndex}
          words={words}
          fontSize={fontSize}
          fontFamily={fontFamily}
          wpm={wpm}
          setWpm={setWpm}
          progress={progress}
          parsedContext={parsedContext}
          isPlaying={isPlaying}
          setIsPlaying={setIsPlaying}
          setShowSettings={setShowSettings}
          setCurrentIndexWithTracking={setCurrentIndexWithTracking}
          onSeekWord={seekToPdfWord}
          navigateTo={navigateTo}
          renderWord={renderWord}
        />
      )}

      <UpgradeModal open={upgradeState.open} reason={upgradeState.reason} user={user} onClose={() => setUpgradeState({ open: false, reason: '' })} />
      {notice && (
        <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[260] rounded-xl border border-teal-500/30 bg-zinc-900/95 px-5 py-3 text-xs text-teal-200 shadow-2xl">{notice}</div>
      )}

      <SettingsModal
        showSettings={showSettings}
        setShowSettings={setShowSettings}
        fonts={fonts}
        fontFamily={fontFamily}
        setFontFamily={setFontFamily}
        fontSize={fontSize}
        setFontSize={setFontSize}
        showORP={showORP}
        setShowORP={setShowORP}
      />

      <style>{`
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #222; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: #444; }
        .wpm-slider {
          -webkit-appearance: none;
          appearance: none;
          background: transparent;
          width: 100%;
          height: 6px;
          cursor: pointer;
        }
        .wpm-slider::-webkit-slider-runnable-track { width: 100%; height: 2px; background: #1a1a1a; border-radius: 1px; }
        .wpm-slider::-moz-range-track { width: 100%; height: 2px; background: #1a1a1a; border-radius: 1px; }
        .wpm-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          height: 14px;
          width: 14px;
          border-radius: 50%;
          background: #ffffff;
          cursor: pointer;
          margin-top: -6px;
          border: 1px solid rgba(245, 158, 11, 0.3);
          box-shadow: 0 0 8px rgba(245, 158, 11, 0.4), 0 0 4px rgba(255, 255, 255, 0.2);
          transition: transform 0.15s ease-out, box-shadow 0.15s ease-out;
        }
        .wpm-slider::-moz-range-thumb {
          height: 14px;
          width: 14px;
          border-radius: 50%;
          background: #ffffff;
          cursor: pointer;
          border: 1px solid rgba(245, 158, 11, 0.3);
          box-shadow: 0 0 8px rgba(245, 158, 11, 0.4), 0 0 4px rgba(255, 255, 255, 0.2);
          transition: transform 0.15s ease-out, box-shadow 0.15s ease-out;
        }
        .wpm-slider:active::-webkit-slider-thumb { transform: scale(1.15); box-shadow: 0 0 12px rgba(245, 158, 11, 0.6), 0 0 6px rgba(255, 255, 255, 0.3); }
        .wpm-slider:active::-moz-range-thumb { transform: scale(1.15); box-shadow: 0 0 12px rgba(245, 158, 11, 0.6), 0 0 6px rgba(255, 255, 255, 0.3); }
        .wpm-slider:hover::-webkit-slider-thumb { box-shadow: 0 0 10px rgba(245, 158, 11, 0.5), 0 0 5px rgba(255, 255, 255, 0.25); }
        .wpm-slider:hover::-moz-range-thumb { box-shadow: 0 0 10px rgba(245, 158, 11, 0.5), 0 0 5px rgba(255, 255, 255, 0.25); }
      `}</style>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { savePendingUpgrade, clearPendingUpgrade } from './lib/pendingUpgrade';
import { Gauge } from './components/icons';
import { isPro, LIMITS_SUMMARY } from './lib/plans';
import TermsPage from './components/site/TermsPage';
import SiteNav from './components/site/SiteNav';
import SiteFooter from './components/site/SiteFooter';
import AuthModal from './components/site/AuthModal';
import { HowItWorks, ReadingMath, Faq } from './components/LandingStory';
import { Hero, Manifesto } from './components/site/HeroManifesto';
import { LayersPanel, WorksOn, DemoWindow, BattleStepper, Compare, PricingSection, LifetimeOffer, ClosingCta } from './components/site/Showpieces';
import { SmoothScroll, useLenisRef, scrollLandingTo, getScrollContainer } from './components/site/motion';
import BattlePage from './components/BattleArena';


const FAQ = [
  ['Do my PDFs get uploaded?', 'No. Readimentary opens the file in your browser and keeps it there. Your account only stores your reading progress and settings.'],
  ['What kind of PDFs work?', 'Any PDF with real text in it: books, papers, reports, notes. A scan that is only pictures of pages has no words to read.'],
  ['How fast can I read with it?', 'Most people start around 250 to 350 words a minute and build up from there. The reader goes up to 900, and you can change the pace at any time.'],
  ['What does Pro add?', 'Free keeps one book in your library at a time. Pro holds up to 1,000 books and 5 GB on up to 5 devices. Pay $49 a year, after a 7-day free trial, or $99 once for life.'],
  ['Can I cancel the yearly plan?', 'Yes. Cancel before the 7-day trial ends and you are not charged. After that, Pro stays on until the end of the year you paid for. Email support@readimentary.app to cancel.'],
  ['Are there any limits?', `${LIMITS_SUMMARY} The full list is on the Terms and limits page.`],
  ['Is the reading battle free?', 'Yes. Anyone can play without an account. Sign up only if you want your score on the weekly board.'],
  ['How does speaking an answer work?', 'The first time you pick speaking, a speech model (about 65 MB) downloads once and then runs on your device. Your voice is never sent anywhere.']
];

function LandingInner({ page, onNavigate, onEnter, onEmailAuth, onUpgrade, authProviders, user, authError, loginRequestKey }) {
  const lenisRef = useLenisRef();
  const [showLogin, setShowLogin] = useState(false);
  const [loginReason, setLoginReason] = useState('');
  const [testKey, setTestKey] = useState(0);
  const [challengeKey, setChallengeKey] = useState(0);
  const [pastHero, setPastHero] = useState(false);
  const [offer, setOffer] = useState(false);
  const pendingSection = useRef(null);

  useEffect(() => { if (loginRequestKey > 0) setShowLogin(true); }, [loginRequestKey]);
  useEffect(() => { if (user) { setShowLogin(false); setOffer(false); } }, [user]);
  useEffect(() => {
    getScrollContainer()?.scrollTo({ top: 0 });
    lenisRef?.current?.scrollTo(0, { immediate: true });
    if (page === 'home' && pendingSection.current) {
      const id = pendingSection.current;
      pendingSection.current = null;
      setTimeout(() => scrollLandingTo(lenisRef, id), 120);
    }
  }, [page, lenisRef]);

  // Stop the page scrolling behind an open window.
  useEffect(() => {
    const lenis = lenisRef?.current;
    if (!lenis) return;
    if (showLogin || offer) lenis.stop(); else lenis.start();
  }, [showLogin, offer, lenisRef]);

  // The phone action bar appears once the hero's own buttons have scrolled away.
  useEffect(() => {
    const container = getScrollContainer();
    const target = container || window;
    const onScroll = () => setPastHero((container ? container.scrollTop : window.scrollY) > window.innerHeight * 0.8);
    onScroll();
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, []);

  // The lifetime offer: once per visit, a few seconds after landing on the home page.
  useEffect(() => {
    if (user || page !== 'home') return undefined;
    const timer = setTimeout(() => {
      try { if (sessionStorage.getItem('readimentary-lifetime-offer')) return; sessionStorage.setItem('readimentary-lifetime-offer', '1'); } catch { /* private mode */ }
      setOffer(true);
    }, 9000);
    return () => clearTimeout(timer);
  }, [user, page]);

  const goSection = (id) => {
    if (page !== 'home') { pendingSection.current = id; onNavigate('home'); } else scrollLandingTo(lenisRef, id);
  };
  const goHome = () => {
    if (page !== 'home') onNavigate('home');
    else scrollLandingTo(lenisRef, 'top');
  };
  const goBattle = (startTest = false, challenge = false) => {
    setOffer(false);
    if (page !== 'battle') onNavigate('battle');
    if (startTest) setTestKey((key) => key + 1);
    if (challenge) setChallengeKey((key) => key + 1);
  };
  const openSignup = (reason = '') => {
    setOffer(false);
    setLoginReason(reason);
    if (reason === 'pro') savePendingUpgrade(); else clearPendingUpgrade();
    setShowLogin(true);
  };
  const primary = () => (user ? onEnter() : openSignup());
  const choosePlan = (key) => {
    setOffer(false);
    const paid = key === 'yearly' || key === 'lifetime';
    if (!user) return openSignup(paid ? 'pro' : '');
    if (paid) return onUpgrade();
    return onEnter();
  };
  const goPricing = () => goSection('pricing');

  return (
    <div className="relative min-h-screen bg-canvas text-ink flex flex-col">
      <a href="#main" className="skip-link">Skip to content</a>
      <SiteNav page={page} user={user} onHome={goHome} onSection={goSection} onBattle={() => goBattle()} onPrimary={primary} onSignIn={() => openSignup()} onPricing={goPricing} showOffer={page === 'home' && !isPro(user)} />

      <main id="main" className="flex-1">
        {page === 'terms' ? (
          <TermsPage />
        ) : page === 'battle' ? (
          <div className="mx-auto max-w-6xl px-3 sm:px-6 pt-4 pb-10">
            <div className="showpiece theme-dark bg-canvas">
              <BattlePage user={user} onStart={primary} onSignup={openSignup} testRequestKey={testKey} challengeRequestKey={challengeKey} />
            </div>
          </div>
        ) : (
          <>
            <Hero user={user} onTest={() => goBattle(true)} onStart={() => openSignup()} onBattle={() => goBattle()} onPricing={goPricing} onEnter={onEnter} />
            <Manifesto />
            <LayersPanel />
            <WorksOn />
            <DemoWindow />
            <HowItWorks />
            <BattleStepper onTest={() => goBattle(true)} onChallenge={() => goBattle(false, true)} />
            <ReadingMath />
            <Compare onPricing={goPricing} />
            <PricingSection user={user} onChoose={choosePlan} onTerms={() => onNavigate('terms')} />
            <Faq items={FAQ} />
            <ClosingCta user={user} onStart={primary} onTest={() => goBattle(true)} />
          </>
        )}
      </main>

      <SiteFooter user={user} onSection={goSection} onBattle={() => goBattle()} onSignIn={() => openSignup()} onTerms={() => onNavigate('terms')} onPricing={goPricing} />

      {!user && page === 'home' && (
        <div className={`md:hidden fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${pastHero && !showLogin && !offer ? 'translate-y-0' : 'translate-y-[120%]'}`}>
          <div className="flex gap-2 rounded-[20px] bg-[#0b0b0c] p-2 shadow-[0_20px_40px_-12px_rgb(0_0_0/0.5)]">
            <button type="button" onClick={() => openSignup()} className="btn flex-1 bg-white text-[#0b0b0c]">Start reading free</button>
            <button type="button" onClick={() => goBattle(true)} className="btn bg-white/10 text-white"><Gauge size={18} /> Test</button>
          </div>
        </div>
      )}

      <LifetimeOffer open={offer && !showLogin} onClaim={() => choosePlan('lifetime')} onClose={() => setOffer(false)} />
      <AuthModal open={showLogin} reason={loginReason} onClose={() => setShowLogin(false)} authProviders={authProviders} authError={authError} onEmailAuth={onEmailAuth} />
    </div>
  );
}

export default function Landing({ page = 'home', onNavigate = () => {}, onEnter = () => {}, onEmailAuth = async () => {}, onUpgrade = () => {}, authProviders = null, user = null, authError = '', loginRequestKey = 0 }) {
  return (
    <SmoothScroll>
      <LandingInner page={page} onNavigate={onNavigate} onEnter={onEnter} onEmailAuth={onEmailAuth} onUpgrade={onUpgrade} authProviders={authProviders} user={user} authError={authError} loginRequestKey={loginRequestKey} />
    </SmoothScroll>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { savePendingUpgrade, clearPendingUpgrade } from './lib/pendingUpgrade';
import { ArrowRight, Check, Gauge, Pause, Play, RotateCcw, Swords, Mic, Keyboard, X } from './components/icons';
import { PLANS, LIMITS_SUMMARY, TRIAL_DAYS, isPro } from './lib/plans';
import TermsPage from './components/site/TermsPage';
import Crew from './components/Crew';
import SiteNav from './components/site/SiteNav';
import SiteFooter from './components/site/SiteFooter';
import AuthModal from './components/site/AuthModal';
import { Section, SectionHeader, OrpWord, HowItWorks, ReadingMath, Faq, FinalCta } from './components/LandingStory';
import BattlePage from './components/BattleArena';

const sampleText = "Rapid Serial Visual Presentation (RSVP) is a digital reading technique that flashes words sequentially in a single, fixed location on a screen. By centering each word on its Optimal Recognition Point (ORP), RSVP eliminates the need for saccades—the jerky eye movements required to scan a traditional page. This approach effectively bypasses subvocalization (the habit of saying words in your head) and prevents regression, the subconscious tendency to re-read previous lines. While it significantly boosts speed and focus on small screens, users often find it better suited for straightforward informational text rather than dense technical material or literature that requires deep reflection.";
const SAMPLE_PACES = [300, 450, 600];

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

function SampleReader() {
  const words = useMemo(() => sampleText.split(' '), []);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [wpm, setWpm] = useState(450);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      setIndex((value) => {
        if (value + 1 >= words.length) { setPlaying(false); return 0; }
        return value + 1;
      });
    }, 60000 / wpm);
    return () => clearInterval(timer);
  }, [playing, wpm, words.length]);

  const progress = Math.round((index / (words.length - 1)) * 100);
  return (
    <div className="card overflow-hidden max-w-3xl mx-auto">
      <div className="relative h-48 sm:h-64 flex items-center justify-center border-b border-line">
        <span className="absolute top-0 left-1/2 h-5 w-px bg-line-strong" aria-hidden="true" />
        <span className="absolute bottom-0 left-1/2 h-5 w-px bg-line-strong" aria-hidden="true" />
        <p className="w-full px-4 text-[2.25rem] sm:text-[3.75rem] leading-none font-serif tracking-tight" aria-live="off">
          {playing || index > 0 ? <OrpWord word={words[index]} /> : <span className="block text-center text-[18px] sm:text-[20px] font-sans tracking-normal text-muted">Press play to read a short passage</span>}
        </p>
      </div>
      <div className="px-4 sm:px-5 py-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setPlaying((value) => !value)} className="btn btn-primary btn-icon rounded-full" aria-label={playing ? 'Pause sample' : 'Play sample'}>
          {playing ? <Pause size={18} fill /> : <Play size={18} fill />}
        </button>
        <button type="button" onClick={() => { setPlaying(false); setIndex(0); }} className="btn btn-secondary btn-icon rounded-full" aria-label="Restart sample"><RotateCcw size={18} /></button>
        <div className="flex-1 min-w-[6rem] h-1 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full bg-ink-2 transition-[width] duration-150" style={{ width: `${progress}%` }} /></div>
        <div role="radiogroup" aria-label="Sample pace" className="inline-flex rounded-[10px] bg-canvas p-1 border border-line">
          {SAMPLE_PACES.map((pace) => (
            <button key={pace} type="button" role="radio" aria-checked={wpm === pace} onClick={() => setWpm(pace)}
              className={`h-8 px-2.5 rounded-md text-[13px] tabular transition-colors ${wpm === pace ? 'bg-raised text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-muted hover:text-ink'}`}>{pace}</button>
          ))}
          <span className="self-center pl-1.5 pr-1 text-[12px] text-faint">WPM</span>
        </div>
      </div>
    </div>
  );
}

function BattleTeaser({ onOpen }) {
  return (
    <Section id="battle-teaser">
      <div className="card p-6 sm:p-10 grid lg:grid-cols-[1.1fr_1fr] gap-10 items-center">
        <div>
          <p className="eyebrow">Reading battle</p>
          <h2 className="mt-2 display text-[2rem] sm:text-[2.5rem]">Race a friend. Same sentence, faster every round.</h2>
          <p className="mt-3 lead text-[16px] max-w-md">Five sentences flash from 300 to 800 words a minute. Type or say each one back. The most accurate reader wins. Free, about two minutes.</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button type="button" onClick={() => onOpen(true)} className="btn btn-primary btn-lg"><Gauge size={18} /> Test my speed</button>
            <button type="button" onClick={() => onOpen(false)} className="btn btn-secondary btn-lg"><Swords size={18} /> Challenge a friend</button>
          </div>
        </div>
        <ol className="card-inset divide-y divide-line">
          {[300, 400, 500, 650, 800].map((wpm, index) => (
            <li key={wpm} className="h-12 px-4 grid grid-cols-[4.5rem_minmax(0,1fr)_5rem] items-center gap-3 text-[14px]">
              <span className="text-muted">Round {index + 1}</span>
              <span className="h-1.5 rounded-full bg-line overflow-hidden"><span className="block h-full rounded-full bg-ink-2" style={{ width: `${(wpm / 800) * 100}%` }} /></span>
              <span className="text-right text-ink tabular">{wpm} WPM</span>
            </li>
          ))}
          <li className="h-12 px-4 flex items-center gap-2 text-[13px] text-muted"><Keyboard size={16} /> Type it <span className="text-faint">or</span> <Mic size={16} /> say it</li>
        </ol>
      </div>
    </Section>
  );
}

function Pricing({ user, onChoose, onTerms }) {
  const lifetimeMember = isPro(user) && user?.plan !== 'yearly';
  const plans = [
    { ...PLANS.free, key: 'free', cta: user ? 'Open your library' : 'Start reading free', note: 'No card needed.' },
    { ...PLANS.yearly, key: 'yearly', featured: true, cta: isPro(user) ? 'Pro is active' : `Start ${TRIAL_DAYS}-day free trial`, note: `Then ${PLANS.yearly.price} a year. Cancel anytime.`, disabled: isPro(user) },
    { ...PLANS.lifetime, key: 'lifetime', cta: lifetimeMember ? 'Pro is active' : `Get Pro for ${PLANS.lifetime.price}`, note: 'One payment. Yours to keep.', disabled: lifetimeMember }
  ];
  return (
    <Section id="pricing">
      <SectionHeader center eyebrow="Pricing" title="Start free. Go Pro when you're hooked." text={`Try it on a real book first. Pro Yearly starts with a ${TRIAL_DAYS}-day free trial.`} />
      <div className="mt-12 grid md:grid-cols-3 gap-4 max-w-5xl mx-auto">
        {plans.map((plan) => (
          <article key={plan.key} className={`card p-6 sm:p-8 flex flex-col ${plan.featured ? 'border-line-strong bg-raised' : ''}`}>
            <div className="flex items-center justify-between gap-3 min-h-[26px]">
              <h3 className="text-[15px] font-semibold text-ink">{plan.name}</h3>
              {plan.badge && <span className="chip chip-accent">{plan.badge}</span>}
            </div>
            <div className="mt-5 flex items-baseline gap-2">
              <span className="text-[3rem] leading-none font-bold tracking-[-0.03em] text-ink tabular">{plan.price}</span>
              <span className="text-[14px] text-muted">{plan.cadence}</span>
            </div>
            <p className="mt-3 text-[15px] text-muted">{plan.description}</p>
            <ul className="mt-6 mb-8 space-y-3 flex-1">
              {plan.features.map((feature) => <li key={feature} className="flex items-start gap-3 text-[15px] text-ink-2"><Check size={18} className="mt-0.5 shrink-0 text-positive" />{feature}</li>)}
            </ul>
            <button type="button" onClick={() => onChoose(plan.key)} disabled={Boolean(plan.disabled)} className={`btn btn-lg w-full ${plan.featured ? 'btn-primary' : 'btn-secondary'}`}>{plan.cta}</button>
            <p className="mt-3 text-center text-[13px] text-faint">{plan.note}</p>
          </article>
        ))}
      </div>
      <p className="mt-6 mx-auto max-w-2xl text-center text-[13px] leading-relaxed text-muted">{LIMITS_SUMMARY} <button type="button" onClick={onTerms} className="underline underline-offset-4 hover:text-ink">See all limits</button></p>
      <p className="mt-2 text-center text-[13px] text-faint">Taxes are calculated at checkout.</p>
    </Section>
  );
}

export default function Landing({ page = 'home', onNavigate = () => {}, onEnter = () => {}, onEmailAuth = async () => {}, onUpgrade = () => {}, authProviders = null, user = null, authError = '', loginRequestKey = 0 }) {
  const [showLogin, setShowLogin] = useState(false);
  const [loginReason, setLoginReason] = useState('');
  const [testKey, setTestKey] = useState(0);
  const [challengeKey, setChallengeKey] = useState(0);
  const [pastHero, setPastHero] = useState(false);
  const [exitOffer, setExitOffer] = useState(false);

  useEffect(() => { if (loginRequestKey > 0) setShowLogin(true); }, [loginRequestKey]);
  useEffect(() => { if (user) { setShowLogin(false); setExitOffer(false); } }, [user]);
  useEffect(() => { document.getElementById('landing-scroll-container')?.scrollTo({ top: 0 }); }, [page]);

  // The phone action bar appears once the hero's own buttons have scrolled away.
  useEffect(() => {
    const container = document.getElementById('landing-scroll-container');
    const target = container || window;
    const onScroll = () => setPastHero((container ? container.scrollTop : window.scrollY) > window.innerHeight * 0.8);
    onScroll();
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, []);

  // Desktop only: when the pointer heads for the tab bar, offer the free speed test once per visit.
  useEffect(() => {
    if (user || page !== 'home' || typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) return undefined;
    const armedAt = Date.now();
    const onOut = (event) => {
      if (event.relatedTarget || event.clientY > 8 || Date.now() - armedAt < 8000) return;
      try { if (sessionStorage.getItem('readimentary-exit-offer')) return; sessionStorage.setItem('readimentary-exit-offer', '1'); } catch { /* private mode */ }
      setExitOffer(true);
    };
    document.addEventListener('mouseout', onOut);
    return () => document.removeEventListener('mouseout', onOut);
  }, [user, page]);

  const scrollToId = (id) => {
    const container = document.getElementById('landing-scroll-container');
    const element = document.getElementById(id);
    if (!container || !element) return;
    const top = element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 64;
    container.scrollTo({ top, behavior: 'smooth' });
  };
  const goSection = (id) => {
    if (page !== 'home') { onNavigate('home'); setTimeout(() => scrollToId(id), 60); } else scrollToId(id);
  };
  const goHome = () => {
    if (page !== 'home') onNavigate('home');
    else document.getElementById('landing-scroll-container')?.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const goBattle = (startTest = false, challenge = false) => {
    setExitOffer(false);
    if (page !== 'battle') onNavigate('battle');
    if (startTest) setTestKey((key) => key + 1);
    if (challenge) setChallengeKey((key) => key + 1);
  };
  const openSignup = (reason = '') => {
    setLoginReason(reason);
    if (reason === 'pro') savePendingUpgrade(); else clearPendingUpgrade();
    setShowLogin(true);
  };
  const primary = () => (user ? onEnter() : openSignup());
  const choosePlan = (key) => {
    const paid = key === 'yearly' || key === 'lifetime';
    if (!user) return openSignup(paid ? 'pro' : '');
    if (paid) return onUpgrade();
    return onEnter();
  };

  return (
    <div className="relative min-h-screen bg-canvas text-ink flex flex-col">
      <SiteNav page={page} user={user} onHome={goHome} onSection={goSection} onBattle={() => goBattle()} onPrimary={primary} onSignIn={() => openSignup()} />

      <main className="flex-1">
        {page === 'terms' ? (
          <TermsPage />
        ) : page === 'battle' ? (
          <BattlePage user={user} onStart={primary} onSignup={openSignup} testRequestKey={testKey} challengeRequestKey={challengeKey} />
        ) : (
          <>
            <section id="hero" className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-16 lg:pt-20 pb-8 grid lg:grid-cols-[1.05fr_1fr] gap-4 lg:gap-8 items-center">
              <div className="text-center lg:text-left">
                <span className="chip chip-accent"><Gauge size={14} /> Free two-minute speed test</span>
                <h1 className="mt-5 display text-[2.6rem] sm:text-[3.5rem] lg:text-[4rem] leading-[1.04]">Read more<br />in less time.</h1>
                <p className="mt-5 mx-auto lg:mx-0 max-w-md lead text-[17px]">Readimentary shows your PDFs one word at a time, at the pace you pick, up to 900 words a minute.</p>
                <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3">
                  {user ? (
                    <>
                      <button type="button" onClick={onEnter} className="btn btn-primary btn-lg">Open your library <ArrowRight size={18} /></button>
                      <button type="button" onClick={() => goBattle(true)} className="btn btn-secondary btn-lg"><Gauge size={18} /> Test my speed</button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => goBattle(true)} className="btn btn-primary btn-lg"><Gauge size={18} /> Test my reading speed</button>
                      <button type="button" onClick={() => openSignup()} className="btn btn-secondary btn-lg">Start reading free</button>
                    </>
                  )}
                </div>
                <ul className="mt-6 flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-2 text-[13px] text-muted">
                  {['No sign-up for the test', 'No card for the free plan', 'PDFs stay on your device'].map((item) => (
                    <li key={item} className="inline-flex items-center gap-1.5"><Check size={16} className="text-positive" /> {item}</li>
                  ))}
                </ul>
              </div>
              <Crew className="h-[270px] min-[400px]:h-[300px] sm:h-[350px] lg:h-[460px]" />
            </section>

            <Section id="sample">
              <SectionHeader center eyebrow="Try it" title="This is what reading feels like." text="Press play. Each word lands in the same place, lined up on the letter your eye reads first." />
              <div className="mt-10"><SampleReader /></div>
            </Section>

            <HowItWorks />
            <BattleTeaser onOpen={(test) => goBattle(test, !test)} />
            <ReadingMath />
            <Pricing user={user} onChoose={choosePlan} onTerms={() => onNavigate('terms')} />
            <Faq items={FAQ} />
            <FinalCta user={user} onStart={primary} onTest={() => goBattle(true)} />
          </>
        )}
      </main>

      <SiteFooter user={user} onSection={goSection} onBattle={() => goBattle()} onSignIn={() => openSignup()} onTerms={() => onNavigate('terms')} />

      {!user && page === 'home' && (
        <div className={`md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line bg-canvas/95 backdrop-blur-md px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300 ${pastHero && !showLogin ? 'translate-y-0' : 'translate-y-full'}`}>
          <div className="flex gap-2">
            <button type="button" onClick={() => openSignup()} className="btn btn-primary flex-1">Start reading free</button>
            <button type="button" onClick={() => goBattle(true)} className="btn btn-secondary"><Gauge size={18} /> Speed test</button>
          </div>
        </div>
      )}

      {exitOffer && !showLogin && (
        <div className="fixed inset-0 z-[190] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 animate-fade-in" onClick={() => setExitOffer(false)} />
          <div role="dialog" aria-modal="true" aria-labelledby="exit-title" className="animate-scale-in relative w-full max-w-[400px] card floating p-6">
            <button type="button" onClick={() => setExitOffer(false)} className="btn btn-ghost btn-icon btn-sm absolute top-3 right-3" aria-label="Close"><X size={18} /></button>
            <h2 id="exit-title" className="pr-10 text-xl font-semibold tracking-[-0.02em] text-ink">How fast do you read?</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">Most adults read about 240 words a minute. Take the two-minute test and see where you land. No sign-up.</p>
            <div className="mt-6 flex flex-col sm:flex-row gap-2">
              <button type="button" onClick={() => goBattle(true)} className="btn btn-primary flex-1"><Gauge size={18} /> Take the test</button>
              <button type="button" onClick={() => setExitOffer(false)} className="btn btn-secondary">Not now</button>
            </div>
          </div>
        </div>
      )}

      <AuthModal open={showLogin} reason={loginReason} onClose={() => setShowLogin(false)} authProviders={authProviders} authError={authError} onEmailAuth={onEmailAuth} />
    </div>
  );
}

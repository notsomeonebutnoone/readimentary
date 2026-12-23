import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Robot, RobotHead, ROBOT_KINDS } from '../Robots';
import { ArrowRight, Gauge, HandTap, Lightning, LockKey, Swords, BookOpenText } from '../icons';
import { clamp01, easeInOut, easeOut, lerp, prefersReducedMotion, useScrollProgress } from './motion';
import { useTheme } from '../../lib/theme';

// The opening of the landing page.
// 1. Hero: badge pills, a two-line headline with small tiles between the words, chips and buttons.
//    It plays in word by word, then the three robots pop up in a row underneath.
// 2. Manifesto: a pinned section where one long sentence writes itself in as you scroll, and each
//    robot flies out of the hero row and lands in a gap between the words.

const HEADLINE_1 = ['Your', 'PDFs', '@tile-robot', 'take', 'forever.'];
const HEADLINE_2 = ['So', 'we', 'made', 'them', '@tile-book', '#sprint.'];

const SENTENCE = 'Drop in any PDF. Readimentary @amber finds every chapter, @teal lines each word up on the letter your eye reads first, @pink and flashes them at the pace you pick, so you finish the book instead of rereading the page.';

function HeadlineWord({ token, delay }) {
  const style = { animationDelay: `${delay}ms` };
  if (token === '@tile-robot') {
    return <span className="word-tile word-tile-dark animate-pop" style={style} aria-hidden="true"><RobotHead kind="amber" className="w-[0.78em] h-[0.6em]" /></span>;
  }
  if (token === '@tile-book') {
    return <span className="word-tile animate-pop" style={{ ...style, transform: 'translateY(-0.06em) rotate(5deg)' }} aria-hidden="true"><BookOpenText size="0.62em" className="text-accent" fill /></span>;
  }
  if (token.startsWith('#')) return <span className="inline-block animate-rise text-amber-gradient pb-[0.08em]" style={style}>{token.slice(1)}</span>;
  return <span className="inline-block animate-rise" style={style}>{token}</span>;
}

export function Hero({ user, onTest, onStart, onBattle, onPricing, onEnter }) {
  let order = 0;
  const next = (step = 70) => 120 + (order++) * step;
  return (
    <section id="hero" className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-10 sm:pt-14 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button type="button" onClick={onBattle} className="pill animate-rise" style={{ animationDelay: '40ms' }}>
          <span className="pill-tag">New</span> Reading battle: race a friend <ArrowRight size={14} className="text-faint" />
        </button>
        <button type="button" onClick={onTest} className="pill animate-rise hidden sm:inline-flex" style={{ animationDelay: '90ms' }}>
          <span className="pill-tag pill-tag-accent">Free</span> Two-minute reading speed test
        </button>
      </div>

      <h1 className="mt-7 display text-[2.6rem] min-[400px]:text-[3rem] sm:text-[4.25rem] lg:text-[5.4rem]">
        <span className="sr-only">Your PDFs take forever. So we made them sprint.</span>
        <span aria-hidden="true" className="block">
          {HEADLINE_1.map((token, index) => <React.Fragment key={token}>{index > 0 && ' '}<HeadlineWord token={token} delay={next()} /></React.Fragment>)}
        </span>
        <span aria-hidden="true" className="block text-dim">
          {HEADLINE_2.map((token, index) => <React.Fragment key={token}>{index > 0 && ' '}<HeadlineWord token={token} delay={next()} /></React.Fragment>)}
        </span>
      </h1>

      <p className="mt-7 mx-auto max-w-xl lead text-[16px] sm:text-[18px] animate-rise" style={{ animationDelay: `${next(0) + 120}ms` }}>
        Readimentary shows your PDFs one word at a time, lined up on the letter your eye reads first, at a pace you pick up to 900 words a minute.
      </p>

      <ul className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        {[
          [<span key="r" className="w-7 h-7 rounded-full bg-solid flex items-center justify-center"><RobotHead kind="teal" className="w-[18px] h-[14px]" /></span>, 'Reads any text PDF'],
          [<span key="l" className="w-7 h-7 rounded-full bg-accent/15 flex items-center justify-center"><Lightning size={15} fill className="text-accent-strong" /></span>, 'Up to 900 words a minute'],
          [<span key="k" className="w-7 h-7 rounded-full bg-raised flex items-center justify-center"><LockKey size={15} className="text-ink-2" /></span>, 'Files stay on your device']
        ].map(([icon, label], index) => (
          <li key={label} className="chip chip-lg animate-rise" style={{ animationDelay: `${next(0) + 220 + index * 70}ms` }}>{icon}{label}</li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 animate-rise" style={{ animationDelay: `${next(0) + 460}ms` }}>
        {user ? (
          <>
            <button type="button" onClick={onEnter} className="btn btn-primary btn-lg">Open your library <ArrowRight size={18} className="btn-arrow" /></button>
            <button type="button" onClick={onTest} className="btn btn-secondary btn-lg"><Gauge size={18} /> Test my speed</button>
          </>
        ) : (
          <>
            <button type="button" onClick={onTest} className="btn btn-primary btn-lg">Test my reading speed <ArrowRight size={18} className="btn-arrow" /></button>
            <button type="button" onClick={onStart} className="btn btn-secondary btn-lg">Start reading free</button>
            <button type="button" onClick={onPricing} className="btn btn-secondary btn-lg hidden sm:inline-flex">See pricing</button>
          </>
        )}
      </div>
      <p className="mt-4 text-[13px] text-faint animate-rise" style={{ animationDelay: `${next(0) + 520}ms` }}>No sign-up for the test. No card for the free plan.</p>
    </section>
  );
}

// Sentence tokens: words and the three robot slots.
// What each robot says when you tap it. A tap cycles through its lines.
const ROBOT_LINES = {
  amber: ['I find every chapter.', 'Drop a PDF on me.', 'Page one is ready already.'],
  teal: ['I line up every word.', 'Eyes on the amber letter.', 'No more line hunting.'],
  pink: ['I set the pace.', 'Try 450 words a minute.', 'Faster? Say the word.']
};
const BUBBLE = { amber: 'bg-accent text-[#0b0b0c]', teal: 'bg-[#2dd4bf] text-[#0b0b0c]', pink: 'bg-[#f472b6] text-[#0b0b0c]' };

// Unread and read word colours for the manifesto, per page look.
const WORD_TONES = {
  light: [[196, 196, 200], [11, 11, 12]],
  dark: [[62, 62, 68], [241, 241, 242]],
  night: [[78, 64, 48], [239, 225, 200]]
};

const tokenize = (text) => text.split(' ').map((word) => (word.startsWith('@') ? { slot: word.slice(1) } : { word }));

export function Manifesto() {
  const tokens = useMemo(() => tokenize(SENTENCE), []);
  const wordCount = tokens.length;
  const reduced = useMemo(() => prefersReducedMotion(), []);
  const sectionRef = useRef(null);
  const wordRefs = useRef([]);
  const slotRefs = useRef({});
  const homeRefs = useRef({});
  const flyerRefs = useRef({});
  const [ready, setReady] = useState(false);
  const lastCursor = useRef(-1);
  const [theme] = useTheme();
  const tones = useRef(WORD_TONES.light);
  const [chat, setChat] = useState({ kind: null, line: '', n: 0 });
  const counts = useRef({ amber: 0, teal: 0, pink: 0 });
  const atHome = useRef(true);

  // A new look repaints the words in its colours.
  useEffect(() => { tones.current = WORD_TONES[theme] || WORD_TONES.light; lastCursor.current = -1; }, [theme]);
  useEffect(() => {
    if (!chat.kind) return undefined;
    const timer = setTimeout(() => setChat((value) => (value.n === chat.n ? { kind: null, line: '', n: value.n } : value)), 2400);
    return () => clearTimeout(timer);
  }, [chat]);

  const poke = (kind) => {
    const lines = ROBOT_LINES[kind];
    const line = lines[counts.current[kind] % lines.length];
    counts.current[kind] += 1;
    const body = flyerRefs.current[kind]?.querySelector('[data-hop]');
    if (body) { body.classList.remove('robot-hop'); void body.offsetWidth; body.classList.add('robot-hop'); }
    setChat((value) => ({ kind, line, n: value.n + 1 }));
  };

  useEffect(() => { const timer = setTimeout(() => setReady(true), 50); return () => clearTimeout(timer); }, []);

  useScrollProgress(sectionRef, (p, rect) => {
    if (reduced) return;
    const vh = window.innerHeight;
    // s runs from about -1 while the section is still entering to 1 at the end of the pin.
    const entering = rect.top > 0 ? -clamp01(rect.top / vh) : 0;
    const s = rect.top > 0 ? entering : p;
    const writing = clamp01((s + 0.62) / 1.05);
    const cursor = writing * (wordCount + 3);
    if (Math.abs(cursor - lastCursor.current) > 0.001) tokens.forEach((token, index) => {
      const element = wordRefs.current[index];
      if (!element) return;
      const shown = clamp01((cursor - index) / 2.2);
      const dark = clamp01((cursor - index - 2.4) / 2);
      const done = shown > 0.96;
      element.style.opacity = done ? '1' : String(shown);
      element.style.filter = done ? 'none' : `blur(${(1 - shown) * 10}px)`;
      element.style.transform = done ? 'none' : `translateY(${(1 - shown) * 0.35}em)`;
      const [from, to] = tones.current;
      element.style.color = `rgb(${Math.round(lerp(from[0], to[0], dark))}, ${Math.round(lerp(from[1], to[1], dark))}, ${Math.round(lerp(from[2], to[2], dark))})`;
    });
    lastCursor.current = cursor;

    let anyAway = false;
    ROBOT_KINDS.forEach((kind, robotIndex) => {
      const flyer = flyerRefs.current[kind];
      const home = homeRefs.current[kind];
      const slot = slotRefs.current[kind];
      if (!flyer || !home || !slot) return;
      const slotIndex = tokens.findIndex((token) => token.slot === kind);
      const arrive = clamp01((cursor - slotIndex + 1.2) / 3.2);
      const t = easeInOut(arrive);
      const h = home.getBoundingClientRect();
      const g = slot.getBoundingClientRect();
      // The robots stand right under the buttons and scroll with the page until they reach the
      // bottom edge of the screen, then wait there for their turn to fly.
      const floor = vh - h.height - 16;
      const homeTop = Math.max(h.top, floor);
      if (t > 0.02) anyAway = true;
      // While they wait at the bottom they shrink to half size, so they never cover the sentence.
      const waitScale = lerp(1, 0.5, easeOut(clamp01((floor - h.top) / (vh * 0.35))));
      const x0 = h.left + (h.width * (1 - waitScale)) / 2;
      const y0 = homeTop + h.height * (1 - waitScale);
      const s1 = lerp(waitScale, g.height / Math.max(1, h.height), t);
      const x1 = lerp(x0, g.left + (g.width - h.width * s1) / 2, t);
      const y1 = lerp(y0, g.top, t);
      // Then, as the black panel comes up, each one drops out of the sentence onto its card.
      const target = document.querySelector(`[data-robot-target="${kind}"]`);
      let x = x1; let y = y1; let scale = s1; let tilt = Math.sin(t * Math.PI) * (robotIndex % 2 ? 14 : -14); let hop = Math.sin(t * Math.PI) * -60;
      if (target && t >= 1) {
        const c = target.getBoundingClientRect();
        const d = easeInOut(clamp01((vh * 1.02 - c.top) / (vh * 0.42) - robotIndex * 0.08));
        const s2 = c.height / Math.max(1, h.height);
        x = lerp(x1, c.left + (c.width - h.width * s2) / 2, d);
        y = lerp(y1, c.top, d);
        scale = lerp(s1, s2, d);
        tilt += Math.sin(d * Math.PI) * (robotIndex % 2 ? -18 : 18);
        hop += Math.sin(d * Math.PI) * -80;
      }
      flyer.style.transform = `translate3d(${x}px, ${y + hop}px, 0) rotate(${tilt}deg) scale(${scale})`;
      flyer.style.width = `${h.width}px`;
      flyer.style.height = `${h.height}px`;
      flyer.style.visibility = h.width > 0 ? 'visible' : 'hidden';
      // A card opened to show its details hides its robot until it closes.
      flyer.style.opacity = target && t >= 1 && target.closest('[aria-expanded="true"]') ? '0' : '1';
      flyer.style.transition = 'opacity 250ms ease';
    });
    atHome.current = !anyAway;
  });

  const robotSize = 'h-[clamp(190px,38vh,380px)] aspect-[200/340]';

  return (
    <>
      {/* The hero's robot row. Each placeholder is where its robot starts; the flying copy is drawn on top. */}
      <p className="mt-6 text-center text-[12.5px] text-faint inline-flex w-full items-center justify-center gap-1.5 animate-rise" style={{ animationDelay: '1700ms' }}><HandTap size={14} /> Tap a robot to say hi</p>
      <div className="relative mx-auto max-w-5xl px-4 mt-10 sm:mt-12 flex items-end justify-center gap-2 sm:gap-12">
        {ROBOT_KINDS.map((kind, index) => (
          <button key={kind} type="button" ref={(element) => { homeRefs.current[kind] = element; }} onClick={() => poke(kind)}
            aria-label={`Say hi to the ${kind} robot`}
            className={`group relative ${robotSize} rounded-[28px] focus-visible:outline-offset-4 ${index === 0 ? 'order-2 scale-[1.1] origin-bottom' : index === 1 ? 'order-1' : 'order-3'}`}>
            {reduced && <span data-hop className="block w-full h-full"><Robot kind={kind} className="w-full h-full robot-rim" /></span>}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{chat.kind ? chat.line : ''}</p>

      <section ref={sectionRef} className="relative h-[175vh] sm:h-[190vh]" aria-label="What Readimentary does">
        <div className="sticky top-0 h-screen flex items-center justify-center px-4 sm:px-6">
          <p className="mx-auto max-w-5xl text-center display-2 text-[1.85rem] min-[400px]:text-[2.1rem] sm:text-[3rem] lg:text-[3.6rem] leading-[1.16] sm:leading-[1.14]">
            <span className="sr-only">{SENTENCE.replace(/@\w+ /g, '')}</span>
            <span aria-hidden="true">
              {tokens.map((token, index) => (token.slot ? (
                <span key={`slot-${token.slot}`} ref={(element) => { slotRefs.current[token.slot] = element; wordRefs.current[index] = null; }} className="manifesto-slot-robot">
                  {reduced && <Robot kind={token.slot} className="w-full h-full" shadow={false} />}
                </span>
              ) : (
                <React.Fragment key={index}>
                  <span ref={(element) => { wordRefs.current[index] = element; }} className="manifesto-word" style={reduced ? undefined : { opacity: 0 }}>{token.word}</span>{' '}
                </React.Fragment>
              )))}
            </span>
          </p>
        </div>
      </section>

      {/* Flying robots: fixed to the screen and moved every frame between the row and their slots. */}
      {!reduced && (
        <div className="pointer-events-none fixed inset-0 z-20" aria-hidden="true" style={{ contain: 'layout' }}>
          {ROBOT_KINDS.map((kind, index) => (
            <div key={kind} ref={(element) => { flyerRefs.current[kind] = element; }} className="absolute left-0 top-0 origin-top-left will-change-transform" style={{ visibility: 'hidden' }}>
              <div className={`relative w-full h-full ${ready ? 'animate-pop' : 'opacity-0'}`} style={{ animationDelay: `${1150 + [1, 0, 2][index] * 140}ms` }}>
                {chat.kind === kind && atHome.current && (
                  <span key={chat.n} className={`robot-bubble px-3.5 py-2 rounded-2xl text-[14px] font-semibold shadow-[0_10px_30px_-10px_rgb(0_0_0/0.4)] ${BUBBLE[kind]}`}>{chat.line}</span>
                )}
                <span data-hop className="block w-full h-full">
                  <Robot kind={kind} className="w-full h-full robot-rim drop-shadow-[0_18px_22px_rgb(0_0_0/0.18)]" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default Hero;

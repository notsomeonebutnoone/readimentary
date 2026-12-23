import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';

// Shared motion helpers for the landing pages: smooth scrolling, reveal-on-scroll,
// counters and scroll progress. Everything turns itself off under reduced motion.

export const prefersReducedMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

export const getScrollContainer = () => (typeof document === 'undefined' ? null : document.getElementById('landing-scroll-container'));

const LenisContext = createContext(null);
export const useLenisRef = () => useContext(LenisContext);

/** Smooth, eased scrolling on the landing container (Lenis). */
export function SmoothScroll({ children }) {
  const lenisRef = useRef(null);
  useEffect(() => {
    const wrapper = getScrollContainer();
    if (!wrapper || prefersReducedMotion() || !window.matchMedia?.('(pointer: fine)').matches) return undefined;
    const lenis = new Lenis({ wrapper, content: wrapper.firstElementChild || wrapper, lerp: 0.1, wheelMultiplier: 1, smoothWheel: true, autoRaf: true });
    lenisRef.current = lenis;
    return () => { lenis.destroy(); lenisRef.current = null; };
  }, []);
  return <LenisContext.Provider value={lenisRef}>{children}</LenisContext.Provider>;
}

/** Scroll the landing container to an element or the top, through Lenis when it runs. */
export function scrollLandingTo(lenisRef, target, offset = -84) {
  const container = getScrollContainer();
  if (!container) return;
  const lenis = lenisRef?.current;
  if (target === 'top') {
    if (lenis) lenis.scrollTo(0); else container.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  const element = typeof target === 'string' ? document.getElementById(target) : target;
  if (!element) return;
  if (lenis) { lenis.scrollTo(element, { offset }); return; }
  const top = element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop + offset;
  container.scrollTo({ top, behavior: 'smooth' });
}

/** True once the element has come into view (stays true). */
export function useInView(options = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) { setInView(true); return undefined; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); observer.disconnect(); }
    }, { threshold: options.threshold ?? 0.15, rootMargin: options.rootMargin ?? '0px 0px -8% 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [options.threshold, options.rootMargin]);
  return [ref, inView];
}

/** Fades, lifts and un-blurs its children as they scroll into view. */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', style, children, ...rest }) {
  const [ref, inView] = useInView();
  return (
    <Tag ref={ref} {...rest} className={`reveal ${inView ? 'is-in' : ''} ${className}`} style={{ '--reveal-delay': `${delay}ms`, ...(style || {}) }}>
      {children}
    </Tag>
  );
}

/** Counts from 0 to `to` once `start` turns true. */
export function useCountUp(to, start, duration = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return undefined;
    if (prefersReducedMotion()) { setValue(to); return undefined; }
    let frame;
    const began = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - began) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(to * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, start, duration]);
  return value;
}

/**
 * Calls `onProgress(p)` every frame the element is on screen, with p going from 0 (element top
 * at the top of the screen) to 1 (element bottom at the bottom of the screen). Used for pinned,
 * scroll-scrubbed sections.
 */
export function useScrollProgress(ref, onProgress) {
  const callback = useRef(onProgress);
  callback.current = onProgress;
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    let frame;
    const loop = () => {
      const rect = element.getBoundingClientRect();
      const viewport = window.innerHeight;
      const travel = Math.max(1, rect.height - viewport);
      const p = Math.min(1, Math.max(0, -rect.top / travel));
      callback.current(p, rect);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [ref]);
}

export const clamp01 = (value) => Math.min(1, Math.max(0, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

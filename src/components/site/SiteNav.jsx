import React, { useEffect, useRef, useState } from 'react';
import { BrandLockup } from '../BrandMark';
import { ArrowRight, Menu, X } from '../icons';
import { PLANS } from '../../lib/plans';
import { getScrollContainer } from './motion';
import ThemeSwitch from './ThemeSwitch';

const sections = [
  { id: 'features', label: 'How it works' },
  { id: 'demo', label: 'See it read' },
  { id: 'battle-teaser', label: 'Reading battle' },
  { id: 'compare', label: 'Compare' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faq', label: 'FAQ' }
];

// A slim black offer strip that slides away once you scroll, a logo on the left, a floating
// black pill in the centre (Menu + the main action) whose menu grows into a frosted panel,
// and plain links on the right.
export default function SiteNav({ page, user, onHome, onSection, onBattle, onPrimary, onSignIn, onPricing, showOffer = true }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const container = getScrollContainer();
    const target = container || window;
    const onScroll = () => setScrolled((container ? container.scrollTop : window.scrollY) > 24);
    onScroll();
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setOpen(false); };
    const onDown = (event) => { if (panelRef.current && !panelRef.current.contains(event.target)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [open]);

  const go = (fn) => () => { setOpen(false); fn(); };
  const offerVisible = showOffer && !user && !scrolled;
  const menuItems = [
    ...sections.map((item) => ({ label: item.label, run: item.id === 'battle-teaser' && page !== 'home' ? onBattle : () => onSection(item.id) })),
    { label: 'Battle a friend', run: onBattle },
    ...(!user ? [{ label: 'Sign in', run: onSignIn }] : [])
  ];

  return (
    <div className="sticky top-0 z-50">
      <div className={`overflow-hidden bg-solid text-solid-ink transition-[height] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] ${offerVisible ? 'h-10' : 'h-0'}`}>
        <button type="button" onClick={onPricing} className="w-full h-10 px-4 flex items-center justify-center gap-2.5 text-[13px] sm:text-[13.5px]">
          <span className="badge-dot" aria-hidden="true" />
          <span className="truncate">Pro Lifetime: pay <span className="font-semibold text-accent">{PLANS.lifetime.price}</span> once, every update included</span>
          <span className="hidden sm:inline underline underline-offset-4 decoration-white/40">Claim →</span>
        </button>
      </div>
      <header className={`transition-[background-color,box-shadow,backdrop-filter] duration-300 ${scrolled ? 'bg-canvas/80 backdrop-blur-xl shadow-[0_1px_0_var(--color-line)]' : 'bg-transparent'}`}>
        <nav className={`relative mx-auto max-w-7xl px-4 sm:px-8 flex items-center transition-[height] duration-300 ${scrolled ? 'h-16' : 'h-[76px]'}`}>
          <button type="button" onClick={go(onHome)} className="flex items-center min-w-0 -ml-1 px-1 h-10" aria-label="Readimentary home">
            <BrandLockup textClassName="max-[430px]:hidden" />
          </button>

          <div ref={panelRef} className="absolute top-1/2 -translate-y-1/2 right-4 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 z-10">
            <div className={`relative rounded-[18px] bg-solid p-1.5 flex items-center gap-1 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.55),inset_0_1px_0_rgb(255_255_255/0.08)] transition-[width] duration-300`}>
              <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-haspopup="true"
                className="h-9 pl-3 pr-3.5 inline-flex items-center gap-2 rounded-xl text-[14px] font-medium text-white hover:bg-white/10 transition-colors">
                {open ? <X size={16} /> : <Menu size={16} />} Menu
              </button>
              <button type="button" onClick={go(onPrimary)} className="group h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl bg-white text-[13.5px] font-semibold text-[#0b0b0c] hover:bg-white/90 transition-colors whitespace-nowrap">
                {user ? 'Open library' : 'Start free'} <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </div>
            {open && (
              <div className="animate-slide-down absolute right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 top-[calc(100%+8px)] w-[min(20rem,calc(100vw-2rem))] rounded-[22px] bg-surface/85 backdrop-blur-2xl p-3 shadow-[0_30px_70px_-20px_rgb(0_0_0/0.35),0_0_0_1px_rgb(0_0_0/0.06)]" role="menu">
                <p className="px-3 pt-1 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">Menu</p>
                {menuItems.map((item, index) => (
                  <button key={item.label} type="button" role="menuitem" onClick={go(item.run)}
                    className="animate-rise w-full h-10 px-3 flex items-center justify-between rounded-xl text-[17px] font-medium tracking-[-0.02em] text-ink hover:bg-raised transition-colors"
                    style={{ animationDelay: `${40 + index * 35}ms`, animationDuration: '600ms' }}>
                    {item.label}
                    <ArrowRight size={16} className="text-faint" />
                  </button>
                ))}
                <div className="mt-2 pt-3 border-t border-line flex items-center justify-between gap-3 px-1">
                  <span className="text-[13px] text-muted">Look</span>
                  <ThemeSwitch labels />
                </div>
                <div className="mt-2 pt-3 border-t border-line flex items-center justify-between gap-3 px-1">
                  <span className="text-[13px] text-muted">From {PLANS.yearly.price} a year</span>
                  <button type="button" onClick={go(onPricing)} className="btn btn-primary btn-sm">See pricing</button>
                </div>
              </div>
            )}
          </div>

          <div className="ml-auto hidden md:flex items-center gap-1">
            <ThemeSwitch className="mr-2" />
            <button type="button" onClick={go(onBattle)} className={`h-9 px-3 rounded-lg text-[14px] transition-colors ${page === 'battle' ? 'text-ink' : 'text-ink-2 hover:text-ink'}`} aria-current={page === 'battle' ? 'page' : undefined}>Battle</button>
            <button type="button" onClick={go(() => onSection('pricing'))} className="h-9 px-3 rounded-lg text-[14px] text-ink-2 hover:text-ink transition-colors">Pricing</button>
            {!user && <button type="button" onClick={go(onSignIn)} className="h-9 px-3 rounded-lg text-[14px] text-ink-2 hover:text-ink transition-colors">Sign in</button>}
          </div>
        </nav>
      </header>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { BrandLockup } from '../BrandMark';
import { ArrowRight, Menu, X } from '../icons';

const links = [
  { id: 'features', label: 'How it works' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faq', label: 'FAQ' }
];

export default function SiteNav({ page, user, onHome, onSection, onBattle, onPrimary, onSignIn }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const container = document.getElementById('landing-scroll-container');
    const target = container || window;
    const onScroll = () => setScrolled((container ? container.scrollTop : window.scrollY) > 8);
    onScroll();
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, []);

  const go = (fn) => () => { setOpen(false); fn(); };
  const linkClass = 'h-9 px-3 inline-flex items-center rounded-lg text-[14px] text-muted hover:text-ink hover:bg-raised transition-colors';

  return (
    <header className={`sticky top-0 z-50 bg-canvas/85 backdrop-blur-md border-b transition-colors duration-200 ${scrolled || open ? 'border-line' : 'border-transparent'}`}>
      <nav className="mx-auto max-w-6xl h-16 px-4 sm:px-6 flex items-center gap-4">
        <button type="button" onClick={go(onHome)} className="flex items-center min-w-0 -ml-1 px-1 h-10" aria-label="Readimentary home">
          <BrandLockup />
        </button>
        <div className="hidden md:flex items-center gap-1 ml-6">
          {links.map((link) => <button key={link.id} type="button" onClick={go(() => onSection(link.id))} className={linkClass}>{link.label}</button>)}
          <button type="button" onClick={go(onBattle)} className={`${linkClass} ${page === 'battle' ? 'text-ink bg-raised' : ''}`} aria-current={page === 'battle' ? 'page' : undefined}>Reading battle</button>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {!user && <button type="button" onClick={go(onSignIn)} className="hidden sm:inline-flex btn btn-ghost btn-sm">Sign in</button>}
          <button type="button" onClick={go(onPrimary)} className="btn btn-primary btn-sm">
            {user ? 'Open library' : 'Start free'} <ArrowRight size={16} />
          </button>
          <button type="button" onClick={() => setOpen((value) => !value)} className="md:hidden btn btn-secondary btn-sm btn-icon" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="md:hidden border-t border-line px-4 pb-4 pt-2 animate-fade-in">
          {[...links.map((link) => [link.label, () => onSection(link.id)]), ['Reading battle', onBattle], ...(!user ? [['Sign in', onSignIn]] : [])].map(([label, fn]) => (
            <button key={label} type="button" onClick={go(fn)} className="w-full h-11 flex items-center justify-between rounded-lg px-3 text-[15px] text-ink-2 hover:bg-raised">
              {label} <ArrowRight size={16} className="text-faint" />
            </button>
          ))}
        </div>
      )}
    </header>
  );
}

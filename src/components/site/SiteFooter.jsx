import React from 'react';
import { BrandLockup } from '../BrandMark';
import { RobotHead } from '../Robots';
import ThemeSwitch from './ThemeSwitch';

export default function SiteFooter({ onSection, onBattle, onSignIn, onTerms, onPricing, user }) {
  const link = 'text-left text-[14px] text-muted hover:text-ink transition-colors';
  const columns = [
    ['Explore', [['How it works', () => onSection('features')], ['See it read', () => onSection('demo')], ['Compare', () => onSection('compare')], ['Pricing', onPricing || (() => onSection('pricing'))]]],
    ['Play', [['Reading battle', onBattle], ['Test your speed', onBattle], ['Challenge a friend', onBattle]]],
    ['Account', [...(!user ? [['Sign in', onSignIn], ['Start free', onSignIn]] : []), ['FAQ', () => onSection('faq')]]],
    ['Legal', [['Terms and limits', onTerms]]]
  ];
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 grid gap-10 lg:grid-cols-[1.6fr_repeat(4,minmax(0,1fr))]">
        <div>
          <BrandLockup />
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-muted">A focused PDF reader that shows one word at a time. Your files stay on your device.</p>
          <a className="mt-4 inline-block text-[14px] text-ink underline underline-offset-4 decoration-line-strong hover:decoration-ink" href="mailto:support@readimentary.app">support@readimentary.app</a>
          <div className="mt-6 flex gap-2" aria-hidden="true">
            {['amber', 'teal', 'pink'].map((kind) => <span key={kind} className="w-9 h-9 rounded-xl bg-solid flex items-center justify-center"><RobotHead kind={kind} className="w-6 h-5" /></span>)}
          </div>
        </div>
        {columns.map(([title, items]) => (
          <div key={title}>
            <h3 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink">{title}</h3>
            <div className="mt-4 flex flex-col gap-2.5">
              {items.map(([label, fn]) => <button key={label} type="button" className={link} onClick={fn}>{label}</button>)}
            </div>
          </div>
        ))}
      </div>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 border-t border-line flex flex-col sm:flex-row gap-2 justify-between text-[13px] text-faint">
        <span className="flex items-center gap-4">© 2026 Readimentary. All rights reserved.</span>
        <ThemeSwitch labels className="self-start sm:self-auto sm:order-last" />
        <span>Made for people with too many PDFs.</span>
      </div>
    </footer>
  );
}

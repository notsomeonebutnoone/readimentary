import React from 'react';
import { BrandLockup } from '../BrandMark';

export default function SiteFooter({ onSection, onBattle, onSignIn, onTerms, user }) {
  const link = 'text-left text-[14px] text-muted hover:text-ink transition-colors';
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div>
          <BrandLockup />
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-muted">A focused PDF reader that shows one word at a time. Your files stay on your device.</p>
        </div>
        <div>
          <h3 className="eyebrow">Product</h3>
          <div className="mt-3 flex flex-col gap-2.5">
            <button type="button" className={link} onClick={() => onSection('features')}>How it works</button>
            <button type="button" className={link} onClick={() => onSection('pricing')}>Pricing</button>
            <button type="button" className={link} onClick={onBattle}>Reading battle</button>
            {!user && <button type="button" className={link} onClick={onSignIn}>Sign in</button>}
          </div>
        </div>
        <div>
          <h3 className="eyebrow">Support</h3>
          <div className="mt-3 flex flex-col gap-2.5">
            <button type="button" className={link} onClick={() => onSection('faq')}>FAQ</button>
            <button type="button" className={link} onClick={onTerms}>Terms and limits</button>
            <a className={link} href="mailto:support@readimentary.app">support@readimentary.app</a>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 border-t border-line text-[13px] text-faint">© 2026 Readimentary</div>
    </footer>
  );
}

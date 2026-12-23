import React from 'react';
import { BrandLockup } from '../BrandMark';
import ThemeSwitch from '../site/ThemeSwitch';

// Top bar shared by the signed-in screens: the logo on the left, the screen's actions on the right.
export default function AppBar({ onHome, children }) {
  return (
    <header className="sticky top-0 z-40 bg-canvas/85 backdrop-blur-md border-b border-line">
      <div className="mx-auto max-w-6xl h-16 px-4 sm:px-6 flex items-center justify-between gap-3">
        <button type="button" onClick={onHome} className="flex items-center h-10 -ml-1 px-1 min-w-0" aria-label="Readimentary home">
          <BrandLockup />
        </button>
        <div className="flex items-center gap-2"><ThemeSwitch className="hidden sm:inline-grid" />{children}</div>
      </div>
    </header>
  );
}

export const PageHeader = ({ eyebrow, title, text, action }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
    <div className="min-w-0">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="mt-1 display text-[2rem] sm:text-[2.5rem]">{title}</h1>
      {text && <p className="mt-2 text-[15px] text-muted">{text}</p>}
    </div>
    {action}
  </div>
);

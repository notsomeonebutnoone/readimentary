import React from 'react';

/**
 * Readimentary brand mark: the original amber square with its centre dot.
 * Wrap it in an element with the `group` class to get the hover turn.
 */
export function BrandMark({ className = '' }) {
  return (
    <div className={`w-6 h-6 shrink-0 border-[1.5px] border-amber-500 flex items-center justify-center transition-transform duration-500 group-hover:rotate-90 ${className}`} aria-hidden="true">
      <div className="w-2 h-2 bg-amber-500" />
    </div>
  );
}

export function BrandLockup({ className = '', textClassName = '' }) {
  return (
    <span className={`group inline-flex items-center gap-2 ${className}`}>
      <BrandMark />
      <span className={`text-[11px] font-bold uppercase tracking-[0.4em] text-ink ${textClassName}`}>Readimentary</span>
    </span>
  );
}

export default BrandMark;

import React from 'react';

/**
 * Readimentary brand mark: a focal frame with the optimal-recognition rail.
 * One crisp SVG that scales from 16px favicon size up to hero use.
 */
export function BrandMark({ size = 24, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="1.5" y="1.5" width="29" height="29" rx="3" stroke="#f59e0b" strokeOpacity=".55" />
      <path d="M1.5 9V4.5a3 3 0 013-3H9M23 1.5h4.5a3 3 0 013 3V9M30.5 23v4.5a3 3 0 01-3 3H23M9 30.5H4.5a3 3 0 01-3-3V23" stroke="#f59e0b" strokeWidth="1.6" />
      <path d="M8 16h5.5M18.5 16H24" stroke="#ffffff" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" />
      <path d="M16 7.5v17" stroke="#f59e0b" strokeOpacity=".35" strokeWidth="1" strokeDasharray="1.5 2" />
      <rect x="13.5" y="12.5" width="5" height="7" rx="1" fill="#f59e0b" />
    </svg>
  );
}

export function BrandLockup({ size = 24, className = '', textClassName = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark size={size} />
      <span className={`text-[11px] font-bold uppercase tracking-[0.28em] sm:tracking-[0.4em] text-white ${textClassName}`}>Readimentary</span>
    </span>
  );
}

export default BrandMark;

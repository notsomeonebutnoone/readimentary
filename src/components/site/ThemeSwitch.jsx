import React from 'react';
import { Moon, MoonStars, Sun } from '../icons';
import { THEMES, useTheme } from '../../lib/theme';

const LOOKS = {
  light: { label: 'Light', Icon: Sun },
  dark: { label: 'Dark', Icon: Moon },
  night: { label: 'Night', Icon: MoonStars }
};

// Three-way switch for the page look. A sliding thumb marks the pick.
// `labels` shows the words next to the icons (used in menus and settings).
export default function ThemeSwitch({ labels = false, className = '' }) {
  const [theme, setTheme] = useTheme();
  const index = Math.max(0, THEMES.indexOf(theme));
  return (
    <div role="radiogroup" aria-label="Page look" className={`relative inline-grid grid-cols-3 p-1 rounded-full bg-raised shadow-[inset_0_0_0_1px_var(--color-line)] ${className}`}>
      <span aria-hidden="true" className="absolute top-1 bottom-1 left-1 rounded-full bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.12),0_0_0_1px_var(--color-line)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
        style={{ width: 'calc((100% - 8px) / 3)', transform: `translateX(${index * 100}%)` }} />
      {THEMES.map((key) => {
        const { label, Icon } = LOOKS[key];
        const active = key === theme;
        return (
          <button key={key} type="button" role="radio" aria-checked={active} aria-label={labels ? undefined : `${label} look`} title={`${label} look`}
            onClick={() => setTheme(key)}
            className={`relative z-[1] h-8 ${labels ? 'px-3 gap-1.5' : 'w-9'} inline-flex items-center justify-center rounded-full text-[13px] font-medium transition-colors ${active ? 'text-ink' : 'text-faint hover:text-ink-2'}`}>
            <Icon size={16} fill={active} className={key === 'light' && active ? 'text-accent' : key === 'night' && active ? 'text-accent' : ''} />
            {labels && label}
          </button>
        );
      })}
    </div>
  );
}

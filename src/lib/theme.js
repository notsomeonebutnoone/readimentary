import { useEffect, useState } from 'react';

// Three looks for the whole app: light, dark and night (a warm, dim set for late reading).
// The choice is saved on this device and applied to <html> as a class, so every token follows it.
export const THEMES = ['light', 'dark', 'night'];
const KEY = 'readimentary-theme';
const META = { light: '#fafafa', dark: '#0c0c0c', night: '#14100b' };
const EVENT = 'readimentary-theme-change';

export function readTheme() {
  if (typeof document !== 'undefined' && THEMES.includes(document.documentElement.dataset.theme)) return document.documentElement.dataset.theme;
  try { const saved = localStorage.getItem(KEY); if (THEMES.includes(saved)) return saved; } catch { /* storage off */ }
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme) {
  if (typeof document === 'undefined' || !THEMES.includes(theme)) return;
  const root = document.documentElement;
  root.classList.toggle('mode-dark', theme === 'dark');
  root.classList.toggle('mode-night', theme === 'night');
  root.dataset.theme = theme;
  root.style.colorScheme = theme === 'light' ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', META[theme]);
}

export function setTheme(theme) {
  if (!THEMES.includes(theme)) return;
  try { localStorage.setItem(KEY, theme); } catch { /* storage off */ }
  // A short cross-fade so the switch feels deliberate rather than a flash.
  const root = document.documentElement;
  root.classList.add('theme-switching');
  applyTheme(theme);
  window.setTimeout(() => root.classList.remove('theme-switching'), 450);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: theme }));
}

export function useTheme() {
  const [theme, setState] = useState(readTheme);
  useEffect(() => {
    const onChange = (event) => setState(event.detail);
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);
  return [theme, setTheme];
}

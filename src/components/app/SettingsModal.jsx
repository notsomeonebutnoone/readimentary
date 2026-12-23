import React, { useEffect } from 'react';
import { Check, X } from '../icons';
import ThemeSwitch from '../site/ThemeSwitch';

export default function SettingsModal({
  showSettings,
  setShowSettings,
  fonts,
  fontFamily,
  setFontFamily,
  fontSize,
  setFontSize,
  showORP,
  setShowORP
}) {
  useEffect(() => {
    if (!showSettings) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') setShowSettings(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSettings, setShowSettings]);
  if (!showSettings) return null;

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-3 sm:p-6 animate-fade-in" onClick={() => setShowSettings(false)}>
      <div role="dialog" aria-modal="true" aria-labelledby="settings-title" className="overlay-scroll animate-scale-in card floating bg-surface w-full max-w-sm max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-5 sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center">
          <h2 id="settings-title" className="text-[18px] font-semibold text-ink">Reader settings</h2>
          <button type="button" onClick={() => setShowSettings(false)} aria-label="Close settings" className="btn btn-ghost btn-icon btn-sm -mr-2"><X size={18} /></button>
        </div>

        <div className="mt-6 space-y-6">
          <div>
            <span className="label">Look</span>
            <ThemeSwitch labels className="w-full [&>button]:w-full" />
            <p className="mt-2 text-[12.5px] text-faint">Night is warm and dim, for reading late.</p>
          </div>
          <fieldset>
            <legend className="label">Typeface</legend>
            <div className="grid gap-2">
              {fonts.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  aria-pressed={fontFamily === f.value}
                  onClick={() => setFontFamily(f.value)}
                  style={{ fontFamily: f.value }}
                  className={`h-11 px-4 rounded-lg text-[15px] text-left flex items-center justify-between transition-colors ${fontFamily === f.value ? 'bg-raised text-ink shadow-[inset_0_0_0_1px_var(--color-line-strong)]' : 'text-ink-2 hover:bg-raised'}`}
                >
                  {f.name}
                  {fontFamily === f.value && <Check size={16} />}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="settings-size" className="label mb-0">Word size</label>
              <span className="text-[13px] text-muted tabular">{fontSize}px</span>
            </div>
            <input id="settings-size" type="range" min="32" max="120" value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value, 10))} className="wpm-slider mt-2 w-full" />
          </div>

          <div className="flex items-center justify-between gap-4">
            <span>
              <span id="orp-label" className="block text-[15px] text-ink">Focus letter</span>
              <span className="block mt-0.5 text-[13px] text-muted">Marks the letter your eye should rest on.</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={showORP}
              aria-labelledby="orp-label"
              onClick={() => setShowORP(!showORP)}
              className={`w-11 h-6 shrink-0 rounded-full relative transition-colors ${showORP ? 'bg-accent' : 'bg-line-strong'}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-ink rounded-full transition-[left] duration-200 ${showORP ? 'left-[22px]' : 'left-0.5'}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

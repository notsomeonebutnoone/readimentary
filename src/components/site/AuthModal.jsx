import React, { useEffect, useState } from 'react';
import { X, ArrowRight } from '../icons';
import { api } from '../../lib/apiClient';
import { LIMITS_SUMMARY } from '../../lib/plans';

const copy = {
  score: ['Save your score', 'Create a free account and your score goes on this week\'s board. No card needed.'],
  pro: ['Get Pro', 'Sign in first, then checkout opens. New here? This creates your account.'],
  '': ['Start reading free', 'One free book at a time, no card needed. New or returning, it is the same button.']
};

export default function AuthModal({ open, reason = '', onClose, authProviders, authError = '', onEmailAuth = async () => {} }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const [notice, setNotice] = useState('');
  const accountsLive = Boolean(authProviders);
  const google = Boolean(authProviders?.google);

  useEffect(() => {
    if (!open) { setShowEmail(false); setNotice(''); return undefined; }
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const [title, text] = copy[reason] || copy[''];

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    try { await onEmailAuth({ email, password, rememberMe }); } catch { /* the parent shows the error */ } finally { setBusy(false); }
  };

  const continueWithGoogle = () => {
    if (google) { window.location.assign(api.oauthUrl('google')); return; }
    setNotice('Google sign-in is not available yet. Use email for now.');
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" data-lenis-prevent>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="auth-title" className="overlay-scroll animate-scale-in relative w-full max-w-[400px] max-h-[calc(100dvh-2rem)] overflow-y-auto card floating p-6">
        <button type="button" onClick={onClose} className="btn btn-ghost btn-icon btn-sm absolute top-3 right-3" aria-label="Close"><X size={18} /></button>
        <h2 id="auth-title" className="pr-10 text-xl font-semibold tracking-[-0.02em] text-ink">{title}</h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{text}</p>

        <div className="mt-6 space-y-3">
          {google && (
            <button type="button" onClick={continueWithGoogle} className="btn btn-secondary w-full">
              <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 01-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1a5.8 5.8 0 01-5.4-4H3.3v2.6A10 10 0 0012 22z"/><path fill="#FBBC05" d="M6.6 14.1a6 6 0 010-4.2V7.3H3.3a10 10 0 000 9.4l3.3-2.6z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.8A9.7 9.7 0 0012 2a10 10 0 00-8.7 5.3l3.3 2.6a5.8 5.8 0 015.4-4z"/></svg>
              Continue with Google
            </button>
          )}
          {google && !showEmail && (
            <button type="button" onClick={() => setShowEmail(true)} className="btn btn-ghost w-full">Use email instead</button>
          )}
        </div>

        {(showEmail || !google) && (
          <form onSubmit={submit} className={google ? 'mt-5 pt-5 border-t border-line space-y-4' : 'mt-5 space-y-4'}>
            <div>
              <label htmlFor="auth-email" className="label">Email</label>
              <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="field" />
            </div>
            <div>
              <label htmlFor="auth-password" className="label">Password</label>
              <input id="auth-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" className="field" />
            </div>
            <label className="flex items-center gap-2 text-[13px] text-muted cursor-pointer select-none">
              <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
              Keep me signed in
            </label>
            <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Opening…' : 'Continue'} {!busy && <ArrowRight size={18} />}</button>
            <p className="text-[12px] leading-relaxed text-faint">{accountsLive ? 'A new email creates your free account.' : 'Preview mode: details stay in this browser and are not sent anywhere.'}</p>
          </form>
        )}

        {authError && <p role="alert" className="mt-4 text-[13px] text-negative">{authError}</p>}
        {notice && <p role="status" className="mt-4 text-[13px] text-muted">{notice}</p>}
        <p className="mt-5 pt-4 border-t border-line text-[12px] leading-relaxed text-faint">{LIMITS_SUMMARY} By continuing you agree to the <a href="/terms" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-ink">Terms and limits</a>.</p>
      </div>
    </div>
  );
}

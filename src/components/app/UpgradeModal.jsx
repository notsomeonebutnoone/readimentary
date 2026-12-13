import React, { useEffect, useState } from 'react';
import { Check, Loader2, X, Zap } from '../icons';
import { api } from '../../lib/apiClient';
import { PLANS, isServerAccount } from '../../lib/plans';

export default function UpgradeModal({ open, onClose, user, reason = '' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => { if (event.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  const plan = PLANS.pro;
  const canCheckout = isServerAccount(user);

  const startCheckout = async () => {
    setError('');
    setBusy(true);
    try {
      const { url } = await api.checkout();
      window.location.assign(url);
    } catch (err) {
      setError(err.code === 'ALREADY_PAID' ? 'Pro is already active on this account.' : err.message || 'Checkout could not start. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[250] flex items-end sm:items-center justify-center p-3 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="overlay-scroll animate-scale-in relative card floating bg-surface w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-5 sm:p-7">
        <button type="button" onClick={onClose} className="btn btn-ghost btn-icon btn-sm absolute top-3 right-3" aria-label="Close upgrade"><X size={18} /></button>
        <span className="chip chip-accent"><Zap size={14} /> {plan.badge}</span>
        <h2 id="upgrade-title" className="mt-4 display text-[1.75rem]">Unlock {plan.name}</h2>
        {reason && <p className="mt-2 text-[15px] text-muted">{reason}</p>}
        <div className="mt-5 flex items-baseline gap-2"><span className="text-[2.5rem] leading-none font-semibold tracking-tight text-ink tabular">{plan.price}</span><span className="text-[14px] text-muted">{plan.cadence}</span></div>
        <ul className="mt-6 space-y-3">
          {plan.features.map((feature) => <li key={feature} className="flex items-start gap-3 text-[15px] text-ink-2"><Check size={18} className="mt-0.5 shrink-0 text-positive" />{feature}</li>)}
        </ul>
        {canCheckout ? (
          <button type="button" onClick={startCheckout} disabled={busy} className="mt-7 w-full btn btn-primary btn-lg">
            {busy && <Loader2 size={18} className="animate-spin" />} {busy ? 'Opening checkout…' : `Get Pro for ${plan.price}`}
          </button>
        ) : (
          <p className="mt-7 card-inset p-4 text-[14px] text-ink-2">Pro checkout opens once accounts are live. Your preview library stays on this device.</p>
        )}
        {error && <p role="alert" className="mt-3 text-[13px] text-negative">{error}</p>}
        <p className="mt-4 text-[12px] text-faint">Secure checkout through our payment partner. Taxes are worked out at checkout.</p>
      </div>
    </div>
  );
}

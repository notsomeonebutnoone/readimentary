import React, { useEffect, useState } from 'react';
import { Check, Loader2, X, Zap } from '../icons';
import { api } from '../../lib/apiClient';
import { PLANS, TRIAL_DAYS, isPro, isServerAccount } from '../../lib/plans';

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
  const canCheckout = isServerAccount(user);
  const yearlyMember = isPro(user) && user?.plan === 'yearly';
  const options = [
    !yearlyMember && { key: 'yearly', plan: PLANS.yearly, label: `Start ${TRIAL_DAYS}-day free trial`, note: `Then ${PLANS.yearly.price} a year. Cancel anytime.` },
    { key: 'lifetime', plan: PLANS.lifetime, label: `Get Pro for ${PLANS.lifetime.price}`, note: 'One payment. Yours to keep.' }
  ].filter(Boolean);

  const startCheckout = async (key) => {
    setError('');
    setBusy(key);
    try {
      const { url } = await api.checkout(key);
      window.location.assign(url);
    } catch (err) {
      setError(err.code === 'ALREADY_PAID' ? 'Pro is already active on this account.' : err.message || 'Checkout could not start. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[250] flex items-end sm:items-center justify-center p-3 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-md animate-fade-in" onClick={onClose} />
      <div className="overlay-scroll animate-scale-in relative card floating bg-surface w-full max-w-md max-h-[calc(100dvh-1.5rem)] overflow-y-auto p-5 sm:p-7">
        <button type="button" onClick={onClose} className="btn btn-ghost btn-icon btn-sm absolute top-3 right-3" aria-label="Close upgrade"><X size={18} /></button>
        <span className="chip chip-accent"><Zap size={14} /> {yearlyMember ? 'Move to lifetime' : `${TRIAL_DAYS}-day free trial`}</span>
        <h2 id="upgrade-title" className="mt-4 display text-[1.75rem]">Unlock Readimentary Pro</h2>
        {reason && <p className="mt-2 text-[15px] text-muted">{reason}</p>}
        <ul className="mt-5 space-y-3">
          {PLANS.yearly.features.map((feature) => <li key={feature} className="flex items-start gap-3 text-[15px] text-ink-2"><Check size={18} className="mt-0.5 shrink-0 text-positive" />{feature}</li>)}
        </ul>
        {canCheckout ? (
          <div className="mt-7 space-y-3">
            {options.map(({ key, plan, label, note }, index) => (
              <div key={key} className="card-inset p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[15px] font-semibold text-ink">{plan.name}</span>
                  <span className="text-[15px] text-ink tabular">{plan.price} <span className="text-muted">{plan.cadence}</span></span>
                </div>
                <button type="button" onClick={() => startCheckout(key)} disabled={Boolean(busy)} className={`mt-3 w-full btn ${index === 0 ? 'btn-primary' : 'btn-secondary'}`}>
                  {busy === key && <Loader2 size={18} className="animate-spin" />} {busy === key ? 'Opening checkout…' : label}
                </button>
                <p className="mt-2 text-center text-[12px] text-faint">{note}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-7 card-inset p-4 text-[14px] text-ink-2">Pro checkout opens once accounts are live. Your preview library stays on this device.</p>
        )}
        {error && <p role="alert" className="mt-3 text-[13px] text-negative">{error}</p>}
        <p className="mt-4 text-[12px] text-faint">Secure checkout through our payment partner. Taxes are worked out at checkout.</p>
      </div>
    </div>
  );
}

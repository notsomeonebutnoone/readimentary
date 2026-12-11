import React, { useEffect, useState } from 'react';
import { Check, Loader2, X, Zap } from 'lucide-react';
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
    <div className="fixed inset-0 z-[250] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
      <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={onClose} />
      <div className="overlay-scroll animate-scale-in relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto bg-[#0e0e0e] border border-teal-500/30 p-6 md:p-8 rounded-3xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9),0_0_60px_rgba(45,212,191,0.08)]">
        <button onClick={onClose} className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-colors" aria-label="Close upgrade"><X size={20} /></button>
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-teal-400 font-bold mb-4"><Zap size={14} /> {plan.badge}</div>
        <h2 id="upgrade-title" className="text-2xl font-black tracking-[-0.03em] text-white">Unlock {plan.name}</h2>
        {reason && <p className="text-sm text-white/55 mt-3">{reason}</p>}
        <div className="flex items-baseline gap-2.5 mt-6"><span className="text-5xl leading-none font-black tracking-[-0.05em] text-white tabular">{plan.price}</span><span className="text-[11px] uppercase tracking-[0.16em] text-white/45">{plan.cadence}</span></div>
        <ul className="space-y-3 my-6">
          {plan.features.map((feature) => <li key={feature} className="flex items-start gap-3 text-sm leading-5 text-white/70"><Check size={15} className="mt-0.5 shrink-0 text-teal-400" />{feature}</li>)}
        </ul>
        {canCheckout ? (
          <button onClick={startCheckout} disabled={busy} className="w-full flex items-center justify-center gap-3 border border-teal-500/40 bg-teal-500/15 text-teal-300 px-6 py-4 font-bold tracking-[0.2em] text-xs uppercase hover:bg-teal-500/25 transition-colors disabled:opacity-60">
            {busy ? <Loader2 size={14} className="animate-spin" /> : null} {busy ? 'Opening checkout…' : `Get Pro for ${plan.price}`}
          </button>
        ) : (
          <p className="text-xs text-amber-400/80 leading-relaxed">Pro checkout opens once accounts are live. Your preview library stays on this device.</p>
        )}
        {error && <p role="alert" className="mt-4 text-xs text-red-400">{error}</p>}
        <p className="mt-5 text-[11px] text-white/40 leading-relaxed">Secure checkout by our payment partner. Taxes are calculated at checkout.</p>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { Check, Loader2, X, Zap } from 'lucide-react';
import { api } from '../../lib/apiClient';
import { PLANS, isServerAccount } from '../../lib/plans';

export default function UpgradeModal({ open, onClose, user, reason = '' }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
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
      <div className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto bg-zinc-900 border border-teal-500/30 p-6 md:p-8 rounded-2xl shadow-[0_0_60px_rgba(45,212,191,0.08)]">
        <button onClick={onClose} className="absolute top-4 right-4 text-white/40 hover:text-white" aria-label="Close upgrade"><X size={20} /></button>
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-teal-400 font-bold mb-4"><Zap size={14} /> {plan.badge}</div>
        <h2 id="upgrade-title" className="text-2xl font-black tracking-[-0.03em] text-white">Unlock {plan.name}</h2>
        {reason && <p className="text-sm text-white/55 mt-3">{reason}</p>}
        <div className="flex items-end gap-2 mt-6"><span className="text-5xl font-black tracking-[-0.06em] text-white">{plan.price}</span><span className="text-[10px] uppercase tracking-[0.16em] text-white/40 mb-2">{plan.cadence}</span></div>
        <ul className="space-y-3 my-6">
          {plan.features.map((feature) => <li key={feature} className="flex items-center gap-3 text-sm text-white/70"><Check size={14} className="text-teal-400" />{feature}</li>)}
        </ul>
        {canCheckout ? (
          <button onClick={startCheckout} disabled={busy} className="w-full flex items-center justify-center gap-3 border border-teal-500/40 bg-teal-500/15 text-teal-300 px-6 py-4 font-bold tracking-[0.2em] text-xs uppercase hover:bg-teal-500/25 transition-colors disabled:opacity-60">
            {busy ? <Loader2 size={14} className="animate-spin" /> : null} {busy ? 'Opening checkout…' : `Get Pro for ${plan.price}`}
          </button>
        ) : (
          <p className="text-xs text-amber-400/80 leading-relaxed">Pro checkout opens once accounts are live. Your preview library stays on this device.</p>
        )}
        {error && <p role="alert" className="mt-4 text-xs text-red-400">{error}</p>}
        <p className="mt-5 text-[10px] text-white/30 leading-relaxed">Secure checkout by our payment partner. Taxes are calculated at checkout.</p>
      </div>
    </div>
  );
}

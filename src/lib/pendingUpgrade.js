// A visitor who taps "Get Pro" before having an account signs in first. Remember that so the
// checkout opens straight after sign-in, including after the Google redirect.
const KEY = 'readimentary-pending-upgrade';
const MAX_AGE = 60 * 60 * 1000;

export const savePendingUpgrade = () => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* private mode */ } };
export const takePendingUpgrade = () => {
  try {
    const at = Number(localStorage.getItem(KEY) || 0);
    localStorage.removeItem(KEY);
    return Boolean(at && Date.now() - at < MAX_AGE);
  } catch { return false; }
};
export const clearPendingUpgrade = () => { try { localStorage.removeItem(KEY); } catch { /* private mode */ } };

// A guest who finishes a battle and taps "Save my score" leaves the battle here, then signs in.
// After sign-in the landing page claims it and shows their place on the weekly board.
const PENDING_KEY = 'readimentary-pending-claim';
const MAX_AGE = 2 * 60 * 60 * 1000;

export const readPendingClaim = () => {
  try {
    const pending = JSON.parse(localStorage.getItem(PENDING_KEY) || 'null');
    return pending && Date.now() - pending.at < MAX_AGE ? pending : null;
  } catch { return null; }
};
export const savePendingClaim = (claim) => { try { localStorage.setItem(PENDING_KEY, JSON.stringify({ ...claim, at: Date.now() })); } catch { /* private mode */ } };
export const clearPendingClaim = () => { try { localStorage.removeItem(PENDING_KEY); } catch { /* private mode */ } };
export const hasPendingClaim = () => Boolean(readPendingClaim());

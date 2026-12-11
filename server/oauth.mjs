export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function authorizeUrl({ redirectUri, state }) {
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: redirectUri, response_type: 'code',
    scope: 'openid email profile', state, prompt: 'select_account'
  })}`;
}

// Returns { email, providerId } for a verified Google identity, or throws.
export async function exchangeGoogleCode({ code, redirectUri }) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: 'authorization_code' })
  });
  const tokens = await response.json().catch(() => ({}));
  if (!response.ok || tokens.error) throw new Error(tokens.error_description || tokens.error || 'Google token exchange failed.');
  const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: `Bearer ${tokens.access_token}` } });
  if (!profileResponse.ok) throw new Error('Google identity verification failed.');
  const profile = await profileResponse.json();
  if (!profile.email || profile.email_verified === false) throw new Error('Your Google email is not verified.');
  return { email: profile.email, providerId: profile.sub };
}

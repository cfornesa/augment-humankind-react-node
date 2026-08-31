import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const oauthProviders = {
  github: { authorizationUrl: 'https://github.com/login/oauth/authorize', scopes: ['read:user', 'user:email'] },
  google: { authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth', scopes: ['openid', 'email', 'profile'] },
  microsoft: { authorizationUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize', scopes: ['openid', 'email', 'profile', 'User.Read'] },
  facebook: { authorizationUrl: 'https://www.facebook.com/v20.0/dialog/oauth', scopes: ['email', 'public_profile'] },
  wordpress_com: { authorizationUrl: 'https://public-api.wordpress.com/oauth2/authorize', scopes: ['global'] },
  blogger: { authorizationUrl: 'https://accounts.google.com/o/oauth2/v2/auth', scopes: ['openid', 'email', 'profile', 'https://www.googleapis.com/auth/blogger'] },
  linkedin: { authorizationUrl: 'https://www.linkedin.com/oauth/v2/authorization', scopes: ['openid', 'profile', 'email', 'w_member_social'] },
  instagram: { authorizationUrl: 'https://www.facebook.com/v20.0/dialog/oauth', scopes: ['pages_show_list', 'instagram_basic', 'instagram_content_publish'] },
} as const;

export type OAuthProvider = keyof typeof oauthProviders;

export type OAuthProfile = {
  providerSubject: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  login?: string;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: string | null;
};

export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

export class OAuthStateReplayGuard {
  private readonly consumed = new Map<string, number>();

  consume(state: string, now = Date.now()): boolean {
    for (const [value, consumedAt] of this.consumed) {
      if (now - consumedAt > OAUTH_STATE_TTL_MS) this.consumed.delete(value);
    }
    if (this.consumed.has(state)) return false;
    this.consumed.set(state, now);
    if (this.consumed.size > 10_000) {
      const oldest = this.consumed.keys().next().value;
      if (typeof oldest === 'string') this.consumed.delete(oldest);
    }
    return true;
  }
}

export type OAuthTokenState = 'missing' | 'valid' | 'expiring' | 'expired';

export type OAuthTokenResult = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: string | null;
};

export function oauthTokenState(expiresAt: string | Date | null, now = Date.now(), refreshWindowMs = 5 * 60 * 1000): OAuthTokenState {
  if (!expiresAt) return 'missing';
  const timestamp = expiresAt instanceof Date ? expiresAt.getTime() : Date.parse(expiresAt);
  if (!Number.isFinite(timestamp)) return 'missing';
  if (timestamp <= now) return 'expired';
  return timestamp - now <= refreshWindowMs ? 'expiring' : 'valid';
}

export function createOAuthState(provider: OAuthProvider, redirectPath: string, secret: string, issuedAt = Date.now()): string {
  const nonce = randomBytes(24).toString('hex');
  const payload = `${provider}.${redirectPath}.${issuedAt}.${nonce}`;
  const signature = createHmac('sha256', secret).update(payload).digest('hex');
  return `${Buffer.from(payload, 'utf8').toString('base64url')}.${signature}`;
}

function parseStatePayload(payload: string, provider: OAuthProvider, redirectPath: string, now: number): boolean {
  const parts = payload.split('.');
  if (parts.length < 4 || parts[0] !== provider || parts.slice(1, -2).join('.') !== redirectPath || !/^\d+$/u.test(parts.at(-2) || '') || !/^[a-f0-9]{48}$/u.test(parts.at(-1) || '')) return false;
  const issuedAt = Number(parts.at(-2));
  return Number.isSafeInteger(issuedAt) && issuedAt <= now + 60_000 && now - issuedAt <= OAUTH_STATE_TTL_MS;
}

export function verifyOAuthState(value: string, provider: OAuthProvider, redirectPath: string, secret: string, now = Date.now()): boolean {
  const [encoded, signature] = value.split('.', 2);
  if (!encoded || !signature || !/^[a-f0-9]{64}$/u.test(signature)) return false;
  let payload: string;
  try { payload = Buffer.from(encoded, 'base64url').toString('utf8'); } catch { return false; }
  const expected = createHmac('sha256', secret).update(payload).digest();
  const supplied = Buffer.from(signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected) && parseStatePayload(payload, provider, redirectPath, now);
}

export function decodeOAuthState(value: string, provider: OAuthProvider, secret: string, now = Date.now()): string | null {
  const [encoded, signature] = value.split('.', 2);
  if (!encoded || !signature || !/^[a-f0-9]{64}$/u.test(signature)) return null;
  let payload: string;
  try { payload = Buffer.from(encoded, 'base64url').toString('utf8'); } catch { return null; }
  const parts = payload.split('.');
  const redirectPath = parts.slice(1, -2).join('.');
  if (!parseStatePayload(payload, provider, redirectPath, now) || !/^\/[A-Za-z0-9/_?=&.-]*$/.test(redirectPath)) return null;
  const expected = createHmac('sha256', secret).update(payload).digest('hex');
  return timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex')) ? redirectPath : null;
}

export function buildOAuthAuthorizationUrl(provider: OAuthProvider, clientId: string, redirectUri: string, state: string): string {
  const definition = oauthProviders[provider];
  const url = new URL(definition.authorizationUrl);
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', definition.scopes.join(' '));
  url.searchParams.set('state', state);
  return url.toString();
}

function jsonPayload(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

async function oauthRequest(url: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error('oauth_provider_request_failed');
  return payload;
}

function tokenEndpoint(provider: OAuthProvider): string {
  return provider === 'github' ? 'https://github.com/login/oauth/access_token'
    : provider === 'google' ? 'https://oauth2.googleapis.com/token'
      : provider === 'microsoft' ? 'https://login.microsoftonline.com/common/oauth2/v2.0/token'
        : provider === 'wordpress_com' ? 'https://public-api.wordpress.com/oauth2/token'
          : provider === 'linkedin' ? 'https://www.linkedin.com/oauth/v2/accessToken'
            : provider === 'blogger' ? 'https://oauth2.googleapis.com/token'
              : 'https://graph.facebook.com/v20.0/oauth/access_token';
}

function tokenResult(payload: unknown): OAuthTokenResult {
  const value = jsonPayload(payload);
  const accessToken = typeof value.access_token === 'string' ? value.access_token.trim() : '';
  if (!accessToken) throw new Error('oauth_token_exchange_failed');
  const refreshToken = typeof value.refresh_token === 'string' && value.refresh_token.trim() ? value.refresh_token.trim() : null;
  const expiresIn = typeof value.expires_in === 'number' || typeof value.expires_in === 'string' ? Number(value.expires_in) : 0;
  const expiresAt = Number.isFinite(expiresIn) && expiresIn > 0 ? new Date(Date.now() + expiresIn * 1000).toISOString() : null;
  return { accessToken, refreshToken, expiresAt };
}

export async function exchangeOAuthCode(
  provider: OAuthProvider,
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string,
): Promise<OAuthTokenResult> {
  const payload = await oauthRequest(tokenEndpoint(provider), {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri, grant_type: 'authorization_code' }),
  });
  return tokenResult(payload);
}

export async function refreshOAuthToken(
  provider: OAuthProvider,
  refreshToken: string,
  clientId: string,
  clientSecret: string,
): Promise<OAuthTokenResult> {
  if (!refreshToken.trim()) throw new Error('oauth_refresh_token_missing');
  const payload = await oauthRequest(tokenEndpoint(provider), {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: 'refresh_token' }),
  });
  return tokenResult(payload);
}

export async function revokeOAuthToken(
  provider: OAuthProvider,
  accessToken: string,
  clientId: string,
  clientSecret: string,
): Promise<void> {
  if (!accessToken.trim()) throw new Error('oauth_access_token_missing');
  const url = provider === 'google' || provider === 'blogger' ? 'https://oauth2.googleapis.com/revoke'
    : provider === 'facebook' || provider === 'instagram' ? 'https://graph.facebook.com/v20.0/me/permissions'
      : provider === 'github' ? `https://api.github.com/applications/${encodeURIComponent(clientId)}/token`
        : null;
  if (!url) throw new Error('oauth_revoke_unsupported');
  const init: RequestInit = provider === 'github'
    ? { method: 'DELETE', headers: { accept: 'application/json', authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`, 'content-type': 'application/json' }, body: JSON.stringify({ access_token: accessToken }) }
    : { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ access_token: accessToken }) };
  await oauthRequest(url, init);
}

export async function fetchOAuthProfile(provider: OAuthProvider, code: string, clientId: string, clientSecret: string, redirectUri: string): Promise<OAuthProfile> {
  const token = await exchangeOAuthCode(provider, code, clientId, clientSecret, redirectUri);
  const accessToken = token.accessToken;
  const headers = { accept: 'application/json', authorization: `Bearer ${accessToken}`, 'user-agent': 'AugmentHumankindOAuth/1.0' };
  if (provider === 'github') {
    const profile = jsonPayload(await oauthRequest('https://api.github.com/user', { headers }));
    let email = typeof profile.email === 'string' ? profile.email : null;
    if (!email) {
      const emails = await oauthRequest('https://api.github.com/user/emails', { headers });
      const entries = Array.isArray(emails) ? emails : [];
      const primary = entries.find((entry) => { const value = jsonPayload(entry); return value.primary === true && value.verified === true && typeof value.email === 'string'; });
      email = primary ? String(jsonPayload(primary).email) : null;
    }
    const subject = profile.id == null ? '' : String(profile.id);
    if (!subject || typeof profile.login !== 'string') throw new Error('oauth_profile_invalid');
    return { providerSubject: subject, email, displayName: typeof profile.name === 'string' && profile.name ? profile.name : profile.login, avatarUrl: typeof profile.avatar_url === 'string' ? profile.avatar_url : null, login: profile.login, accessToken: token.accessToken, refreshToken: token.refreshToken, expiresAt: token.expiresAt };
  }
  const profileUrl = provider === 'google' || provider === 'blogger' ? 'https://openidconnect.googleapis.com/v1/userinfo'
    : provider === 'microsoft' ? 'https://graph.microsoft.com/oidc/userinfo'
      : provider === 'wordpress_com' ? 'https://public-api.wordpress.com/rest/v1.1/me'
        : provider === 'linkedin' ? 'https://api.linkedin.com/v2/userinfo'
          : 'https://graph.facebook.com/v20.0/me?fields=id,name,email,username,picture.type(large)';
  const profile = jsonPayload(await oauthRequest(profileUrl, { headers }));
  const subject = profile.sub == null ? profile.id == null ? '' : String(profile.id) : String(profile.sub);
  const email = typeof profile.email === 'string' ? profile.email : null;
  if (!subject || (!['facebook', 'instagram'].includes(provider) && !email)) throw new Error('oauth_profile_invalid');
  const picture = jsonPayload(profile.picture); const pictureData = jsonPayload(picture.data);
  return { providerSubject: subject, email, displayName: typeof profile.name === 'string' && profile.name ? profile.name : email || `${provider} user`, avatarUrl: typeof profile.picture === 'string' ? profile.picture : typeof pictureData.url === 'string' ? pictureData.url : null, accessToken: token.accessToken, refreshToken: token.refreshToken, expiresAt: token.expiresAt };
}

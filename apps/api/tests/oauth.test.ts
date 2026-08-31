import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildOAuthAuthorizationUrl, createOAuthState, decodeOAuthState, exchangeOAuthCode, fetchOAuthProfile, OAuthStateReplayGuard, oauthTokenState, OAUTH_STATE_TTL_MS, refreshOAuthToken, revokeOAuthToken, verifyOAuthState } from '../src/oauth.js';
import { legacyRedirectTarget } from '../src/redirects.js';

describe('OAuth contract', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('creates provider-bound state that rejects tampering and mismatched callbacks', () => {
    const issuedAt = 1_700_000_000_000;
    const state = createOAuthState('github', '/login', 'test-secret', issuedAt);
    expect(verifyOAuthState(state, 'github', '/login', 'test-secret', issuedAt)).toBe(true);
    expect(verifyOAuthState(state, 'google', '/login', 'test-secret', issuedAt)).toBe(false);
    expect(verifyOAuthState(state, 'github', '/other', 'test-secret', issuedAt)).toBe(false);
    expect(decodeOAuthState(state, 'github', 'test-secret', issuedAt)).toBe('/login');
    expect(decodeOAuthState(state, 'google', 'test-secret', issuedAt)).toBeNull();
  });

  it('expires state and preserves redirect paths containing dots', () => {
    const issuedAt = 1_700_000_000_000;
    const state = createOAuthState('google', '/admin/posts.v2?tab=drafts', 'test-secret', issuedAt);
    expect(decodeOAuthState(state, 'google', 'test-secret', issuedAt + OAUTH_STATE_TTL_MS)).toBe('/admin/posts.v2?tab=drafts');
    expect(decodeOAuthState(state, 'google', 'test-secret', issuedAt + OAUTH_STATE_TTL_MS + 1)).toBeNull();
  });

  it('consumes valid state only once and prunes expired entries', () => {
    const guard = new OAuthStateReplayGuard();
    expect(guard.consume('state-1', 1_700_000_000_000)).toBe(true);
    expect(guard.consume('state-1', 1_700_000_000_001)).toBe(false);
    expect(guard.consume('state-1', 1_700_000_000_000 + OAUTH_STATE_TTL_MS + 1)).toBe(true);
  });

  it('classifies token expiry for refresh diagnostics without exposing token values', () => {
    const now = 1_700_000_000_000;
    expect(oauthTokenState(null, now)).toBe('missing');
    expect(oauthTokenState('invalid-date', now)).toBe('missing');
    expect(oauthTokenState(new Date(now - 1), now)).toBe('expired');
    expect(oauthTokenState(new Date(now + 60_000), now)).toBe('expiring');
    expect(oauthTokenState(new Date(now + 10 * 60_000), now)).toBe('valid');
  });

  it('builds an authorization URL without transmitting anything', () => {
    const url = new URL(buildOAuthAuthorizationUrl('google', 'client-id', 'http://localhost/callback', 'state'));
    expect(url.origin).toBe('https://accounts.google.com');
    expect(url.searchParams.get('client_id')).toBe('client-id');
    expect(url.searchParams.get('state')).toBe('state');
  });

  it('supports platform OAuth authorization and token endpoints through the shared contract', async () => {
    const wordpressUrl = new URL(buildOAuthAuthorizationUrl('wordpress_com', 'client-id', 'http://localhost/callback', 'state'));
    expect(wordpressUrl.origin).toBe('https://public-api.wordpress.com');
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ access_token: 'linkedin-access', expires_in: 900 }) });
    vi.stubGlobal('fetch', fetchMock);
    await exchangeOAuthCode('linkedin', 'code', 'client', 'secret', 'http://localhost/callback');
    expect(fetchMock.mock.calls[0][0]).toBe('https://www.linkedin.com/oauth/v2/accessToken');
  });

  it('normalizes mocked platform profiles with token material for encrypted persistence', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'access-token' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ sub: 'linkedin-sub', email: 'person@example.test', name: 'Person' }) });
    vi.stubGlobal('fetch', fetchMock);
    const profile = await fetchOAuthProfile('linkedin', 'code', 'client', 'secret', 'http://localhost/auth/linkedin/callback');
    expect(profile).toMatchObject({
      providerSubject: 'linkedin-sub', email: 'person@example.test', displayName: 'Person',
    });
    expect(profile.accessToken).toBe('access-token');
  });

  it('binds OAuth state to a short-lived signed browser value', () => {
    const state = createOAuthState('google', '/login', 'test-secret', 1_700_000_000_000);
    expect(state.split('.')).toHaveLength(2);
    expect(verifyOAuthState(state, 'google', '/login', 'test-secret', 1_700_000_000_000)).toBe(true);
  });

  it('normalizes a mocked GitHub token/profile/email exchange without contacting GitHub', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'access-token' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 42, login: 'octocat', name: 'Octo Cat', avatar_url: 'https://avatars.example.test/42', email: null }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ([{ email: 'octo@example.test', primary: true, verified: true }]) });
    vi.stubGlobal('fetch', fetchMock);
    await expect(fetchOAuthProfile('github', 'code', 'client', 'secret', 'http://localhost/auth/github/callback')).resolves.toEqual({
      providerSubject: '42', email: 'octo@example.test', displayName: 'Octo Cat', avatarUrl: 'https://avatars.example.test/42', login: 'octocat', accessToken: 'access-token', refreshToken: null, expiresAt: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('refreshes tokens and returns only normalized expiry metadata', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 3600 }) });
    vi.stubGlobal('fetch', fetchMock);
    const result = await refreshOAuthToken('google', 'old-refresh', 'client', 'secret');
    expect(result.accessToken).toBe('new-access');
    expect(result.refreshToken).toBe('new-refresh');
    expect(result.expiresAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(String(fetchMock.mock.calls[0][1]?.body)).toContain('grant_type=refresh_token');
    expect(String(fetchMock.mock.calls[0][1]?.body)).not.toContain('new-access');
  });

  it('revokes supported tokens and fails truthfully for unsupported providers', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true }) });
    vi.stubGlobal('fetch', fetchMock);
    await expect(revokeOAuthToken('google', 'access-token', 'client', 'secret')).resolves.toBeUndefined();
    expect(String(fetchMock.mock.calls[0][1]?.body)).toContain('access_token=access-token');
    await expect(revokeOAuthToken('microsoft', 'access-token', 'client', 'secret')).rejects.toThrow('oauth_revoke_unsupported');
  });
});

describe('legacy redirects', () => {
  it('preserves immersive exhibit URLs with a permanent collection redirect', () => {
    expect(legacyRedirectTarget('/immersive/exhibits/my-exhibit')).toBe('/immersive/collections/my-exhibit');
    expect(legacyRedirectTarget('/immersive/exhibits/not%20safe')).toBeNull();
  });
});

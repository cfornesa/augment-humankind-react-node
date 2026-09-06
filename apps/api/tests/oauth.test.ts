import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import type { AuthRepository, AuthUser } from '../src/auth.js';
import type { PublicReadRepository } from '../src/database.js';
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

describe('OAuth integration routes', () => {
  afterEach(() => vi.unstubAllGlobals());

  function mockOAuthApp(options: {
    oauthClientIds?: Record<string, string>;
    oauthClientSecrets?: Record<string, string>;
    adminEmails?: string[];
    adminGithubUsernames?: string[];
    production?: boolean;
  } = {}) {
    const sessions = new Map<string, { userId: string; expiresAt: Date }>();
    type MockOAuthUser = AuthUser & { email?: string | null };
    const users: MockOAuthUser[] = [];
    const authRepository: AuthRepository = {
      async findUserBySessionHash(hash: string) {
        const session = sessions.get(hash);
        if (!session || session.expiresAt.getTime() < Date.now()) return null;
        return users.find((u) => u.id === session.userId) || null;
      },
      async createSession(userId: string, sessionHash: string, expiresAt: Date) {
        sessions.set(sessionHash, { userId, expiresAt });
      },
      async deleteSession(sessionHash: string) {
        sessions.delete(sessionHash);
      },
      async findUserById(id: string) {
        return users.find((u) => u.id === id) || null;
      },
    };
    const publicRepository = {
      async findOrCreateOAuthUser(input: { provider: string; providerSubject: string; email: string | null; name: string; image: string | null; role: 'member' | 'admin' }) {
        const existing = users.find((u) => u.email === input.email);
        if (existing) return existing;
        const created: MockOAuthUser = {
          id: `user-${users.length + 1}`,
          username: input.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          role: input.role,
          name: input.name,
          email: input.email,
        };
        users.push(created);
        return created;
      },
    } as unknown as PublicReadRepository;

    const app = createApp({
      port: 3001,
      jsonBodyLimit: '1mb',
      database: 'configured',
      sessionSecret: '01234567890123456789012345678901',
      cronSecret: '01234567890123456789012345678902',
      production: options.production ?? false,
      adminEmails: options.adminEmails ?? ['admin@example.test'],
      adminGithubUsernames: options.adminGithubUsernames,
      oauthClientIds: options.oauthClientIds ?? { github: 'gh-client-id', google: 'google-client-id' },
      oauthClientSecrets: options.oauthClientSecrets ?? { github: 'gh-client-secret', google: 'google-client-secret' },
    }, undefined, publicRepository, authRepository);

    return { app, sessions, users };
  }

  it('GET /api/auth/providers truthfully returns configured providers and omits unconfigured ones', async () => {
    const { app } = mockOAuthApp();
    const response = await request(app).get('/api/auth/providers');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      providers: ['github', 'google'],
      emailAuth: true,
    });

    const empty = mockOAuthApp({
      oauthClientIds: {},
      oauthClientSecrets: {},
      production: true,
    });
    const emptyResponse = await request(empty.app).get('/api/auth/providers');
    expect(emptyResponse.status).toBe(200);
    expect(emptyResponse.body).toEqual({
      providers: [],
      emailAuth: false,
    });
  });

  it('starts OAuth redirect with published HTTPS callback URL behind a proxy', async () => {
    const { app } = mockOAuthApp();
    const response = await request(app)
      .get('/user/auth/github/start')
      .set('x-forwarded-proto', 'https')
      .set('x-forwarded-host', 'augment-humankind.replit.app');

    expect(response.status).toBe(302);
    const redirectUrl = new URL(response.headers.location);
    expect(redirectUrl.origin).toBe('https://github.com');
    expect(redirectUrl.searchParams.get('client_id')).toBe('gh-client-id');
    expect(redirectUrl.searchParams.get('redirect_uri')).toBe('https://augment-humankind.replit.app/auth/github/callback');
    expect(response.headers['set-cookie']).toBeDefined();
    expect(response.headers['set-cookie'][0]).toContain('oauth_state=');
    expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
  });

  it('fails closed when starting an unconfigured or unknown provider', async () => {
    const { app } = mockOAuthApp();
    const unconfigured = await request(app).get('/user/auth/wordpress_com/start');
    expect(unconfigured.status).toBe(503);
    expect(unconfigured.body).toEqual({ error: 'oauth_not_configured' });

    const unknown = await request(app).get('/user/auth/not_a_provider/start');
    expect(unknown.status).toBe(404);
    expect(unknown.body).toEqual({ error: 'oauth_provider_not_found' });
  });

  it('completes member OAuth callback, establishes session, and redirects to member route', async () => {
    const { app, sessions } = mockOAuthApp();
    const agent = request.agent(app);

    const start = await agent.get('/user/auth/github/start');
    const startUrl = new URL(start.headers.location);
    const state = startUrl.searchParams.get('state') || '';

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'gh-access' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 1234, login: 'octomember', name: 'Octo Member', email: 'octo@example.test' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ([{ email: 'octo@example.test', primary: true, verified: true }]) }));

    const callback = await agent.get(`/auth/github/callback?code=mock-gh-code&state=${encodeURIComponent(state)}`);
    expect(callback.status).toBe(302);
    expect(callback.headers.location).toBe('/user/settings');
    expect(sessions.size).toBe(1);

    const sessionRes = await agent.get('/api/auth/session');
    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body).toMatchObject({
      authenticated: true,
      user: expect.objectContaining({ username: 'octo-member', role: 'member' }),
    });
  });

  it('restricts admin OAuth to configured admin emails and rejects unauthorized callers', async () => {
    const { app, sessions } = mockOAuthApp({ adminEmails: ['admin@example.test'] });

    // Authorized admin
    const adminAgent = request.agent(app);
    const adminStart = await adminAgent.get('/admin/auth/google/start');
    const adminState = new URL(adminStart.headers.location).searchParams.get('state') || '';

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'g-access' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ sub: 'admin-sub', email: 'admin@example.test', name: 'Admin Person' }) }));

    const adminCallback = await adminAgent.get(`/auth/google/callback?code=mock-google-code&state=${encodeURIComponent(adminState)}`);
    expect(adminCallback.status).toBe(302);
    expect(adminCallback.headers.location).toBe('/admin');
    expect(sessions.size).toBe(1);

    // Unauthorized email attempting admin OAuth
    const strangerAgent = request.agent(app);
    const strangerStart = await strangerAgent.get('/admin/auth/google/start');
    const strangerState = new URL(strangerStart.headers.location).searchParams.get('state') || '';

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'g-access-2' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ sub: 'stranger-sub', email: 'stranger@example.test', name: 'Stranger' }) }));

    const strangerCallback = await strangerAgent.get(`/auth/google/callback?code=mock-code&state=${encodeURIComponent(strangerState)}`);
    expect(strangerCallback.status).toBe(302);
    expect(strangerCallback.headers.location).toBe('/admin/login?error=denied');
    expect(sessions.size).toBe(1); // unchanged
  });

  it('authorizes admin OAuth via ADMIN_GITHUB_USERNAMES without requiring a matching email', async () => {
    const { app, sessions, users } = mockOAuthApp({
      adminEmails: ['admin@example.test'],
      adminGithubUsernames: ['cfornesa'],
    });

    const agent = request.agent(app);
    const start = await agent.get('/admin/auth/github/start');
    const state = new URL(start.headers.location).searchParams.get('state') || '';

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'gh-admin-token' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 9999, login: 'cfornesa', name: 'Chris Fornesa', email: null }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ([{ email: 'personal@unlisted.test', primary: true, verified: true }]) }));

    const callback = await agent.get(`/auth/github/callback?code=mock-gh-code&state=${encodeURIComponent(state)}`);
    expect(callback.status).toBe(302);
    expect(callback.headers.location).toBe('/admin');
    expect(sessions.size).toBe(1);
    expect(users[0]?.role).toBe('admin');

    // Unauthorized GitHub username
    const strangerAgent = request.agent(app);
    const strangerStart = await strangerAgent.get('/admin/auth/github/start');
    const strangerState = new URL(strangerStart.headers.location).searchParams.get('state') || '';

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'gh-stranger-token' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 10000, login: 'otheruser', name: 'Other User', email: null }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ([{ email: 'other@unlisted.test', primary: true, verified: true }]) }));

    const strangerCallback = await strangerAgent.get(`/auth/github/callback?code=mock-gh-code-2&state=${encodeURIComponent(strangerState)}`);
    expect(strangerCallback.status).toBe(302);
    expect(strangerCallback.headers.location).toBe('/admin/login?error=denied');
    expect(sessions.size).toBe(1); // unchanged
  });

  it('rejects replayed and tampered OAuth state', async () => {
    const { app } = mockOAuthApp();
    const agent = request.agent(app);

    const start = await agent.get('/user/auth/github/start');
    const state = new URL(start.headers.location).searchParams.get('state') || '';

    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'gh-access' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ id: 5678, login: 'replayuser', name: 'Replay User', email: 'replay@example.test' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ([{ email: 'replay@example.test', primary: true, verified: true }]) }));

    const first = await agent.get(`/auth/github/callback?code=mock-code&state=${encodeURIComponent(state)}`);
    expect(first.status).toBe(302);
    expect(first.headers.location).toBe('/user/settings');

    // Replay same state
    const replay = await agent.get(`/auth/github/callback?code=mock-code&state=${encodeURIComponent(state)}`);
    expect(replay.status).toBe(302);
    expect(replay.headers.location).toBe('/login?error=state');

    // Tampered state
    const tampered = await agent.get(`/auth/github/callback?code=mock-code&state=tampered-state-value`);
    expect(tampered.status).toBe(302);
    expect(tampered.headers.location).toBe('/login?error=state');
  });
});

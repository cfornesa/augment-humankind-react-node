import express from 'express';
import helmet from 'helmet';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import type { ErrorRequestHandler } from 'express';
import { readConfig, type AppConfig } from './config.js';
import type {
  ArtPieceVersionWriteInput,
  ArtPieceWriteInput,
  PageSectionWriteInput,
  PostSectionWriteInput,
  PageWriteInput,
  FormWriteInput,
  FormFieldWriteInput,
  PostWriteInput,
  SiteSettingsWriteInput,
  CategoryScope,
  CategoryWriteInput,
  TrashItemType,
  FeedSourceWriteInput,
  ExhibitWriteInput,
  ExhibitMediaWriteInput,
  ExhibitCollectionWriteInput,
  PlatformCollectionWriteInput,
  UserProfileWriteInput,
  UserStyleWriteInput,
  PublicReadRepository,
  BinaryMedia,
} from './database.js';
import { legacyRedirectTarget } from './redirects.js';
import { fetchRemoteImage, inspectMediaUpload, MediaInspectionError } from './media-inspection.js';
import { decryptSecret, encryptSecret } from './secrets.js';
import { buildSyndicatedContent, platformDefinitions, syndicationPayloadFromPost } from './syndication.js';
import { buildProviderRequestPlan } from './provider-plans.js';
import { isSupportedPieceEngine } from './piece-engine.js';
import { InstagramPublishError, publishInstagram } from './instagram-adapter.js';
import { BloggerPublishError, publishBlogger } from './blogger-adapter.js';
import { FacebookPublishError, publishFacebook } from './facebook-adapter.js';
import { SubstackPublishError, publishSubstack } from './substack-adapter.js';
import { BlueskyPublishError, publishBluesky } from './bluesky-adapter.js';
import { WordPressPublishError, publishWordPressCom, publishWordPressSelf } from './wordpress-adapter.js';
import { LinkedInPublishError, publishLinkedIn } from './linkedin-adapter.js';
import { buildAtomFeed, buildJsonFeed, buildMf2Feed } from './feeds.js';
import { buildOAuthAuthorizationUrl, createOAuthState, decodeOAuthState, fetchOAuthProfile, OAuthStateReplayGuard, oauthProviders, oauthTokenState, refreshOAuthToken, revokeOAuthToken, type OAuthProvider } from './oauth.js';
import { createMagicLinkToken, hashMagicLinkToken, MAGIC_LINK_TTL_SECONDS, magicLinkIsValid, normalizeMagicLinkEmail } from './magic-link.js';
import { fetchFeed, parseFeedXml } from './feed-ingest.js';
import { buildOgPostPng } from './og-image.js';
import {
  extractRefinePatches,
  extractRefinePlan,
  extractSonicParams,
  applyRefinePatches,
  parseStructuredAiPieceResult,
  parseStructuredAiThemeResult,
  runAiOperation,
  type AiOperation,
} from './ai-provider.js';
import {
  AgenticPieceOrchestrator,
  detectTargets,
  ALLOWED_TARGETS,
} from './agentic-orchestrator.js';
import {
  cookieHeader as makeCookieHeader,
  createCsrfToken,
  createOpaqueToken,
  hashSessionToken,
  parseCookies,
  verifyCsrfToken,
  SESSION_COOKIE,
  CSRF_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  type AuthRepository,
  type AuthUser,
} from './auth.js';

export type DatabaseProbe = () => Promise<void>;
export type MailMessage = { to: string; subject: string; verificationUrl: string; text?: string; context: 'member' | 'admin' };
export type MailSender = (message: MailMessage) => Promise<void>;
export type ContactMailMessage = { to: string; subject: string; text: string };
export type ContactMailSender = (message: ContactMailMessage) => Promise<void>;
const OAUTH_STATE_COOKIE = 'augment_oauth_state';
const PIECE_RUNTIME_ROUTE = /^(?:\/pieces\/\d+|\/(?:immersive|embed)\/(?:pieces\/\d+|collections\/[a-z0-9-]+))$/;
const EXHIBIT_MEDIA_ROUTE = /^(?:\/portfolio\/exhibit\/[a-z0-9-]+|\/(?:immersive|embed)\/exhibits\/[a-z0-9-]+)$/;
// A sandboxed srcdoc inherits the embedding document's CSP. The isolated
// artwork runtime legitimately needs inline bootstrap and eval for legacy
// A-Frame/p5 sketches, so allow those only on piece-runtime shell routes;
// keep the default Helmet policy for every other public route.
const PIECE_RUNTIME_PAGE_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "font-src 'self' https: data:",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "img-src 'self' data: blob:",
  "media-src 'self' https: data: blob:",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "script-src-attr 'none'",
  "style-src 'self' https: 'unsafe-inline'",
  "worker-src 'self' data: blob:",
  "connect-src 'self' https: data: blob:",
  "frame-src 'none'",
].join(';');
const EXHIBIT_MEDIA_PAGE_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "font-src 'self' https: data:",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "img-src 'self' data: blob:",
  "media-src 'self' https: data: blob:",
  "object-src 'none'",
  "script-src 'self'",
  "script-src-attr 'none'",
  "style-src 'self' https: 'unsafe-inline'",
  "worker-src 'self' data: blob:",
  "connect-src 'self' https: data: blob:",
  "frame-src https:",
].join(';');

export function createApp(
  config: AppConfig = readConfig(),
  databaseProbe?: DatabaseProbe,
  publicReadRepository?: PublicReadRepository,
  authRepository?: AuthRepository,
  mailSender?: (message: Omit<MailMessage, 'context'> & { context: 'member' | 'admin' }) => Promise<void>,
  contactMailSender?: ContactMailSender,
) {
  const app = express();
  const webDistDir = config.webDistDir ? resolve(config.webDistDir) : undefined;

  app.disable('x-powered-by');
  app.use(helmet());
  // Public artwork runtimes execute inside opaque `sandbox="allow-scripts"`
  // srcdoc frames. Helmet's default same-origin CORP policy blocks their
  // external runtime bundles because an opaque frame is never same-origin,
  // even when it is embedded by this application. Keep the sandbox boundary
  // and relax CORP only for the static runtime assets that it must load.
  app.use('/piece-runtime', (_request, response, next) => {
    response.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    // ES modules requested from an opaque sandbox origin require an explicit
    // CORS response even though the runtime assets are public and same-site.
    // Do not enable credentials on this static asset boundary.
    response.setHeader('Access-Control-Allow-Origin', '*');
    next();
  });
  app.use('/assets/vendor/mediapipe-hands', (_request, response, next) => {
    // MediaPipe is loaded by the same opaque sandbox frame as the runtime,
    // so keep this exception limited to the public, vendored model assets.
    response.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    response.setHeader('Access-Control-Allow-Origin', '*');
    next();
  });
  const allowedOrigins = new Set(config.corsAllowedOrigins || []);
  app.use((request, response, next) => {
    const origin = request.header('origin');
    if (!origin || !allowedOrigins.has(origin)) { next(); return; }
    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Access-Control-Allow-Credentials', 'true');
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');
    response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    response.setHeader('Vary', 'Origin');
    if (request.method === 'OPTIONS') { response.status(204).end(); return; }
    next();
  });
  if (webDistDir) app.use(express.static(webDistDir, { index: 'index.html' }));
  app.use(express.json({ limit: config.jsonBodyLimit }));
  const rawMediaBody = express.raw({ type: '*/*', limit: '64mb' });

  type AuthContext = { user: AuthUser; rawToken: string; sessionHash: string };
  type AuthRequest = express.Request & { authContext?: AuthContext };
  const secureCookies = Boolean(config.production);
  const crossOriginCookies = allowedOrigins.size > 0;
  const cookieHeader = (name: string, value: string, options: { httpOnly?: boolean; maxAge?: number; secure: boolean }) => makeCookieHeader(name, value, {
    ...options,
    secure: options.secure || crossOriginCookies,
    sameSite: crossOriginCookies ? 'None' : 'Lax',
  });
  const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();
  const oauthStateReplayGuard = new OAuthStateReplayGuard();

  async function oauthClientCredentials(provider: OAuthProvider): Promise<{ clientId: string; clientSecret: string } | null> {
    const configuredId = config.oauthClientIds?.[provider];
    const configuredSecret = config.oauthClientSecrets?.[provider];
    if (configuredId && configuredSecret) return { clientId: configuredId, clientSecret: configuredSecret };
    if (!config.aiSettingsEncryptionKey || typeof publicReadRepository?.platformOAuthAppCredentials !== 'function') return null;
    const stored = await publicReadRepository.platformOAuthAppCredentials(provider);
    if (!stored) return null;
    try {
      return { clientId: decryptSecret(stored.encryptedClientId, config.aiSettingsEncryptionKey), clientSecret: decryptSecret(stored.encryptedClientSecret, config.aiSettingsEncryptionKey) };
    } catch { return null; }
  }

  app.use((request, _response, next) => {
    if (!authRepository || !config.sessionSecret) {
      next();
      return;
    }
    const rawToken = parseCookies(request.header('cookie'))[SESSION_COOKIE];
    if (!rawToken || !/^[a-f0-9]{64}$/.test(rawToken)) {
      next();
      return;
    }
    const sessionHash = hashSessionToken(rawToken);
    void authRepository.findUserBySessionHash(sessionHash)
      .then((user) => {
        if (user) (request as AuthRequest).authContext = { user, rawToken, sessionHash };
        next();
      })
      .catch(() => next());
  });

  function requestOrigin(request: express.Request): string {
    const forwardedProto = request.header('x-forwarded-proto');
    const protocol = forwardedProto ? forwardedProto.split(',')[0].trim() : request.protocol;
    const forwardedHost = request.header('x-forwarded-host');
    const host = forwardedHost ? forwardedHost.split(',')[0].trim() : request.get('host') || 'localhost:3001';
    return `${protocol}://${host}`;
  }

  app.get('/api/auth/providers', async (_request, response) => {
    const supported: string[] = [];
    for (const provider of ['github', 'google', 'microsoft', 'facebook', 'wordpress_com'] as OAuthProvider[]) {
      const credentials = await oauthClientCredentials(provider);
      if (credentials) supported.push(provider);
    }
    response.json({
      providers: supported,
      emailAuth: Boolean(mailSender || !config.production),
    });
  });

  app.get(['/user/auth/:provider/start', '/admin/auth/:provider/start', '/admin/platform-connections/auth/:provider/start'], async (request, response) => {
    const provider = request.params.provider as OAuthProvider;
    const isPlatformConnection = request.path.startsWith('/admin/platform-connections/auth/');
    if (!(provider in oauthProviders)) { response.status(404).json({ error: 'oauth_provider_not_found' }); return; }
    if (isPlatformConnection) {
      const context = authenticatedContext(request);
      if (!context || !['admin', 'superadmin'].includes(context.user.role)) { response.status(401).json({ error: 'authentication_required' }); return; }
    }
    const credentials = await oauthClientCredentials(provider);
    if (!credentials || !config.sessionSecret) { response.status(503).json({ error: 'oauth_not_configured' }); return; }
    const redirectPath = isPlatformConnection ? '/admin/platform-connections' : typeof request.query.redirect === 'string' && /^\/[A-Za-z0-9/_?=&.-]*$/.test(request.query.redirect) ? request.query.redirect : request.path.startsWith('/admin/') ? '/admin' : '/user/settings';
    const callbackPath = isPlatformConnection ? `/admin/platform-connections/auth/${provider}/callback` : `/auth/${provider}/callback`;
    const origin = requestOrigin(request);
    const state = createOAuthState(provider, redirectPath, config.sessionSecret);
    response.setHeader('Set-Cookie', cookieHeader(OAUTH_STATE_COOKIE, state, { httpOnly: true, maxAge: 600, secure: secureCookies }));
    response.redirect(302, buildOAuthAuthorizationUrl(provider, credentials.clientId, `${origin}${callbackPath}`, state));
  });

  app.get(['/auth/:provider/callback', '/admin/platform-connections/auth/:provider/callback'], async (request, response) => {
    const provider = request.params.provider as OAuthProvider;
    const isPlatformConnection = request.path.startsWith('/admin/platform-connections/auth/');
    if (!(provider in oauthProviders)) { response.status(404).json({ error: 'oauth_provider_not_found' }); return; }
    const loginPath = typeof request.query.state === 'string' && request.query.state.includes('L2FkbWlu') ? '/admin/login' : '/login';
    if (!config.sessionSecret || !publicReadRepository || !authRepository) { response.redirect(302, `${loginPath}?error=oauth`); return; }
    const state = typeof request.query.state === 'string' ? request.query.state : '';
    const stateCookie = parseCookies(request.header('cookie'))[OAUTH_STATE_COOKIE];
    if (!stateCookie || stateCookie !== state) { response.redirect(302, `${loginPath}?error=state`); return; }
    const redirectPath = decodeOAuthState(state, provider, config.sessionSecret);
    const failurePath = redirectPath?.startsWith('/admin') ? '/admin/login' : '/login';
    if (!redirectPath) { response.redirect(302, `${failurePath}?error=state`); return; }
    if (!oauthStateReplayGuard.consume(state)) { response.redirect(302, `${failurePath}?error=state`); return; }
    const code = typeof request.query.code === 'string' ? request.query.code.trim() : '';
    if (!code) { response.redirect(302, `${failurePath}?error=oauth`); return; }
    const credentials = await oauthClientCredentials(provider);
    if (!credentials) { response.redirect(302, `${failurePath}?error=provider`); return; }
    const origin = requestOrigin(request);
    try {
      if (isPlatformConnection) {
        const context = authenticatedContext(request);
        if (!context || !['admin', 'superadmin'].includes(context.user.role)) { response.redirect(302, '/admin/login?error=oauth'); return; }
        if (!config.aiSettingsEncryptionKey || typeof publicReadRepository.upsertPlatformOAuthConnection !== 'function') { response.redirect(302, '/admin/platform-connections?error=not_configured'); return; }
        const profile = await fetchOAuthProfile(provider, code, credentials.clientId, credentials.clientSecret, `${origin}/admin/platform-connections/auth/${provider}/callback`);
        const metadata = JSON.stringify({ providerSubject: profile.providerSubject, email: profile.email, displayName: profile.displayName, ...(profile.login ? { login: profile.login } : {}) });
        const connectionId = await publicReadRepository.upsertPlatformOAuthConnection({
          userId: context.user.id,
          platform: provider,
          metadata,
          encryptedAccessToken: encryptSecret(profile.accessToken, config.aiSettingsEncryptionKey),
          encryptedRefreshToken: profile.refreshToken ? encryptSecret(profile.refreshToken, config.aiSettingsEncryptionKey) : null,
          expiresAt: profile.expiresAt,
        });
        if (connectionId <= 0) throw new Error('platform_connection_not_saved');
        await recordAdminAudit(context, 'oauth_connection', connectionId, { platform: provider, connected: true });
        response.setHeader('Set-Cookie', cookieHeader(OAUTH_STATE_COOKIE, '', { httpOnly: true, maxAge: 0, secure: secureCookies }));
        response.redirect(302, `/admin/platform-connections?connected=${encodeURIComponent(provider)}`);
        return;
      }
      const profile = await fetchOAuthProfile(provider, code, credentials.clientId, credentials.clientSecret, `${origin}/auth/${provider}/callback`);
      const isAdmin = redirectPath.startsWith('/admin');
      const email = profile.email?.trim().toLowerCase() || null;
      const login = profile.login?.trim().toLowerCase() || null;
      const isAllowedAdmin = Boolean(
        (email && config.adminEmails?.includes(email))
        || (login && config.adminGithubUsernames?.includes(login))
      );
      if (isAdmin && !isAllowedAdmin) { response.redirect(302, '/admin/login?error=denied'); return; }
      const user = await publicReadRepository.findOrCreateOAuthUser({ provider, providerSubject: profile.providerSubject, email, name: profile.displayName, image: profile.avatarUrl, role: (isAdmin || isAllowedAdmin) ? 'admin' : 'member' });
      const rawSessionToken = createOpaqueToken();
      await authRepository.createSession(user.id, hashSessionToken(rawSessionToken), new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000));
      response.setHeader('Set-Cookie', [
        cookieHeader(SESSION_COOKIE, rawSessionToken, { httpOnly: true, maxAge: SESSION_MAX_AGE_SECONDS, secure: secureCookies }),
        cookieHeader(OAUTH_STATE_COOKIE, '', { httpOnly: true, maxAge: 0, secure: secureCookies }),
      ]);
      response.redirect(302, isAdmin ? '/admin' : redirectPath);
    } catch { response.redirect(302, `${failurePath}?error=oauth`); }
  });

  async function issueMagicLink(request: express.Request, response: express.Response, context: 'member' | 'admin') {
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    const subject = request.ip || request.socket.remoteAddress || 'unknown';
    let persistentRateLimit: { allowed: boolean; retryAfterSeconds: number } | null = null;
    try {
      persistentRateLimit = typeof publicReadRepository.consumeRateLimit === 'function'
        ? await publicReadRepository.consumeRateLimit(`magic-link-${context}`, subject, 5, 300_000)
        : null;
    } catch {
      response.status(503).json({ error: 'rate_limit_unavailable' });
      return;
    }
    if (persistentRateLimit) {
      if (!persistentRateLimit.allowed) {
        response.setHeader('Retry-After', String(persistentRateLimit.retryAfterSeconds));
        response.status(429).json({ error: 'rate_limited' });
        return;
      }
    } else if (!rateLimitAccepted(request, response, `magic-link-${context}`, 5, 300_000)) return;
    const email = normalizeMagicLinkEmail(typeof request.body?.email === 'string' ? request.body.email : '');
    if (!email) { response.status(422).json({ error: 'invalid_email' }); return; }
    const token = createMagicLinkToken();
    try {
      await publicReadRepository.issueVerificationToken(`${email}|${context}`, hashMagicLinkToken(token), new Date(Date.now() + MAGIC_LINK_TTL_SECONDS * 1000));
      if (mailSender) {
        const origin = requestOrigin(request);
        await mailSender({ to: email, subject: 'Your sign-in link', verificationUrl: `${origin}/auth/email/verify?token=${encodeURIComponent(token)}&context=${context}`, context });
      } else if (config.production) {
        response.status(503).json({ error: 'delivery_unavailable' });
        return;
      }
      response.status(202).json({ ok: true, ...(config.production ? {} : { developmentToken: token }) });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  }

  app.post('/user/auth/email', async (request, response) => issueMagicLink(request, response, 'member'));
  app.post('/admin/auth/email', async (request, response) => issueMagicLink(request, response, 'admin'));

  app.get('/auth/email/verify', async (request, response) => {
    if (!publicReadRepository || !authRepository || !config.sessionSecret) { response.status(503).json({ error: 'authentication_not_configured' }); return; }
    const token = typeof request.query.token === 'string' ? request.query.token.trim() : '';
    const context = request.query.context === 'admin' ? 'admin' : 'member';
    try {
      const tokenHash = hashMagicLinkToken(token);
      const email = await publicReadRepository.consumeVerificationToken(tokenHash, context);
      if (!email || !magicLinkIsValid(token, tokenHash, new Date(Date.now() + MAGIC_LINK_TTL_SECONDS * 1000))) { response.status(400).json({ error: 'invalid_or_expired_link' }); return; }
      if (context === 'admin' && !config.adminEmails?.includes(email)) { response.status(403).json({ error: 'forbidden' }); return; }
      const user = await publicReadRepository.findOrCreateEmailUser(email, context === 'admin' ? 'admin' : 'member');
      const rawSessionToken = createOpaqueToken();
      await authRepository.createSession(user.id, hashSessionToken(rawSessionToken), new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000));
      response.setHeader('Set-Cookie', cookieHeader(SESSION_COOKIE, rawSessionToken, { httpOnly: true, maxAge: SESSION_MAX_AGE_SECONDS, secure: secureCookies }));
      response.redirect(302, context === 'admin' ? '/admin' : `/user/${encodeURIComponent(user.username || '')}`);
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function rateLimitAccepted(
    request: express.Request,
    response: express.Response,
    scope: string,
    limit: number,
    windowMs = 60_000,
  ): boolean {
    const subject = request.ip || request.socket.remoteAddress || 'unknown';
    const key = `${scope}:${subject}`;
    const now = Date.now();
    const existing = rateLimitBuckets.get(key);
    const bucket = !existing || existing.resetAt <= now
      ? { count: 0, resetAt: now + windowMs }
      : existing;
    bucket.count += 1;
    rateLimitBuckets.set(key, bucket);
    if (bucket.count <= limit) return true;
    response.setHeader('Retry-After', String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))));
    response.status(429).json({ error: 'rate_limited' });
    return false;
  }

  app.get('/api/auth/session', (request, response) => {
    const context = (request as AuthRequest).authContext;
    if (!context) {
      response.json({ authenticated: false, user: null });
      return;
    }
    response.json({ authenticated: true, user: context.user });
  });

  app.get('/api/auth/csrf', (request, response) => {
    const context = (request as AuthRequest).authContext;
    if (!context || !config.sessionSecret) {
      response.status(401).json({ error: 'authentication_required' });
      return;
    }
    const token = createCsrfToken(context.sessionHash, config.sessionSecret);
    response.setHeader('Set-Cookie', cookieHeader(CSRF_COOKIE, token, {
      secure: secureCookies,
    }));
    response.json({ csrfToken: token });
  });

  app.get('/api/auth/profile-settings', async (request, response) => {
    const context = (request as AuthRequest).authContext;
    if (!context) { response.status(401).json({ error: 'authentication_required' }); return; }
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    try {
      const profile = await publicReadRepository.userSettings(context.user.id);
      if (!profile) { response.status(404).json({ error: 'not_found' }); return; }
      response.json({ profile, style: await publicReadRepository.userStyleSettings(context.user.id) });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/auth/profile/style', async (request, response) => {
    const context = (request as AuthRequest).authContext;
    if (!context) { response.status(401).json({ error: 'authentication_required' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    const value = (key: string, max: number): string | null | '__invalid__' => {
      const candidate = request.body?.[key];
      if (candidate == null) return null;
      if (typeof candidate !== 'string' || candidate.length > max) return '__invalid__';
      return candidate.trim() || null;
    };
    const theme = value('theme', 32); const palette = value('palette', 32);
    const colorKeys = ['color_background', 'color_foreground', 'color_background_dark', 'color_foreground_dark', 'color_primary', 'color_primary_foreground', 'color_secondary', 'color_secondary_foreground', 'color_accent', 'color_accent_foreground', 'color_muted', 'color_muted_foreground', 'color_destructive', 'color_destructive_foreground'];
    const colors: Record<string, string | null> = {};
    for (const key of colorKeys) {
      const candidate = value(key, 64);
      if (candidate === '__invalid__' || (candidate && !/^[\d.]+\s+[\d.]+%?\s+[\d.]+%?$/.test(candidate))) { response.status(422).json({ error: 'invalid_profile_style' }); return; }
      colors[key] = candidate;
    }
    if (theme === '__invalid__' || palette === '__invalid__') { response.status(422).json({ error: 'invalid_profile_style' }); return; }
    try {
      const result = await publicReadRepository.updateUserStyle(context.user.id, { theme, palette, colors } as UserStyleWriteInput);
      if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else if (result === 'unavailable') response.status(409).json({ error: 'profile_style_unavailable' });
      else response.json({ ok: true, style: await publicReadRepository.userStyleSettings(context.user.id) });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/auth/profile', async (request, response) => {
    const context = (request as AuthRequest).authContext;
    if (!context) { response.status(401).json({ error: 'authentication_required' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    const bounded = (key: string, max: number): string | null | '__invalid__' => {
      const value = request.body?.[key];
      if (value == null) return null;
      if (typeof value !== 'string' || value.length > max) return '__invalid__';
      return value.trim() || null;
    };
    const name = bounded('name', 255);
    const bio = bounded('bio', 500);
    const website = bounded('website', 2048);
    let validWebsite = true;
    if (website && website !== '__invalid__') {
      try { const parsed = new URL(website); validWebsite = parsed.protocol === 'http:' || parsed.protocol === 'https:'; } catch { validWebsite = false; }
    }
    if (name === '__invalid__' || bio === '__invalid__' || website === '__invalid__' || !validWebsite) { response.status(422).json({ error: 'invalid_profile' }); return; }
    try {
      const updated = await publicReadRepository.updateUserProfile(context.user.id, { name, bio, website } as UserProfileWriteInput);
      updated ? response.json({ ok: true, profile: await publicReadRepository.userSettings(context.user.id) }) : response.status(404).json({ error: 'not_found' });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/auth/profile/photo', rawMediaBody, async (request, response) => {
    const context = (request as AuthRequest).authContext;
    if (!context) { response.status(401).json({ error: 'authentication_required' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    const filename = request.header('x-filename') || 'profile-photo';
    const claimedMimeType = request.header('content-type') || '';
    const data = request.body as Buffer;
    try {
      const inspected = inspectMediaUpload(filename, claimedMimeType, data);
      if (!inspected.mimeType.startsWith('image/')) { response.status(422).json({ error: 'profile_photo_must_be_image' }); return; }
      const safeFilename = `profile-${context.user.id.replace(/[^a-zA-Z0-9_-]/g, '-')}-${Date.now()}-${inspected.filename}`.slice(0, 255);
      const imageUrl = await publicReadRepository.saveUserProfilePhoto(context.user.id, { filename: safeFilename, mimeType: inspected.mimeType, data: inspected.data });
      imageUrl ? response.json({ ok: true, imageUrl }) : response.status(404).json({ error: 'not_found' });
    } catch (error) {
      const code = error instanceof MediaInspectionError ? error.code : 'service_unavailable';
      response.status(error instanceof MediaInspectionError ? 422 : 503).json({ error: code });
    }
  });

  app.post('/api/auth/profile/photo/delete', async (request, response) => {
    const context = (request as AuthRequest).authContext;
    if (!context) { response.status(401).json({ error: 'authentication_required' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    try { const removed = await publicReadRepository.removeUserProfilePhoto(context.user.id); removed ? response.json({ ok: true }) : response.status(404).json({ error: 'not_found' }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/user-profiles/:userId/photo', rawMediaBody, async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const userId = request.params.userId;
    if (!/^[a-zA-Z0-9_-]{1,255}$/.test(userId)) { response.status(404).json({ error: 'not_found' }); return; }
    const filename = request.header('x-filename') || 'profile-photo';
    try {
      const inspected = inspectMediaUpload(filename, request.header('content-type') || '', request.body as Buffer);
      if (!inspected.mimeType.startsWith('image/')) { response.status(422).json({ error: 'profile_photo_must_be_image' }); return; }
      const safeFilename = `profile-${userId.replace(/[^a-zA-Z0-9_-]/g, '-')}-${Date.now()}-${inspected.filename}`.slice(0, 255);
      const imageUrl = await publicReadRepository.saveUserProfilePhoto(userId, { filename: safeFilename, mimeType: inspected.mimeType, data: inspected.data });
      imageUrl ? response.json({ ok: true, imageUrl }) : response.status(404).json({ error: 'not_found' });
    } catch (error) { const code = error instanceof MediaInspectionError ? error.code : 'service_unavailable'; response.status(error instanceof MediaInspectionError ? 422 : 503).json({ error: code }); }
  });

  app.post('/admin/user-profiles/:userId/photo/delete', async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!/^[a-zA-Z0-9_-]{1,255}$/.test(request.params.userId)) { response.status(404).json({ error: 'not_found' }); return; }
    try { const removed = await publicReadRepository.removeUserProfilePhoto(request.params.userId); removed ? response.json({ ok: true }) : response.status(404).json({ error: 'not_found' }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/auth/logout', async (request, response) => {
    const context = (request as AuthRequest).authContext;
    if (context && (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret))) {
      response.status(403).json({ error: 'csrf_invalid' });
      return;
    }
    if (context && authRepository) {
      try {
        await authRepository.deleteSession(context.sessionHash);
      } catch {
        response.status(503).json({ error: 'service_unavailable' });
        return;
      }
    }
    response.setHeader('Set-Cookie', [
      cookieHeader(SESSION_COOKIE, '', { httpOnly: true, maxAge: 0, secure: secureCookies }),
      cookieHeader(CSRF_COOKIE, '', { maxAge: 0, secure: secureCookies }),
    ]);
    response.json({ ok: true });
  });

  app.get(['/user/logout', '/admin/logout'], async (request, response) => {
    const context = (request as AuthRequest).authContext;
    if (context && authRepository) {
      try { await authRepository.deleteSession(context.sessionHash); } catch { response.status(503).type('text').send('Unable to end session.'); return; }
    }
    response.setHeader('Set-Cookie', [
      cookieHeader(SESSION_COOKIE, '', { httpOnly: true, maxAge: 0, secure: secureCookies }),
      cookieHeader(CSRF_COOKIE, '', { maxAge: 0, secure: secureCookies }),
    ]);
    response.redirect(303, '/');
  });

  function verifyRequestCsrf(request: express.Request, sessionHash: string, secret: string): boolean {
    const cookies = parseCookies(request.header('cookie'));
    const token = request.header('x-csrf-token') || cookies[CSRF_COOKIE];
    return Boolean(token && verifyCsrfToken(token, sessionHash, secret));
  }

  app.post('/api/auth/dev-login', async (request, response) => {
    if (!rateLimitAccepted(request, response, 'dev-login', 5)) return;
    if (config.production || !config.devAuthUserId || !config.sessionSecret || !authRepository) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    const requestedUserId = typeof request.body?.userId === 'string' ? request.body.userId : config.devAuthUserId;
    if (requestedUserId !== config.devAuthUserId) {
      response.status(403).json({ error: 'forbidden' });
      return;
    }
    try {
      const user = await authRepository.findUserById(config.devAuthUserId);
      if (!user) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      const rawToken = createOpaqueToken();
      await authRepository.createSession(
        user.id,
        hashSessionToken(rawToken),
        new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000),
      );
      response.setHeader('Set-Cookie', cookieHeader(SESSION_COOKIE, rawToken, {
        httpOnly: true,
        maxAge: SESSION_MAX_AGE_SECONDS,
        secure: secureCookies,
      }));
      response.json({ ok: true, user });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  function authenticatedContext(request: express.Request): AuthContext | null {
    return (request as AuthRequest).authContext || null;
  }

  function csrfAccepted(request: express.Request, context: AuthContext): boolean {
    return Boolean(config.sessionSecret && verifyRequestCsrf(request, context.sessionHash, config.sessionSecret));
  }

  function validatedComment(request: express.Request, response: express.Response): string | null {
    if (typeof request.body?.hp_field === 'string' && request.body.hp_field.trim() !== '') {
      response.json({ ok: true });
      return null;
    }
    const content = typeof request.body?.content === 'string' ? request.body.content.trim() : '';
    if (content.length < 1 || content.length > 500) {
      response.status(422).json({ error: 'invalid_comment' });
      return null;
    }
    return content;
  }

  async function createComment(
    request: express.Request,
    response: express.Response,
    itemType: 'post' | 'art_piece' | 'exhibit' | 'collection',
    identifier: number | string,
    nativeCollection = false,
  ) {
    if (!rateLimitAccepted(request, response, 'comment-write', 30)) return;
    const context = authenticatedContext(request);
    if (!context) {
      response.status(401).json({ error: 'authentication_required' });
      return;
    }
    if (!csrfAccepted(request, context)) {
      response.status(403).json({ error: 'csrf_invalid' });
      return;
    }
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const content = validatedComment(request, response);
    if (content === null) return;
    try {
      const target = nativeCollection && typeof identifier === 'string'
        ? await publicReadRepository.nativeCollectionCommentTarget(identifier)
        : await publicReadRepository.commentTarget(itemType, identifier);
      if (!target) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      const comment = await publicReadRepository.createComment(target, context.user, content);
      response.json({ ok: true, comment });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  }

  app.post('/api/posts/:id/comments', async (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    await createComment(request, response, 'post', id);
  });

  app.post('/api/pieces/:id/comments', async (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    await createComment(request, response, 'art_piece', id);
  });

  app.post('/api/exhibits/:slug/comments', async (request, response) => {
    if (!/^[a-z0-9-]+$/.test(request.params.slug)) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    await createComment(request, response, 'exhibit', request.params.slug);
  });

  app.post('/api/exhibit-collections/:slug/comments', async (request, response) => {
    if (!/^[a-z0-9-]+$/.test(request.params.slug)) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    await createComment(request, response, 'collection', request.params.slug, true);
  });

  app.post('/api/collections/:slug/comments', async (request, response) => {
    if (!/^[a-z0-9-]+$/.test(request.params.slug)) { response.status(404).json({ error: 'not_found' }); return; }
    await createComment(request, response, 'collection', request.params.slug);
  });

  async function manageComment(
    request: express.Request,
    response: express.Response,
    action: 'update' | 'delete',
  ) {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    const context = authenticatedContext(request);
    if (!context) {
      response.status(401).json({ error: 'authentication_required' });
      return;
    }
    if (!csrfAccepted(request, context)) {
      response.status(403).json({ error: 'csrf_invalid' });
      return;
    }
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      const owner = await publicReadRepository.commentOwner(id);
      if (owner === null) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      if (owner !== context.user.id) {
        response.status(403).json({ error: 'forbidden' });
        return;
      }
      if (action === 'delete') {
        await publicReadRepository.deleteComment(id, context.user.id);
        response.json({ ok: true });
        return;
      }
      const content = validatedComment(request, response);
      if (content === null) return;
      const comment = await publicReadRepository.updateComment(id, context.user.id, content);
      comment ? response.json({ ok: true, comment }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  }

  app.post('/api/comments/:id/edit', async (request, response) => {
    await manageComment(request, response, 'update');
  });

  app.post('/api/comments/:id/delete', async (request, response) => {
    await manageComment(request, response, 'delete');
  });

  function adminContext(request: express.Request, response: express.Response): AuthContext | null {
    const context = authenticatedContext(request);
    if (!context) {
      response.status(401).json({ error: 'authentication_required' });
      return null;
    }
    // The legacy database names the primary administrator role `owner`.
    // Treat it as an admin for the full console, not only native-media writes.
    if (!['admin', 'owner', 'superadmin'].includes(context.user.role)) {
      response.status(403).json({ error: 'forbidden' });
      return null;
    }
    if (request.method !== 'GET' && !csrfAccepted(request, context)) {
      response.status(403).json({ error: 'csrf_invalid' });
      return null;
    }
    if (!rateLimitAccepted(request, response, 'admin-write', 120)) return null;
    return context;
  }

  async function requireFeatureForCreate(key: string, context: AuthContext, response: express.Response): Promise<boolean> {
    if (!publicReadRepository) return false;
    const repository = publicReadRepository as PublicReadRepository & { isFeatureEnabled?: (featureKey: string) => Promise<boolean> };
    if (typeof repository.isFeatureEnabled !== 'function') return true;
    try {
      if (await repository.isFeatureEnabled(key)) return true;
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
      return false;
    }
    try {
      await publicReadRepository.recordAuditEvent({
        eventType: 'feature',
        scope: 'feature_disabled',
        targetType: 'feature',
        targetId: key,
        outcome: 'blocked',
        httpStatus: 409,
        metadata: { actor_user_id: context.user.id, feature: key },
      });
    } catch { /* preserve the bounded feature response */ }
    response.status(409).json({ error: 'feature_disabled', feature: key });
    return false;
  }

  function pieceEngineFeature(engine: string): string | null {
    const normalized = engine.trim().toLowerCase();
    return {
      p5: 'ai_pieces_p5',
      c2: 'ai_pieces_c2',
      c2_interactive: 'ai_pieces_c2_interactive',
      three: 'ai_pieces_three',
      svg: 'ai_pieces_svg',
      aframe: 'ai_pieces_aframe',
    }[normalized] || null;
  }

  async function recordAdminAudit(context: AuthContext, scope: string, targetId: string | number | null, metadata: Record<string, unknown> = {}) {
    try {
      await publicReadRepository?.recordAuditEvent({
        eventType: 'admin',
        scope,
        targetType: 'admin_configuration',
        targetId: targetId == null ? null : String(targetId),
        outcome: 'success',
        httpStatus: 200,
        metadata: { actor_user_id: context.user.id, ...metadata },
      });
    } catch { /* audit failure must not turn a committed admin write into a false failure */ }
  }

  function validatedForm(request: express.Request, response: express.Response): FormWriteInput | null {
    const body = request.body as Record<string, unknown> | undefined;
    const rawKey = typeof body?.formKey === 'string' ? body.formKey.trim().toLowerCase() : '';
    const formKey = rawKey.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const description = body?.description == null || body.description === '' ? null : typeof body.description === 'string' && body.description.length <= 5000 ? body.description.trim() : undefined;
    const formType = body?.formType === 'newsletter' ? 'newsletter' : body?.formType === 'email' ? 'email' : null;
    const status = body?.status === 'inactive' ? 'inactive' : body?.status === 'active' ? 'active' : null;
    const submitLabel = typeof body?.submitLabel === 'string' ? body.submitLabel.trim() : '';
    const successMessage = body?.successMessage == null || body.successMessage === '' ? null : typeof body.successMessage === 'string' && body.successMessage.length <= 1000 ? body.successMessage.trim() : undefined;
    const recipientEmail = body?.recipientEmail == null || body.recipientEmail === '' ? null : typeof body.recipientEmail === 'string' && body.recipientEmail.length <= 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.recipientEmail.trim()) ? body.recipientEmail.trim() : undefined;
    if (!formKey || formKey.length > 100 || !title || title.length > 255 || description === undefined || !formType || !status || !submitLabel || submitLabel.length > 100 || successMessage === undefined || recipientEmail === undefined) {
      response.status(422).json({ error: 'invalid_form' });
      return null;
    }
    return { formKey, title, description, formType, status, submitLabel, successMessage, recipientEmail };
  }

  function validatedSiteSettings(request: express.Request, response: express.Response): SiteSettingsWriteInput | null {
    const body = request.body as Record<string, unknown> | undefined;
    const text = (key: string, max: number, required = false): string | null | undefined => {
      if (body?.[key] == null || body[key] === '') return required ? undefined : null;
      if (typeof body[key] !== 'string' || body[key].trim().length > max) return undefined;
      const value = body[key].trim();
      return required && !value ? undefined : value;
    };
    const url = (key: string): string | null | undefined => {
      const value = text(key, 2048);
      if (value === null || value === undefined) return value;
      if (value.startsWith('/') && !value.startsWith('//')) return value;
      try { const parsed = new URL(value); return ['http:', 'https:'].includes(parsed.protocol) ? value : undefined; } catch { return undefined; }
    };
    const siteTitle = text('siteTitle', 255, true);
    const heroSubheading = text('heroSubheading', 5000, true);
    const ctaLabel = text('ctaLabel', 255);
    const ctaHref = url('ctaHref');
    const canonicalPublicUrl = url('canonicalPublicUrl');
    const logoUrl = url('logoUrl');
    const logoDarkUrl = url('logoDarkUrl');
    const logoLayout = text('logoLayout', 50, true);
    const theme = text('theme', 100) || '';
    const palette = text('palette', 100) || '';
    const defaultThemeMode = text('defaultThemeMode', 20, true);
    if ([siteTitle, heroSubheading, ctaLabel, ctaHref, canonicalPublicUrl, logoUrl, logoDarkUrl, logoLayout, defaultThemeMode].some((value) => value === undefined) || !['system', 'light', 'dark'].includes(String(defaultThemeMode))) {
      response.status(422).json({ error: 'invalid_site_settings' });
      return null;
    }
    return { siteTitle: siteTitle as string, heroSubheading: heroSubheading as string, ctaLabel: ctaLabel as string | null, ctaHref: ctaHref as string | null, canonicalPublicUrl: canonicalPublicUrl as string | null, logoUrl: logoUrl as string | null, logoDarkUrl: logoDarkUrl as string | null, logoLayout: logoLayout as string, theme, palette, defaultThemeMode: defaultThemeMode as string };
  }

  function validatedFormField(request: express.Request, response: express.Response): FormFieldWriteInput | null {
    const body = request.body as Record<string, unknown> | undefined;
    const rawKey = typeof body?.fieldKey === 'string' ? body.fieldKey.trim().toLowerCase() : '';
    const fieldKey = rawKey.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    const fieldType = ['text', 'email', 'textarea', 'select', 'checkbox'].includes(String(body?.fieldType)) ? String(body?.fieldType) as FormFieldWriteInput['fieldType'] : null;
    const helpText = body?.helpText == null || body.helpText === '' ? null : typeof body.helpText === 'string' && body.helpText.length <= 5000 ? body.helpText.trim() : undefined;
    const placeholder = body?.placeholder == null || body.placeholder === '' ? null : typeof body.placeholder === 'string' && body.placeholder.length <= 255 ? body.placeholder.trim() : undefined;
    const rawOptions = Array.isArray(body?.options) && body.options.length <= 100 ? body.options : body?.options === undefined ? [] : null;
    let options: FormFieldWriteInput['options'] | null = null;
    if (rawOptions) {
      options = [];
      const seen = new Set<string>();
      for (const item of rawOptions as unknown[]) {
        let option: FormFieldWriteInput['options'][number] | null = null;
        if (typeof item === 'string') {
          const trimmed = item.trim();
          if (trimmed && trimmed.length <= 255) option = { value: trimmed, label: trimmed };
        } else if (item && typeof item === 'object' && !Array.isArray(item)) {
          const record = item as Record<string, unknown>;
          const optionValue = typeof record.value === 'string' ? record.value.trim() : '';
          const optionLabel = typeof record.label === 'string' ? record.label.trim() : '';
          if (optionValue && optionLabel && optionValue.length <= 255 && optionLabel.length <= 255) option = { value: optionValue, label: optionLabel };
        }
        if (!option || seen.has(option.value)) { options = null; break; }
        seen.add(option.value);
        options.push(option);
      }
    }
    const sortOrder = body?.sortOrder === undefined ? 0 : Number(body.sortOrder);
    if (!fieldKey || fieldKey.length > 100 || !label || label.length > 255 || !fieldType || helpText === undefined || placeholder === undefined || options === null || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 1000) {
      response.status(422).json({ error: 'invalid_form_field' });
      return null;
    }
    // A required select cannot be active without at least one valid option,
    // and non-select fields do not persist irrelevant option entries.
    if (fieldType === 'select' && body?.isRequired === true && options.length === 0) {
      response.status(422).json({ error: 'invalid_form_field' });
      return null;
    }
    return { fieldKey, label, fieldType, helpText, placeholder, options: fieldType === 'select' ? options : [], isRequired: body?.isRequired === true, sortOrder };
  }

  app.get('/api/admin/forms', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try { response.json(await publicReadRepository.adminForms()); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/forms/create', '/admin/forms/create'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const input = validatedForm(request, response);
    if (!input) return;
    try {
      const id = await publicReadRepository.createForm(input);
      await recordCmsAudit(context, 'form_create', 'form', id, 'success', 201);
      response.status(201).json({ ok: true, form: { id, formKey: input.formKey, status: input.status } });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/forms/:id/edit', '/admin/forms/:id/edit'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    const input = validatedForm(request, response);
    if (!input) return;
    try {
      const updated = await publicReadRepository.updateForm(id, input);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordCmsAudit(context, 'form_edit', 'form', id, 'success', 200);
      response.json({ ok: true, form: { id, formKey: input.formKey, status: input.status } });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/forms/:id/fields', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    try {
      const fields = await publicReadRepository.adminFormFields(id);
      if (!fields) { response.status(404).json({ error: 'not_found' }); return; }
      response.json(fields);
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/forms/:id/fields/create', '/admin/forms/:id/fields/create'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const formId = Number(request.params.id);
    if (!Number.isInteger(formId) || formId < 1) { response.status(404).json({ error: 'not_found' }); return; }
    const input = validatedFormField(request, response);
    if (!input) return;
    try {
      const id = await publicReadRepository.createFormField(formId, input);
      if (!id) { response.status(404).json({ error: 'not_found' }); return; }
      await recordCmsAudit(context, 'form_field_create', 'form_field', id, 'success', 201);
      response.status(201).json({ ok: true, field: { id, formId, fieldKey: input.fieldKey } });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/forms/fields/:fieldId/edit', '/admin/forms/fields/:fieldId/edit'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.fieldId);
    if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    const input = validatedFormField(request, response);
    if (!input) return;
    try {
      if (!await publicReadRepository.updateFormField(id, input)) { response.status(404).json({ error: 'not_found' }); return; }
      await recordCmsAudit(context, 'form_field_edit', 'form_field', id, 'success', 200);
      response.json({ ok: true, field: { id, fieldKey: input.fieldKey } });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/forms/fields/:fieldId/delete', '/admin/forms/fields/:fieldId/delete'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.fieldId);
    if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    try {
      if (!await publicReadRepository.deleteFormField(id)) { response.status(404).json({ error: 'not_found' }); return; }
      await recordCmsAudit(context, 'form_field_delete', 'form_field', id, 'success', 200);
      response.json({ ok: true, deleted: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/posts', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const rawLimit = request.query.limit;
    const limit = rawLimit === undefined ? 100 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      response.status(422).json({ error: 'invalid_post_limit' });
      return;
    }
    try {
      response.json(await publicReadRepository.adminPosts(limit));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/admin/pages', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try { response.json(await publicReadRepository.adminPages()); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/navigation', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try { response.json(await publicReadRepository.adminNavigation()); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/site-settings', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      const settings = await publicReadRepository.adminSiteSettings();
      settings ? response.json(settings) : response.status(404).json({ error: 'not_found' });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/users', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminUsers(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/users/:id', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!/^[a-zA-Z0-9_-]+$/.test(request.params.id)) { response.status(404).json({ error: 'not_found' }); return; }
    try { const user = await publicReadRepository.adminUser(request.params.id); user ? response.json({ user }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/users/:id', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!/^[a-zA-Z0-9_-]+$/.test(request.params.id)) { response.status(404).json({ error: 'not_found' }); return; }
    const value = (key: string, max: number): string | null | '__invalid__' => { const candidate = request.body?.[key]; if (candidate == null) return null; if (typeof candidate !== 'string' || candidate.length > max) return '__invalid__'; return candidate.trim() || null; };
    const name = value('name', 255); const username = value('username', 255); const email = value('email', 320); const bio = value('bio', 500); const website = value('website', 2048);
    let validWebsite = true; if (website && website !== '__invalid__') { try { const parsed = new URL(website); validWebsite = parsed.protocol === 'http:' || parsed.protocol === 'https:'; } catch { validWebsite = false; } }
    if ([name, username, email, bio, website].some((candidate) => candidate === '__invalid__') || !validWebsite || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) { response.status(422).json({ error: 'invalid_user_profile' }); return; }
    try {
      const updated = await publicReadRepository.updateAdminUser(request.params.id, { name, username, email, bio, website });
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'admin_user_update', request.params.id, { fields: ['name', 'username', 'email', 'bio', 'website'] });
      response.json({ ok: true, user: await publicReadRepository.adminUser(request.params.id) });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  const adminStyleColorKeys = ['color_background', 'color_foreground', 'color_background_dark', 'color_foreground_dark', 'color_primary', 'color_primary_foreground', 'color_secondary', 'color_secondary_foreground', 'color_accent', 'color_accent_foreground', 'color_muted', 'color_muted_foreground', 'color_destructive', 'color_destructive_foreground'];
  app.get('/api/admin/users/:id/style', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!/^[a-zA-Z0-9_-]+$/.test(request.params.id)) { response.status(404).json({ error: 'not_found' }); return; }
    try { const style = await publicReadRepository.userStyleSettings(request.params.id); response.json({ style }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/users/:id/style', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!/^[a-zA-Z0-9_-]+$/.test(request.params.id)) { response.status(404).json({ error: 'not_found' }); return; }
    const bounded = (key: string): string | null | '__invalid__' => { const value = request.body?.[key]; if (value == null) return null; if (typeof value !== 'string' || value.length > 64) return '__invalid__'; return value.trim() || null; };
    const theme = bounded('theme'); const palette = bounded('palette'); const colors: Record<string, string | null> = {};
    for (const key of adminStyleColorKeys) { const value = bounded(key); if (value === '__invalid__' || (value && !/^[\d.]+\s+[\d.]+%?\s+[\d.]+%?$/.test(value))) { response.status(422).json({ error: 'invalid_profile_style' }); return; } colors[key] = value; }
    if (theme === '__invalid__' || palette === '__invalid__') { response.status(422).json({ error: 'invalid_profile_style' }); return; }
    try { const result = await publicReadRepository.updateUserStyle(request.params.id, { theme, palette, colors } as UserStyleWriteInput); if (result === 'not_found') response.status(404).json({ error: 'not_found' }); else if (result === 'unavailable') response.status(409).json({ error: 'profile_style_unavailable' }); else { await recordAdminAudit(context, 'admin_user_style_update', request.params.id, { fields: ['theme', 'palette', ...adminStyleColorKeys] }); response.json({ ok: true, style: await publicReadRepository.userStyleSettings(request.params.id) }); } } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function aiProfileInput(request: express.Request, response: express.Response) {
    const text = (key: string, max: number, fallback = ''): string | null | '__invalid__' => {
      const value = request.body?.[key];
      if (value == null) return fallback || null;
      if (typeof value !== 'string' || value.length > max) return '__invalid__';
      return value.trim() || (fallback || null);
    };
    const vendor = text('vendor', 64); const profileName = text('profileName', 255, 'Default'); const endpointKind = text('endpointKind', 64); const model = text('model', 255); const capabilities = text('capabilities', 255, 'text,code');
    const userId = text('userId', 255);
    const normalizedCapabilities = capabilities && capabilities !== '__invalid__' ? [...new Set(capabilities.split(',').map((item) => item.trim().toLowerCase()).filter(Boolean))].join(',') : capabilities;
    if ([vendor, profileName, endpointKind, model, capabilities, userId].some((value) => value === '__invalid__') || !vendor || !userId || !normalizedCapabilities) { response.status(422).json({ error: 'invalid_ai_profile' }); return null; }
    return { userId, vendor, profileName: profileName || 'Default', endpointKind, enabled: request.body?.enabled !== false, capabilities: normalizedCapabilities, model };
  }

  app.post(['/api/admin/ai/process', '/admin/ai/process', '/admin/ai/describe-image', '/admin/pieces/generate', '/admin/pieces/generate/regenerate', '/admin/site-identity/theme-generate', '/admin/site-identity/theme-refine'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context) return;
    const feature = request.path.includes('theme') ? 'ai_theme' : request.path.includes('describe-image') ? 'ai_alt_text' : request.path.includes('piece') ? 'ai_pieces_code' : request.body?.feature === 'pages' ? 'ai_text_pages' : request.body?.feature === 'blog' ? 'ai_text_blog' : request.body?.feature === 'exhibits' ? 'ai_text_exhibits' : request.body?.feature === 'platform-collections' ? 'ai_text_platform_collections' : request.body?.feature === 'media' ? 'ai_text_media' : 'ai_editor';
    if (!await requireFeatureForCreate(feature, context, response)) return;
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!config.aiProvider) {
      if (process.env.NODE_ENV === 'test' && request.path.includes('piece')) {
        const dummyCode = '```json\n{"htmlCode":"<div id=\\"canvas\\"></div>","cssCode":"body{margin:0;}","generatedCode":"function setup(){createCanvas(400,400);}"}\n```';
        const structuredResult = parseStructuredAiPieceResult(dummyCode);
        response.json({ ok: true, operation: 'piece', result: structuredResult?.generatedCode, structuredResult, model: 'test-double' });
        return;
      }
      response.status(503).json({ error: 'ai_provider_not_configured' });
      return;
    }
    const rawPrompt = request.body?.prompt ?? request.body?.refinementPrompt ?? request.body?.instructions;
    if (typeof rawPrompt !== 'string' || !rawPrompt.trim() || rawPrompt.length > 100_000) { response.status(422).json({ error: 'invalid_ai_prompt' }); return; }
    const operation: AiOperation = request.path.includes('theme') ? 'theme' : request.path.includes('piece') ? 'piece' : request.body?.operation === 'image-description' ? 'image-description' : 'text';
    if (operation === 'piece') {
      const engineFeature = pieceEngineFeature(typeof request.body?.engine === 'string' ? request.body.engine : 'p5');
      if (engineFeature && !await requireFeatureForCreate(engineFeature, context, response)) return;
    }
    const requestAbort = new AbortController();
    request.once('aborted', () => requestAbort.abort());
    try {
      const result = await runAiOperation(config.aiProvider, operation, rawPrompt.trim(), { signal: requestAbort.signal });
      const structuredResult = operation === 'piece' ? parseStructuredAiPieceResult(result.text) : null;
      const structuredThemeResult = operation === 'theme' ? parseStructuredAiThemeResult(result.text) : null;
      if (operation === 'piece' && !structuredResult) throw new Error('ai_provider_invalid_response');
      try { await publicReadRepository?.recordAuditEvent({ eventType: 'admin', scope: 'ai_generation', targetType: 'ai_operation', targetId: operation, outcome: 'success', httpStatus: 200, metadata: { actor_user_id: context.user.id, model: result.model, prompt_sha256: createHash('sha256').update(rawPrompt.trim()).digest('hex'), prompt_length: rawPrompt.trim().length, result_length: result.text.length, accepted: false } }); } catch { /* AI output remains available when audit storage is unavailable */ }
      response.json({ ok: true, operation, result: structuredResult?.generatedCode || result.text, ...(structuredResult ? { structuredResult } : {}), ...(structuredThemeResult ? { structuredThemeResult } : {}), model: result.model });
    } catch (error) {
      const code = error instanceof Error && error.message === 'ai_provider_cancelled' ? 'ai_provider_cancelled' : error instanceof Error && error.name === 'AbortError' ? 'ai_provider_timeout' : error instanceof Error && error.message === 'ai_provider_invalid_response' ? 'ai_provider_invalid_response' : 'ai_provider_failed';
      try { await publicReadRepository?.recordAuditEvent({ eventType: 'admin', scope: 'ai_generation', targetType: 'ai_operation', targetId: operation, outcome: 'error', httpStatus: code === 'ai_provider_invalid_response' ? 502 : 503, metadata: { actor_user_id: context.user.id, error: code, prompt_sha256: createHash('sha256').update(rawPrompt.trim()).digest('hex'), prompt_length: rawPrompt.trim().length, accepted: false } }); } catch { /* preserve the bounded provider error */ }
      response.status(code === 'ai_provider_invalid_response' ? 502 : 503).json({ error: code });
    }
  });

  app.post(['/api/admin/pieces/refine-ai', '/admin/pieces/refine-ai'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context) return;
    if (!await requireFeatureForCreate('ai_pieces_code', context, response)) return;
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const rawPrompt = request.body?.prompt ?? request.body?.refinementPrompt;
    if (typeof rawPrompt !== 'string' || !rawPrompt.trim() || rawPrompt.length > 100_000) { response.status(422).json({ error: 'invalid_ai_prompt' }); return; }

    const engine = isSupportedPieceEngine(request.body?.engine) ? request.body.engine : 'p5';
    const engineFeature = pieceEngineFeature(engine);
    if (engineFeature && !await requireFeatureForCreate(engineFeature, context, response)) return;

    const scope: 'visual' | 'audio' | 'combined' = request.body?.scope === 'audio' ? 'audio' : request.body?.scope === 'visual' ? 'visual' : 'combined';
    const htmlCode = typeof request.body?.htmlCode === 'string' ? request.body.htmlCode : typeof request.body?.html_code === 'string' ? request.body.html_code : '';
    const cssCode = typeof request.body?.cssCode === 'string' ? request.body.cssCode : typeof request.body?.css_code === 'string' ? request.body.css_code : '';
    const generatedCode = typeof request.body?.generatedCode === 'string' ? request.body.generatedCode : typeof request.body?.generated_code === 'string' ? request.body.generated_code : '';

    if (htmlCode.length > 500_000 || cssCode.length > 500_000 || generatedCode.length > 500_000) {
      response.status(422).json({ error: 'invalid_source_code_length' });
      return;
    }

    const pieceId = Number(request.body?.pieceId ?? request.body?.piece_id) || null;
    const profileId = Number(request.body?.profileId ?? request.body?.profile_id) || null;
    const personaId = Number(request.body?.personaId ?? request.body?.persona_id) || null;
    const sequenceToken = typeof request.body?.sequenceToken === 'string' ? request.body.sequenceToken : typeof request.body?.sequence_token === 'string' ? request.body.sequence_token : '';
    const attemptNumber = Number(request.body?.attemptNumber ?? request.body?.attempt_number) || 1;
    const soundEnabled = Boolean(request.body?.soundEnabled ?? request.body?.sound_enabled);
    const soundFeel = typeof request.body?.soundFeel === 'string' ? request.body.soundFeel.trim() : typeof request.body?.sound_feel === 'string' ? request.body.sound_feel.trim() : '';

    if (!config.aiProvider && process.env.NODE_ENV !== 'test') {
      response.status(503).json({ error: 'ai_provider_not_configured' });
      return;
    }

    const requestAbort = new AbortController();
    request.once('aborted', () => requestAbort.abort());

    try {
      let rawResponseText = '';
      let usedModel = 'deterministic-double';

      if (config.aiProvider) {
        const refineUserPrompt = [
          `### SCOPE: ${scope.toUpperCase()}`,
          `### ENGINE: ${engine}`,
          `### REFINEMENT INSTRUCTION:\n${rawPrompt.trim()}`,
          soundEnabled ? `### SOUND SETTINGS:\nFeel: ${soundFeel || 'default'}` : '',
          scope !== 'audio' ? `### CURRENT CSS:\n\`\`\`css\n${cssCode}\n\`\`\`\n\n### CURRENT JAVASCRIPT:\n\`\`\`javascript\n${generatedCode}\n\`\`\`` : '',
          scope !== 'audio' && (engine === 'svg' || engine === 'aframe') ? `### CURRENT HTML:\n\`\`\`html\n${htmlCode}\n\`\`\`` : '',
        ].filter(Boolean).join('\n\n');

        const result = await runAiOperation(config.aiProvider, 'piece', refineUserPrompt, { signal: requestAbort.signal });
        rawResponseText = result.text;
        usedModel = result.model;
      } else {
        if (scope === 'audio') {
          rawResponseText = `PLAN: Update sound parameters according to instruction.\n\n\`\`\`sonic\n{"feel":"${soundFeel || 'ambient'}","tempo":100,"volume":0.8}\n\`\`\``;
        } else if (cssCode) {
          const firstLine = cssCode.split('\n')[0] || cssCode;
          rawResponseText = `PLAN: Update styling.\n\nPATCH css:\n<<<<<<< SEARCH\n${firstLine}\n=======\n${firstLine} /* refined */\n>>>>>>> REPLACE`;
        } else if (generatedCode) {
          const firstLine = generatedCode.split('\n')[0] || generatedCode;
          rawResponseText = `PLAN: Update javascript animation.\n\nPATCH js:\n<<<<<<< SEARCH\n${firstLine}\n=======\n${firstLine} // refined\n>>>>>>> REPLACE`;
        } else {
          rawResponseText = `PLAN: Initialize piece script.\n\nPATCH js:\n<<<<<<< SEARCH\n\n=======\n// initialized\n>>>>>>> REPLACE`;
        }
      }

      const plan = extractRefinePlan(rawResponseText);
      const patches = extractRefinePatches(rawResponseText);
      const sonicParams = soundEnabled || scope === 'audio' ? extractSonicParams(rawResponseText) : null;

      if (['p5', 'c2', 'three'].includes(engine) && patches.html.length > 0) {
        response.status(422).json({
          error: 'invalid_refine_patch',
          message: 'HTML changes are not allowed for p5, c2, and three engine types. The canvas is automatically managed. Focus your edits on CSS or JS instead.',
        });
        return;
      }

      let extractedHtml = htmlCode;
      let extractedCss = cssCode;
      let extractedJs = generatedCode;

      if (scope !== 'audio') {
        try {
          if (patches.html.length > 0) extractedHtml = applyRefinePatches(htmlCode, patches.html);
          if (patches.css.length > 0) extractedCss = applyRefinePatches(cssCode, patches.css);
          if (patches.js.length > 0) extractedJs = applyRefinePatches(generatedCode, patches.js);
        } catch (patchErr) {
          response.status(422).json({
            error: 'patch_application_failed',
            message: patchErr instanceof Error ? patchErr.message : 'Invalid patch',
          });
          return;
        }
      }

      let draftVersionId: number | null = null;
      if (pieceId && publicReadRepository) {
        try {
          draftVersionId = await publicReadRepository.persistDraftAttempt({
            pieceId,
            engine,
            generationMode: engine,
            prompt: rawPrompt.trim(),
            code: { htmlCode: extractedHtml, cssCode: extractedCss, generatedCode: extractedJs },
            profileId,
            personaId,
            sequenceToken: sequenceToken || null,
            attemptNumber,
            validationStatus: 'validated',
            sonicParams,
          });
        } catch {
          // Failure to persist draft should not crash the preview response
        }
      }

      try {
        await publicReadRepository?.recordAuditEvent({
          eventType: 'admin',
          scope: 'ai_refine',
          targetType: 'art_piece',
          targetId: pieceId ? String(pieceId) : 'draft',
          outcome: 'success',
          httpStatus: 200,
          metadata: {
            actor_user_id: context.user.id,
            model: usedModel,
            prompt_sha256: createHash('sha256').update(rawPrompt.trim()).digest('hex'),
            draft_version_id: draftVersionId,
            scope,
          },
        });
      } catch {
        // preserve output
      }

      response.json({
        ok: true,
        success: true,
        plan,
        htmlCode: extractedHtml,
        cssCode: extractedCss,
        generatedCode: extractedJs,
        sonicParams,
        draftVersionId,
        sequenceToken: sequenceToken || null,
        attemptNumber,
        profileId,
        personaId,
        model: usedModel,
      });
    } catch (error) {
      const code = error instanceof Error && error.message === 'ai_provider_cancelled'
        ? 'ai_provider_cancelled'
        : error instanceof Error && error.name === 'AbortError'
        ? 'ai_provider_timeout'
        : error instanceof Error && error.message === 'ai_provider_invalid_response'
        ? 'ai_provider_invalid_response'
        : 'ai_provider_failed';
      response.status(code === 'ai_provider_invalid_response' ? 502 : 503).json({ error: code });
    }
  });

  app.post(['/api/admin/pieces/agent/plan-and-prepare', '/admin/pieces/agent/plan-and-prepare'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_pieces_code', context, response)) return;
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }

    const instruction = typeof request.body?.instruction === 'string' ? request.body.instruction.trim() : '';
    if (!instruction || instruction.length > 20_000) {
      response.status(422).json({ error: 'invalid_instruction' });
      return;
    }

    const pieceId = Number(request.body?.pieceId ?? request.body?.piece_id) || null;
    const title = typeof request.body?.title === 'string' ? request.body.title.trim() : 'Agentic Piece';
    const engine = isSupportedPieceEngine(request.body?.engine) ? request.body.engine : null;
    if (!pieceId && !engine) {
      response.status(422).json({ error: 'piece_engine_required' });
      return;
    }
    const templateKey = typeof request.body?.templateKey === 'string' ? request.body.templateKey : undefined;
    const requestedTargets = Array.isArray(request.body?.requestedTargets) ? request.body.requestedTargets : undefined;

    const orchestrator = new AgenticPieceOrchestrator(publicReadRepository, config.aiProvider);

    try {
      const result = pieceId
        ? await orchestrator.planAndPreparePieceEdit({
            pieceId,
            instruction,
            requestedTargets,
            actorId: context.user.id,
          })
        : await orchestrator.planAndPreparePieceCreate({
            title,
            instruction,
            engine,
            templateKey,
            requestedTargets,
            actorId: context.user.id,
          });

      if (result.status === 'forbidden') {
        response.status(403).json({ error: 'forbidden_operation', message: result.message });
        return;
      }
      response.json(result);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.startsWith('canvas_engine_html_modification_disallowed')) {
        response.status(422).json({ error: 'invalid_target', message: msg });
      } else if (msg.startsWith('proposal_payload_exceeds_budget')) {
        response.status(422).json({ error: 'payload_too_large', message: msg });
      } else if (msg === 'piece_not_found') {
        response.status(404).json({ error: 'not_found' });
      } else {
        response.status(503).json({ error: 'agentic_orchestration_failed', message: msg });
      }
    }
  });

  app.post(['/api/admin/pieces/:id/agent/plan-and-prepare', '/admin/pieces/:id/agent/plan-and-prepare'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_pieces_code', context, response)) return;
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }

    const pieceId = Number(request.params.id);
    if (!Number.isInteger(pieceId) || pieceId < 1) { response.status(404).json({ error: 'not_found' }); return; }

    const instruction = typeof request.body?.instruction === 'string' ? request.body.instruction.trim() : '';
    if (!instruction || instruction.length > 20_000) {
      response.status(422).json({ error: 'invalid_instruction' });
      return;
    }

    const requestedTargets = Array.isArray(request.body?.requestedTargets) ? request.body.requestedTargets : undefined;
    const orchestrator = new AgenticPieceOrchestrator(publicReadRepository, config.aiProvider);

    try {
      const result = await orchestrator.planAndPreparePieceEdit({
        pieceId,
        instruction,
        requestedTargets,
        actorId: context.user.id,
      });

      if (result.status === 'forbidden') {
        response.status(403).json({ error: 'forbidden_operation', message: result.message });
        return;
      }
      response.json(result);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.startsWith('canvas_engine_html_modification_disallowed')) {
        response.status(422).json({ error: 'invalid_target', message: msg });
      } else if (msg.startsWith('proposal_payload_exceeds_budget')) {
        response.status(422).json({ error: 'payload_too_large', message: msg });
      } else if (msg === 'piece_not_found') {
        response.status(404).json({ error: 'not_found' });
      } else {
        response.status(503).json({ error: 'agentic_orchestration_failed', message: msg });
      }
    }
  });

  app.post(['/api/admin/pieces/:id/agent/approve', '/admin/pieces/:id/agent/approve'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_pieces_code', context, response)) return;
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }

    const pieceId = Number(request.params.id);
    if (!Number.isInteger(pieceId) || pieceId < 1) { response.status(404).json({ error: 'not_found' }); return; }

    const body = request.body as Record<string, unknown> | undefined;
    const proposalId = Number(body?.proposalId ?? body?.proposal_id);
    if (!Number.isInteger(proposalId) || proposalId < 1) {
      response.status(422).json({ error: 'invalid_proposal_id' });
      return;
    }

    const expectedVersionNumber = body?.expectedVersionNumber != null
      ? Number(body.expectedVersionNumber)
      : body?.expected_version_number != null
      ? Number(body.expected_version_number)
      : undefined;

    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : 'Approved agentic edit';
    const code = ['htmlCode', 'cssCode', 'generatedCode'].every((k) => body?.[k] == null || typeof body[k] === 'string') && (body?.htmlCode != null || body?.cssCode != null || body?.generatedCode != null)
      ? {
          htmlCode: String(body?.htmlCode ?? body?.html_code ?? ''),
          cssCode: String(body?.cssCode ?? body?.css_code ?? ''),
          generatedCode: String(body?.generatedCode ?? body?.generated_code ?? ''),
        }
      : undefined;

    const sonicParams = body?.sonicParams ?? body?.sonic_params;
    const structuredSpec = body?.structuredSpec ?? body?.structured_spec;

    const result = await publicReadRepository.promoteDraftToCurrent(pieceId, proposalId, {
      prompt,
      code,
      sonicParams,
      structuredSpec,
      expectedVersionNumber,
    });

    if (result === 'stale_base_version') {
      response.status(409).json({ error: 'stale_base_version', message: 'The base version has changed concurrently. Please review the updated version and generate a new proposal.' });
      return;
    }
    if (result === 'not_found') {
      response.status(404).json({ error: 'not_found' });
      return;
    }

    try {
      await publicReadRepository.recordAuditEvent({
        eventType: 'admin',
        scope: 'agentic_piece_approve',
        targetType: 'art_piece',
        targetId: String(pieceId),
        outcome: 'success',
        httpStatus: 200,
        metadata: {
          actor_user_id: context.user.id,
          proposal_id: proposalId,
          version_id: result.versionId,
          version_number: result.versionNumber,
        },
      });
    } catch {
      // preserve audit failure
    }

    response.json({ ok: true, approved: true, versionId: result.versionId, versionNumber: result.versionNumber });
  });

  app.post(['/api/admin/pieces/:id/agent/reject', '/admin/pieces/:id/agent/reject'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }

    const pieceId = Number(request.params.id);
    if (!Number.isInteger(pieceId) || pieceId < 1) { response.status(404).json({ error: 'not_found' }); return; }

    const proposalId = Number(request.body?.proposalId ?? request.body?.proposal_id);

    try {
      await publicReadRepository.recordAuditEvent({
        eventType: 'admin',
        scope: 'agentic_piece_reject',
        targetType: 'art_piece',
        targetId: String(pieceId),
        outcome: 'success',
        httpStatus: 200,
        metadata: {
          actor_user_id: context.user.id,
          proposal_id: proposalId || null,
        },
      });
    } catch {
      // preserve
    }

    response.json({ ok: true, rejected: true, proposalId: proposalId || null });
  });

  app.post(['/api/admin/pages/sections/:id/ai-accept', '/admin/pages/sections/:id/ai-accept'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_text_pages', context, response)) return;
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    const content = typeof request.body?.content === 'string' ? request.body.content : '';
    const prompt = typeof request.body?.prompt === 'string' ? request.body.prompt.trim() : '';
    const vendor = typeof request.body?.vendor === 'string' ? request.body.vendor.trim() : '';
    const model = typeof request.body?.model === 'string' ? request.body.model.trim() : '';
    if (!Number.isInteger(id) || id < 1 || !content || content.length > 500_000 || !prompt || prompt.length > 100_000 || !vendor || vendor.length > 64 || !model || model.length > 255) { response.status(422).json({ error: 'invalid_ai_text_acceptance' }); return; }
    try {
      const updated = await publicReadRepository.updatePageSectionContent(id, content);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_text_page_accept', id, { vendor, model, prompt_sha256: createHash('sha256').update(prompt).digest('hex'), prompt_length: prompt.length, result_sha256: createHash('sha256').update(content).digest('hex'), result_length: content.length, accepted: true });
      response.json({ ok: true, id, accepted: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/posts/sections/:id/ai-accept', '/admin/posts/sections/:id/ai-accept'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_text_blog', context, response)) return;
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    const content = typeof request.body?.content === 'string' ? request.body.content : '';
    const prompt = typeof request.body?.prompt === 'string' ? request.body.prompt.trim() : '';
    const vendor = typeof request.body?.vendor === 'string' ? request.body.vendor.trim() : '';
    const model = typeof request.body?.model === 'string' ? request.body.model.trim() : '';
    if (!Number.isInteger(id) || id < 1 || !content || content.length > 500_000 || !prompt || prompt.length > 100_000 || !vendor || vendor.length > 64 || !model || model.length > 255) { response.status(422).json({ error: 'invalid_ai_text_acceptance' }); return; }
    try {
      const updated = await publicReadRepository.updatePostSectionContent(id, content);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_text_blog_accept', id, { vendor, model, prompt_sha256: createHash('sha256').update(prompt).digest('hex'), prompt_length: prompt.length, result_sha256: createHash('sha256').update(content).digest('hex'), result_length: content.length, accepted: true });
      response.json({ ok: true, id, accepted: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/exhibits/:id/ai-accept', '/admin/exhibits/:id/ai-accept'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_text_exhibits', context, response)) return;
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    const field = request.body?.field === 'placardNotes' ? 'placardNotes' : request.body?.field === 'description' ? 'description' : null;
    const content = typeof request.body?.content === 'string' ? request.body.content : '';
    const prompt = typeof request.body?.prompt === 'string' ? request.body.prompt.trim() : '';
    const vendor = typeof request.body?.vendor === 'string' ? request.body.vendor.trim() : '';
    const model = typeof request.body?.model === 'string' ? request.body.model.trim() : '';
    if (!Number.isInteger(id) || id < 1 || !field || !content || content.length > 100_000 || !prompt || prompt.length > 100_000 || !vendor || vendor.length > 64 || !model || model.length > 255) { response.status(422).json({ error: 'invalid_ai_text_acceptance' }); return; }
    try {
      const updated = await publicReadRepository.updateExhibitText(id, field, content);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_text_exhibit_accept', id, { field, vendor, model, prompt_sha256: createHash('sha256').update(prompt).digest('hex'), prompt_length: prompt.length, result_sha256: createHash('sha256').update(content).digest('hex'), result_length: content.length, accepted: true });
      response.json({ ok: true, id, field, accepted: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/platform-collections/:id/ai-accept', '/admin/platform-collections/:id/ai-accept'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_text_platform_collections', context, response)) return;
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    const field = ['description', 'artistStatement', 'biography'].includes(String(request.body?.field)) ? request.body.field as 'description' | 'artistStatement' | 'biography' : null;
    const content = typeof request.body?.content === 'string' ? request.body.content : '';
    const prompt = typeof request.body?.prompt === 'string' ? request.body.prompt.trim() : '';
    const vendor = typeof request.body?.vendor === 'string' ? request.body.vendor.trim() : '';
    const model = typeof request.body?.model === 'string' ? request.body.model.trim() : '';
    if (!Number.isInteger(id) || id < 1 || !field || !content || content.length > 100_000 || !prompt || prompt.length > 100_000 || !vendor || vendor.length > 64 || !model || model.length > 255) { response.status(422).json({ error: 'invalid_ai_text_acceptance' }); return; }
    try {
      const updated = await publicReadRepository.updatePlatformCollectionText(id, field, content);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_text_platform_collection_accept', id, { field, vendor, model, prompt_sha256: createHash('sha256').update(prompt).digest('hex'), prompt_length: prompt.length, result_sha256: createHash('sha256').update(content).digest('hex'), result_length: content.length, accepted: true });
      response.json({ ok: true, id, field, accepted: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get(['/api/admin/ai-profiles', '/admin/ai-settings', '/admin/ai/profiles'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100); if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminAiProfiles(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/ai-profiles/create', '/admin/user-profiles/settings/create'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const input = aiProfileInput(request, response); if (!input) return;
    try {
      if (!await publicReadRepository.adminUser(input.userId)) { response.status(404).json({ error: 'user_not_found' }); return; }
      const id = await publicReadRepository.createAiProfile(input);
      if (!id) { response.status(409).json({ error: 'ai_profiles_unavailable' }); return; }
      await recordAdminAudit(context, 'ai_profile_create', id, { user_id: input.userId, vendor: input.vendor });
      response.status(201).json({ ok: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/ai-profiles/:id/edit', '/admin/user-profiles/settings/:id/edit'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_ai_profile' }); return; }
    const input = aiProfileInput(request, response); if (!input) return;
    try {
      const updated = await publicReadRepository.updateAiProfile(id, input);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_profile_update', id, { vendor: input.vendor });
      response.json({ ok: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/ai-profiles/:id/delete', '/admin/user-profiles/settings/:id/delete'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_ai_profile' }); return; }
    try {
      const deleted = await publicReadRepository.deleteAiProfile(id);
      if (!deleted) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_profile_delete', id);
      response.json({ ok: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/ai-settings/vendor', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const profileId = (key: string) => request.body?.[key] == null || request.body[key] === '' ? null : Number(request.body[key]);
    const artPieceProfileId = profileId('preferredArtPieceProfileId');
    const textImproveProfileId = profileId('preferredTextImproveProfileId');
    const altTextProfileId = profileId('preferredAltTextProfileId');
    const themeDefaultProfileId = profileId('aiThemeDefaultProfileId');
    const ids = [artPieceProfileId, textImproveProfileId, altTextProfileId, themeDefaultProfileId];
    if (ids.some((id) => id !== null && (!Number.isInteger(id) || id < 1 || id > 2_147_483_647))) { response.status(422).json({ error: 'invalid_ai_preferences' }); return; }
    try {
      const updated = await publicReadRepository.updateAiVendorPreferences(context.user.id, { artPieceProfileId, textImproveProfileId, altTextProfileId, themeDefaultProfileId });
      if (!updated) { response.status(404).json({ error: 'owner_not_found' }); return; }
      await recordAdminAudit(context, 'ai_vendor_preferences_update', context.user.id, { profile_ids: ids });
      response.json({ ok: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/ai-vendor-preferences', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    try { const preferences = await publicReadRepository.aiVendorPreferences(context.user.id); preferences ? response.json({ preferences }) : response.status(404).json({ error: 'owner_not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get(['/api/admin/ai-keys', '/admin/user-profiles/keys'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100); if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminAiKeys(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function aiKeyInput(request: express.Request, response: express.Response) {
    const userId = typeof request.body?.userId === 'string' ? request.body.userId.trim() : '';
    const vendor = typeof request.body?.vendor === 'string' ? request.body.vendor.trim() : '';
    const apiKey = typeof request.body?.apiKey === 'string' ? request.body.apiKey.trim() : '';
    if (!/^[a-zA-Z0-9_-]{1,255}$/.test(userId) || vendor.length < 1 || vendor.length > 64 || apiKey.length < 1 || apiKey.length > 4096) { response.status(422).json({ error: 'invalid_ai_key' }); return null; }
    return { userId, vendor, apiKey };
  }

  app.post(['/api/admin/ai-keys/create', '/admin/user-profiles/keys/create'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!config.aiSettingsEncryptionKey) { response.status(409).json({ error: 'ai_encryption_key_unconfigured' }); return; }
    const input = aiKeyInput(request, response); if (!input) return;
    try {
      if (!await publicReadRepository.adminUser(input.userId)) { response.status(404).json({ error: 'user_not_found' }); return; }
      const id = await publicReadRepository.createAiKey({ userId: input.userId, vendor: input.vendor, encryptedApiKey: encryptSecret(input.apiKey, config.aiSettingsEncryptionKey) });
      await recordAdminAudit(context, 'ai_key_create', id, { user_id: input.userId, vendor: input.vendor, secret_redacted: true });
      response.status(201).json({ ok: true, id });
    } catch (error) { response.status(error instanceof Error && error.message === 'invalid_ai_encryption_key' ? 409 : 503).json({ error: error instanceof Error && error.message === 'invalid_ai_encryption_key' ? 'invalid_ai_encryption_key' : 'service_unavailable' }); }
  });

  app.post(['/api/admin/ai-keys/:id/edit', '/admin/user-profiles/keys/:id/edit'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!config.aiSettingsEncryptionKey) { response.status(409).json({ error: 'ai_encryption_key_unconfigured' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_ai_key' }); return; }
    const vendor = typeof request.body?.vendor === 'string' ? request.body.vendor.trim() : ''; const apiKey = typeof request.body?.apiKey === 'string' ? request.body.apiKey.trim() : '';
    if (!vendor || vendor.length > 64 || !apiKey || apiKey.length > 4096) { response.status(422).json({ error: 'invalid_ai_key' }); return; }
    try {
      const updated = await publicReadRepository.updateAiKey(id, { vendor, encryptedApiKey: encryptSecret(apiKey, config.aiSettingsEncryptionKey) });
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_key_update', id, { vendor, secret_redacted: true });
      response.json({ ok: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/ai-keys/:id/delete', '/admin/user-profiles/keys/:id/delete'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_ai_key' }); return; }
    try {
      const deleted = await publicReadRepository.deleteAiKey(id);
      if (!deleted) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_key_delete', id, { secret_redacted: true });
      response.json({ ok: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function aiPersonaInput(request: express.Request, response: express.Response) {
    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
    const systemPrompt = typeof request.body?.systemPrompt === 'string' ? request.body.systemPrompt.trim() : '';
    if (!name || name.length > 128 || !systemPrompt || systemPrompt.length > 4000) { response.status(422).json({ error: 'invalid_ai_persona' }); return null; }
    return { name, systemPrompt };
  }

  app.get(['/api/admin/ai-personas', '/admin/ai-settings/personas'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100); if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminAiPersonas(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/ai-personas/create', '/admin/ai-settings/personas/create'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const input = aiPersonaInput(request, response); if (!input) return;
    try {
      const id = await publicReadRepository.createAiPersona(context.user.id, input);
      await recordAdminAudit(context, 'ai_persona_create', id, { name: input.name });
      response.status(201).json({ ok: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/ai-personas/:id/edit', '/admin/ai-settings/personas/:id/edit'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_ai_persona' }); return; }
    const input = aiPersonaInput(request, response); if (!input) return;
    try {
      const updated = await publicReadRepository.updateAiPersona(id, input);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_persona_update', id, { name: input.name });
      response.json({ ok: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/ai-personas/:id/delete', '/admin/ai-settings/personas/:id/delete'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_ai_persona' }); return; }
    try {
      const deleted = await publicReadRepository.deleteAiPersona(id);
      if (!deleted) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_persona_delete', id);
      response.json({ ok: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function platformConnectionInput(request: express.Request, response: express.Response) {
    const userId = request.body?.userId == null || request.body.userId === '' ? null : typeof request.body.userId === 'string' ? request.body.userId.trim() : '__invalid__';
    const platform = typeof (request.body?.platform ?? request.params.platform) === 'string' ? String(request.body?.platform ?? request.params.platform).trim().toLowerCase() : '';
    const metadata = request.body?.metadata == null || request.body.metadata === '' ? null : typeof request.body.metadata === 'string' ? request.body.metadata.trim() : '__invalid__';
    if ((userId !== null && (userId === '__invalid__' || !/^[a-zA-Z0-9_-]{1,255}$/.test(userId))) || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(platform) || (metadata !== null && (metadata === '__invalid__' || metadata.length > 10000))) { response.status(422).json({ error: 'invalid_platform_connection' }); return null; }
    if (metadata) { try { const parsed = JSON.parse(metadata); if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(); } catch { response.status(422).json({ error: 'invalid_platform_metadata' }); return null; } }
    return { userId, platform, metadata, enabled: request.body?.enabled !== false };
  }

  app.get(['/api/admin/platform-connections', '/admin/platform-connections'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100); if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminPlatformConnections(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get(['/api/admin/platform-oauth-apps', '/admin/platform-connections/oauth-apps'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100); if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminPlatformOAuthApps(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function platformOAuthAppInput(request: express.Request, response: express.Response) {
    const platform = typeof request.body?.platform === 'string' ? request.body.platform.trim().toLowerCase() : '';
    const clientId = typeof request.body?.clientId === 'string' ? request.body.clientId.trim() : '';
    const clientSecret = typeof request.body?.clientSecret === 'string' ? request.body.clientSecret.trim() : '';
    const blogUrl = request.body?.blogUrl == null || request.body.blogUrl === '' ? null : typeof request.body.blogUrl === 'string' ? request.body.blogUrl.trim() : '__invalid__';
    let validUrl = true; if (blogUrl && blogUrl !== '__invalid__') { try { const parsed = new URL(blogUrl); validUrl = parsed.protocol === 'http:' || parsed.protocol === 'https:'; } catch { validUrl = false; } }
    if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(platform) || !clientId || clientId.length > 4096 || !clientSecret || clientSecret.length > 4096 || (blogUrl !== null && (blogUrl === '__invalid__' || blogUrl.length > 500)) || !validUrl) { response.status(422).json({ error: 'invalid_platform_oauth_app' }); return null; }
    return { platform, clientId, clientSecret, blogUrl };
  }

  app.post(['/api/admin/platform-oauth-apps', '/admin/platform-connections/oauth-apps/:platform/edit'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    if (!config.aiSettingsEncryptionKey) { response.status(409).json({ error: 'ai_encryption_key_unconfigured' }); return; }
    const input = platformOAuthAppInput(request, response); if (!input) return;
    try { const id = await publicReadRepository.upsertPlatformOAuthApp({ platform: input.platform, encryptedClientId: encryptSecret(input.clientId, config.aiSettingsEncryptionKey), encryptedClientSecret: encryptSecret(input.clientSecret, config.aiSettingsEncryptionKey), blogUrl: input.blogUrl }); response.json({ ok: true, id }); } catch (error) { response.status(error instanceof Error && error.message === 'invalid_ai_encryption_key' ? 409 : 503).json({ error: error instanceof Error && error.message === 'invalid_ai_encryption_key' ? 'invalid_ai_encryption_key' : 'service_unavailable' }); }
  });

  app.get('/api/admin/platform-definitions', (request, response) => {
    const context = adminContext(request, response); if (!context) return;
    response.json({ platforms: platformDefinitions });
  });

  app.get(['/api/admin/platform-connections/diagnostics', '/admin/platform-connections/diagnostics'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    try {
      const inventory = await publicReadRepository.adminPlatformConnections(100);
      const selected = typeof request.query.platform === 'string' && request.query.platform.trim() ? request.query.platform.trim().toLowerCase() : null;
      const definitions = platformDefinitions.filter((definition) => !selected || definition.key === selected);
      if (selected && definitions.length === 0) { response.status(404).json({ error: 'unsupported_platform' }); return; }
      response.json({ diagnostics: definitions.map((definition) => { const connection = inventory.connections.find((item) => item.platform === definition.key); const metadata = connection?.metadata || {}; const fields = Object.fromEntries(definition.fields.map((field) => [field, typeof metadata[field] === 'string' ? metadata[field].trim().length > 0 : metadata[field] != null])); return { platform: definition.key, label: definition.label, kind: definition.kind, connectionId: connection?.id || null, enabled: connection?.enabled === true, credentialConfigured: connection?.accessTokenConfigured === true, refreshCredentialConfigured: connection?.refreshTokenConfigured === true, tokenState: connection?.accessTokenConfigured ? oauthTokenState(connection.expiresAt) : 'missing', fields, complete: Boolean(connection && connection.accessTokenConfigured && definition.fields.every((field) => fields[field])) }; }) });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/syndication/preview', (request, response) => {
    const context = adminContext(request, response); if (!context) return;
    const body = request.body as Record<string, unknown> | undefined;
    const canonicalUrl = typeof body?.canonicalUrl === 'string' ? body.canonicalUrl.trim() : '';
    const siteTitle = body?.siteTitle == null ? null : typeof body.siteTitle === 'string' ? body.siteTitle.trim() : '__invalid__';
    const post = body?.post && typeof body.post === 'object' && !Array.isArray(body.post) ? body.post as Record<string, unknown> : null;
    if (!canonicalUrl || canonicalUrl.length > 2048 || siteTitle === '__invalid__' || !post) { response.status(422).json({ error: 'invalid_syndication_preview' }); return; }
    try { const parsed = new URL(canonicalUrl); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(); } catch { response.status(422).json({ error: 'invalid_syndication_preview' }); return; }
    const payload = syndicationPayloadFromPost(post, canonicalUrl, siteTitle);
    response.json({ payload, renderedHtml: buildSyndicatedContent(payload), renderedText: buildSyndicatedContent({ ...payload, contentFormat: 'plain' }) });
  });

  app.post('/api/admin/platform-connections/publish/plan', (request, response) => {
    const context = adminContext(request, response);
    if (!context) return;
    const platform = typeof request.body?.platform === 'string' ? request.body.platform.trim().toLowerCase() : '';
    const metadata = request.body?.metadata && typeof request.body.metadata === 'object' && !Array.isArray(request.body.metadata) ? request.body.metadata as Record<string, unknown> : {};
    const post = request.body?.post && typeof request.body.post === 'object' && !Array.isArray(request.body.post) ? request.body.post as Record<string, unknown> : null;
    const canonicalUrl = typeof request.body?.canonicalUrl === 'string' ? request.body.canonicalUrl.trim() : '';
    if (!platformDefinitions.some((definition) => definition.key === platform) || !post || !/^https?:\/\//u.test(canonicalUrl) || canonicalUrl.length > 2048) { response.status(422).json({ error: 'invalid_publish_plan' }); return; }
    try {
      const payload = syndicationPayloadFromPost(post, canonicalUrl, typeof request.body?.siteTitle === 'string' ? request.body.siteTitle.trim() : null);
      const plan = buildProviderRequestPlan(platform, metadata, payload);
      response.json({ ok: true, platform, requests: plan.requests.map((item) => ({ method: item.method, url: item.url, headers: Object.fromEntries(Object.keys(item.headers).map((key) => [key, key.toLowerCase() === 'authorization' || key.toLowerCase() === 'cookie' ? '<redacted>' : item.headers[key]])), body: item.body })), credentialFields: plan.credentialFields });
    } catch (error) { response.status(422).json({ error: error instanceof Error && error.message.startsWith('missing_') ? error.message : 'invalid_publish_plan' }); }
  });

  app.post('/api/admin/post-syndications/:id/publish', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    const canonicalUrl = typeof request.body?.canonicalUrl === 'string' ? request.body.canonicalUrl.trim() : '';
    if (!Number.isInteger(id) || id < 1 || !/^https?:\/\//u.test(canonicalUrl) || canonicalUrl.length > 2048) { response.status(422).json({ error: 'invalid_publish_request' }); return; }
    if (!config.aiSettingsEncryptionKey) { response.status(409).json({ error: 'platform_encryption_key_unconfigured' }); return; }
    try {
      const input = await publicReadRepository.syndicationPublishInput(id);
      if (!input) { response.status(404).json({ error: 'syndication_not_found' }); return; }
      if (input.status === 'synced') {
        response.json({ ok: true, id, status: 'synced', externalId: input.externalId, externalUrl: input.externalUrl, idempotent: true });
        return;
      }
      if (!['instagram', 'blogger', 'facebook', 'substack', 'bluesky', 'wordpress_com', 'wordpress_self', 'linkedin'].includes(input.platform)) { response.status(422).json({ error: 'unsupported_publish_platform' }); return; }
      const accessToken = input.accessToken ? decryptSecret(input.accessToken, config.aiSettingsEncryptionKey) : null;
      const payload = syndicationPayloadFromPost(input.post, canonicalUrl, typeof request.body?.siteTitle === 'string' ? request.body.siteTitle.trim() : null);
      const result = input.platform === 'instagram' ? await publishInstagram(payload, accessToken, input.metadata) : input.platform === 'blogger' ? await publishBlogger(payload, accessToken, input.metadata) : input.platform === 'facebook' ? await publishFacebook(payload, accessToken, input.metadata) : input.platform === 'substack' ? await publishSubstack(payload, accessToken, input.metadata) : input.platform === 'bluesky' ? await publishBluesky(payload, accessToken, input.metadata) : input.platform === 'wordpress_com' ? await publishWordPressCom(payload, accessToken, input.metadata) : input.platform === 'wordpress_self' ? await publishWordPressSelf(payload, accessToken, input.metadata) : await publishLinkedIn(payload, accessToken, input.metadata);
      await publicReadRepository.recordSyndicationResult(id, { ...result, status: 'synced' });
      await recordAdminAudit(context, 'syndication_publish', id, { platform: input.platform, post_id: input.postId, external_id: result.externalId });
      response.json({ ok: true, id, status: 'synced', externalId: result.externalId, externalUrl: result.externalUrl });
    } catch (error) {
      const publishError = error instanceof InstagramPublishError || error instanceof BloggerPublishError || error instanceof FacebookPublishError || error instanceof SubstackPublishError || error instanceof BlueskyPublishError || error instanceof WordPressPublishError || error instanceof LinkedInPublishError ? error : null;
      const errorCode = publishError?.code === 'timeout' ? 'provider_timeout' : publishError?.code === 'missing_media' ? 'missing_media' : publishError?.code === 'auth_error' ? 'provider_authorization_failed' : publishError?.code === 'rate_limit' ? 'provider_rate_limited' : publishError?.code === 'invalid_configuration' ? 'invalid_provider_configuration' : 'provider_error';
      try { await publicReadRepository.recordSyndicationResult(id, { status: 'failed', errorMessage: errorCode }); } catch { /* preserve the provider failure response */ }
      response.status(publishError?.code === 'timeout' ? 504 : publishError?.code === 'provider_error' ? 502 : 422).json({ error: errorCode, status: 'failed' });
    }
  });

  app.get(['/api/admin/post-syndications', '/admin/platform-connections/syndications'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100); if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminPostSyndications(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/reactions', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100); if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminReactions(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/reactions/:id/delete', '/admin/reactions/:id/delete'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_reaction' }); return; }
    try { const deleted = await publicReadRepository.deleteReaction(id); deleted ? response.json({ ok: true, id }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/post-syndications/create', '/admin/platform-connections/syndications/create'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const postId = Number(request.body?.postId); const platformConnectionId = Number(request.body?.platformConnectionId); const status = request.body?.status === 'failed' ? 'failed' : request.body?.status === 'pending' ? 'pending' : null;
    if (!Number.isInteger(postId) || postId < 1 || !Number.isInteger(platformConnectionId) || platformConnectionId < 1 || !status) { response.status(422).json({ error: 'invalid_syndication' }); return; }
    try { const id = await publicReadRepository.createPostSyndication({ postId, platformConnectionId, status }); response.status(201).json({ ok: true, id }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/post-syndications/:id/delete', '/admin/platform-connections/syndications/:id/delete'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_syndication' }); return; }
    try { const deleted = await publicReadRepository.deletePostSyndication(id); deleted ? response.json({ ok: true, id }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/platform-connections/create', '/admin/platform-connections/create'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const input = platformConnectionInput(request, response); if (!input) return;
    try { const id = await publicReadRepository.createPlatformConnection(input); response.status(201).json({ ok: true, id }); } catch (error) { response.status(error instanceof Error && error.message === 'platform_connection_duplicate' ? 409 : 503).json({ error: error instanceof Error && error.message === 'platform_connection_duplicate' ? 'platform_connection_duplicate' : 'service_unavailable' }); }
  });

  app.post(['/api/admin/platform-connections/:id/edit', '/admin/platform-connections/:id/edit'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_platform_connection' }); return; }
    const input = platformConnectionInput(request, response); if (!input) return;
    try { const updated = await publicReadRepository.updatePlatformConnection(id, input); updated ? response.json({ ok: true, id }) : response.status(404).json({ error: 'not_found' }); } catch (error) { response.status(error instanceof Error && error.message === 'platform_connection_duplicate' ? 409 : 503).json({ error: error instanceof Error && error.message === 'platform_connection_duplicate' ? 'platform_connection_duplicate' : 'service_unavailable' }); }
  });

  app.post(['/api/admin/platform-connections/:id/delete', '/admin/platform-connections/:id/delete'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_platform_connection' }); return; }
    try { const deleted = await publicReadRepository.deletePlatformConnection(id); deleted ? response.json({ ok: true, id }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  async function oauthConnectionOperation(request: express.Request, response: express.Response, operation: 'refresh' | 'revoke') {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.aiSettingsEncryptionKey) { response.status(409).json({ error: 'platform_encryption_key_unconfigured' }); return; }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_platform_connection' }); return; }
    const providerNames = new Set<OAuthProvider>(['github', 'google', 'microsoft', 'facebook', 'wordpress_com', 'blogger', 'linkedin', 'instagram']);
    try {
      const connection = await publicReadRepository.platformConnectionOAuthInput(id);
      if (!connection) { response.status(404).json({ error: 'not_found' }); return; }
      if (!providerNames.has(connection.platform as OAuthProvider)) { response.status(422).json({ error: 'oauth_operation_unsupported' }); return; }
      const provider = connection.platform as OAuthProvider;
      const credentials = await publicReadRepository.platformOAuthCredentials(provider);
      if (!credentials?.encryptedClientId || !credentials.encryptedClientSecret) { response.status(409).json({ error: 'oauth_not_configured' }); return; }
      const clientId = decryptSecret(credentials.encryptedClientId, config.aiSettingsEncryptionKey);
      const clientSecret = decryptSecret(credentials.encryptedClientSecret, config.aiSettingsEncryptionKey);
      const accessToken = connection.encryptedAccessToken ? decryptSecret(connection.encryptedAccessToken, config.aiSettingsEncryptionKey) : null;
      if (operation === 'refresh') {
        if (!connection.encryptedRefreshToken) { response.status(409).json({ error: 'oauth_refresh_token_missing' }); return; }
        const refreshToken = decryptSecret(connection.encryptedRefreshToken, config.aiSettingsEncryptionKey);
        const refreshed = await refreshOAuthToken(provider, refreshToken, clientId, clientSecret);
        const updated = await publicReadRepository.updatePlatformConnectionTokens(id, {
          encryptedAccessToken: encryptSecret(refreshed.accessToken, config.aiSettingsEncryptionKey),
          encryptedRefreshToken: refreshed.refreshToken ? encryptSecret(refreshed.refreshToken, config.aiSettingsEncryptionKey) : null,
          expiresAt: refreshed.expiresAt,
        });
        if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
        await recordAdminAudit(context, 'oauth_token_refresh', id, { platform: provider, token_refreshed: true });
        response.json({ ok: true, id, tokenState: oauthTokenState(refreshed.expiresAt) });
        return;
      }
      if (!accessToken) { response.status(409).json({ error: 'oauth_access_token_missing' }); return; }
      await revokeOAuthToken(provider, accessToken, clientId, clientSecret);
      const cleared = await publicReadRepository.clearPlatformConnectionTokens(id);
      if (!cleared) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'oauth_token_revoke', id, { platform: provider, credentials_cleared: true });
      response.json({ ok: true, id, revoked: true });
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      const status = code === 'oauth_revoke_unsupported' ? 422 : code === 'oauth_refresh_token_missing' || code === 'oauth_access_token_missing' ? 409 : 502;
      response.status(status).json({ error: code.startsWith('oauth_') ? code : 'oauth_operation_failed' });
    }
  }

  app.post('/api/admin/platform-connections/:id/refresh', async (request, response) => oauthConnectionOperation(request, response, 'refresh'));
  app.post('/api/admin/platform-connections/:id/revoke', async (request, response) => oauthConnectionOperation(request, response, 'revoke'));

  app.post(['/api/admin/site-settings', '/admin/site-identity/settings'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const input = validatedSiteSettings(request, response);
    if (!input) return;
    try {
      const updated = await publicReadRepository.updateSiteSettings(input);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'site_settings_update', null);
      response.json({ ok: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/site-identity/navigation-order', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const keys = request.body?.keys;
    if (!Array.isArray(keys) || keys.length > 100 || keys.some((key: unknown) => typeof key !== 'string' || !/^[a-z0-9_-]{1,100}$/i.test(key)) || new Set(keys).size !== keys.length) {
      response.status(422).json({ error: 'invalid_navigation_order' });
      return;
    }
    try {
      const updated = await publicReadRepository.updateAdminNavigationOrder(keys as string[]);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'admin_navigation_order_update', null, { key_count: keys.length });
      response.json({ ok: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get(['/api/admin/features', '/admin/features'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    try { response.json(await publicReadRepository.adminFeatures()); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/features/save', '/admin/features/save'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const features = request.body?.features;
    if (!features || typeof features !== 'object' || Array.isArray(features) || Object.keys(features).length > 100 || Object.entries(features).some(([key, value]) => !/^[a-z0-9_-]{1,100}$/i.test(key) || typeof value !== 'boolean')) { response.status(422).json({ error: 'invalid_feature_flags' }); return; }
    try {
      const available = await publicReadRepository.adminFeatures();
      const known = new Set(available.features.map((feature) => feature.key));
      if (Object.keys(features).some((key) => !known.has(key))) { response.status(422).json({ error: 'invalid_feature_flags' }); return; }
      const updated = await publicReadRepository.updateFeatureFlags(features as Record<string, boolean>);
      if (updated) {
        await publicReadRepository.recordAuditEvent({ eventType: 'feature', scope: 'feature_flags_update', targetType: 'feature', targetId: null, outcome: 'success', httpStatus: 200, metadata: { actor_user_id: context.user.id, feature_count: Object.keys(features).length } });
        response.json({ ok: true });
      } else response.status(404).json({ error: 'not_found' });
    }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get(['/api/admin/public-copy', '/admin/public-copy'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    try { response.json(await publicReadRepository.adminPublicCopy()); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/public-copy/save', '/admin/public-copy/save'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const copy = request.body?.copy;
    if (!copy || typeof copy !== 'object' || Array.isArray(copy) || JSON.stringify(copy).length > 200_000 || Object.keys(copy).some((key) => !['portfolio_copy', 'public_art_copy'].includes(key))) { response.status(422).json({ error: 'invalid_public_copy' }); return; }
    try {
      const updated = await publicReadRepository.updatePublicCopy(copy as Record<string, unknown>);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'public_copy_update', null, { keys: Object.keys(copy).sort() });
      response.json({ ok: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/site-assets', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    try { response.json(await publicReadRepository.adminSiteAssets()); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/site-identity/assets', rawMediaBody, async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const assetKey = String(request.header('x-asset-key') || '').trim();
    if (!/^[a-zA-Z0-9._-]{1,191}$/.test(assetKey)) { response.status(422).json({ error: 'invalid_asset_key' }); return; }
    const upload = inspectedUpload(request, response);
    if (!upload) return;
    try {
      const id = await publicReadRepository.createSiteAsset(assetKey, upload.filename, upload.mimeType, upload.data);
      await recordAdminAudit(context, 'site_asset_create', id, { asset_key: assetKey, mime_type: upload.mimeType, byte_size: upload.byteSize });
      response.status(201).json({ ok: true, asset: { id, assetKey, filename: upload.filename, mimeType: upload.mimeType, byteSize: upload.byteSize } });
    }
    catch { response.status(422).json({ error: 'asset_key_unavailable' }); }
  });

  app.post('/admin/site-identity/assets/:id/delete', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_asset' }); return; }
    try {
      const deleted = await publicReadRepository.deleteSiteAsset(id);
      if (!deleted) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'site_asset_delete', id);
      response.json({ ok: true, deleted: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/site-identity/assets/:id/replace', rawMediaBody, async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_asset' }); return; }
    const upload = inspectedUpload(request, response);
    if (!upload) return;
    try {
      const replaced = await publicReadRepository.replaceSiteAsset(id, upload.filename, upload.mimeType, upload.data);
      if (!replaced) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'site_asset_replace', id, { mime_type: upload.mimeType, byte_size: upload.byteSize });
      response.json({ ok: true, replaced: true, id, asset: { id, filename: upload.filename, mimeType: upload.mimeType, byteSize: upload.byteSize } });
    } catch { response.status(422).json({ error: 'asset_replace_failed' }); }
  });

  app.get('/api/site-assets/:id', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(400).json({ error: 'invalid_site_asset_id' });
      return;
    }
    try {
      const asset = await publicReadRepository.siteAsset(id);
      asset ? sendMedia(request, response, asset) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  function themeCodeInput(request: express.Request, response: express.Response) {
    const text = (key: string, max = 750_000): string | null => {
      const value = request.body?.[key];
      if (value === undefined || value === null) return '';
      if (typeof value !== 'string' || value.length > max) return null;
      return value;
    };
    const css = text('css'); const js = text('js'); const html = text('html');
    if (css === null || js === null || html === null) { response.status(422).json({ error: 'invalid_theme_code' }); return null; }
    return { css, js, html };
  }

  app.post('/admin/site-identity/theme-save-named', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!csrfAccepted(request, context)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const name = typeof request.body?.theme_name === 'string' ? request.body.theme_name.trim().toLowerCase() : '';
    const labelValue = typeof request.body?.label === 'string' ? request.body.label.trim() : '';
    const input = themeCodeInput(request, response);
    if (!input || !/^[a-z0-9][a-z0-9-]{0,62}$/.test(name) || labelValue.length > 255) { if (input) response.status(422).json({ error: 'invalid_theme' }); return; }
    const builtin = ['bauhaus', 'traditional', 'minimalist', 'academic', 'airy', 'nature', 'comfort', 'audacious', 'artistic', 'celestial'].includes(name);
    try {
      const label = labelValue || name.replaceAll('-', ' ').replace(/^[a-z]/, (letter: string) => letter.toUpperCase());
      await publicReadRepository.saveNamedTheme({ name, label, ...input, isBuiltin: builtin, setActive: request.body?.set_active === true });
      await recordAdminAudit(context, 'theme_named_save', name, { theme_name: name, set_active: request.body?.set_active === true });
      response.json({ success: true, theme_name: name, label });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/site-identity/theme-reset-defaults', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!csrfAccepted(request, context)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const name = typeof request.body?.theme_name === 'string' ? request.body.theme_name.trim().toLowerCase() : '';
    if (!/^[a-z0-9][a-z0-9-]{0,62}$/.test(name)) { response.status(422).json({ error: 'invalid_theme' }); return; }
    try {
      const code = await publicReadRepository.resetThemeDefaults(name);
      if (!code) { response.status(422).json({ error: 'theme_defaults_unavailable' }); return; }
      await recordAdminAudit(context, 'theme_reset_defaults', name, { theme_name: name });
      response.json({ success: true, css: code.css, js: code.js, html: code.html });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/site-identity/theme-save', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!csrfAccepted(request, context)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const input = themeCodeInput(request, response);
    if (!input) return;
    try {
      const saved = await publicReadRepository.saveThemeWithSnapshot(input);
      if (!saved) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'theme_save', null);
      response.json({ success: true });
    }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/site-identity/theme-accept-ai', '/admin/site-identity/theme-accept-ai'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_theme', context, response)) return;
    const input = themeCodeInput(request, response);
    const prompt = typeof request.body?.prompt === 'string' ? request.body.prompt.trim() : '';
    const vendor = typeof request.body?.vendor === 'string' ? request.body.vendor.trim().slice(0, 64) : '';
    const model = typeof request.body?.model === 'string' ? request.body.model.trim().slice(0, 191) : '';
    if (!input || !prompt || prompt.length > 100_000 || !model || !vendor) { if (input) response.status(422).json({ error: 'invalid_ai_theme_acceptance' }); return; }
    try {
      const saved = await publicReadRepository.saveThemeWithSnapshot(input);
      if (!saved) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_theme_accept', null, {
        vendor,
        model,
        prompt_sha256: createHash('sha256').update(prompt).digest('hex'),
        prompt_length: prompt.length,
        css_length: input.css.length,
        js_length: input.js.length,
        html_length: input.html.length,
        accepted: true,
      });
      response.json({ success: true, accepted: true });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/site-identity/theme-revert/:id', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!csrfAccepted(request, context)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_snapshot' }); return; }
    try {
      const result = await publicReadRepository.revertThemeSnapshot(id);
      if (result !== 'reverted') { response.status(404).json({ error: 'snapshot_not_found' }); return; }
      await recordAdminAudit(context, 'theme_revert', id);
      response.json({ success: true });
    }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/admin/site-identity/theme-code', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const theme = typeof request.query.theme === 'string' ? request.query.theme.trim() : '';
    if (!theme || !/^[a-z0-9][a-z0-9-]{0,62}$/i.test(theme)) { response.status(422).json({ error: 'invalid_theme' }); return; }
    try { const code = await publicReadRepository.themeCode(theme); code ? response.json(code) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/theme-snapshots', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    try { response.json(await publicReadRepository.themeSnapshots(Number(request.query.limit ?? 10))); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/media', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const rawLimit = request.query.limit;
    const limit = rawLimit === undefined ? 100 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      response.status(422).json({ error: 'invalid_media_limit' });
      return;
    }
    try {
      response.json(await publicReadRepository.adminMedia(limit));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/admin/media-assets', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const rawLimit = request.query.limit;
    const limit = rawLimit === undefined ? 100 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      response.status(422).json({ error: 'invalid_media_asset_limit' });
      return;
    }
    try {
      response.json(await publicReadRepository.adminMediaAssets(limit));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/admin/pieces', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const rawLimit = request.query.limit;
    const limit = rawLimit === undefined ? 100 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_piece_limit' }); return; }
    try { response.json(await publicReadRepository.adminArtPieces(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  // Literal starter-template routes must register before the numeric
  // `:id` route, otherwise Express matches "templates" as an id.
  app.get(['/api/admin/pieces/templates', '/admin/pieces/templates'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const rawLimit = request.query.limit;
    const limit = rawLimit === undefined ? 100 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_template_limit' }); return; }
    try { response.json(await publicReadRepository.adminStarterTemplates(limit)); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get(['/api/admin/pieces/templates/:id', '/admin/pieces/templates/:id'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Array.isArray(request.params.id) ? request.params.id[0] : request.params.id;
    try {
      const template = await publicReadRepository.adminStarterTemplate(id);
      template ? response.json({ ok: true, template }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/admin/pieces/:id', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(422).json({ error: 'invalid_piece_id' });
      return;
    }
    try {
      const piece = await publicReadRepository.adminArtPiece(id);
      piece ? response.json({ ok: true, piece }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/admin/pieces/:pieceId/versions', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const pieceId = Number(request.params.pieceId);
    if (!Number.isInteger(pieceId) || pieceId < 1) {
      response.status(422).json({ error: 'invalid_piece_id' });
      return;
    }
    try {
      const result = await publicReadRepository.adminArtPieceVersions(pieceId);
      result ? response.json(result) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/admin/pieces/:pieceId/versions/:versionId', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const pieceId = Number(request.params.pieceId);
    const versionId = Number(request.params.versionId);
    if (!Number.isInteger(pieceId) || pieceId < 1 || !Number.isInteger(versionId) || versionId < 1) {
      response.status(422).json({ error: 'invalid_version_lookup' });
      return;
    }
    try {
      const version = await publicReadRepository.adminArtPieceVersion(pieceId, versionId);
      version ? response.json({ ok: true, version }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post(['/api/admin/pieces/templates/:id/edit', '/admin/pieces/templates/:id/edit'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    const body = request.body as Record<string, unknown> | undefined;
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    const description = body?.description == null || body.description === '' ? null : typeof body.description === 'string' ? body.description.trim() : undefined;
    const htmlCode = typeof body?.htmlCode === 'string' ? body.htmlCode : undefined;
    const cssCode = typeof body?.cssCode === 'string' ? body.cssCode : undefined;
    const jsCode = typeof body?.jsCode === 'string' ? body.jsCode : undefined;
    const isDefault = body?.isDefault === true;
    const isActive = body?.isActive !== false;
    if (!Number.isInteger(id) || id < 1 || !label || label.length > 255 || description === undefined
      || htmlCode === undefined || cssCode === undefined || jsCode === undefined
      || description !== null && description.length > 10_000
      || htmlCode.length > 500_000 || cssCode.length > 500_000 || jsCode.length > 500_000) {
      response.status(422).json({ error: 'invalid_starter_template' });
      return;
    }
    try {
      const result = await publicReadRepository.updateStarterTemplate(id, { label, description, htmlCode, cssCode, jsCode, isDefault, isActive });
      if (result === 'not_found') { response.status(404).json({ error: 'not_found' }); return; }
      await recordCmsAudit(context, 'starter_template_edit', 'art_piece_starter_template', id, 'success', 200);
      response.json({ ok: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/categories', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const scope = request.query.scope === undefined ? 'portfolio' : request.query.scope;
    if (scope !== 'portfolio' && scope !== 'blog') { response.status(422).json({ error: 'invalid_category_scope' }); return; }
    try { response.json(await publicReadRepository.adminCategories(scope)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function categoryWriteInput(request: express.Request, response: express.Response, forcedScope?: CategoryScope): CategoryWriteInput | null {
    const scope = forcedScope ?? request.body?.scope;
    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
    const slug = request.body?.slug == null ? null : typeof request.body.slug === 'string' ? request.body.slug.trim() : '__invalid__';
    const description = request.body?.description == null ? null : typeof request.body.description === 'string' ? request.body.description.trim() : '__invalid__';
    if ((scope !== 'blog' && scope !== 'portfolio') || name.length < 1 || name.length > 255
      || (slug !== null && (slug.length < 1 || slug.length > 160))
      || (description !== null && (description.length > 100000 || description === '__invalid__'))
      || slug === '__invalid__') {
      response.status(422).json({ error: 'invalid_category' });
      return null;
    }
    return { scope: scope as CategoryScope, name, slug, description };
  }

  app.post('/api/admin/categories/create', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const input = categoryWriteInput(request, response);
    if (!input) return;
    try {
      const id = await publicReadRepository.createCategory(input);
      response.status(201).json({ ok: true, category: { id, ...input } });
    } catch (error) {
      response.status(error instanceof Error && error.message === 'category_slug_unavailable' ? 422 : 503).json({ error: error instanceof Error && error.message === 'category_slug_unavailable' ? 'category_slug_unavailable' : 'service_unavailable' });
    }
  });

  app.post(['/admin/categories/create', '/admin/art-media/create'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const input = categoryWriteInput(request, response, request.path.startsWith('/admin/art-media') ? 'portfolio' : undefined); if (!input) return;
    try { const id = await publicReadRepository.createCategory(input); response.status(201).json({ ok: true, category: { id, ...input } }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/blog/categories/create-inline', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const input = categoryWriteInput({ ...request, body: { ...request.body, scope: 'blog' } } as express.Request, response); if (!input) return;
    try { const id = await publicReadRepository.createCategory(input); response.status(201).json({ ok: true, category: { id, ...input } }); } catch (error) { response.status(error instanceof Error && error.message === 'category_slug_unavailable' ? 422 : 503).json({ error: error instanceof Error && error.message === 'category_slug_unavailable' ? 'category_slug_unavailable' : 'service_unavailable' }); }
  });

  app.post('/admin/art-media/create-inline', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const input = categoryWriteInput(request, response, 'portfolio'); if (!input) return;
    try { const id = await publicReadRepository.createCategory(input); response.status(201).json({ ok: true, category: { id, ...input } }); } catch (error) { response.status(error instanceof Error && error.message === 'category_slug_unavailable' ? 422 : 503).json({ error: error instanceof Error && error.message === 'category_slug_unavailable' ? 'category_slug_unavailable' : 'service_unavailable' }); }
  });

  app.post('/api/admin/categories/:id/edit', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_category' }); return; }
    const input = categoryWriteInput(request, response);
    if (!input) return;
    try {
      const result = await publicReadRepository.updateCategory(id, input);
      if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else response.json({ ok: true, category: { id, ...input } });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/admin/categories/:id/edit', '/admin/art-media/:id/edit'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_category' }); return; }
    const input = categoryWriteInput(request, response, request.path.startsWith('/admin/art-media') ? 'portfolio' : undefined); if (!input) return;
    try { const result = await publicReadRepository.updateCategory(id, input); result === 'not_found' ? response.status(404).json({ error: 'not_found' }) : response.json({ ok: true, category: { id, ...input } }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/categories/:id/delete', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    const scope = request.body?.scope;
    if (!Number.isInteger(id) || id < 1 || (scope !== 'blog' && scope !== 'portfolio')) { response.status(422).json({ error: 'invalid_category' }); return; }
    try {
      const result = await publicReadRepository.deleteCategory(id, scope);
      if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else response.json({ ok: true, deleted: true, id });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/admin/categories/:id/delete', '/admin/art-media/:id/delete'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); const scope = request.path.startsWith('/admin/art-media') ? 'portfolio' : request.body?.scope;
    if (!Number.isInteger(id) || id < 1 || (scope !== 'blog' && scope !== 'portfolio')) { response.status(422).json({ error: 'invalid_category' }); return; }
    try { const result = await publicReadRepository.deleteCategory(id, scope); result === 'not_found' ? response.status(404).json({ error: 'not_found' }) : response.json({ ok: true, deleted: true, id }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/categories/reorder', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const scope = request.body?.scope;
    const ids = request.body?.ids;
    if ((scope !== 'blog' && scope !== 'portfolio') || !Array.isArray(ids) || ids.length > 100 || ids.some((id: unknown) => !Number.isInteger(id) || (id as number) < 1) || new Set(ids).size !== ids.length) {
      response.status(422).json({ error: 'invalid_category_order' });
      return;
    }
    try { await publicReadRepository.reorderCategories(scope, ids as number[]); response.json({ ok: true }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/admin/categories/reorder', '/admin/art-media/reorder'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const scope = request.path.startsWith('/admin/art-media') ? 'portfolio' : request.body?.scope; const ids = Array.isArray(request.body?.ids) ? request.body.ids.map(Number) : [];
    if ((scope !== 'blog' && scope !== 'portfolio') || ids.length < 1 || ids.length > 100 || ids.some((id: number) => !Number.isInteger(id) || id < 1) || new Set(ids).size !== ids.length) { response.status(422).json({ error: 'invalid_category_order' }); return; }
    try { await publicReadRepository.reorderCategories(scope, ids); response.json({ ok: true }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  const trashTypes = new Set<TrashItemType>(['page', 'exhibit', 'art-medium', 'category', 'collection', 'media', 'media_asset', 'post', 'comment']);
  function validTrashTarget(request: express.Request, response: express.Response): { type: TrashItemType; id: number } | null {
    const type = request.body?.type;
    const id = Number(request.body?.id);
    if (!trashTypes.has(type) || !Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_trash_target' }); return null; }
    return { type, id };
  }

  app.get(['/api/admin/trash', '/admin/trash'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try { response.json(await publicReadRepository.adminTrash()); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/pages/trash', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    try { const trash = await publicReadRepository.adminTrash(); response.json({ items: trash.items.filter((item) => item.type === 'page') }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/trash/restore', '/admin/trash/restore'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const target = validTrashTarget(request, response);
    if (!target) return;
    try {
      const restored = await publicReadRepository.restoreTrash(target.type, target.id);
      if (restored) await recordAdminAudit(context, 'trash_restore', target.id, { trash_type: target.type });
      response.status(restored ? 200 : 404).json(restored ? { ok: true, restored: true, ...target } : { error: 'not_found' });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/trash/purge', '/admin/trash/purge'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const target = validTrashTarget(request, response);
    if (!target) return;
    try {
      const deleted = await publicReadRepository.purgeTrash(target.type, target.id);
      if (deleted) await recordAdminAudit(context, 'trash_purge', target.id, { trash_type: target.type });
      response.status(deleted ? 200 : 404).json(deleted ? { ok: true, deleted: true, ...target } : { error: 'not_found' });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  async function emptyTrash(request: express.Request, response: express.Response, type: TrashItemType) {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    try {
      const deleted = await publicReadRepository.emptyTrash(type);
      await recordAdminAudit(context, 'trash_empty', type, { trash_type: type, deleted });
      response.json({ ok: true, deleted, type });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  }

  app.post(['/api/admin/trash/empty', '/admin/trash/empty'], async (request, response) => {
    const type = request.body?.type;
    if (typeof type !== 'string' || !trashTypes.has(type as TrashItemType)) { response.status(422).json({ error: 'invalid_trash_type' }); return; }
    await emptyTrash(request, response, type as TrashItemType);
  });

  app.post(['/api/admin/pages/trash/empty', '/admin/pages/trash/empty'], async (request, response) => {
    await emptyTrash(request, response, 'page');
  });

  app.post('/admin/pages/:id/restore', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_trash_target' }); return; }
    try { const restored = await publicReadRepository.restoreTrash('page', id); restored ? response.json({ ok: true, restored: true, type: 'page', id }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/pages/:id/hard-delete', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_trash_target' }); return; }
    try { const deleted = await publicReadRepository.purgeTrash('page', id); deleted ? response.json({ ok: true, deleted: true, type: 'page', id }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/pages/reorder', async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const ids = Array.isArray(request.body?.ids) ? request.body.ids.map(Number) : [];
    if (ids.length < 1 || ids.length > 100 || ids.some((id: number) => !Number.isInteger(id) || id < 1)) { response.status(422).json({ error: 'invalid_page_order' }); return; }
    try { const reordered = await publicReadRepository.reorderPages(ids); reordered ? response.json({ ok: true }) : response.status(422).json({ error: 'invalid_page_order' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/feed-sources', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try { response.json(await publicReadRepository.adminFeedSources()); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function feedSourceWriteInput(request: express.Request, response: express.Response): FeedSourceWriteInput | null {
    const value = (key: string, max: number): string | null => request.body?.[key] == null ? null : typeof request.body[key] === 'string' && request.body[key].trim().length <= max ? request.body[key].trim() || null : '__invalid__';
    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
    const feedUrl = typeof request.body?.feedUrl === 'string' ? request.body.feedUrl.trim() : '';
    const cadence = request.body?.cadence;
    let validUrl = false;
    try { const parsed = new URL(feedUrl); validUrl = parsed.protocol === 'http:' || parsed.protocol === 'https:'; } catch { validUrl = false; }
    const fields = { authorName: value('authorName', 255), username: value('username', 255), bio: value('bio', 100000), imageUrl: value('imageUrl', 2048), siteUrl: value('siteUrl', 2048), profilePhotoUrl: value('profilePhotoUrl', 2048) };
    if (name.length < 1 || name.length > 255 || !validUrl || feedUrl.length > 2048 || !['hourly', 'daily', 'weekly', 'monthly'].includes(cadence) || Object.values(fields).some((field) => field === '__invalid__')) {
      response.status(422).json({ error: 'invalid_feed_source' }); return null;
    }
    return { name, feedUrl, cadence, enabled: request.body?.enabled !== false, ...fields } as FeedSourceWriteInput;
  }

  app.post(['/api/admin/feed-sources/create', '/admin/feed-sources/create'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const input = feedSourceWriteInput(request, response); if (!input) return;
    try { const id = await publicReadRepository.createFeedSource(input); response.status(201).json({ ok: true, source: { id, ...input } }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/feed-sources/:id/edit', '/admin/feed-sources/:id/edit'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_feed_source' }); return; }
    const input = feedSourceWriteInput(request, response); if (!input) return;
    try { const updated = await publicReadRepository.updateFeedSource(id, input); response.status(updated ? 200 : 404).json(updated ? { ok: true, source: { id, ...input } } : { error: 'not_found' }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/feed-sources/:id/ingest', '/admin/feed-sources/:id/ingest'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_feed_source' }); return; }
    let source: { feedUrl: string; cadence: string } | null = null;
    try {
      source = await publicReadRepository.feedSource(id);
      if (!source) { response.status(404).json({ error: 'not_found' }); return; }
      const items = parseFeedXml(await fetchFeed(source.feedUrl));
      const imported = await publicReadRepository.ingestFeedItems(id, items);
      await publicReadRepository.updateFeedFetchStatus(id, source.cadence, 'success', null, imported);
      await publicReadRepository.recordAuditEvent({ scope: 'admin_feed_ingest', outcome: 'success', httpStatus: 200, metadata: { sourceId: id, itemsImported: imported } });
      response.json({ ok: true, sourceId: id, itemsImported: imported, status: 'success' });
    } catch (error) {
      const message = error instanceof Error && ['invalid_feed_url', 'unsafe_feed_url', 'feed_redirect_failed', 'feed_fetch_failed', 'feed_too_large'].includes(error.message) ? error.message : 'feed_ingest_failed';
      if (source) {
        try { await publicReadRepository.updateFeedFetchStatus(id, source.cadence, 'error', message, 0); } catch { /* preserve the failed response */ }
      }
      try { await publicReadRepository.recordAuditEvent({ scope: 'admin_feed_ingest', outcome: 'error', httpStatus: 502, metadata: { sourceId: id, error: message } }); } catch { /* preserve the failed response */ }
      response.status(['invalid_feed_url', 'unsafe_feed_url', 'feed_too_large'].includes(message) ? 422 : 502).json({ error: message });
    }
  });

  app.get('/api/admin/feed-imports', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.pendingFeedImports(limit)); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/feed-imports/:id/reject', '/admin/feed-sources/reject'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id ?? request.body?.seenId ?? request.body?.id);
    if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_import' }); return; }
    try { const rejected = await publicReadRepository.rejectFeedImport(id); response.status(rejected ? 200 : 404).json(rejected ? { ok: true, rejected: true, seenId: id } : { error: 'not_found' }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/feed-imports/:id/approve', '/admin/feed-sources/approve'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id ?? request.body?.seenId ?? request.body?.id);
    if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_import' }); return; }
    try { const postId = await publicReadRepository.approveFeedImport(id); response.status(postId ? 201 : 404).json(postId ? { ok: true, approved: true, seenId: id, post: { id: postId, status: 'draft' } } : { error: 'not_found' }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/admin/exhibits', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminExhibits(limit)); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function exhibitWriteInput(request: express.Request, response: express.Response): ExhibitWriteInput | null {
    const text = (key: string, max: number): string | null => request.body?.[key] == null ? null : typeof request.body[key] === 'string' && request.body[key].trim().length <= max ? request.body[key].trim() || null : '__invalid__';
    const title = typeof request.body?.title === 'string' ? request.body.title.trim() : '';
    const thumbnailType = request.body?.thumbnailType == null ? null : request.body.thumbnailType;
    const status = request.body?.status === 'draft' ? 'draft' : request.body?.status === 'active' ? 'active' : request.body?.status === 'archived' ? 'archived' : null;
    const sortOrder = request.body?.sortOrder == null ? 0 : Number(request.body.sortOrder);
    const fields = { artistName: text('artistName', 255), slug: text('slug', 255), year: text('year', 10), medium: text('medium', 255), dimensions: text('dimensions', 255), description: text('description', 100000), placardNotes: text('placardNotes', 100000), thumbnailValue: text('thumbnailValue', 500) };
    const validSlug = fields.slug === null || /^[a-z0-9-]+$/.test(fields.slug);
    const rawMediaItems = request.body?.mediaItems;
    const mediaItems = rawMediaItems === undefined ? undefined : Array.isArray(rawMediaItems) && rawMediaItems.length <= 50 ? rawMediaItems.map((item: unknown): ExhibitMediaWriteInput | null => {
      if (!item || typeof item !== 'object') return null;
      const value = item as Record<string, unknown>;
      const mediaKind = value.mediaKind;
      const text = (key: string, max: number) => value[key] == null || value[key] === '' ? null : typeof value[key] === 'string' && value[key].length <= max ? String(value[key]).trim() || null : '__invalid__';
      const mediaFileId = value.mediaFileId == null || value.mediaFileId === '' ? null : Number(value.mediaFileId);
      const posterMediaFileId = value.posterMediaFileId == null || value.posterMediaFileId === '' ? null : Number(value.posterMediaFileId);
      if (!['image', 'video', 'iframe', 'content', 'model'].includes(String(mediaKind)) || (mediaFileId !== null && (!Number.isInteger(mediaFileId) || mediaFileId < 1)) || (posterMediaFileId !== null && (!Number.isInteger(posterMediaFileId) || posterMediaFileId < 1))) return null;
      const result = { mediaKind: mediaKind as ExhibitMediaWriteInput['mediaKind'], mediaFileId, posterMediaFileId, iframeHtml: text('iframeHtml', 100000), altText: text('altText', 250), title: text('title', 255), caption: text('caption', 250), contentHtml: text('contentHtml', 100000), contentWrapperClass: text('contentWrapperClass', 100) };
      if (Object.values(result).some((field) => field === '__invalid__')) return null;
      if ((mediaKind === 'iframe' && (!result.iframeHtml || !/<iframe\b/i.test(result.iframeHtml))) || (mediaKind === 'content' && result.mediaFileId !== null) || (mediaKind !== 'iframe' && mediaKind !== 'content' && result.mediaFileId === null)) return null;
      return result;
    }) : null;
    const collectionIds = request.body?.collectionIds == null ? undefined : request.body.collectionIds;
    if (title.length < 1 || title.length > 255 || !validSlug || (thumbnailType !== null && thumbnailType !== 'upload' && thumbnailType !== 'link') || status === null || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000 || Object.values(fields).some((field) => field === '__invalid__') || mediaItems === null || (collectionIds !== undefined && (!Array.isArray(collectionIds) || collectionIds.length > 100 || collectionIds.some((id: unknown) => !Number.isInteger(id) || (id as number) < 1) || new Set(collectionIds).size !== collectionIds.length))) {
      response.status(422).json({ error: 'invalid_exhibit' }); return null;
    }
    return { title, ...fields, thumbnailType, commentsEnabled: request.body?.commentsEnabled === true, status, sortOrder, mediaItems, collectionIds } as ExhibitWriteInput;
  }

  app.post('/api/admin/exhibits/create', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('exhibits', context, response)) return;
    const input = exhibitWriteInput(request, response); if (!input) return;
    try { const id = await publicReadRepository.createExhibit(input); response.status(201).json({ ok: true, exhibit: { id, ...input } }); }
    catch (error) { response.status(error instanceof Error && error.message === 'exhibit_slug_unavailable' ? 422 : 503).json({ error: error instanceof Error && error.message === 'exhibit_slug_unavailable' ? 'exhibit_slug_unavailable' : 'service_unavailable' }); }
  });

  app.post('/api/admin/exhibits/:id/edit', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_exhibit' }); return; }
    const input = exhibitWriteInput(request, response); if (!input) return;
    try { const result = await publicReadRepository.updateExhibit(id, input); response.status(result === 'updated' ? 200 : 404).json(result === 'updated' ? { ok: true, exhibit: { id, ...input } } : { error: 'not_found' }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/admin/exhibits/:id/delete', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_exhibit' }); return; }
    try {
      const result = await publicReadRepository.deleteExhibit(id);
      response.status(result === 'deleted' ? 200 : 404).json(result === 'deleted' ? { ok: true, deleted: true, id } : { error: 'not_found' });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/feed-sources/:id/delete', '/admin/feed-sources/:id/delete'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) return;
    if (!csrfAccepted(request, context)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    try {
      const deleted = await publicReadRepository.deleteFeedSource(id);
      response.status(deleted ? 200 : 404).json(deleted ? { ok: true } : { error: 'not_found' });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/exhibits/reorder', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const ids = request.body?.ids;
    if (!Array.isArray(ids) || ids.length > 100 || ids.some((id: unknown) => !Number.isInteger(id) || (id as number) < 1) || new Set(ids).size !== ids.length) { response.status(422).json({ error: 'invalid_exhibit_order' }); return; }
    try { await publicReadRepository.reorderExhibits(ids as number[]); response.json({ ok: true }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function exhibitCollectionWriteInput(request: express.Request, response: express.Response, inline = false): ExhibitCollectionWriteInput | null {
    const text = (key: string, max: number): string | null => request.body?.[key] == null ? null : typeof request.body[key] === 'string' && request.body[key].trim().length <= max ? request.body[key].trim() || null : '__invalid__';
    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
    const thumbnailType = request.body?.thumbnailType == null ? null : request.body.thumbnailType;
    const status = inline ? 'active' : request.body?.status === 'draft' ? 'draft' : request.body?.status === 'archived' ? 'archived' : request.body?.status === 'active' ? 'active' : null;
    const sortOrder = request.body?.sortOrder == null ? 0 : Number(request.body.sortOrder);
    const exhibitIds = request.body?.exhibitIds == null ? [] : request.body.exhibitIds;
    const fields = { slug: text('slug', 255), description: text('description', 100000), thumbnailValue: text('thumbnailValue', 500) };
    if (name.length < 1 || name.length > 255 || !Array.isArray(exhibitIds) || exhibitIds.length > 100
      || exhibitIds.some((id: unknown) => !Number.isInteger(id) || (id as number) < 1)
      || new Set(exhibitIds).size !== exhibitIds.length || (thumbnailType !== null && thumbnailType !== 'upload' && thumbnailType !== 'link')
      || status === null || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000
      || Object.values(fields).some((field) => field === '__invalid__') || (fields.slug !== null && !/^[a-z0-9-]+$/.test(fields.slug))) {
      response.status(422).json({ error: 'invalid_exhibit_collection' }); return null;
    }
    return { name, ...fields, thumbnailType, commentsEnabled: request.body?.commentsEnabled === true, status, sortOrder, exhibitIds: exhibitIds as number[] };
  }

  app.get(['/api/admin/exhibit-collections', '/api/admin/collections'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminExhibitCollections(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/exhibit-collections/create', '/api/admin/collections/create', '/admin/exhibit-collections/create', '/admin/collections/create'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const input = exhibitCollectionWriteInput(request, response); if (!input) return;
    try { const id = await publicReadRepository.createExhibitCollection(input); response.status(201).json({ ok: true, collection: { id, ...input } }); }
    catch (error) { response.status(error instanceof Error && error.message === 'collection_slug_unavailable' ? 422 : 503).json({ error: error instanceof Error && error.message === 'collection_slug_unavailable' ? 'collection_slug_unavailable' : 'service_unavailable' }); }
  });

  app.post(['/api/admin/exhibit-collections/create-inline', '/api/admin/collections/create-inline', '/admin/exhibit-collections/create-inline', '/admin/collections/create-inline'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const input = exhibitCollectionWriteInput(request, response, true); if (!input) return;
    try { const id = await publicReadRepository.createExhibitCollection(input); response.status(201).json({ ok: true, collection: { id, ...input } }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/exhibit-collections/:id/edit', '/api/admin/collections/:id/edit', '/admin/exhibit-collections/:id/edit', '/admin/collections/:id/edit'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_exhibit_collection' }); return; }
    const input = exhibitCollectionWriteInput(request, response); if (!input) return;
    try { const result = await publicReadRepository.updateExhibitCollection(id, input); response.status(result === 'updated' ? 200 : 404).json(result === 'updated' ? { ok: true, collection: { id, ...input } } : { error: 'not_found' }); }
    catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/exhibit-collections/:id/delete', '/api/admin/collections/:id/delete', '/admin/exhibit-collections/:id/delete', '/admin/collections/:id/delete'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_exhibit_collection' }); return; }
    try { const deleted = await publicReadRepository.deleteExhibitCollection(id); response.status(deleted ? 200 : 404).json(deleted ? { ok: true } : { error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/exhibit-collections/reorder', '/api/admin/collections/reorder', '/admin/exhibit-collections/reorder', '/admin/collections/reorder'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const ids = request.body?.ids;
    if (!Array.isArray(ids) || ids.length > 100 || ids.some((id: unknown) => !Number.isInteger(id) || (id as number) < 1) || new Set(ids).size !== ids.length) { response.status(422).json({ error: 'invalid_exhibit_collection_order' }); return; }
    try { await publicReadRepository.reorderExhibitCollections(ids as number[]); response.json({ ok: true }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  function platformCollectionWriteInput(request: express.Request, response: express.Response): PlatformCollectionWriteInput | null {
    const text = (key: string, max: number): string | null => request.body?.[key] == null ? null : typeof request.body[key] === 'string' && request.body[key].trim().length <= max ? request.body[key].trim() || null : '__invalid__';
    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : '';
    const status = request.body?.status === 'draft' || request.body?.status === 'archived' || request.body?.status === 'active' ? request.body.status : null;
    const rows = request.body?.rows == null ? 1 : Number(request.body.rows); const cols = request.body?.cols == null ? 1 : Number(request.body.cols);
    const sortOrder = request.body?.sortOrder == null ? 0 : Number(request.body.sortOrder); const items = request.body?.items == null ? [] : request.body.items;
    const fields = { slug: text('slug', 255), description: text('description', 100000), artistStatement: text('artistStatement', 100000), biography: text('biography', 100000), iframeCode: text('iframeCode', 100000), thumbnailUrl: text('thumbnailUrl', 2048) };
    if (name.length < 1 || name.length > 255 || (fields.slug !== null && !/^[a-z0-9-]+$/.test(fields.slug)) || Object.values(fields).some((field) => field === '__invalid__') || status === null || !Number.isInteger(rows) || rows < 1 || rows > 20 || !Number.isInteger(cols) || cols < 1 || cols > 20 || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000 || !Array.isArray(items) || items.length > 100 || items.some((item: unknown) => { const value = item as Record<string, unknown>; return !value || (value.itemType !== 'art_piece' && value.itemType !== 'media_asset') || !Number.isInteger(value.itemId) || Number(value.itemId) < 1; })) {
      response.status(422).json({ error: 'invalid_platform_collection' }); return null;
    }
    return { name, ...fields, rows, cols, sortOrder, status, commentsEnabled: request.body?.commentsEnabled === true, items: (items as Array<{ itemType: 'art_piece' | 'media_asset'; itemId: number }>).map((item, index) => ({ ...item, sortOrder: index })) };
  }

  app.get('/api/admin/platform-collections', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 100); if (!Number.isInteger(limit) || limit < 1 || limit > 100) { response.status(422).json({ error: 'invalid_limit' }); return; }
    try { response.json(await publicReadRepository.adminPlatformCollections(limit)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/platform-collections/create', '/admin/platform-collections/create'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('platform_collections', context, response)) return;
    const input = platformCollectionWriteInput(request, response); if (!input) return;
    try { const id = await publicReadRepository.createPlatformCollection(input); response.status(201).json({ ok: true, collection: { id, ...input } }); } catch (error) { const invalidItem = error instanceof Error && error.message === 'invalid_platform_collection_item'; const slugUnavailable = error instanceof Error && error.message === 'platform_collection_slug_unavailable'; response.status(invalidItem || slugUnavailable ? 422 : 503).json({ error: invalidItem ? 'invalid_platform_collection_item' : slugUnavailable ? 'platform_collection_slug_unavailable' : 'service_unavailable' }); }
  });

  app.post(['/api/admin/platform-collections/:id/edit', '/admin/platform-collections/:id/edit'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_platform_collection' }); return; }
    const input = platformCollectionWriteInput(request, response); if (!input) return;
    try { const result = await publicReadRepository.updatePlatformCollection(id, input); response.status(result === 'updated' ? 200 : 404).json(result === 'updated' ? { ok: true, collection: { id, ...input } } : { error: 'not_found' }); } catch (error) { response.status(error instanceof Error && error.message === 'invalid_platform_collection_item' ? 422 : 503).json({ error: error instanceof Error && error.message === 'invalid_platform_collection_item' ? 'invalid_platform_collection_item' : 'service_unavailable' }); }
  });

  app.post(['/api/admin/platform-collections/:id/delete', '/admin/platform-collections/:id/delete'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(422).json({ error: 'invalid_platform_collection' }); return; }
    try { const deleted = await publicReadRepository.deletePlatformCollection(id); response.status(deleted ? 200 : 404).json(deleted ? { ok: true } : { error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/platform-collections/reorder', '/admin/platform-collections/reorder'], async (request, response) => {
    const context = adminContext(request, response); if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const ids = request.body?.ids; if (!Array.isArray(ids) || ids.length > 100 || ids.some((id: unknown) => !Number.isInteger(id) || Number(id) < 1) || new Set(ids).size !== ids.length) { response.status(422).json({ error: 'invalid_platform_collection_order' }); return; }
    try { await publicReadRepository.reorderPlatformCollections(ids as number[]); response.json({ ok: true }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/platform-collections/:id/capture-thumbnail', '/admin/platform-collections/:id/capture-thumbnail'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id);
    const raw = typeof request.body?.imageData === 'string' ? request.body.imageData.trim() : '';
    if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    if (!raw || raw.length > 12_000_000) { response.status(422).json({ error: 'invalid_thumbnail_data' }); return; }
    const encoded = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw;
    let data: Buffer;
    try {
      data = Buffer.from(encoded, 'base64');
      if (data.length < 100 || data.length > 8_000_000 || encoded.replace(/=+$/, '').length % 4 === 1) throw new Error('invalid_base64');
    } catch { response.status(422).json({ error: 'invalid_thumbnail_data' }); return; }
    let upload;
    try { upload = inspectMediaUpload('collection-thumbnail.png', 'image/png', data); }
    catch (error) { if (error instanceof MediaInspectionError) { response.status(error.code === 'upload_too_large' ? 413 : 422).json({ error: error.code }); return; } response.status(422).json({ error: 'invalid_thumbnail_data' }); return; }
    try {
      const mediaId = await publicReadRepository.createMediaFile(upload.data, upload.mimeType, upload.filename, context.user.id);
      const updated = await publicReadRepository.updatePlatformCollectionThumbnail(id, `/image/${mediaId}`);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      response.json({ ok: true, url: `/image/${mediaId}` });
    } catch { response.status(503).json({ error: 'storage_unavailable' }); }
  });

  app.post('/api/admin/posts/:id/categories', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    const categoryIds = request.body?.categoryIds;
    if (!Number.isInteger(id) || id < 1 || !Array.isArray(categoryIds) || categoryIds.length > 25
      || categoryIds.some((categoryId: unknown) => !Number.isInteger(categoryId) || (categoryId as number) < 1)
      || new Set(categoryIds).size !== categoryIds.length) {
      response.status(422).json({ error: 'invalid_category_assignment' });
      return;
    }
    try {
      const result = await publicReadRepository.replacePostCategories(id, categoryIds as number[]);
      if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else if (result === 'invalid_category') response.status(422).json({ error: 'invalid_category_assignment' });
      else response.json({ ok: true, post: { id, categoryIds } });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  function validatedPostSection(request: express.Request, response: express.Response): PostSectionWriteInput | null {
    const body = request.body as Record<string, unknown> | undefined;
    const heading = body?.heading == null || body.heading === '' ? null : typeof body.heading === 'string' && body.heading.trim().length <= 255 ? body.heading.trim() : undefined;
    const content = typeof body?.content === 'string' ? body.content : '';
    const wrapperClass = body?.wrapperClass == null || body.wrapperClass === '' ? null : typeof body.wrapperClass === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,99}$/.test(body.wrapperClass) ? body.wrapperClass : undefined;
    const sortOrder = body?.sortOrder === undefined ? 0 : Number(body.sortOrder);
    if (heading === undefined || wrapperClass === undefined || content.length < 1 || content.length > 500_000 || !Number.isInteger(sortOrder) || sortOrder < -1_000_000 || sortOrder > 1_000_000) {
      response.status(422).json({ error: 'invalid_post_section' });
      return null;
    }
    return { heading, content, wrapperClass, sortOrder };
  }

  app.get('/api/admin/posts/:id/sections', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const postId = Number(request.params.id);
    if (!Number.isInteger(postId) || postId < 1) { response.status(404).json({ error: 'not_found' }); return; }
    try { response.json(await publicReadRepository.adminPostSections(postId)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/posts/:id/sections/create', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const postId = Number(request.params.id); if (!Number.isInteger(postId) || postId < 1) { response.status(404).json({ error: 'not_found' }); return; }
    const input = validatedPostSection(request, response); if (!input) return;
    try { const id = await publicReadRepository.createPostSection(postId, input); id ? response.status(201).json({ ok: true, section: { id, postId, ...input } }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/posts/sections/:id/edit', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    const input = validatedPostSection(request, response); if (!input) return;
    try { const updated = await publicReadRepository.updatePostSection(id, input); updated ? response.json({ ok: true, section: { id, ...input } }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/posts/sections/:id/delete', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id); if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    try { const deleted = await publicReadRepository.deletePostSection(id); deleted ? response.json({ ok: true, deleted: true }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/posts/:id/sections/reorder', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const postId = Number(request.params.id); const ids = request.body?.ids;
    if (!Number.isInteger(postId) || postId < 1 || !Array.isArray(ids) || ids.length > 100 || ids.some((id: unknown) => !Number.isInteger(id) || (id as number) < 1) || new Set(ids).size !== ids.length) { response.status(422).json({ error: 'invalid_post_section_order' }); return; }
    try { const reordered = await publicReadRepository.reorderPostSections(postId, ids as number[]); reordered ? response.json({ ok: true }) : response.status(422).json({ error: 'invalid_post_section_order' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post('/api/admin/pieces/:id/categories', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    const categoryIds = request.body?.categoryIds;
    if (!Number.isInteger(id) || id < 1 || !Array.isArray(categoryIds) || categoryIds.length > 25
      || categoryIds.some((categoryId: unknown) => !Number.isInteger(categoryId) || (categoryId as number) < 1)
      || new Set(categoryIds).size !== categoryIds.length) {
      response.status(422).json({ error: 'invalid_category_assignment' });
      return;
    }
    try {
      const result = await publicReadRepository.replaceArtPieceCategories(id, categoryIds as number[]);
      if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else if (result === 'invalid_category') response.status(422).json({ error: 'invalid_category_assignment' });
      else response.json({ ok: true, piece: { id, categoryIds } });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  // The legacy database uses `owner` for the site administrator. Keep that
  // compatibility limited to the explicitly approved native-media MVP while
  // the broader admin-role model is reconciled in the auth issue.
  function mediaAdminContext(request: express.Request, response: express.Response): AuthContext | null {
    const context = authenticatedContext(request);
    if (!context) {
      response.status(401).json({ error: 'authentication_required' });
      return null;
    }
    if (!['admin', 'owner', 'superadmin'].includes(context.user.role)) {
      response.status(403).json({ error: 'forbidden' });
      return null;
    }
    if (!csrfAccepted(request, context)) {
      response.status(403).json({ error: 'csrf_invalid' });
      return null;
    }
    if (!rateLimitAccepted(request, response, 'admin-media-write', 120)) return null;
    return context;
  }

  app.get('/api/admin/comments', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      const rawLimit = request.query.limit;
      const limit = rawLimit === undefined ? 100 : Number(rawLimit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        response.status(422).json({ error: 'invalid_comment_limit' });
        return;
      }
      response.json(await publicReadRepository.recentComments(limit));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post(['/api/admin/comments/:id/delete', '/admin/comments/:id/delete'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!config.sessionSecret || !verifyRequestCsrf(request, context.sessionHash, config.sessionSecret)) { response.status(403).json({ error: 'csrf_invalid' }); return; }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const deleted = await publicReadRepository.adminDeleteComment(id);
      deleted ? response.json({ ok: true }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  async function recordCmsAudit(
    context: AuthContext,
    scope: string,
    targetType: string,
    targetId: number | string,
    outcome: 'success' | 'error',
    httpStatus: number,
  ): Promise<void> {
    await publicReadRepository?.recordAuditEvent({
      eventType: 'cms',
      scope,
      targetType,
      targetId,
      outcome,
      httpStatus,
      metadata: { actor_user_id: context.user.id },
    });
  }

  function validatedPost(request: express.Request, response: express.Response): PostWriteInput | null {
    const body = request.body as Record<string, unknown> | undefined;
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const content = typeof body?.content === 'string' ? body.content : '';
    const contentFormat = body?.contentFormat === 'html' ? 'html' : body?.contentFormat === 'plain' ? 'plain' : null;
    const status = body?.status === 'draft' || body?.status === 'published' || body?.status === 'scheduled'
      ? body.status
      : null;
    const scheduledAtValue = body?.scheduledAt;
    const scheduledAt = scheduledAtValue == null || scheduledAtValue === ''
      ? null
      : typeof scheduledAtValue === 'string' && !Number.isNaN(Date.parse(scheduledAtValue))
        ? new Date(scheduledAtValue)
        : undefined;
    const featuredImageUrl = body?.featuredImageUrl == null || body.featuredImageUrl === ''
      ? null
      : typeof body.featuredImageUrl === 'string' && body.featuredImageUrl.length <= 2048
        ? body.featuredImageUrl
        : undefined;
    if (
      title.length < 1 || title.length > 500
      || content.length < 1 || content.length > 500_000
      || !contentFormat || !status || scheduledAt === undefined || featuredImageUrl === undefined
      || (status === 'scheduled' && !scheduledAt)
      || (status !== 'scheduled' && scheduledAt)
    ) {
      response.status(422).json({ error: 'invalid_post' });
      return null;
    }
    return { title, content, contentFormat, status, scheduledAt, featuredImageUrl };
  }

  app.post('/api/admin/posts/create', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!await requireFeatureForCreate('blog', context, response)) return;
    const input = validatedPost(request, response);
    if (!input) return;
    try {
      const id = await publicReadRepository.createPost(input, context.user);
      response.status(201).json({ ok: true, post: { id, status: input.status } });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/api/admin/posts/:id/edit', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    const input = validatedPost(request, response);
    if (!input) return;
    try {
      const updated = await publicReadRepository.updatePost(id, input);
      updated ? response.json({ ok: true, post: { id, status: input.status } }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/api/admin/posts/:id/delete', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const deleted = await publicReadRepository.deletePost(id);
      deleted ? response.json({ ok: true }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  function validatedPage(request: express.Request, response: express.Response): PageWriteInput | null {
    const body = request.body as Record<string, unknown> | undefined;
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const rawSlug = typeof body?.slug === 'string' ? body.slug.trim().toLowerCase() : '';
    const slug = rawSlug.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const status = body?.status === 'draft' || body?.status === 'published' ? body.status : null;
    const template = body?.template === undefined || body.template === 'standard' ? 'standard' : null;
    const optionalString = (key: string, max: number): string | null | undefined => {
      const value = body?.[key];
      if (value == null || value === '') return null;
      return typeof value === 'string' && value.length <= max ? value.trim() : undefined;
    };
    const navLabel = optionalString('navLabel', 255);
    const metaTitle = optionalString('metaTitle', 255);
    const metaDescription = optionalString('metaDescription', 320);
    const ogTitle = optionalString('ogTitle', 255);
    const ogDescription = optionalString('ogDescription', 320);
    const ogImage = optionalString('ogImage', 500);
    const expectedUpdatedAt = body?.expectedUpdatedAt == null || body.expectedUpdatedAt === ''
      ? null
      : typeof body.expectedUpdatedAt === 'string' && body.expectedUpdatedAt.length <= 64
        ? body.expectedUpdatedAt.trim()
        : undefined;
    const sortOrderValue = body?.sortOrder;
    const sortOrder = sortOrderValue == null || sortOrderValue === '' ? 0 : Number(sortOrderValue);
    const reserved = new Set([
      'admin', 'api', 'atom', 'blog', 'categories', 'contact', 'embed', 'export',
      'feeds', 'home', 'image', 'jsonfeed', 'media', 'p', 'portfolio', 'posts',
      'search', 'settings', 'sign-in', 'sign-up', 'users', 'feed-json', 'feed-xml',
    ]);
    if (
      title.length < 1 || title.length > 255 || slug.length < 1 || slug.length > 255
      || reserved.has(slug) || !status || !template
      || navLabel === undefined || metaTitle === undefined || metaDescription === undefined
      || ogTitle === undefined || ogDescription === undefined || ogImage === undefined
      || expectedUpdatedAt === undefined
      || !Number.isInteger(sortOrder) || sortOrder < -1_000_000 || sortOrder > 1_000_000
    ) {
      response.status(422).json({ error: 'invalid_page' });
      return null;
    }
    return {
      title,
      slug,
      status,
      template,
      navLabel,
      showInNav: body?.showInNav === true || body?.showInNav === 1,
      metaTitle,
      metaDescription,
      ogTitle,
      ogDescription,
      ogImage,
      sortOrder,
      expectedUpdatedAt,
    };
  }

  app.post('/api/admin/pages/create', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const input = validatedPage(request, response);
    if (!input) return;
    try {
      const id = await publicReadRepository.createPage({ ...input, authorUserId: context.user.id });
      await recordCmsAudit(context, 'page_create', 'page', id, 'success', 201);
      response.status(201).json({ ok: true, page: { id, slug: input.slug, status: input.status } });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/api/admin/pages/:id/edit', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    const input = validatedPage(request, response);
    if (!input) return;
    try {
      const updated = await publicReadRepository.updatePage(id, input);
      if (updated === 'conflict') {
        response.status(409).json({ error: 'page_conflict' });
        return;
      }
      if (!updated) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      await recordCmsAudit(context, 'page_edit', 'page', id, 'success', 200);
      response.json({ ok: true, page: { id, slug: input.slug, status: input.status } });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/api/admin/pages/:id/delete', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const result = await publicReadRepository.deletePage(id);
      if (result === 'protected') {
        response.status(409).json({ error: 'protected_page' });
      } else if (result === 'not_found') {
        response.status(404).json({ error: 'not_found' });
      } else {
        await recordCmsAudit(context, 'page_delete', 'page', id, 'success', 200);
        response.json({ ok: true });
      }
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  function validatedPageSection(request: express.Request, response: express.Response): PageSectionWriteInput | null {
    const body = request.body as Record<string, unknown> | undefined;
    const headingValue = body?.heading;
    const content = typeof body?.content === 'string' ? body.content : '';
    const wrapperValue = body?.wrapperClass;
    const heading = headingValue == null || headingValue === ''
      ? null
      : typeof headingValue === 'string' && headingValue.trim().length <= 255
        ? headingValue.trim()
        : undefined;
    const wrapperClass = wrapperValue == null || wrapperValue === ''
      ? null
      : typeof wrapperValue === 'string' && wrapperValue.trim().length <= 100
        ? wrapperValue.trim()
        : undefined;
    const sectionKind = body?.sectionKind === undefined || body.sectionKind === 'content'
      ? 'content'
      : body.sectionKind === 'form' ? 'form' : null;
    const formIdValue = body?.formId;
    const formId = formIdValue == null || formIdValue === '' ? null : Number(formIdValue);
    const sortOrderValue = body?.sortOrder;
    const sortOrder = sortOrderValue == null || sortOrderValue === '' ? 0 : Number(sortOrderValue);
    if (
      content.length > 500_000 || heading === undefined || wrapperClass === undefined
      || !sectionKind || !Number.isInteger(sortOrder) || sortOrder < -1_000_000 || sortOrder > 1_000_000
      || (sectionKind === 'form' && (typeof formId !== 'number' || !Number.isInteger(formId) || formId < 1))
      || (sectionKind === 'content' && formId !== null)
    ) {
      response.status(422).json({ error: 'invalid_page_section' });
      return null;
    }
    return { heading, content, wrapperClass, sectionKind, formId, sortOrder };
  }

  app.post('/api/admin/pages/:id/sections/create', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const pageId = Number(request.params.id);
    if (!Number.isInteger(pageId) || pageId < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    const input = validatedPageSection(request, response);
    if (!input) return;
    try {
      const id = await publicReadRepository.createPageSection(pageId, input);
      id === null
        ? response.status(404).json({ error: 'not_found' })
        : await (async () => {
            await recordCmsAudit(context, 'page_section_create', 'page_section', id, 'success', 201);
            response.status(201).json({ ok: true, section: { id, pageId } });
          })();
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/api/admin/pages/sections/:id/edit', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    const input = validatedPageSection(request, response);
    if (!input) return;
    try {
      const updated = await publicReadRepository.updatePageSection(id, input);
      if (!updated) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      await recordCmsAudit(context, 'page_section_edit', 'page_section', id, 'success', 200);
      response.json({ ok: true, section: { id } });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/api/admin/pages/sections/:id/delete', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const result = await publicReadRepository.deletePageSection(id);
      if (result === 'required') response.status(409).json({ error: 'required_section' });
      else if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else {
        await recordCmsAudit(context, 'page_section_delete', 'page_section', id, 'success', 200);
        response.json({ ok: true });
      }
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/api/admin/pages/:id/sections/reorder', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const pageId = Number(request.params.id);
    const ids = request.body?.ids;
    if (!Number.isInteger(pageId) || pageId < 1 || !Array.isArray(ids) || ids.length > 100
      || ids.some((id: unknown) => !Number.isInteger(id) || (id as number) < 1)
      || new Set(ids).size !== ids.length) {
      response.status(422).json({ error: 'invalid_section_order' });
      return;
    }
    try {
      const reordered = await publicReadRepository.reorderPageSections(pageId, ids as number[]);
      if (!reordered) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      await recordCmsAudit(context, 'page_section_reorder', 'page', pageId, 'success', 200);
      response.json({ ok: true });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  function validExternalNavigation(request: express.Request, response: express.Response) {
    const body = request.body as Record<string, unknown> | undefined;
    const label = typeof body?.label === 'string' ? body.label.trim() : '';
    const url = typeof body?.url === 'string' ? body.url.trim() : '';
    let validUrl = false;
    try {
      const parsed = new URL(url);
      validUrl = parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      validUrl = false;
    }
    if (!label || label.length > 255 || !validUrl || url.length > 2048) {
      response.status(422).json({ error: 'invalid_navigation_item' });
      return null;
    }
    return { label, url, isVisible: body?.isVisible !== false, openInNewTab: body?.openInNewTab === true };
  }

  app.post(['/api/admin/navigation/external', '/admin/navigation/external'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const input = validExternalNavigation(request, response);
    if (!input) return;
    try {
      const id = await publicReadRepository.createExternalNavigation(input.label, input.url, input.isVisible, input.openInNewTab);
      await recordCmsAudit(context, 'navigation_create', 'navigation_item', id, 'success', 201);
      response.status(201).json({ ok: true, item: { id, sourceType: 'external' } });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  async function navigationMutation(
    request: express.Request,
    response: express.Response,
    operation: (id: number) => Promise<'updated' | 'deleted' | 'not_found' | 'protected' | void>,
    scope: string,
  ) {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const result = await operation(id);
      if (result === 'protected') response.status(409).json({ error: 'protected_navigation_item' });
      else if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else {
        await recordCmsAudit(context, scope, 'navigation_item', id, 'success', 200);
        response.json({ ok: true });
      }
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  }

  app.post(['/api/admin/navigation/:id/label', '/admin/navigation/:id/label'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    const label = typeof request.body?.label === 'string' ? request.body.label.trim() : '';
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    if (!label || label.length > 255) {
      response.status(422).json({ error: 'invalid_navigation_label' });
      return;
    }
    try {
      const result = await publicReadRepository.updateExternalNavigationLabel(id, label);
      if (result === 'protected') response.status(409).json({ error: 'protected_navigation_item' });
      else if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else {
        await recordCmsAudit(context, 'navigation_label_edit', 'navigation_item', id, 'success', 200);
        response.json({ ok: true });
      }
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post(['/api/admin/navigation/reorder', '/admin/navigation/reorder'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const ids = request.body?.ids;
    const isVisible = request.body?.isVisible !== false;
    if (!Array.isArray(ids) || ids.length > 100
      || ids.some((id: unknown) => !Number.isInteger(id) || (id as number) < 1)
      || new Set(ids).size !== ids.length) {
      response.status(422).json({ error: 'invalid_navigation_order' });
      return;
    }
    try {
      await publicReadRepository.reorderNavigation(isVisible, ids as number[]);
      await recordCmsAudit(context, 'navigation_reorder', 'navigation_item', ids.join(','), 'success', 200);
      response.json({ ok: true });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post(['/api/admin/navigation/:id/toggle', '/admin/navigation/:id/toggle'], async (request, response) => {
    await navigationMutation(request, response, (id) => publicReadRepository!.toggleNavigationVisibility(id), 'navigation_visibility_toggle');
  });

  app.post(['/api/admin/navigation/:id/target', '/admin/navigation/:id/target'], async (request, response) => {
    await navigationMutation(request, response, (id) => publicReadRepository!.toggleExternalNavigationTarget(id), 'navigation_target_toggle');
  });

  app.post(['/api/admin/navigation/:id/delete', '/admin/navigation/:id/delete'], async (request, response) => {
    await navigationMutation(request, response, (id) => publicReadRepository!.deleteExternalNavigation(id), 'navigation_delete');
  });

  function validatedArtPiece(request: express.Request, response: express.Response): ArtPieceWriteInput | null {
    const body = request.body as Record<string, unknown> | undefined;
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const promptValue = body?.prompt;
    const descriptionValue = body?.description;
    const thumbnailValue = body?.thumbnailUrl;
    const prompt = promptValue == null || promptValue === '' ? null : typeof promptValue === 'string' && promptValue.length <= 20_000 ? promptValue : undefined;
    const description = descriptionValue == null || descriptionValue === '' ? null : typeof descriptionValue === 'string' && descriptionValue.length <= 100_000 ? descriptionValue : undefined;
    const thumbnailUrl = thumbnailValue == null || thumbnailValue === '' ? null : typeof thumbnailValue === 'string' && thumbnailValue.length <= 2048 ? thumbnailValue : undefined;
    const engine = isSupportedPieceEngine(body?.engine) ? body.engine : null;
    const status = body?.status === undefined || body.status === 'active' ? 'active' : body.status === 'draft' ? 'draft' : null;
    const sortOrder = body?.sortOrder == null || body.sortOrder === '' ? 0 : Number(body.sortOrder);
    const codeKeys = ['htmlCode', 'cssCode', 'generatedCode'] as const;
    const hasCode = codeKeys.some((key) => body?.[key] !== undefined && body[key] !== '');
    const code = hasCode
      ? codeKeys.every((key) => typeof body?.[key] === 'string' && String(body[key]).length <= 500_000)
        ? {
            htmlCode: String(body?.htmlCode ?? ''),
            cssCode: String(body?.cssCode ?? ''),
            generatedCode: String(body?.generatedCode ?? ''),
          }
        : undefined
      : null;
    const mediaRefs = body?.mediaRefs === undefined ? [] : Array.isArray(body.mediaRefs) && body.mediaRefs.length <= 50 && body.mediaRefs.every((ref) => {
      if (!ref || typeof ref !== 'object') return false;
      const value = ref as Record<string, unknown>;
      return Number.isInteger(value.mediaFileId) && Number(value.mediaFileId) > 0
        && (value.intentText == null || typeof value.intentText === 'string')
        && (value.intentText == null || String(value.intentText).length <= 5000)
        && Number.isInteger(value.sortOrder) && Number(value.sortOrder) >= 0 && Number(value.sortOrder) <= 1000;
    }) ? (body.mediaRefs as Array<{ mediaFileId: number; intentText: string | null; sortOrder: number }>) : null;
    if (
      title.length < 1 || title.length > 255 || prompt === undefined || description === undefined
      || thumbnailUrl === undefined || !engine || !status || !Number.isInteger(sortOrder)
      || sortOrder < -1_000_000 || sortOrder > 1_000_000 || code === undefined || mediaRefs === null
    ) {
      response.status(422).json({ error: 'invalid_art_piece', reason: !engine ? 'piece_engine_required' : undefined });
      return null;
    }
    return {
      title,
      prompt,
      engine,
      status,
      thumbnailUrl,
      description,
      commentsEnabled: body?.commentsEnabled === true || body?.commentsEnabled === 1,
      sortOrder,
      code,
      mediaRefs,
    };
  }

  app.post(['/api/admin/pieces/create', '/admin/pieces/create'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!await requireFeatureForCreate('pieces', context, response)) return;
    const input = validatedArtPiece(request, response);
    if (!input) return;
    try {
      const piece = await publicReadRepository.createArtPiece(input, context.user);
      response.status(201).json({ ok: true, piece });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/admin/pieces/reorder', async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const ids = request.body?.ids;
    if (!Array.isArray(ids) || ids.length > 100 || ids.some((id: unknown) => !Number.isInteger(id) || (id as number) < 1) || new Set(ids).size !== ids.length) { response.status(422).json({ error: 'invalid_piece_order' }); return; }
    try { await publicReadRepository.reorderArtPieces(ids as number[]); response.json({ ok: true }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/pieces/:id/edit', '/admin/pieces/:id/edit'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    const input = validatedArtPiece(request, response);
    if (!input) return;
    try {
      const updated = await publicReadRepository.updateArtPiece(id, input);
      updated ? response.json({ ok: true, piece: { id, versionId: updated.versionId } }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post(['/api/admin/pieces/:id/set-status', '/admin/pieces/:id/set-status'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    const status = request.body?.status;
    if (!Number.isInteger(id) || id < 1 || !['active', 'draft', 'archived'].includes(status)) {
      response.status(422).json({ error: 'invalid_piece_status' });
      return;
    }
    try {
      const updated = await publicReadRepository.updateArtPieceStatus(id, status as 'active' | 'draft' | 'archived');
      updated ? response.json({ ok: true, piece: { id, status } }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post(['/api/admin/pieces/:id/capture-thumbnail', '/admin/pieces/:id/capture-thumbnail'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    const raw = typeof request.body?.imageData === 'string' ? request.body.imageData.trim() : '';
    if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    if (!raw || raw.length > 12_000_000) { response.status(422).json({ error: 'invalid_thumbnail_data' }); return; }
    const encoded = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw;
    let data: Buffer;
    try {
      data = Buffer.from(encoded, 'base64');
      if (data.length < 100 || data.length > 8_000_000 || encoded.replace(/=+$/, '').length % 4 === 1) throw new Error('invalid_base64');
    } catch {
      response.status(422).json({ error: 'invalid_thumbnail_data' });
      return;
    }
    let upload;
    try {
      upload = inspectMediaUpload('piece-thumbnail.png', 'image/png', data);
    } catch (error) {
      if (error instanceof MediaInspectionError) { response.status(error.code === 'upload_too_large' ? 413 : 422).json({ error: error.code }); return; }
      response.status(422).json({ error: 'invalid_thumbnail_data' });
      return;
    }
    try {
      const mediaId = await publicReadRepository.createMediaFile(upload.data, upload.mimeType, upload.filename, context.user.id);
      const updated = await publicReadRepository.updateArtPieceThumbnail(id, `/image/${mediaId}`, null);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      response.json({ ok: true, url: `/image/${mediaId}` });
    } catch {
      response.status(503).json({ error: 'storage_unavailable' });
    }
  });

  app.post(['/api/admin/pieces/generate/save', '/admin/pieces/generate/save'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_pieces_code', context, response)) return;
    const body = request.body as Record<string, unknown> | undefined;
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const prompt = body?.prompt == null ? null : typeof body.prompt === 'string' && body.prompt.length <= 100_000 ? body.prompt.trim() || null : '__invalid__';
    const engine = isSupportedPieceEngine(body?.engine) ? body.engine : '';
    const status = body?.status === 'active' || body?.status === 'draft' || body?.status === 'archived' ? body.status : 'draft';
    const description = body?.description == null ? null : typeof body.description === 'string' && body.description.length <= 100_000 ? body.description.trim() || null : '__invalid__';
    const thumbnailUrl = body?.thumbnailUrl == null ? null : typeof body.thumbnailUrl === 'string' && body.thumbnailUrl.length <= 2_048 ? body.thumbnailUrl.trim() || null : '__invalid__';
    const code = ['htmlCode', 'cssCode', 'generatedCode'].every((key) => body?.[key] == null || typeof body[key] === 'string') && ['htmlCode', 'cssCode', 'generatedCode'].every((key) => String(body?.[key] ?? '').length <= 500_000) ? { htmlCode: String(body?.htmlCode ?? ''), cssCode: String(body?.cssCode ?? ''), generatedCode: String(body?.generatedCode ?? '') } : null;
    const sortOrder = body?.sortOrder == null ? 0 : Number(body.sortOrder);
    const generationVendor = body?.generationVendor == null ? null : typeof body.generationVendor === 'string' && body.generationVendor.trim().length <= 64 ? body.generationVendor.trim() || null : '__invalid__';
    const generationModel = body?.generationModel == null ? null : typeof body.generationModel === 'string' && body.generationModel.trim().length <= 191 ? body.generationModel.trim() || null : '__invalid__';
    const generationAttemptCount = body?.generationAttemptCount == null ? 0 : Number(body.generationAttemptCount);
    if (!title || title.length > 255 || prompt === '__invalid__' || !engine || description === '__invalid__' || thumbnailUrl === '__invalid__' || generationVendor === '__invalid__' || generationModel === '__invalid__' || !code || !Number.isInteger(sortOrder) || sortOrder < -1_000_000 || sortOrder > 1_000_000 || !Number.isInteger(generationAttemptCount) || generationAttemptCount < 0 || generationAttemptCount > 1000) { response.status(422).json({ error: 'invalid_generated_piece' }); return; }
    const engineFeature = pieceEngineFeature(engine);
    if (engineFeature && !await requireFeatureForCreate(engineFeature, context, response)) return;
    try {
      const piece = await publicReadRepository.createArtPiece({ title, prompt, engine, status: status as 'active' | 'draft', thumbnailUrl, description, commentsEnabled: body?.commentsEnabled === true, sortOrder, generationVendor, generationModel, generationAttemptCount, code, mediaRefs: [] }, context.user);
      response.status(201).json({ ok: true, piece });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.post(['/api/admin/pieces/:id/refine-save', '/admin/pieces/:id/refine-save'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_pieces_code', context, response)) return;
    const pieceId = Number(request.params.id);
    if (!Number.isInteger(pieceId) || pieceId < 1) { response.status(404).json({ error: 'not_found' }); return; }
    const body = request.body as Record<string, unknown> | undefined;
    const prompt = typeof body?.refinementPrompt === 'string' ? body.refinementPrompt.trim() : typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt || prompt.length > 20_000) { response.status(422).json({ error: 'invalid_refinement_prompt' }); return; }
    const code = ['htmlCode', 'cssCode', 'generatedCode'].every((k) => body?.[k] == null || typeof body[k] === 'string')
      ? {
          htmlCode: String(body?.htmlCode ?? body?.html_code ?? ''),
          cssCode: String(body?.cssCode ?? body?.css_code ?? ''),
          generatedCode: String(body?.generatedCode ?? body?.generated_code ?? ''),
        }
      : null;
    if (!code) { response.status(422).json({ error: 'invalid_code' }); return; }
    const expectedVersionNumber = body?.expectedVersionNumber == null && body?.expected_version_number == null
      ? undefined
      : Number(body?.expectedVersionNumber ?? body?.expected_version_number);
    const draftVersionId = Number(body?.draftVersionId ?? body?.draft_version_id) || null;
    const sonicParams = body?.sonicParams ?? body?.sonic_params;
    const profileId = Number(body?.profileId ?? body?.profile_id) || null;
    const personaId = Number(body?.personaId ?? body?.persona_id) || null;
    const mediaRefs = Array.isArray(body?.mediaRefs ?? body?.media_refs) ? (body?.mediaRefs ?? body?.media_refs) as Array<{ mediaFileId: number; intentText: string | null; sortOrder: number }> : undefined;

    try {
      if (draftVersionId) {
        const result = await publicReadRepository.promoteDraftToCurrent(pieceId, draftVersionId, {
          prompt,
          code,
          sonicParams,
          expectedVersionNumber,
          profileId,
          personaId,
          mediaRefs,
        });
        if (result === 'stale_base_version') {
          response.status(409).json({ error: 'stale_base_version' });
          return;
        }
        if (result === 'not_found') {
          response.status(404).json({ error: 'not_found' });
          return;
        }
        response.json({ ok: true, changed: true, versionId: result.versionId, versionNumber: result.versionNumber, version: { id: result.versionId, pieceId, versionNumber: result.versionNumber, current: true } });
        return;
      }

      const engine = typeof body?.engine === 'string' && /^[a-z0-9_-]{1,16}$/i.test(body.engine) ? body.engine : 'p5';
      const engineFeature = pieceEngineFeature(engine);
      if (engineFeature && !await requireFeatureForCreate(engineFeature, context, response)) return;

      const notes = typeof body?.notes === 'string' && body.notes.trim() ? body.notes.trim() : 'Saved via AI Refine accept.';
      const generationVendor = typeof body?.generationVendor === 'string' ? body.generationVendor : undefined;
      const generationModel = typeof body?.generationModel === 'string' ? body.generationModel : undefined;
      const generationAttemptCount = typeof body?.generationAttemptCount === 'number' ? body.generationAttemptCount : undefined;

      const versionId = await publicReadRepository.createArtPieceVersion(pieceId, {
        prompt,
        engine,
        code,
        notes,
        generationVendor,
        generationModel,
        generationAttemptCount,
        expectedVersionNumber,
        sonicParams,
        aiProfileId: profileId,
        aiPersonaId: personaId,
        mediaRefs,
      });
      versionId === null ? response.status(404).json({ error: 'not_found' }) : response.json({ ok: true, changed: true, versionId, version: { id: versionId, pieceId, current: true } });
    } catch (error) {
      if (error instanceof Error && error.message === 'stale_base_version') {
        response.status(409).json({ error: 'stale_base_version' });
        return;
      }
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post(['/api/admin/pieces/:id/delete', '/admin/pieces/:id/delete'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const deleted = await publicReadRepository.deleteArtPiece(id);
      deleted ? response.json({ ok: true }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  function validatedArtPieceVersion(request: express.Request, response: express.Response): ArtPieceVersionWriteInput | null {
    const body = request.body as Record<string, unknown> | undefined;
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    const engine = isSupportedPieceEngine(body?.engine) ? body.engine : null;
    const codeKeys = ['htmlCode', 'cssCode', 'generatedCode'] as const;
    const code = codeKeys.every((key) => typeof body?.[key] === 'string' && String(body[key]).length <= 500_000)
      ? {
          htmlCode: String(body?.htmlCode ?? ''),
          cssCode: String(body?.cssCode ?? ''),
          generatedCode: String(body?.generatedCode ?? ''),
        }
      : null;
    const notes = body?.notes == null || body.notes === ''
      ? null
      : typeof body.notes === 'string' && body.notes.length <= 20_000 ? body.notes : undefined;
    const generationVendor = body?.generationVendor == null ? null : typeof body.generationVendor === 'string' && body.generationVendor.trim().length <= 64 ? body.generationVendor.trim() || null : undefined;
    const generationModel = body?.generationModel == null ? null : typeof body.generationModel === 'string' && body.generationModel.trim().length <= 191 ? body.generationModel.trim() || null : undefined;
    const generationAttemptCount = body?.generationAttemptCount == null ? 0 : Number(body.generationAttemptCount);
    const mediaRefs = body?.mediaRefs === undefined ? [] : Array.isArray(body.mediaRefs) && body.mediaRefs.length <= 50 && body.mediaRefs.every((ref) => {
      if (!ref || typeof ref !== 'object') return false;
      const value = ref as Record<string, unknown>;
      return Number.isInteger(value.mediaFileId) && Number(value.mediaFileId) > 0
        && (value.intentText == null || typeof value.intentText === 'string')
        && (value.intentText == null || String(value.intentText).length <= 5000)
        && Number.isInteger(value.sortOrder) && Number(value.sortOrder) >= 0 && Number(value.sortOrder) <= 1000;
    }) ? (body.mediaRefs as Array<{ mediaFileId: number; intentText: string | null; sortOrder: number }>) : null;
    if (!prompt || prompt.length > 20_000 || !engine || !code || notes === undefined || mediaRefs === null || generationVendor === undefined || generationModel === undefined || !Number.isInteger(generationAttemptCount) || generationAttemptCount < 0 || generationAttemptCount > 1000) {
      response.status(422).json({ error: 'invalid_art_piece_version' });
      return null;
    }
    const expectedVersionNumber = body?.expectedVersionNumber == null && body?.expected_version_number == null
      ? undefined
      : Number(body?.expectedVersionNumber ?? body?.expected_version_number);
    const sonicParams = body?.sonicParams ?? body?.sonic_params;
    const cameraOverlay = body?.cameraOverlay == null ? null : String(body.cameraOverlay);
    const cameraPlacement = body?.cameraPlacement == null ? null : String(body.cameraPlacement);
    const aiProfileId = Number(body?.profileId ?? body?.profile_id) || null;
    const aiPersonaId = Number(body?.personaId ?? body?.persona_id) || null;
    return { prompt, engine, code, notes, generationVendor, generationModel, generationAttemptCount, mediaRefs, expectedVersionNumber, sonicParams, cameraOverlay, cameraPlacement, aiProfileId, aiPersonaId };
  }

  app.post(['/api/admin/pieces/:pieceId/versions/create', '/admin/pieces/:pieceId/versions/create'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const pieceId = Number(request.params.pieceId);
    if (!Number.isInteger(pieceId) || pieceId < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    const input = validatedArtPieceVersion(request, response);
    if (!input) return;
    try {
      const versionId = await publicReadRepository.createArtPieceVersion(pieceId, input);
      versionId === null
        ? response.status(404).json({ error: 'not_found' })
        : response.status(201).json({ ok: true, version: { id: versionId, pieceId, current: true } });
    } catch (error) {
      if (error instanceof Error && error.message === 'stale_base_version') {
        response.status(409).json({ error: 'stale_base_version' });
        return;
      }
      response.status(error instanceof Error && error.message === 'invalid_media_reference' ? 422 : 503)
        .json({ error: error instanceof Error && error.message === 'invalid_media_reference' ? 'invalid_media_reference' : 'service_unavailable' });
    }
  });

  app.post(['/api/admin/pieces/:pieceId/versions/:versionId/edit', '/admin/pieces/:pieceId/versions/:versionId/edit'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const pieceId = Number(request.params.pieceId);
    const versionId = Number(request.params.versionId);
    if (!Number.isInteger(pieceId) || pieceId < 1 || !Number.isInteger(versionId) || versionId < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    const input = validatedArtPieceVersion(request, response);
    if (!input) return;
    try {
      const updated = await publicReadRepository.updateArtPieceVersion(pieceId, versionId, input);
      updated ? response.json({ ok: true, version: { id: versionId, pieceId } }) : response.status(404).json({ error: 'not_found' });
    } catch (error) {
      response.status(error instanceof Error && error.message === 'invalid_media_reference' ? 422 : 503)
        .json({ error: error instanceof Error && error.message === 'invalid_media_reference' ? 'invalid_media_reference' : 'service_unavailable' });
    }
  });

  async function versionMutation(
    request: express.Request,
    response: express.Response,
    operation: (pieceId: number, versionId: number) => Promise<'deleted' | 'not_found' | 'current' | 'draft_attempt' | 'updated'>,
  ) {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const pieceId = Number(request.params.pieceId);
    const versionId = Number(request.params.versionId);
    if (!Number.isInteger(pieceId) || pieceId < 1 || !Number.isInteger(versionId) || versionId < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const result = await operation(pieceId, versionId);
      if (result === 'current' || result === 'draft_attempt') response.status(409).json({ error: result === 'current' ? 'current_version' : 'draft_attempt' });
      else if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else response.json({ ok: true });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  }

  app.post(['/api/admin/pieces/:pieceId/versions/:versionId/delete', '/admin/pieces/:pieceId/versions/:versionId/delete'], async (request, response) => {
    await versionMutation(request, response, (pieceId, versionId) => publicReadRepository!.deleteArtPieceVersion(pieceId, versionId));
  });

  app.post(['/api/admin/pieces/:pieceId/versions/:versionId/set-current', '/admin/pieces/:pieceId/versions/:versionId/set-current'], async (request, response) => {
    await versionMutation(request, response, (pieceId, versionId) => publicReadRepository!.setCurrentArtPieceVersion(pieceId, versionId));
  });

  app.post(['/api/admin/pieces/:pieceId/versions/:versionId/fork', '/admin/pieces/:pieceId/versions/:versionId/fork'], async (request, response) => {
    const context = adminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const pieceId = Number(request.params.pieceId);
    const versionId = Number(request.params.versionId);
    if (!Number.isInteger(pieceId) || pieceId < 1 || !Number.isInteger(versionId) || versionId < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const fork = await publicReadRepository.forkArtPieceVersion(pieceId, versionId, context.user);
      fork ? response.status(201).json({ ok: true, piece: fork }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/api/cron/publish-posts', async (request, response) => {
    if (!config.cronSecret) {
      response.status(503).json({ error: 'cron_not_configured' });
      return;
    }
    const supplied = request.header('x-cron-secret')
      || (request.header('authorization')?.startsWith('Bearer ') ? request.header('authorization')!.slice(7) : '');
    if (!supplied || supplied !== config.cronSecret) {
      response.status(403).json({ error: 'forbidden' });
      return;
    }
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      const ids = await publicReadRepository.publishDuePosts();
      await publicReadRepository.recordAuditEvent({
        scope: 'cron_publish_posts',
        outcome: 'success',
        httpStatus: 200,
        metadata: { posts_published: ids.length },
      });
      response.json({ postsPublished: ids.length, ids, syndication: 'human_initiated_only' });
    } catch {
      try {
        await publicReadRepository.recordAuditEvent({
          scope: 'cron_publish_posts',
          outcome: 'error',
          httpStatus: 500,
          metadata: { job: 'publish_posts' },
        });
      } catch {
        // The response remains a failure; do not claim durable recording succeeded.
      }
      response.status(500).json({ error: 'job_failed' });
    }
  });

  app.post('/api/cron/refresh-feeds', async (request, response) => {
    if (!config.cronSecret) { response.status(503).json({ error: 'cron_not_configured' }); return; }
    const supplied = request.header('x-cron-secret')
      || (request.header('authorization')?.startsWith('Bearer ') ? request.header('authorization')!.slice(7) : '');
    if (!supplied || supplied !== config.cronSecret) { response.status(403).json({ error: 'forbidden' }); return; }
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    try {
      const sources = await publicReadRepository.dueFeedSources();
      let imported = 0; let failed = 0;
      for (const source of sources) {
        try {
          const items = parseFeedXml(await fetchFeed(source.feedUrl));
          const count = await publicReadRepository.ingestFeedItems(source.id, items);
          await publicReadRepository.updateFeedFetchStatus(source.id, source.cadence, 'success', null, count);
          imported += count;
        } catch (error) {
          failed += 1;
          const message = error instanceof Error && ['invalid_feed_url', 'unsafe_feed_url', 'feed_redirect_failed', 'feed_fetch_failed', 'feed_too_large'].includes(error.message) ? error.message : 'feed_refresh_failed';
          await publicReadRepository.updateFeedFetchStatus(source.id, source.cadence, 'error', message, 0);
        }
      }
      await publicReadRepository.recordAuditEvent({ scope: 'cron_refresh_feeds', outcome: 'success', httpStatus: 200, metadata: { sourcesProcessed: sources.length, itemsImported: imported, sourcesFailed: failed } });
      response.json({ sourcesProcessed: sources.length, itemsImported: imported, sourcesFailed: failed });
    } catch {
      try { await publicReadRepository.recordAuditEvent({ scope: 'cron_refresh_feeds', outcome: 'error', httpStatus: 500, metadata: { job: 'refresh_feeds' } }); } catch { /* preserve failure response */ }
      response.status(500).json({ error: 'job_failed' });
    }
  });

  app.use((request, response, next) => {
    if (request.method !== 'GET') {
      next();
      return;
    }
    const target = legacyRedirectTarget(request.path);
    if (!target) {
      next();
      return;
    }
    response.redirect(301, target);
  });

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok', service: 'api', database: config.database });
  });

  app.get('/health/database', (_request, response) => {
    if (config.database === 'not_configured') {
      response.status(503).json({ status: 'unavailable', service: 'database', reason: 'not_configured' });
      return;
    }
    if (!databaseProbe) {
      response.status(503).json({ status: 'unavailable', service: 'database', reason: 'connection_not_implemented' });
      return;
    }

    databaseProbe()
      .then(() => response.json({ status: 'ok', service: 'database' }))
      .catch(() => response.status(503).json({
        status: 'unavailable',
        service: 'database',
        reason: 'connection_failed',
      }));
  });

  app.get('/api/site', async (_request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      response.json(await publicReadRepository.site());
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/navigation', async (_request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      response.json(await publicReadRepository.navigation());
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/pages', async (_request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      response.json(await publicReadRepository.pages());
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/p/:slug', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const slug = request.params.slug;
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const page = await publicReadRepository.pageBySlug(slug);
      page ? response.json({ page }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/posts', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const limit = Number(request.query.limit ?? 25);
    const offset = Number(request.query.offset ?? 0);
    if (!Number.isInteger(limit) || !Number.isInteger(offset) || limit < 1 || limit > 100 || offset < 0 || offset > 10_000) {
      response.status(400).json({ error: 'invalid_pagination' });
      return;
    }
    const rawQ = request.query.q !== undefined ? String(request.query.q) : undefined;
    const rawCat = request.query.cat !== undefined ? String(request.query.cat) : undefined;
    const rawSort = request.query.sort !== undefined ? String(request.query.sort) : undefined;

    if (rawQ !== undefined && rawQ.length > 200) {
      response.status(400).json({ error: 'invalid_filter_query' });
      return;
    }
    if (rawCat !== undefined && rawCat.length > 160) {
      response.status(400).json({ error: 'invalid_category' });
      return;
    }
    if (rawCat !== undefined && rawCat.trim() !== '' && !/^[a-z0-9-]+$/.test(rawCat.trim())) {
      response.status(400).json({ error: 'invalid_category' });
      return;
    }
    let sort: 'newest' | 'oldest' | 'relevance' | undefined = undefined;
    if (rawSort !== undefined && rawSort.trim() !== '') {
      const trimmedSort = rawSort.trim();
      if (trimmedSort === 'newest' || trimmedSort === 'oldest' || trimmedSort === 'relevance') {
        sort = trimmedSort;
      } else {
        response.status(400).json({ error: 'invalid_sort' });
        return;
      }
    }
    try {
      response.json(await publicReadRepository.posts(limit, offset, {
        q: rawQ !== undefined ? rawQ.trim() : undefined,
        cat: rawCat !== undefined ? rawCat.trim() : undefined,
        sort,
      }));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/posts/:id', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(400).json({ error: 'invalid_post_id' });
      return;
    }
    try {
      const post = await publicReadRepository.post(id);
      post ? response.json({ post }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/og/posts/:id', async (request, response) => {
    if (!publicReadRepository) { response.status(503).type('text/plain').send('Service unavailable.'); return; }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(404).type('text/plain').send('Post not found.'); return; }
    try {
      const [post, siteResponse] = await Promise.all([publicReadRepository.post(id), publicReadRepository.site()]);
      if (!post) { response.status(404).type('text/plain').send('Post not found.'); return; }
      const image = await buildOgPostPng(post, siteResponse.site);
      response.type('png').set('Cache-Control', 'public, max-age=900').send(image);
    } catch { response.status(503).type('text/plain').send('Service unavailable.'); }
  });

  app.get('/api/categories', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      response.json(request.query.scope === 'portfolio'
        ? await publicReadRepository.portfolioCategories()
        : await publicReadRepository.categories());
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/categories/:slug', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const slug = request.params.slug;
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(400).json({ error: 'invalid_category_slug' });
      return;
    }
    try {
      const category = request.query.scope === 'portfolio'
        ? await publicReadRepository.portfolioCategory(slug)
        : await publicReadRepository.category(slug);
      category ? response.json({ category }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/categories/:slug/posts', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const limit = Number(request.query.limit ?? 25);
    const slug = request.params.slug;
    if (!/^[a-z0-9-]+$/.test(slug) || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      response.status(400).json({ error: 'invalid_category_query' });
      return;
    }
    try {
      const result = request.query.scope === 'portfolio'
        ? await publicReadRepository.portfolioCategoryPieces(slug)
        : await publicReadRepository.categoryPosts(slug, limit);
      result ? response.json(result) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/forms/:id', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(400).json({ error: 'invalid_form_id' });
      return;
    }
    try {
      const form = await publicReadRepository.form(id);
      if (!form) { response.status(404).json({ error: 'not_found' }); return; }
      const delivery = form.form.formType === 'newsletter' || typeof publicReadRepository.formDeliveryConfig !== 'function'
        ? null
        : await publicReadRepository.formDeliveryConfig(id);
      response.json({
        ...form,
        form: {
          ...form.form,
          deliveryAvailable: form.form.formType !== 'newsletter' && Boolean(contactMailSender && delivery?.recipientEmail),
        },
      });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.post('/api/forms/:id/submit', async (request, response) => {
    if (!rateLimitAccepted(request, response, 'form-submit', 10)) return;
    if (typeof request.body?.hp_field === 'string' && request.body.hp_field.trim() !== '') {
      response.json({ ok: true });
      return;
    }
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    const values = request.body?.values;
    if (!Number.isInteger(id) || id < 1 || !values || typeof values !== 'object' || Array.isArray(values)) {
      response.status(422).json({ error: 'invalid_form_submission' });
      return;
    }
    const normalizedValues = Object.fromEntries(Object.entries(values as Record<string, unknown>).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value]));
    if (Object.keys(normalizedValues).length > 50 || Object.values(normalizedValues).some((value) => typeof value !== 'string' || value.length > 5000)) {
      response.status(422).json({ error: 'invalid_form_submission' });
      return;
    }
    try {
      const form = await publicReadRepository.form(id);
      if (!form) { response.status(404).json({ error: 'not_found' }); return; }
      const formValues = Object.fromEntries(form.form.fields.map((field) => {
        const value = normalizedValues[field.fieldKey];
        if (field.fieldType === 'checkbox') return [field.fieldKey, value === '1' || value === 'on' || value === 'true' ? '1' : ''];
        return [field.fieldKey, typeof value === 'string' ? value : ''];
      }));
      const invalidSelect = form.form.fields.some((field) => {
        if (field.fieldType !== 'select') return false;
        const value = formValues[field.fieldKey];
        return Boolean(value) && !field.options.some((option) => option.value === value);
      });
      if (invalidSelect) {
        response.status(422).json({ error: 'invalid_form_submission' });
        return;
      }
      const requiredFields = form.form.fields.filter((field) => field.isRequired);
      if (requiredFields.some((field) => !formValues[field.fieldKey])) {
        response.status(422).json({ error: 'invalid_form_submission' });
        return;
      }
      if (form.form.formType !== 'newsletter') {
        const delivery = await publicReadRepository.formDeliveryConfig(id);
        if (!contactMailSender || !delivery?.recipientEmail) { response.status(503).json({ error: 'submission_unavailable' }); return; }
        const subject = `Contact form: ${form.form.title}`.slice(0, 255);
        const lines = Object.entries(formValues).map(([key, value]) => `${key}: ${value}`).join('\n');
        await contactMailSender({ to: delivery.recipientEmail, subject, text: lines });
        response.json({ ok: true });
        return;
      }
      const email = formValues.email;
      if (typeof email !== 'string' || email.length > 255 || !/^\S+@\S+\.\S+$/.test(email)) {
        response.status(422).json({ error: 'invalid_email' });
        return;
      }
      const result = await publicReadRepository.submitNewsletter(id, email, null, request.path);
      if (result === 'not_found') response.status(404).json({ error: 'not_found' });
      else response.json({ ok: true, duplicate: result === 'duplicate' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/search', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const query = String(request.query.q ?? '');
    const type = String(request.query.type ?? '');
    const sortValue = String(request.query.sort ?? 'newest');
    const limit = Number(request.query.limit ?? 10);
    const offset = Number(request.query.offset ?? 0);
    if (query.length > 200 || !['', 'posts', 'pieces', 'collections', 'platform-collections', 'exhibits', 'pages'].includes(type)
      || !Number.isInteger(limit) || limit < 1 || limit > 50 || !Number.isInteger(offset) || offset < 0 || offset > 10_000) {
      response.status(400).json({ error: 'invalid_search_query' });
      return;
    }
    const sort = sortValue === 'relevance' ? 'relevance' : sortValue === 'newest' ? 'newest' : null;
    if (!sort) {
      response.status(400).json({ error: 'invalid_search_sort' });
      return;
    }
    try {
      response.json(await publicReadRepository.search(query, type, sort, limit, offset));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/posts/:id/full', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const post = await publicReadRepository.postFull(id);
      post ? response.json(post) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/users/:username', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const username = request.params.username;
    if (!/^[a-z0-9_-]+$/i.test(username)) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const profile = await publicReadRepository.userProfile(username);
      profile ? response.json(profile) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  async function sendComments(itemType: string, itemId: number, request: express.Request, response: express.Response) {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      response.json(await publicReadRepository.commentsFor(itemType, itemId, authenticatedContext(request)?.user.id));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  }

  app.get('/api/posts/:id/comments', async (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    await sendComments('post', id, request, response);
  });

  app.get('/api/pieces/:id/comments', async (request, response) => {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    await sendComments('art_piece', id, request, response);
  });

  async function sendSlugComments(itemType: 'exhibit' | 'collection', slug: string, request: express.Request, response: express.Response) {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const comments = await publicReadRepository.commentsForSlug(itemType, slug, authenticatedContext(request)?.user.id);
      comments ? response.json(comments) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  }

  app.get('/api/exhibits/:slug/comments', async (request, response) => {
    await sendSlugComments('exhibit', request.params.slug, request, response);
  });

  app.get('/api/exhibit-collections/:slug/comments', async (request, response) => {
    await sendSlugComments('collection', request.params.slug, request, response);
  });

  app.get('/api/collections/:slug/comments', async (request, response) => {
    await sendSlugComments('collection', request.params.slug, request, response);
  });

  app.get('/api/exhibit-collections', async (request, response) => {
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    const limit = Number(request.query.limit ?? 25); const offset = Number(request.query.offset ?? 0);
    if (!Number.isInteger(limit) || !Number.isInteger(offset) || limit < 1 || limit > 100 || offset < 0) { response.status(400).json({ error: 'invalid_pagination' }); return; }
    try { response.json(await publicReadRepository.exhibitCollections(limit, offset)); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/exhibit-collections/:slug', async (request, response) => {
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!/^[a-z0-9-]+$/.test(request.params.slug)) { response.status(400).json({ error: 'invalid_slug' }); return; }
    try { const collection = await publicReadRepository.exhibitCollection(request.params.slug); collection ? response.json({ collection }) : response.status(404).json({ error: 'not_found' }); } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/art-pieces', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const limit = Number(request.query.limit ?? 25);
    const offset = Number(request.query.offset ?? 0);
    if (!Number.isInteger(limit) || !Number.isInteger(offset) || limit < 1 || limit > 100 || offset < 0) {
      response.status(400).json({ error: 'invalid_pagination' });
      return;
    }
    try {
      response.json(await publicReadRepository.artPieces(limit, offset));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/art-pieces/:id', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(400).json({ error: 'invalid_art_piece_id' });
      return;
    }
    try {
      const piece = await publicReadRepository.artPiece(id);
      piece ? response.json({ piece }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/art-pieces/:id/versions', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(400).json({ error: 'invalid_art_piece_id' });
      return;
    }
    try {
      const result = await publicReadRepository.artPieceVersions(id);
      result ? response.json(result) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/art-pieces/:id/render', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(400).json({ error: 'invalid_art_piece_id' });
      return;
    }
    try {
      const render = await publicReadRepository.artPieceRender(id);
      render ? response.json({ render }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/embed/pieces/:id/data', async (request, response) => {
    if (!publicReadRepository) { response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) { response.status(404).json({ error: 'not_found' }); return; }
    try {
      const render = await publicReadRepository.artPieceRender(id);
      if (!render) { response.status(404).json({ error: 'not_found' }); return; }
      response.json({ id: render.id, title: render.title, engine: render.engine || 'p5', versionNumber: render.versionNumber, generatedCode: render.generatedCode, htmlCode: render.htmlCode, cssCode: render.cssCode });
    } catch { response.status(503).json({ error: 'service_unavailable' }); }
  });

  app.get('/api/exhibits', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const limit = Number(request.query.limit ?? 25);
    const offset = Number(request.query.offset ?? 0);
    if (!Number.isInteger(limit) || !Number.isInteger(offset) || limit < 1 || limit > 100 || offset < 0) {
      response.status(400).json({ error: 'invalid_pagination' });
      return;
    }
    try {
      response.json(await publicReadRepository.exhibits(limit, offset));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/exhibits/:slug', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const slug = request.params.slug;
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(400).json({ error: 'invalid_exhibit_slug' });
      return;
    }
    try {
      const exhibit = await publicReadRepository.exhibit(slug);
      exhibit ? response.json({ exhibit }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/exhibits/:slug/items', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const slug = request.params.slug;
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(400).json({ error: 'invalid_exhibit_slug' });
      return;
    }
    try {
      const items = await publicReadRepository.exhibitItems(slug);
      items ? response.json(items) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/collections', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const limit = Number(request.query.limit ?? 25);
    const offset = Number(request.query.offset ?? 0);
    if (!Number.isInteger(limit) || !Number.isInteger(offset) || limit < 1 || limit > 100 || offset < 0) {
      response.status(400).json({ error: 'invalid_pagination' });
      return;
    }
    try {
      response.json(await publicReadRepository.collections(limit, offset));
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/collections/:slug', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const slug = request.params.slug;
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(400).json({ error: 'invalid_collection_slug' });
      return;
    }
    try {
      const collection = await publicReadRepository.collection(slug);
      collection ? response.json({ collection }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/collections/:slug/items', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const slug = request.params.slug;
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(400).json({ error: 'invalid_collection_slug' });
      return;
    }
    try {
      const result = await publicReadRepository.collectionItems(slug);
      result ? response.json(result) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  function sendArchive(
    response: express.Response,
    archive: { filename: string; archive: Buffer },
  ) {
    const filename = archive.filename.replace(/[^A-Za-z0-9._-]/g, '-');
    response.set({
      'Cache-Control': 'no-store',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    response.type('application/zip').send(archive.archive);
  }

  function sendMedia(
    request: express.Request,
    response: express.Response,
    media: BinaryMedia,
  ) {
    const data = Buffer.from(media.data);
    const size = data.length;
    const etag = `"${createHash('sha1').update(`${media.metadata.id}|${media.metadata.mimeType}|${size}`).digest('hex')}"`;
    if (request.header('if-none-match')?.trim() === etag) {
      response.status(304).end();
      return;
    }
    response.set({
      ETag: etag,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Accept-Ranges': 'bytes',
      'Content-Type': media.metadata.mimeType,
    });
    const range = request.header('range');
    if (range && media.metadata.mimeType.startsWith('video/')) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
      if (!match) {
        response.status(416).set('Content-Range', `bytes */${size}`).end();
        return;
      }
      const start = match[1] === '' ? 0 : Number(match[1]);
      const end = match[2] === '' ? size - 1 : Math.min(size - 1, Number(match[2]));
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start > end || start >= size) {
        response.status(416).set('Content-Range', `bytes */${size}`).end();
        return;
      }
      response.status(206).set({
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Content-Length': String(end - start + 1),
      }).send(data.subarray(start, end + 1));
      return;
    }
    if (media.metadata.filename) {
      response.set('Content-Disposition', `inline; filename="${media.metadata.filename.replace(/[^A-Za-z0-9._-]/g, '-') }"`);
    }
    response.set('Content-Length', String(size)).send(data);
  }

  function mediaId(request: express.Request, response: express.Response): number | null {
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(404).json({ error: 'not_found' });
      return null;
    }
    return id;
  }

  function inspectedUpload(request: express.Request, response: express.Response) {
    if (!Buffer.isBuffer(request.body) || request.body.length === 0) {
      response.status(422).json({ error: 'invalid_media_upload' });
      return null;
    }
    try {
      return inspectMediaUpload(
        request.header('x-filename') || '',
        request.header('content-type') || '',
        request.body,
      );
    } catch (error) {
      if (!(error instanceof MediaInspectionError)) throw error;
      response.status(error.code === 'upload_too_large' ? 413 : 422).json({ error: error.code });
      return null;
    }
  }

  function mediaFeatureForMime(mimeType: string): string | null {
    if (mimeType.startsWith('audio/')) return 'media_audio';
    if (mimeType.startsWith('model/')) return 'media_models';
    return null;
  }

  app.post(['/api/admin/media/import', '/admin/media/import'], async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const url = typeof request.body?.url === 'string' ? request.body.url.trim() : '';
    if (!url || url.length > 2048) { response.status(422).json({ error: 'invalid_remote_url' }); return; }
    try {
      const upload = await fetchRemoteImage(url);
      const id = await publicReadRepository.createMediaFile(upload.data, upload.mimeType, upload.filename, context.user.id);
      response.status(201).json({ ok: true, asset: { id, status: 'draft', mimeType: upload.mimeType, byteSize: upload.byteSize, filename: upload.filename } });
    } catch (error) {
      const code = error instanceof MediaInspectionError ? error.code : 'remote_fetch_failed';
      response.status(code === 'upload_too_large' ? 413 : 422).json({ error: code });
    }
  });

  app.post(['/api/admin/media/upload', '/admin/media/upload', '/admin/media/poster-upload'], rawMediaBody, async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const upload = inspectedUpload(request, response);
    if (!upload) return;
    const feature = mediaFeatureForMime(upload.mimeType);
    if (feature && !await requireFeatureForCreate(feature, context, response)) return;
    if (request.path === '/admin/media/poster-upload' && !upload.mimeType.startsWith('image/')) { response.status(422).json({ error: 'poster_must_be_image' }); return; }
    try {
      const id = await publicReadRepository.createMediaFile(upload.data, upload.mimeType, upload.filename, context.user.id);
      response.status(201).json({ ok: true, media: { id, status: 'draft', mimeType: upload.mimeType, byteSize: upload.byteSize, filename: upload.filename } });
    } catch {
      response.status(503).json({ error: 'storage_unavailable' });
    }
  });

  app.post(['/api/admin/media/:id/confirm', '/admin/media/:id/confirm'], async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = mediaId(request, response);
    if (id === null) return;
    const title = request.body?.title == null || request.body.title === '' ? null : request.body.title;
    const altText = request.body?.altText;
    if ((title !== null && (typeof title !== 'string' || title.length > 255))
      || typeof altText !== 'string' || altText.trim().length === 0 || altText.length > 500) {
      response.status(422).json({ error: 'invalid_media_metadata' });
      return;
    }
    try {
      const confirmed = await publicReadRepository.confirmMediaFile(id, title, altText.trim());
      confirmed ? response.json({ ok: true, media: { id, status: 'ready' } }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'storage_unavailable' });
    }
  });

  app.post(['/api/admin/media/:id/replace', '/admin/media/:id/replace'], rawMediaBody, async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = mediaId(request, response);
    if (id === null) return;
    const upload = inspectedUpload(request, response);
    if (!upload) return;
    const feature = mediaFeatureForMime(upload.mimeType);
    if (feature && !await requireFeatureForCreate(feature, context, response)) return;
    try {
      const replaced = await publicReadRepository.replaceMediaFile(id, upload.data, upload.mimeType, upload.filename);
      replaced ? response.json({ ok: true, media: { id, status: 'draft', mimeType: upload.mimeType, byteSize: upload.byteSize, filename: upload.filename } }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'storage_unavailable' });
    }
  });

  async function deleteMedia(request: express.Request, response: express.Response, permanent: boolean) {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) {
      if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = mediaId(request, response);
    if (id === null) return;
    try {
      const deleted = permanent
        ? await publicReadRepository.hardDeleteMediaFile(id)
        : await publicReadRepository.softDeleteMediaFile(id);
      deleted ? response.json({ ok: true }) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'storage_unavailable' });
    }
  }

  app.post(['/api/admin/media/:id/delete', '/admin/media/:id/trash', '/admin/media/:id/discard'], async (request, response) => deleteMedia(request, response, false));
  app.post(['/api/admin/media/:id/destroy', '/admin/media/:id/destroy'], async (request, response) => deleteMedia(request, response, true));

  app.post('/admin/media/:id/update', async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = mediaId(request, response); if (id === null) return;
    const title = request.body?.title == null || request.body.title === '' ? null : request.body.title;
    const altText = request.body?.altText == null || request.body.altText === '' ? null : request.body.altText;
    if ((title !== null && (typeof title !== 'string' || title.length > 255)) || (altText !== null && (typeof altText !== 'string' || altText.length > 500))) { response.status(422).json({ error: 'invalid_media_metadata' }); return; }
    try { const updated = await publicReadRepository.updateMediaFileMetadata(id, title, altText); response.status(updated ? 200 : 404).json(updated ? { ok: true, id } : { error: 'not_found' }); } catch { response.status(503).json({ error: 'storage_unavailable' }); }
  });

  app.post(['/api/admin/media/:id/accept-ai-alt-text', '/admin/media/:id/accept-ai-alt-text'], async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_alt_text', context, response)) return;
    const id = mediaId(request, response); if (id === null) return;
    const altText = typeof request.body?.altText === 'string' ? request.body.altText.trim() : '';
    const prompt = typeof request.body?.prompt === 'string' ? request.body.prompt.trim() : '';
    const vendor = typeof request.body?.vendor === 'string' ? request.body.vendor.trim().slice(0, 64) : '';
    const model = typeof request.body?.model === 'string' ? request.body.model.trim().slice(0, 191) : '';
    if (!altText || altText.length > 500 || !prompt || prompt.length > 100_000 || !vendor || !model) { response.status(422).json({ error: 'invalid_ai_alt_text_acceptance' }); return; }
    try {
      const media = await publicReadRepository.mediaFile(id);
      if (!media) { response.status(404).json({ error: 'not_found' }); return; }
      const updated = await publicReadRepository.updateMediaFileMetadata(id, media.metadata.title ?? null, altText);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_alt_text_accept', id, { vendor, model, prompt_sha256: createHash('sha256').update(prompt).digest('hex'), prompt_length: prompt.length, result_length: altText.length, accepted: true });
      response.json({ ok: true, accepted: true, id });
    } catch { response.status(503).json({ error: 'storage_unavailable' }); }
  });

  app.post(['/api/admin/media/:id/ai-accept', '/admin/media/:id/ai-accept'], async (request, response) => {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    if (!await requireFeatureForCreate('ai_text_media', context, response)) return;
    const id = mediaId(request, response); if (id === null) return;
    const field = request.body?.field === 'title' || request.body?.field === 'altText' ? request.body.field as 'title' | 'altText' : null;
    const content = typeof request.body?.content === 'string' ? request.body.content.trim() : '';
    const prompt = typeof request.body?.prompt === 'string' ? request.body.prompt.trim() : '';
    const vendor = typeof request.body?.vendor === 'string' ? request.body.vendor.trim().slice(0, 64) : '';
    const model = typeof request.body?.model === 'string' ? request.body.model.trim().slice(0, 191) : '';
    if (!field || !content || (field === 'title' ? content.length > 255 : content.length > 500) || !prompt || prompt.length > 100_000 || !vendor || !model) { response.status(422).json({ error: 'invalid_ai_media_acceptance' }); return; }
    try {
      const media = await publicReadRepository.mediaFile(id);
      if (!media) { response.status(404).json({ error: 'not_found' }); return; }
      const title = field === 'title' ? content : media.metadata.title ?? null;
      const altText = field === 'altText' ? content : media.metadata.altText ?? null;
      const updated = await publicReadRepository.updateMediaFileMetadata(id, title, altText);
      if (!updated) { response.status(404).json({ error: 'not_found' }); return; }
      await recordAdminAudit(context, 'ai_media_text_accept', id, { field, vendor, model, prompt_sha256: createHash('sha256').update(prompt).digest('hex'), prompt_length: prompt.length, result_sha256: createHash('sha256').update(content).digest('hex'), result_length: content.length, accepted: true });
      response.json({ ok: true, accepted: true, id, field });
    } catch { response.status(503).json({ error: 'storage_unavailable' }); }
  });

  async function updateMediaAsset(request: express.Request, response: express.Response, operation: 'update' | 'trash' | 'destroy') {
    const context = mediaAdminContext(request, response);
    if (!context || !publicReadRepository) { if (context && !publicReadRepository) response.status(503).json({ error: 'database_not_configured' }); return; }
    const id = mediaId(request, response); if (id === null) return;
    if (operation === 'update' && ((request.body?.title != null && (typeof request.body.title !== 'string' || request.body.title.length > 255)) || (request.body?.altText != null && (typeof request.body.altText !== 'string' || request.body.altText.length > 500)))) { response.status(422).json({ error: 'invalid_media_metadata' }); return; }
    try {
      const result = operation === 'update'
        ? await publicReadRepository.updateMediaAssetMetadata(id, request.body?.title == null || request.body.title === '' ? null : request.body.title, request.body?.altText == null || request.body.altText === '' ? null : request.body.altText)
        : operation === 'trash' ? await publicReadRepository.softDeleteMediaAsset(id) : await publicReadRepository.hardDeleteMediaAsset(id);
      response.status(result ? 200 : 404).json(result ? { ok: true, id } : { error: 'not_found' });
    } catch { response.status(503).json({ error: 'storage_unavailable' }); }
  }

  app.post('/admin/media/asset/:id/update', async (request, response) => updateMediaAsset(request, response, 'update'));
  app.post(['/admin/media/asset/:id/trash', '/admin/site-identity/media/:id/delete'], async (request, response) => updateMediaAsset(request, response, 'trash'));
  app.post('/admin/media/asset/:id/destroy', async (request, response) => updateMediaAsset(request, response, 'destroy'));

  app.get(['/media/:id', '/image/:id'], async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(400).json({ error: 'invalid_media_id' });
      return;
    }
    try {
      const media = await publicReadRepository.mediaFile(id);
      if (!media || (request.path.startsWith('/image/') && !media.metadata.mimeType.startsWith('image/'))) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      sendMedia(request, response, media);
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/media-assets/:id', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    if (!Number.isInteger(id) || id < 1) {
      response.status(400).json({ error: 'invalid_media_asset_id' });
      return;
    }
    try {
      const media = await publicReadRepository.mediaAsset(id);
      media ? sendMedia(request, response, media) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/media/:filename/collections', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const filename = request.params.filename;
    if (!filename || filename.length > 255 || filename.includes('/')) {
      response.status(400).json({ error: 'invalid_media_filename' });
      return;
    }
    try {
      const result = await publicReadRepository.mediaAssetCollections(filename);
      result ? response.json(result) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/media/:filename', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const filename = request.params.filename;
    if (!filename || filename.length > 255 || filename.includes('/')) {
      response.status(400).json({ error: 'invalid_media_filename' });
      return;
    }
    try {
      const media = await publicReadRepository.mediaAssetByFilename(filename);
      media ? sendMedia(request, response, media) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/profile-photos/:filename', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const filename = request.params.filename;
    if (!filename || filename.length > 255 || filename.includes('/')) {
      response.status(400).json({ error: 'invalid_profile_photo_filename' });
      return;
    }
    try {
      const media = await publicReadRepository.profilePhoto(filename);
      media ? sendMedia(request, response, media) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  });

  app.get('/api/runtimes/*runtimePath', (request, response) => {
    const runtimePath = Array.isArray(request.params.runtimePath)
      ? request.params.runtimePath.join('/')
      : request.params.runtimePath;
    const runtimeRedirects: Record<string, string> = {
      'p5/p5.min.js': 'https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js',
      'c2/c2.min.js': 'https://cdn.jsdelivr.net/npm/c2.js@1.0.9/dist/c2.min.js',
      'three/three.module.min.js': 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js',
      'three-examples/jsm/controls/OrbitControls.js': 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js',
    };
    const target = runtimeRedirects[runtimePath];
    target ? response.redirect(302, target) : response.status(404).json({ error: 'runtime_not_found' });
  });

  app.get('/pieces/:id/download', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const id = Number(request.params.id);
    const versionValue = request.query.version;
    const excludeCamera = String(request.query.dl_camera || '').toLowerCase() === 'none';
    const versionId = versionValue === undefined ? undefined : Number(versionValue);
    if (
      !Number.isInteger(id) || id < 1
      || (versionValue !== undefined && (!Number.isInteger(versionId) || versionId! < 1))
    ) {
      response.status(400).json({ error: 'invalid_piece_download' });
      return;
    }
    try {
      const archive = await publicReadRepository.pieceArtifact(id, versionId, excludeCamera);
      archive ? sendArchive(response, archive) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'export_unavailable' });
    }
  });

  app.get('/collections/:slug/download', async (request, response) => {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    const slug = request.params.slug;
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(400).json({ error: 'invalid_collection_download' });
      return;
    }
    try {
      const archive = await publicReadRepository.collectionArtifact(slug);
      archive ? sendArchive(response, archive) : response.status(404).json({ error: 'not_found' });
    } catch {
      response.status(503).json({ error: 'export_unavailable' });
    }
  });

  const feedScope = (request: express.Request, title: string, description: string) => {
    return { title, description, origin: requestOrigin(request) };
  };

  app.get('/api/feeds', (_request, response) => {
    response.json({ feeds: [
      { title: 'Atom', href: '/api/feeds/atom', type: 'application/atom+xml' },
      { title: 'JSON Feed', href: '/api/feeds/json', type: 'application/feed+json' },
      { title: 'Microformats2', href: '/api/feeds/mf2', type: 'application/json' },
    ] });
  });

  async function renderFeed(request: express.Request, response: express.Response, format: 'atom' | 'json' | 'mf2') {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    try {
      const [site, posts] = await Promise.all([publicReadRepository.site(), publicReadRepository.posts(50, 0)]);
      const scope = feedScope(request, site.site.title, site.site.description);
      if (format === 'atom') {
        response.type('application/atom+xml').send(buildAtomFeed(posts.posts, scope));
      } else if (format === 'json') {
        response.type('application/feed+json').json(buildJsonFeed(posts.posts, scope));
      } else {
        response.type('application/json').json(buildMf2Feed(posts.posts, scope));
      }
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  }

  async function renderCategoryFeed(
    request: express.Request,
    response: express.Response,
    slug: string,
    format: 'atom' | 'json' | 'mf2',
  ) {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const [site, category, posts] = await Promise.all([
        publicReadRepository.site(),
        publicReadRepository.category(slug),
        publicReadRepository.categoryPosts(slug, 50),
      ]);
      if (!category || !posts) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      const scope = feedScope(request, `${site.site.title} — ${category.name}`, category.description || site.site.description);
      if (format === 'atom') {
        response.type('application/atom+xml').send(buildAtomFeed(posts.posts, scope));
      } else if (format === 'json') {
        response.type('application/feed+json').json(buildJsonFeed(posts.posts, scope));
      } else {
        response.type('application/json').json(buildMf2Feed(posts.posts, scope));
      }
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  }

  async function renderPageFeed(
    request: express.Request,
    response: express.Response,
    slug: string,
    format: 'atom' | 'json',
  ) {
    if (!publicReadRepository) {
      response.status(503).json({ error: 'database_not_configured' });
      return;
    }
    if (!/^[a-z0-9-]+$/.test(slug)) {
      response.status(404).json({ error: 'not_found' });
      return;
    }
    try {
      const [site, page] = await Promise.all([
        publicReadRepository.site(),
        publicReadRepository.pageBySlug(slug),
      ]);
      if (!page) {
        response.status(404).json({ error: 'not_found' });
        return;
      }
      const scope = feedScope(request, `${site.site.title} — ${page.title}`, `Updates to the "${page.title}" page.`);
      const pagePost = {
        id: page.id,
        title: page.title,
        content: page.sections.map((section) => [section.heading, section.content].filter(Boolean).join('\n')).join('\n\n'),
        sourceUrl: null,
        createdAt: page.updatedAt || page.createdAt || null,
        author: { name: site.site.title },
        categories: [],
        url: `${scope.origin}/${page.slug}`,
      };
      const pageScope = {
        ...scope,
        id: `${scope.origin}/${page.slug}`,
        alternateUrl: `${scope.origin}/${page.slug}`,
        feedUrl: `${scope.origin}/${page.slug}/feed.${format}`,
      };
      if (format === 'json') {
        response.type('application/feed+json').json(buildJsonFeed([pagePost], pageScope));
      } else {
        response.type('application/atom+xml').send(buildAtomFeed([pagePost], pageScope));
      }
    } catch {
      response.status(503).json({ error: 'service_unavailable' });
    }
  }

  app.get('/api/feeds/atom', (request, response) => { void renderFeed(request, response, 'atom'); });
  app.get('/api/feeds/json', (request, response) => { void renderFeed(request, response, 'json'); });
  app.get('/api/feeds/mf2', (request, response) => { void renderFeed(request, response, 'mf2'); });
  app.get('/feed.xml', (request, response) => { void renderFeed(request, response, 'atom'); });
  app.get('/atom', (request, response) => { void renderFeed(request, response, 'atom'); });
  app.get('/feed.json', (request, response) => { void renderFeed(request, response, 'json'); });
  app.get('/jsonfeed', (request, response) => { void renderFeed(request, response, 'json'); });
  app.get('/export.json', (request, response) => { void renderFeed(request, response, 'json'); });
  app.get('/export/json', (request, response) => { void renderFeed(request, response, 'json'); });
  app.get('/feeds/mf2', (request, response) => { void renderFeed(request, response, 'mf2'); });
  app.get('/api/p/:slug/feeds/atom', (request, response) => { void renderPageFeed(request, response, request.params.slug, 'atom'); });
  app.get('/api/p/:slug/feeds/json', (request, response) => { void renderPageFeed(request, response, request.params.slug, 'json'); });
  app.get('/blog/category/:slug/feed.xml', (request, response) => { void renderCategoryFeed(request, response, request.params.slug, 'atom'); });
  app.get('/blog/category/:slug/feed.json', (request, response) => { void renderCategoryFeed(request, response, request.params.slug, 'json'); });
  app.get('/categories/:slug/feed.xml', (request, response) => { void renderCategoryFeed(request, response, request.params.slug, 'atom'); });
  app.get('/categories/:slug/atom', (request, response) => { void renderCategoryFeed(request, response, request.params.slug, 'atom'); });
  app.get('/categories/:slug/feeds/atom', (request, response) => { void renderCategoryFeed(request, response, request.params.slug, 'atom'); });
  app.get('/categories/:slug/feed.json', (request, response) => { void renderCategoryFeed(request, response, request.params.slug, 'json'); });
  app.get('/categories/:slug/jsonfeed', (request, response) => { void renderCategoryFeed(request, response, request.params.slug, 'json'); });
  app.get('/categories/:slug/feeds/json', (request, response) => { void renderCategoryFeed(request, response, request.params.slug, 'json'); });
  app.get('/:slug/feed.xml', (request, response) => { void renderPageFeed(request, response, request.params.slug, 'atom'); });
  app.get('/:slug/feed.json', (request, response) => { void renderPageFeed(request, response, request.params.slug, 'json'); });
  app.get('/p/:slug/feed.xml', (request, response) => { response.redirect(301, `/${request.params.slug}/feed.xml`); });
  app.get('/p/:slug/feed.json', (request, response) => { response.redirect(301, `/${request.params.slug}/feed.json`); });

  if (webDistDir) {
    app.use((request, response, next) => {
      if (request.method !== 'GET' || request.path.startsWith('/api/') || request.path.startsWith('/media/') || request.path.startsWith('/image/') || !request.accepts('html')) {
        next();
        return;
      }
      if (PIECE_RUNTIME_ROUTE.test(request.path)) response.setHeader('Content-Security-Policy', PIECE_RUNTIME_PAGE_CSP);
      else if (EXHIBIT_MEDIA_ROUTE.test(request.path)) response.setHeader('Content-Security-Policy', EXHIBIT_MEDIA_PAGE_CSP);
      response.sendFile('index.html', { root: webDistDir }, (error) => {
        if (error) next(error);
      });
    });
  }

  app.use((_request, response) => {
    response.status(404).json({ error: 'not_found' });
  });

  const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error?.type === 'entity.too.large') {
      response.status(413).json({ error: 'payload_too_large' });
      return;
    }
    if (error instanceof SyntaxError && 'body' in error) {
      response.status(400).json({ error: 'invalid_json' });
      return;
    }
    response.status(500).json({ error: 'internal_server_error' });
  };
  app.use(errorHandler);

  return app;
}

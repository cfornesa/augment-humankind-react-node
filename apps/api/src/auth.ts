import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export type AuthUser = {
  id: string;
  name: string | null;
  username: string | null;
  role: string;
};

export type AuthRepository = {
  findUserById(userId: string): Promise<AuthUser | null>;
  findUserBySessionHash(sessionHash: string): Promise<AuthUser | null>;
  createSession(userId: string, sessionHash: string, expiresAt: Date): Promise<void>;
  deleteSession(sessionHash: string): Promise<void>;
};

export const SESSION_COOKIE = 'ah_session';
export const CSRF_COOKIE = 'ah_csrf';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export function createOpaqueToken(): string {
  return randomBytes(32).toString('hex');
}

export function hashSessionToken(token: string): string {
  return createHmac('sha256', 'augment-humankind-session-hash').update(token).digest('hex');
}

function sign(secret: string, value: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}

export function createCsrfToken(sessionHash: string, secret: string): string {
  const nonce = createOpaqueToken();
  return `${nonce}.${sign(secret, `${sessionHash}.${nonce}`)}`;
}

export function verifyCsrfToken(token: string, sessionHash: string, secret: string): boolean {
  const [nonce, signature] = token.split('.', 2);
  if (!nonce || !signature || !/^[a-f0-9]{64}$/.test(nonce) || !/^[a-f0-9]{64}$/.test(signature)) {
    return false;
  }
  const expected = sign(secret, `${sessionHash}.${nonce}`);
  return timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex'));
}

export function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  return Object.fromEntries(header.split(';').flatMap((part) => {
    const separator = part.indexOf('=');
    if (separator < 0) return [];
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    return key ? [[key, decodeURIComponent(value)] as const] : [];
  }));
}

export function cookieHeader(
  name: string,
  value: string,
  options: { httpOnly?: boolean; maxAge?: number; secure: boolean; sameSite?: 'Lax' | 'None' },
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', `SameSite=${options.sameSite || 'Lax'}`];
  if (options.httpOnly) parts.push('HttpOnly');
  if (options.maxAge !== undefined) parts.push(`Max-Age=${options.maxAge}`);
  if (options.secure) parts.push('Secure');
  return parts.join('; ');
}

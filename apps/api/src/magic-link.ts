import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const MAGIC_LINK_TTL_SECONDS = 900;

export function normalizeMagicLinkEmail(value: string): string {
  const email = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '';
}

export function createMagicLinkToken(): string {
  return randomBytes(32).toString('hex');
}

export function hashMagicLinkToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function magicLinkIsValid(token: string, storedToken: string, expiresAt: Date, now = new Date()): boolean {
  if (!/^[a-f0-9]{64}$/u.test(token) || expiresAt.getTime() <= now.getTime()) return false;
  const supplied = Buffer.from(hashMagicLinkToken(token), 'hex');
  const stored = Buffer.from(storedToken, 'hex');
  return stored.length === supplied.length && timingSafeEqual(supplied, stored);
}

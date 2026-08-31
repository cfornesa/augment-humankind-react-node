import { describe, expect, it } from 'vitest';
import { createMagicLinkToken, hashMagicLinkToken, magicLinkIsValid, normalizeMagicLinkEmail } from '../src/magic-link.js';

describe('magic-link contract', () => {
  it('normalizes valid email identifiers and rejects malformed values', () => {
    expect(normalizeMagicLinkEmail('  User@Example.COM ')).toBe('user@example.com');
    expect(normalizeMagicLinkEmail('not-an-email')).toBe('');
  });

  it('validates a single-use token against its hashed, unexpired record', () => {
    const token = createMagicLinkToken();
    expect(magicLinkIsValid(token, hashMagicLinkToken(token), new Date(Date.now() + 1000))).toBe(true);
    expect(magicLinkIsValid(token, hashMagicLinkToken('other'), new Date(Date.now() + 1000))).toBe(false);
    expect(magicLinkIsValid(token, hashMagicLinkToken(token), new Date(Date.now() - 1000))).toBe(false);
  });
});

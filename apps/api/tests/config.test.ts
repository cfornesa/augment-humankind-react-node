import { describe, expect, it } from 'vitest';
import { readConfig } from '../src/config.js';

describe('configuration boundaries', () => {
  it('keeps a partial SMTP setup disabled during local development', () => {
    const config = readConfig({ SMTP_HOST: 'smtp.hostinger.com', SMTP_PORT: '465' });
    expect(config.smtp).toBeUndefined();
  });

  it('rejects a partial SMTP setup in production', () => {
    expect(() => readConfig({
      NODE_ENV: 'production',
      SMTP_HOST: 'smtp.hostinger.com',
      SMTP_PORT: '465',
    })).toThrow('SMTP_HOST and SMTP_FROM are required');
  });

  it('returns a complete SMTP setup without exposing unrelated configuration', () => {
    const config = readConfig({
      SMTP_HOST: 'smtp.example.test',
      SMTP_PORT: '465',
      SMTP_FROM: 'no-reply@example.test',
      SMTP_SECURE: 'true',
    });
    expect(config.smtp).toEqual({
      host: 'smtp.example.test',
      port: 465,
      from: 'no-reply@example.test',
      secure: true,
      user: undefined,
      password: undefined,
    });
  });
});

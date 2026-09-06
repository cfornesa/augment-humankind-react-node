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

  it('maps optional platform OAuth credentials', () => {
    const config = readConfig({
      WORDPRESS_COM_CLIENT_ID: 'wp-client', WORDPRESS_COM_CLIENT_SECRET: 'wp-secret',
      BLOGGER_CLIENT_ID: 'blogger-client', BLOGGER_CLIENT_SECRET: 'blogger-secret',
      LINKEDIN_CLIENT_ID: 'linkedin-client', LINKEDIN_CLIENT_SECRET: 'linkedin-secret',
      INSTAGRAM_CLIENT_ID: 'instagram-client', INSTAGRAM_CLIENT_SECRET: 'instagram-secret',
    });
    expect(config.oauthClientIds).toMatchObject({ wordpress_com: 'wp-client', blogger: 'blogger-client', linkedin: 'linkedin-client', instagram: 'instagram-client' });
    expect(config.oauthClientSecrets).toMatchObject({ wordpress_com: 'wp-secret', blogger: 'blogger-secret', linkedin: 'linkedin-secret', instagram: 'instagram-secret' });
  });

  it('selects PostgreSQL from the Replit-style DATABASE_URL without exposing credentials', () => {
    const config = readConfig({ DATABASE_URL: 'postgresql://rewrite:local-secret@localhost:5432/augment' });
    expect(config.databaseConfig).toEqual({
      dialect: 'postgres', host: 'localhost', port: 5432, database: 'augment', user: 'rewrite', password: 'local-secret',
    });
  });

  it('lets the active DATABASE_URL take precedence over legacy DB_* coexistence values', () => {
    const config = readConfig({
      DATABASE_URL: 'postgresql://rewrite:local-secret@localhost:5432/augment',
      DB_DIALECT: 'postgres', DB_HOST: 'legacy.mysql.test', DB_NAME: 'legacy', DB_USER: 'legacy', DB_PASS: 'legacy-secret',
    });
    expect(config.databaseConfig).toMatchObject({ dialect: 'postgres', host: 'localhost', database: 'augment', user: 'rewrite' });
  });

  it('uses Replit defaults and parses exact split-origin allowlists', () => {
    const config = readConfig({ DATABASE_URL: 'postgresql://rewrite:local-secret@localhost/augment', CORS_ALLOWED_ORIGINS: 'https://web.example.test, https://preview.example.test' });
    expect(config.host).toBe('0.0.0.0');
    expect(config.databaseConfig?.port).toBe(5432);
    expect(config.corsAllowedOrigins).toEqual(['https://web.example.test', 'https://preview.example.test']);
  });

  it('preserves the Replit PostgreSQL TLS requirement from DATABASE_URL', () => {
    const config = readConfig({ DATABASE_URL: 'postgresql://rewrite:local-secret@db.example.test:5432/augment?sslmode=require' });

    expect(config.databaseConfig).toMatchObject({ dialect: 'postgres', host: 'db.example.test', ssl: true });
  });
});

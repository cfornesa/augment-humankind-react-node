import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { readConfig, startupSummary } from '../src/config.js';

describe('GET /health', () => {
  it('returns a database-independent readiness response', async () => {
    const response = await request(createApp()).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'api', database: 'not_configured' });
  });
});

describe('API boundaries', () => {
  it('reports database readiness separately from API readiness', async () => {
    const response = await request(createApp()).get('/health/database');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: 'unavailable',
      service: 'database',
      reason: 'not_configured',
    });
  });

  it('returns bounded errors for malformed and oversized JSON', async () => {
    const app = createApp({ port: 3001, jsonBodyLimit: '10b', database: 'not_configured' });
    const malformed = await request(app)
      .post('/echo')
      .set('content-type', 'application/json')
      .send('{');
    const oversized = await request(app)
      .post('/echo')
      .set('content-type', 'application/json')
      .send({ value: 'this is larger than ten bytes' });

    expect(malformed.status).toBe(400);
    expect(malformed.body).toEqual({ error: 'invalid_json' });
    expect(oversized.status).toBe(413);
    expect(oversized.body).toEqual({ error: 'payload_too_large' });
  });

  it('does not expose secrets in startup diagnostics', () => {
    const summary = startupSummary({ port: 3001, jsonBodyLimit: '1mb', database: 'configured' });

    expect(summary).not.toContain('REWRITE_DATABASE_URL');
    expect(summary).not.toContain('mysql');
    expect(summary).toContain('configured');
  });

  it('rejects malformed configuration with a truthful, non-secret error', () => {
    expect(() => readConfig({ PORT: 'not-a-port' })).toThrow('Invalid local configuration');
  });
});

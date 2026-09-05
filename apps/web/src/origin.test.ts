import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeOrigin, resolveApiUrl, resolveSafeImageUrl } from './origin.js';

test('normalizes origin strings by trimming whitespace and trailing slashes', () => {
  assert.equal(normalizeOrigin('  https://api.example.com/  '), 'https://api.example.com');
  assert.equal(normalizeOrigin(''), '');
  assert.equal(normalizeOrigin(undefined), '');
});

test('resolves API URLs for same-origin and split-origin setups', () => {
  // Same-origin (empty or undefined origin) returns relative path
  assert.equal(resolveApiUrl('/api/posts'), '/api/posts');
  assert.equal(resolveApiUrl('/pieces/42/download', ''), '/pieces/42/download');

  // Split-origin prepends the configured origin
  assert.equal(
    resolveApiUrl('/pieces/42/download', 'https://api.example.com'),
    'https://api.example.com/pieces/42/download',
  );
  assert.equal(
    resolveApiUrl('collections/featured/download', 'https://api.example.com/'),
    'https://api.example.com/collections/featured/download',
  );
  assert.equal(
    resolveApiUrl('/user/auth/github/start', 'https://api.example.com'),
    'https://api.example.com/user/auth/github/start',
  );
});

test('resolves safe image URLs enforcing origin allowlists without wildcard access', () => {
  const windowOrigin = 'https://web.example.com';
  const apiOrigin = 'https://api.example.com';

  // Same-origin relative image
  assert.equal(
    resolveSafeImageUrl('/media/10', windowOrigin),
    '/media/10',
  );

  // Split-origin relative image gets routed to apiOrigin
  assert.equal(
    resolveSafeImageUrl('/media/10', windowOrigin, apiOrigin),
    'https://api.example.com/media/10',
  );

  // Image already on apiOrigin is preserved
  assert.equal(
    resolveSafeImageUrl('https://api.example.com/media/10', windowOrigin, apiOrigin),
    'https://api.example.com/media/10',
  );

  // External untrusted origins are rejected
  assert.equal(
    resolveSafeImageUrl('https://untrusted.com/tracker.png', windowOrigin, apiOrigin),
    null,
  );

  // Disallowed protocols are rejected
  assert.equal(
    resolveSafeImageUrl('javascript:alert(1)', windowOrigin, apiOrigin),
    null,
  );
});

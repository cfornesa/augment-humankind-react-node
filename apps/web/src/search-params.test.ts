import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBlogApiPath, buildSearchApiPath, parseBlogFilters } from './search-params.js';

test('parseBlogFilters parses defaults when empty', () => {
  const result = parseBlogFilters('');
  assert.deepEqual(result, { q: '', cat: '', sort: 'newest' });
});

test('parseBlogFilters normalizes query, category, and sort parameters', () => {
  const result = parseBlogFilters('?q=  creative coding  &cat= generative &sort=oldest');
  assert.deepEqual(result, { q: 'creative coding', cat: 'generative', sort: 'oldest' });

  const relevanceResult = parseBlogFilters('?q=test&sort=relevance');
  assert.deepEqual(relevanceResult, { q: 'test', cat: '', sort: 'relevance' });

  const invalidSortResult = parseBlogFilters('?sort=invalid');
  assert.deepEqual(invalidSortResult, { q: '', cat: '', sort: 'newest' });
});

test('buildBlogApiPath generates clean API paths preserving parameters', () => {
  assert.equal(buildBlogApiPath({}), '/api/posts?limit=25');
  assert.equal(
    buildBlogApiPath({ q: 'generative', cat: 'essays', sort: 'oldest' }),
    '/api/posts?limit=25&q=generative&cat=essays&sort=oldest',
  );
  assert.equal(
    buildBlogApiPath({ q: 'ai', sort: 'relevance', limit: 10 }),
    '/api/posts?limit=10&q=ai&sort=relevance',
  );
});

test('buildBlogApiPath prioritizes category route match', () => {
  assert.equal(
    buildBlogApiPath({ q: 'ignored' }, 'essays'),
    '/api/categories/essays/posts?limit=25',
  );
});

test('buildSearchApiPath retains query, type, and sort parameters', () => {
  assert.equal(
    buildSearchApiPath('cybernetics', 'pieces', 'relevance'),
    '/api/search?q=cybernetics&type=pieces&sort=relevance',
  );
  assert.equal(
    buildSearchApiPath('art', '', 'invalid'),
    '/api/search?q=art&sort=newest',
  );
});

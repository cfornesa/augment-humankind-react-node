import { describe, expect, it } from 'vitest';
import { parseSearchQuery, snippet } from '../src/search.js';

describe('search helpers', () => {
  it('normalizes phrases, terms, and short-token fallback terms', () => {
    expect(parseSearchQuery('"Blue sky" art')).toEqual({
      boolean: '+"blue sky" +art*',
      terms: ['blue', 'sky', 'art'],
      likeTerms: ['art'],
    });
  });

  it('bounds empty and oversized queries', () => {
    expect(parseSearchQuery('   ')).toBeNull();
    expect(parseSearchQuery('a'.repeat(250))?.terms[0]).toHaveLength(200);
  });

  it('creates a bounded highlighted snippet', () => {
    const result = snippet('A short description about a blue sky over the city.', ['blue', 'sky']);
    expect(result).toContain('<mark>blue</mark>');
    expect(result).toContain('<mark>sky</mark>');
    expect(result.length).toBeLessThanOrEqual(222);
  });
});

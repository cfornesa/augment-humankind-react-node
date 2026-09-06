export interface BlogFilterState {
  q: string;
  cat: string;
  sort: 'newest' | 'oldest' | 'relevance';
}

export function parseBlogFilters(search: string | URLSearchParams): BlogFilterState {
  const params = typeof search === 'string' ? new URLSearchParams(search) : search;
  const q = params.get('q')?.trim() || '';
  const cat = params.get('cat')?.trim() || '';
  const rawSort = params.get('sort')?.trim() || '';
  const sort = rawSort === 'oldest' || rawSort === 'relevance' ? rawSort : 'newest';
  return { q, cat, sort };
}

export function buildBlogApiPath(filters: { q?: string; cat?: string; sort?: string; limit?: number }, categoryMatch?: string | null): string {
  if (categoryMatch) {
    return `/api/categories/${encodeURIComponent(categoryMatch)}/posts?limit=${filters.limit ?? 25}`;
  }
  const params = new URLSearchParams();
  params.set('limit', String(filters.limit ?? 25));
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  if (filters.cat?.trim()) params.set('cat', filters.cat.trim());
  if (filters.sort === 'oldest' || filters.sort === 'relevance') params.set('sort', filters.sort);
  return `/api/posts?${params.toString()}`;
}

export function buildSearchApiPath(query: string, type: string, sort: string): string {
  const params = new URLSearchParams();
  params.set('q', query);
  if (type.trim()) params.set('type', type.trim());
  params.set('sort', sort === 'relevance' ? 'relevance' : 'newest');
  return `/api/search?${params.toString()}`;
}

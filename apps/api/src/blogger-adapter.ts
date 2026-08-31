import { buildSyndicatedContent, type SyndicationPayload } from './syndication.js';

const BLOGGER_API = 'https://www.googleapis.com/blogger/v3';

export type BloggerPublishResult = { externalId: string; externalUrl: string; attempts: number };

export class BloggerPublishError extends Error {
  constructor(public readonly code: 'invalid_configuration' | 'provider_error' | 'auth_error' | 'rate_limit' | 'timeout', message: string, public readonly status?: number) {
    super(message);
    this.name = 'BloggerPublishError';
  }
}

type FetchResponse = { ok: boolean; status: number; json(): Promise<unknown> };
type FetchLike = (url: string, init: { method: 'POST'; headers: Record<string, string>; body: string; signal: AbortSignal }) => Promise<FetchResponse>;

export type BloggerPublishOptions = { fetchImpl?: FetchLike; signal?: AbortSignal; timeoutMs?: number; maxRetries?: number };

function isHttpUrl(value: string): boolean {
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
}

async function request(fetchImpl: FetchLike, url: string, token: string, body: Record<string, unknown>, signal: AbortSignal, maxRetries: number): Promise<{ data: Record<string, unknown>; attempts: number }> {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetchImpl(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
      const parsed = await response.json().catch(() => ({}));
      if (response.ok) return { data: parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {}, attempts: attempt + 1 };
      if (attempt < maxRetries && (response.status === 429 || response.status >= 500)) continue;
      if (response.status === 401 || response.status === 403) throw new BloggerPublishError('auth_error', 'Blogger authorization was rejected', response.status);
      if (response.status === 429) throw new BloggerPublishError('rate_limit', 'Blogger rate limit reached', response.status);
      throw new BloggerPublishError('provider_error', 'Blogger rejected the publish request', response.status);
    } catch (error) {
      if (error instanceof BloggerPublishError) throw error;
      if (signal.aborted) throw new BloggerPublishError('timeout', 'Blogger request timed out');
      if (attempt >= maxRetries) throw new BloggerPublishError('provider_error', 'Blogger request failed');
    }
  }
  throw new BloggerPublishError('provider_error', 'Blogger request failed');
}

export async function publishBlogger(payload: SyndicationPayload, accessToken: string | null, metadata: Record<string, unknown>, options: BloggerPublishOptions = {}): Promise<BloggerPublishResult> {
  const blogId = typeof metadata.blogId === 'string' || typeof metadata.blogId === 'number' ? String(metadata.blogId).trim() : '';
  if (!accessToken) throw new BloggerPublishError('invalid_configuration', 'Blogger connection has no access token');
  if (!blogId) throw new BloggerPublishError('invalid_configuration', 'Blogger connection is missing blogId metadata');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000);
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once: true });
  try {
    const fetchImpl = options.fetchImpl ?? (fetch as unknown as FetchLike);
    const maxRetries = Math.max(0, Math.min(Math.trunc(options.maxRetries ?? 1), 3));
    const result = await request(fetchImpl, `${BLOGGER_API}/blogs/${encodeURIComponent(blogId)}/posts/`, accessToken, { kind: 'blogger#post', title: payload.title, content: buildSyndicatedContent(payload, { prependFeaturedImage: true }) }, controller.signal, maxRetries);
    const { data } = result;
    const externalId = typeof data.id === 'string' ? data.id : '';
    const externalUrl = typeof data.url === 'string' ? data.url : '';
    if (!externalId || !externalUrl || !isHttpUrl(externalUrl)) throw new BloggerPublishError('provider_error', 'Blogger did not return a valid post identifier and URL');
    return { externalId, externalUrl, attempts: result.attempts };
  } catch (error) {
    if (controller.signal.aborted) throw new BloggerPublishError('timeout', 'Blogger request timed out');
    throw error;
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', abort);
  }
}

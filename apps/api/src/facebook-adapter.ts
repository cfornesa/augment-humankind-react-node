import type { SyndicationPayload } from './syndication.js';

const FACEBOOK_API = 'https://graph.facebook.com/v20.0';

export type FacebookPublishResult = { externalId: string; externalUrl: string; attempts: number };

export class FacebookPublishError extends Error {
  constructor(public readonly code: 'invalid_configuration' | 'provider_error' | 'auth_error' | 'rate_limit' | 'timeout', message: string, public readonly status?: number) {
    super(message);
    this.name = 'FacebookPublishError';
  }
}

type FetchResponse = { ok: boolean; status: number; json(): Promise<unknown> };
type FetchLike = (url: string, init: { method: 'POST'; headers: Record<string, string>; body: string; signal: AbortSignal }) => Promise<FetchResponse>;
export type FacebookPublishOptions = { fetchImpl?: FetchLike; signal?: AbortSignal; timeoutMs?: number; maxRetries?: number };

function postText(payload: SyndicationPayload): string {
  const draft = typeof payload.socialPostDrafts?.facebook === 'string' ? payload.socialPostDrafts.facebook.trim() : '';
  const plain = payload.contentHtml.replace(/<[^>]*>/gu, ' ').replace(/\s+/gu, ' ').trim();
  const hashtags = payload.categorySlugs?.filter((slug) => /^[a-z0-9-]+$/iu.test(slug)).map((slug) => `#${slug.replace(/-/gu, '')}`).join(' ') || '';
  const text = draft || [payload.title.trim(), plain, hashtags].filter(Boolean).join('\n\n');
  return text.includes(payload.canonicalUrl) ? text : `${text}\n\n${payload.canonicalUrl}`;
}
function isHttpUrl(value: string): boolean { try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; } }

async function request(fetchImpl: FetchLike, url: string, token: string, body: Record<string, string>, signal: AbortSignal, maxRetries: number): Promise<{ data: Record<string, unknown>; attempts: number }> {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetchImpl(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
      const parsed = await response.json().catch(() => ({}));
      if (response.ok) return { data: parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {}, attempts: attempt + 1 };
      if (attempt < maxRetries && (response.status === 429 || response.status >= 500)) continue;
      if (response.status === 401 || response.status === 403) throw new FacebookPublishError('auth_error', 'Facebook authorization was rejected', response.status);
      if (response.status === 429) throw new FacebookPublishError('rate_limit', 'Facebook rate limit reached', response.status);
      throw new FacebookPublishError('provider_error', 'Facebook rejected the publish request', response.status);
    } catch (error) {
      if (error instanceof FacebookPublishError) throw error;
      if (signal.aborted) throw new FacebookPublishError('timeout', 'Facebook request timed out');
      if (attempt >= maxRetries) throw new FacebookPublishError('provider_error', 'Facebook request failed');
    }
  }
  throw new FacebookPublishError('provider_error', 'Facebook request failed');
}

export async function publishFacebook(payload: SyndicationPayload, accessToken: string | null, metadata: Record<string, unknown>, options: FacebookPublishOptions = {}): Promise<FacebookPublishResult> {
  const pageId = typeof metadata.pageId === 'string' ? metadata.pageId.trim() : '';
  if (!accessToken) throw new FacebookPublishError('invalid_configuration', 'Facebook connection has no access token');
  if (!pageId || pageId.length > 256 || /\s|[\u0000-\u001f]/u.test(pageId)) throw new FacebookPublishError('invalid_configuration', 'Facebook connection requires a valid pageId metadata value');
  if (!isHttpUrl(payload.canonicalUrl)) throw new FacebookPublishError('invalid_configuration', 'Facebook payload requires an HTTP(S) canonical URL');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000);
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once: true });
  try {
    const fetchImpl = options.fetchImpl ?? (fetch as unknown as FetchLike);
    const maxRetries = Math.max(0, Math.min(Math.trunc(options.maxRetries ?? 1), 3));
    const result = await request(fetchImpl, `${FACEBOOK_API}/${encodeURIComponent(pageId)}/feed`, accessToken, { message: postText(payload), link: payload.canonicalUrl }, controller.signal, maxRetries);
    const { data } = result;
    const externalId = typeof data.id === 'string' ? data.id : '';
    if (!externalId) throw new FacebookPublishError('provider_error', 'Facebook did not return a post identifier');
    const postId = externalId.includes('_') ? externalId.slice(externalId.indexOf('_') + 1) : externalId;
    const username = typeof metadata.username === 'string' ? metadata.username.trim() : '';
    return { externalId, externalUrl: `https://www.facebook.com/${encodeURIComponent(username || pageId)}/posts/${encodeURIComponent(postId)}`, attempts: result.attempts };
  } catch (error) {
    if (controller.signal.aborted) throw new FacebookPublishError('timeout', 'Facebook request timed out');
    throw error;
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', abort);
  }
}

import type { SyndicationPayload } from './syndication.js';

const INSTAGRAM_GRAPH_VERSION = 'v20.0';
const INSTAGRAM_CAPTION_LIMIT = 2200;

export type InstagramPublishResult = { externalId: string; externalUrl: string; attempts: number };

export class InstagramPublishError extends Error {
  constructor(public readonly code: 'invalid_configuration' | 'missing_media' | 'provider_error' | 'auth_error' | 'rate_limit' | 'timeout', message: string, public readonly status?: number) {
    super(message);
    this.name = 'InstagramPublishError';
  }
}

type FetchResponse = { ok: boolean; status: number; json(): Promise<unknown> };
type FetchLike = (url: string, init: { method: 'POST'; headers: Record<string, string>; body: string; signal: AbortSignal }) => Promise<FetchResponse>;

export type InstagramPublishOptions = {
  fetchImpl?: FetchLike;
  signal?: AbortSignal;
  timeoutMs?: number;
  maxRetries?: number;
};

function plainText(value: string): string {
  return value.replace(/<[^>]*>/gu, ' ').replace(/\s+/gu, ' ').trim();
}
function isHttpUrl(value: string): boolean { try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; } }

function captionFor(payload: SyndicationPayload): string {
  const draft = typeof payload.socialPostDrafts?.instagram === 'string' ? payload.socialPostDrafts.instagram.trim() : '';
  const source = draft || [payload.title.trim(), plainText(payload.contentHtml), payload.canonicalUrl].filter(Boolean).join('\n\n');
  if (source.length <= INSTAGRAM_CAPTION_LIMIT) return source;
  const suffix = `\n\n${payload.canonicalUrl}`;
  const budget = INSTAGRAM_CAPTION_LIMIT - suffix.length;
  return budget > 1 ? `${source.slice(0, budget - 1).trimEnd()}…${suffix}` : payload.canonicalUrl.slice(0, INSTAGRAM_CAPTION_LIMIT);
}

async function requestJson(fetchImpl: FetchLike, url: string, token: string, body: Record<string, string>, signal: AbortSignal, maxRetries: number): Promise<{ data: Record<string, unknown>; attempts: number }> {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetchImpl(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
      const parsed = await response.json().catch(() => ({}));
      if (response.ok) return { data: parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {}, attempts: attempt + 1 };
      if (attempt < maxRetries && (response.status === 429 || response.status >= 500)) continue;
      if (response.status === 401 || response.status === 403) throw new InstagramPublishError('auth_error', 'Instagram authorization was rejected', response.status);
      if (response.status === 429) throw new InstagramPublishError('rate_limit', 'Instagram rate limit reached', response.status);
      throw new InstagramPublishError('provider_error', 'Instagram rejected the publish request', response.status);
    } catch (error) {
      if (error instanceof InstagramPublishError) throw error;
      if (signal.aborted) throw new InstagramPublishError('timeout', 'Instagram request timed out');
      if (attempt >= maxRetries) throw new InstagramPublishError('provider_error', 'Instagram request failed');
    }
  }
  throw new InstagramPublishError('provider_error', 'Instagram request failed');
}

export async function publishInstagram(payload: SyndicationPayload, accessToken: string | null, metadata: Record<string, unknown>, options: InstagramPublishOptions = {}): Promise<InstagramPublishResult> {
  if (!payload.featuredImageUrl) throw new InstagramPublishError('missing_media', 'Instagram posts require a featured image URL');
  let imageUrl: URL;
  try { imageUrl = new URL(payload.featuredImageUrl); } catch { throw new InstagramPublishError('missing_media', 'Instagram featured image URL is invalid'); }
  if (!['http:', 'https:'].includes(imageUrl.protocol)) throw new InstagramPublishError('missing_media', 'Instagram featured image URL must be public');
  const userId = typeof metadata.igUserId === 'string' ? metadata.igUserId.trim() : typeof metadata.instagramUserId === 'string' ? metadata.instagramUserId.trim() : '';
  if (!accessToken) throw new InstagramPublishError('invalid_configuration', 'Instagram connection has no access token');
  if (!userId || userId.length > 256 || /\s|[\u0000-\u001f]/u.test(userId)) throw new InstagramPublishError('invalid_configuration', 'Instagram connection requires a valid igUserId metadata value');
  if (!isHttpUrl(payload.canonicalUrl)) throw new InstagramPublishError('invalid_configuration', 'Instagram payload requires an HTTP(S) canonical URL');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000);
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once: true });
  try {
    const fetchImpl = options.fetchImpl ?? (fetch as unknown as FetchLike);
    const maxRetries = Math.max(0, Math.min(Math.trunc(options.maxRetries ?? 1), 3));
    const base = `https://graph.facebook.com/${INSTAGRAM_GRAPH_VERSION}/${encodeURIComponent(userId)}`;
    const containerResult = await requestJson(fetchImpl, `${base}/media`, accessToken, { image_url: payload.featuredImageUrl, caption: captionFor(payload) }, controller.signal, maxRetries);
    const container = containerResult.data;
    const creationId = typeof container.id === 'string' ? container.id : '';
    if (!creationId) throw new InstagramPublishError('provider_error', 'Instagram did not return a media container');
    const publishedResult = await requestJson(fetchImpl, `${base}/media_publish`, accessToken, { creation_id: creationId }, controller.signal, maxRetries);
    const published = publishedResult.data;
    const externalId = typeof published.id === 'string' ? published.id : '';
    if (!externalId) throw new InstagramPublishError('provider_error', 'Instagram did not return a published media ID');
    const username = typeof metadata.igUsername === 'string' ? metadata.igUsername.trim() : '';
    return { externalId, externalUrl: username ? `https://www.instagram.com/${encodeURIComponent(username)}/` : 'https://www.instagram.com/', attempts: containerResult.attempts + publishedResult.attempts };
  } catch (error) {
    if (controller.signal.aborted) throw new InstagramPublishError('timeout', 'Instagram request timed out');
    throw error;
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', abort);
  }
}

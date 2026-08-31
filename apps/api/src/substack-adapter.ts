import { buildSyndicatedContent, type SyndicationPayload } from './syndication.js';

export type SubstackPublishResult = { externalId: string; externalUrl: string; attempts: number };
export class SubstackPublishError extends Error {
  constructor(public readonly code: 'invalid_configuration' | 'provider_error' | 'auth_error' | 'rate_limit' | 'timeout', message: string, public readonly status?: number) { super(message); this.name = 'SubstackPublishError'; }
}
type FetchResponse = { ok: boolean; status: number; json(): Promise<unknown> };
type FetchLike = (url: string, init: { method: 'GET' | 'POST'; headers: Record<string, string>; body?: string; signal: AbortSignal }) => Promise<FetchResponse>;
export type SubstackPublishOptions = { fetchImpl?: FetchLike; signal?: AbortSignal; timeoutMs?: number; maxRetries?: number };

function normalizeHost(value: unknown): string {
  if (typeof value !== 'string') return '';
  try { return new URL(value.includes('://') ? value : `https://${value}`).hostname.toLowerCase(); } catch { return ''; }
}
function isHttpUrl(value: string): boolean { try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; } }
function cookieHeader(value: string): string {
  const raw = value.replace(/^cookie:\s*/iu, '').trim();
  return raw.includes('=') ? raw : raw ? `connect.sid=${raw}` : '';
}
function documentFromHtml(html: string): Record<string, unknown> {
  const content: Array<Record<string, unknown>> = [];
  for (const block of html.replace(/<script[\s\S]*?<\/script>/giu, '').match(/<(h[1-6]|p|blockquote|li|img)\b[^>]*>[\s\S]*?<\/\1>|<img\b[^>]*>/giu) || []) {
    const tag = block.match(/^<(h[1-6]|p|blockquote|li|img)/iu)?.[1]?.toLowerCase() || 'p';
    const text = block.replace(/<[^>]*>/gu, ' ').replace(/\s+/gu, ' ').trim();
    if (tag === 'img') { const src = block.match(/\bsrc=["']([^"']+)["']/iu)?.[1]; if (src) content.push({ type: 'image', attrs: { src } }); }
    else if (text) content.push({ type: tag.startsWith('h') ? 'heading' : tag === 'blockquote' ? 'blockquote' : 'paragraph', ...(tag.startsWith('h') ? { attrs: { level: Number(tag.slice(1)) } } : {}), content: [{ type: 'text', text }] });
  }
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph', content: [{ type: 'text', text: '' }] }] };
}
async function request(fetchImpl: FetchLike, url: string, token: string, method: 'GET' | 'POST', body: Record<string, unknown> | undefined, host: string, signal: AbortSignal, maxRetries: number): Promise<{ data: Record<string, unknown>; attempts: number }> {
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await fetchImpl(url, { method, headers: { Accept: 'application/json', 'Content-Type': 'application/json', Cookie: token, Origin: `https://${host}`, Referer: `https://${host}/publish/post`, 'User-Agent': 'Mozilla/5.0' }, ...(body ? { body: JSON.stringify(body) } : {}), signal });
      const parsed = await response.json().catch(() => ({}));
      if (response.ok) return { data: parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {}, attempts: attempt + 1 };
      if (attempt < maxRetries && (response.status === 429 || response.status >= 500)) continue;
      if (response.status === 401 || response.status === 403) throw new SubstackPublishError('auth_error', 'Substack authorization was rejected', response.status);
      if (response.status === 429) throw new SubstackPublishError('rate_limit', 'Substack rate limit reached', response.status);
      throw new SubstackPublishError('provider_error', 'Substack rejected the publish request', response.status);
    } catch (error) { if (error instanceof SubstackPublishError) throw error; if (signal.aborted) throw new SubstackPublishError('timeout', 'Substack request timed out'); if (attempt >= maxRetries) throw new SubstackPublishError('provider_error', 'Substack request failed'); }
  }
  throw new SubstackPublishError('provider_error', 'Substack request failed');
}

export async function publishSubstack(payload: SyndicationPayload, sessionCookie: string | null, metadata: Record<string, unknown>, options: SubstackPublishOptions = {}): Promise<SubstackPublishResult> {
  const cookie = cookieHeader(sessionCookie || '');
  const host = normalizeHost(metadata.publicationHost);
  const publicationId = typeof metadata.publicationId === 'string' || typeof metadata.publicationId === 'number' ? String(metadata.publicationId).trim() : '';
  if (!cookie || !host || !publicationId) throw new SubstackPublishError('invalid_configuration', 'Substack integration requires a session cookie, publication host, and publication ID');
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 15_000); const abort = () => controller.abort(); options.signal?.addEventListener('abort', abort, { once: true });
  try {
    const fetchImpl = options.fetchImpl ?? (fetch as unknown as FetchLike); const retries = Math.max(0, Math.min(Math.trunc(options.maxRetries ?? 1), 3));
    const profileResult = await request(fetchImpl, 'https://substack.com/api/v1/user/profile/self', cookie, 'GET', undefined, host, controller.signal, retries);
    const profile = profileResult.data;
    const userId = Number(profile.id ?? 0); if (!Number.isInteger(userId) || userId < 1) throw new SubstackPublishError('auth_error', 'Substack session is not authenticated');
    const base = `https://${host}/api/v1`; const draftResult = await request(fetchImpl, `${base}/drafts`, cookie, 'POST', { draft_title: payload.title.trim() || 'Untitled', draft_subtitle: '', draft_body: JSON.stringify(documentFromHtml(buildSyndicatedContent(payload, { prependFeaturedImage: true }))), draft_bylines: [{ id: userId, is_guest: false }], draft_podcast_url: null, draft_podcast_duration: null, draft_section_id: null, section_chosen: false, audience: 'everyone', type: 'newsletter', write_comment_permissions: 'everyone' }, host, controller.signal, retries); const draft = draftResult.data;
    const draftId = typeof draft.id === 'string' || typeof draft.id === 'number' ? String(draft.id) : ''; if (!draftId) throw new SubstackPublishError('provider_error', 'Substack did not return a draft identifier');
    const prepublishResult = await request(fetchImpl, `${base}/drafts/${encodeURIComponent(draftId)}/prepublish`, cookie, 'GET', undefined, host, controller.signal, retries);
    const publishedResult = await request(fetchImpl, `${base}/drafts/${encodeURIComponent(draftId)}/publish`, cookie, 'POST', { send: false, share_automatically: false }, host, controller.signal, retries); const published = publishedResult.data;
    const externalId = typeof published.id === 'string' || typeof published.id === 'number' ? String(published.id) : draftId;
    const externalUrl = typeof published.url === 'string' ? published.url : typeof published.canonical_url === 'string' ? published.canonical_url : typeof draft.url === 'string' ? draft.url : `${base}/p/${encodeURIComponent(String(published.slug || draft.slug || draftId))}`;
    if (!externalId || !isHttpUrl(externalUrl)) throw new SubstackPublishError('provider_error', 'Substack did not return a valid published post URL');
    return { externalId, externalUrl, attempts: profileResult.attempts + draftResult.attempts + prepublishResult.attempts + publishedResult.attempts };
  } catch (error) { if (controller.signal.aborted) throw new SubstackPublishError('timeout', 'Substack request timed out'); throw error; } finally { clearTimeout(timeout); options.signal?.removeEventListener('abort', abort); }
}

import { lookup } from 'node:dns/promises';

export type ParsedFeedItem = { title: string; content: string; contentText: string; link: string | null; published: string | null; guid: string; author: string | null };

function decode(value: string): string {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
}
function tag(block: string, name: string): string { return block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))?.[1] || ''; }
function link(block: string): string | null { return block.match(/<link(?:\s[^>]*href=["']([^"']+)["'][^>]*|\s[^>]*>([\s\S]*?)<\/link>)/i)?.[1] || decode(block.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1] || '') || null; }
function items(xml: string): string[] { return [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi)].map((match) => match[0]).slice(0, 100); }
export function parseFeedXml(xml: string): ParsedFeedItem[] {
  return items(xml).map((block) => {
    const atom = /^<entry/i.test(block);
    const content = decode(tag(block, atom ? 'content' : 'content:encoded') || tag(block, atom ? 'summary' : 'description'));
    const rawLink = link(block);
    const guid = decode(tag(block, atom ? 'id' : 'guid') || rawLink || '');
    return { title: decode(tag(block, 'title')) || 'Untitled', content, contentText: content, link: rawLink, published: decode(tag(block, atom ? 'published' : 'pubDate')) || null, guid, author: decode(tag(block, atom ? 'name' : 'author')) || null };
  }).filter((item) => item.guid !== '');
}

function isPrivateAddress(address: string): boolean {
  const normalized = address.toLowerCase();
  if (normalized === '::1' || normalized === 'localhost' || normalized.startsWith('fe80:') || normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
  const octets = normalized.split('.').map(Number);
  if (octets.length !== 4 || octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) return false;
  return octets[0] === 10 || octets[0] === 127 || (octets[0] === 169 && octets[1] === 254)
    || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
    || (octets[0] === 192 && octets[1] === 168) || octets[0] === 0;
}

async function validateRemoteUrl(url: URL): Promise<void> {
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port && !['80', '443'].includes(url.port)) throw new Error('invalid_feed_url');
  const results = await lookup(url.hostname, { all: true, verbatim: true });
  if (results.length === 0 || results.some((result) => isPrivateAddress(result.address))) throw new Error('unsafe_feed_url');
}

export async function fetchFeed(url: string): Promise<string> {
  let current = new URL(url);
  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    await validateRemoteUrl(current);
    const response = await fetch(current, { headers: { accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*', 'user-agent': 'AugmentHumankindFeedFetcher/1.0' }, signal: AbortSignal.timeout(15_000), redirect: 'manual' });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get('location');
      if (!location || redirectCount === 3) throw new Error('feed_redirect_failed');
      current = new URL(location, current);
      continue;
    }
    if (!response.ok) throw new Error('feed_fetch_failed');
    const text = await response.text();
    if (text.length > 2_000_000) throw new Error('feed_too_large');
    return text;
  }
  throw new Error('feed_redirect_failed');
}

import { normalizeOrigin } from './origin.js';

export type PageMeta = {
  title: string | null;
  description: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
} | null | undefined;

export type DocumentMetadata = {
  title: string;
  description: string;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
};

// Stored page metadata is applied to the document head as attributes/text
// only. A page without metadata falls back to the site title/description and
// emits no Open Graph values. Open Graph images are restricted to same-origin
// http(s) URLs, matching the rewrite's same-origin media policy; relative
// stored paths such as `/image/83` resolve to an absolute public URL.
export function resolveOgImageUrl(value: string | null | undefined, origin: string): string | null {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  const base = normalizeOrigin(origin);
  if (!trimmed || trimmed.length > 2048 || !base) return null;
  try {
    const url = new URL(trimmed, base);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    if (url.origin !== base) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function computePageMetadata(
  meta: PageMeta,
  fallback: { title: string; description: string },
  origin: string,
): DocumentMetadata {
  if (!meta) {
    return { title: fallback.title, description: fallback.description, ogTitle: null, ogDescription: null, ogImage: null };
  }
  return {
    title: meta.title?.trim() ? meta.title.trim() : fallback.title,
    description: meta.description?.trim() ? meta.description.trim() : fallback.description,
    ogTitle: meta.ogTitle?.trim() ? meta.ogTitle.trim() : null,
    ogDescription: meta.ogDescription?.trim() ? meta.ogDescription.trim() : null,
    ogImage: resolveOgImageUrl(meta.ogImage, origin),
  };
}

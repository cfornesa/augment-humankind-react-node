export function normalizeOrigin(origin?: string): string {
  return (origin || '').trim().replace(/\/$/u, '');
}

export function resolveApiUrl(path: string, configuredApiOrigin?: string): string {
  const origin = normalizeOrigin(configuredApiOrigin);
  if (!origin) return path;
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}

export function resolveSafeImageUrl(value: string | null, windowOrigin: string, configuredApiOrigin?: string): string | null {
  if (!value) return null;
  try {
    const origin = normalizeOrigin(configuredApiOrigin);
    const url = new URL(value, windowOrigin);
    if (url.origin !== windowOrigin && (!origin || url.origin !== new URL(origin).origin)) return null;
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    return origin ? `${origin}${url.pathname}${url.search}${url.hash}` : `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

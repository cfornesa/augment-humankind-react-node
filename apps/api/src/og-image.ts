import sharp from 'sharp';

type OgPost = {
  title: string;
  createdAt: string | null;
  categories: Array<{ name: string }>;
};

type OgSite = {
  title: string;
  colors?: {
    light?: Record<string, string>;
  };
};

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  }[character] || character));
}

function shorten(value: string, length: number): string {
  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized.length <= length ? normalized : `${normalized.slice(0, length - 1).trimEnd()}…`;
}

function color(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const hex = value.match(/^#(?:[\da-f]{3}|[\da-f]{6})$/i);
  if (hex) return value;
  const hsl = value.match(/^(-?[\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/);
  if (!hsl) return fallback;
  let hue = Number(hsl[1]) % 360;
  if (hue < 0) hue += 360;
  const saturation = Math.min(100, Math.max(0, Number(hsl[2]))) / 100;
  const lightness = Math.min(100, Math.max(0, Number(hsl[3]))) / 100;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs((hue / 60) % 2 - 1));
  const match = hue < 60 ? [chroma, x, 0] : hue < 120 ? [x, chroma, 0]
    : hue < 180 ? [0, chroma, x] : hue < 240 ? [0, x, chroma]
      : hue < 300 ? [x, 0, chroma] : [chroma, 0, x];
  const m = lightness - chroma / 2;
  return `#${match.map((channel) => Math.round((channel + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}

export function buildOgPostSvg(post: OgPost, site: OgSite): string {
  const palette = site.colors?.light || {};
  const background = color(palette.background, '#f7f3e8');
  const foreground = color(palette.foreground, '#1e1b16');
  const muted = color(palette.muted_foreground || palette.muted, '#5b5448');
  const primary = color(palette.primary, '#2a7c6f');
  const panel = color(palette.secondary, '#e9dfcf');
  const title = shorten(post.title || 'Untitled post', 105);
  const siteTitle = shorten(site.title || 'My Site', 55);
  const category = shorten(post.categories[0]?.name || 'Blog', 42);
  const date = post.createdAt ? new Date(post.createdAt).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  }) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-labelledby="title desc">
  <title id="title">${escapeXml(title)}</title><desc id="desc">${escapeXml(siteTitle)}</desc>
  <rect width="1200" height="630" fill="${background}"/>
  <rect x="64" y="64" width="1072" height="502" rx="18" fill="${panel}"/>
  <rect x="64" y="64" width="22" height="502" rx="11" fill="${primary}"/>
  <text x="126" y="148" fill="${primary}" font-family="Arial, sans-serif" font-size="28" font-weight="700">${escapeXml(siteTitle)}</text>
  <text x="126" y="270" fill="${foreground}" font-family="Arial, sans-serif" font-size="52" font-weight="700">${escapeXml(title)}</text>
  <text x="126" y="454" fill="${muted}" font-family="Arial, sans-serif" font-size="24">${escapeXml(category)}${date ? ` · ${escapeXml(date)}` : ''}</text>
</svg>`;
}

export async function buildOgPostPng(post: OgPost, site: OgSite): Promise<Buffer> {
  return sharp(Buffer.from(buildOgPostSvg(post, site), 'utf8')).png({ compressionLevel: 9 }).toBuffer();
}

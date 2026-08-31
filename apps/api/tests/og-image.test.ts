import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { buildOgPostPng, buildOgPostSvg } from '../src/og-image.js';

const post = { title: 'A <safe> post & title', createdAt: '2026-08-30T00:00:00.000Z', categories: [{ name: 'Notes' }] };
const site = { title: 'Augment & Humankind', colors: { light: { background: '220 20% 97%', foreground: '220 10% 10%', primary: '160 50% 35%' } } };

describe('Open Graph post image', () => {
  it('escapes content and renders a 1200x630 PNG locally', async () => {
    const svg = buildOgPostSvg(post, site);
    expect(svg).toContain('A &lt;safe&gt; post &amp; title');
    expect(svg).not.toContain('A <safe> post & title');
    const png = await buildOgPostPng(post, site);
    expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    await expect(sharp(png).metadata()).resolves.toMatchObject({ width: 1200, height: 630, format: 'png' });
  });
});

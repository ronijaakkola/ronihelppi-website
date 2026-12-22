import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { renderOgImage, titleFontSize } from './card';
import { OG_SIZE, ogImagePath } from './path';

describe('ogImagePath', () => {
  it('puts a page thumbnail under /og/<section>/<slug>.png', () => {
    expect(ogImagePath('lab', 'sliding-tabs')).toBe('/og/lab/sliding-tabs.png');
  });
});

describe('titleFontSize', () => {
  it('sets a short title at the display size', () => {
    expect(titleFontSize('Clear Skies')).toBe(76);
  });

  it('steps down as the title gets longer', () => {
    const medium = titleFontSize('x'.repeat(90));
    const long = titleFontSize('x'.repeat(140));
    expect(medium).toBeLessThan(76);
    expect(long).toBeLessThan(medium);
  });
});

describe('renderOgImage', () => {
  it('draws a PNG at the size link previews expect', async () => {
    const png = await renderOgImage({ title: 'A test title', section: 'writing' });
    const meta = await sharp(png).metadata();
    expect(meta.format).toBe('png');
    expect({ width: meta.width, height: meta.height }).toEqual(OG_SIZE);
  });

  it('keeps the card padding clear, however long the title', async () => {
    for (const title of ['Short', 'x '.repeat(35), 'word '.repeat(22), 'longer words '.repeat(14)]) {
      const png = await renderOgImage({ title, section: 'projects' });
      // The bottom 56 rows and the right 64 columns hold nothing but the background
      for (const region of [
        { left: 0, top: OG_SIZE.height - 56, width: OG_SIZE.width, height: 56 },
        { left: OG_SIZE.width - 64, top: 0, width: 64, height: OG_SIZE.height },
      ]) {
        // stats() reads the whole input, so cut the region out first
        const { channels } = await sharp(await sharp(png).extract(region).png().toBuffer()).stats();
        expect(channels.map((c) => c.max - c.min), `"${title.slice(0, 20)}…" ${JSON.stringify(region)}`).toEqual(channels.map(() => 0));
      }
    }
  });

  it('draws the title: two titles give two different images', async () => {
    const a = await renderOgImage({ title: 'First title', section: 'writing' });
    const b = await renderOgImage({ title: 'Second title', section: 'writing' });
    expect(a.equals(b)).toBe(false);
  });

  it('draws the line under the title when there is one', async () => {
    const without = await renderOgImage({ title: 'Same title' });
    const withLine = await renderOgImage({ title: 'Same title', subtitle: 'A line' });
    expect(without.equals(withLine)).toBe(false);
  });

  it('draws the section path: the same title differs between sections', async () => {
    const a = await renderOgImage({ title: 'Same title', section: 'writing' });
    const b = await renderOgImage({ title: 'Same title', section: 'lab' });
    expect(a.equals(b)).toBe(false);
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { OG_SIZE, type OgSection } from './path';

// The social thumbnail of a post, project or Lab demo: the header's logo tile,
// the site address with the section, and the page title. The site's own card has
// no section and a line under the title.
//
// One image serves every viewer, so it is drawn in the light theme only. The
// colours are the light values of the tokens named beside them in
// src/styles/global.css.
const COLOR = {
  bg: '#f7f3eb', // --color-bg
  text: '#1c1b18', // --color-text
  muted: '#625e56', // --color-text-muted
  tile: '#e5dfd2', // --color-surface-raised
  logoQuiet: '#b9b3a8', // --color-logo-quiet
  logoR: '#23802d', // --color-accent-line
};

// The header's mark (src/components/Header.astro): same paths, view box and
// line width, on the header's tile scaled from 38px to 72px.
const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="21 1 58 94" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="10"><path stroke="${COLOR.logoQuiet}" d="M32 62 L32 12 M61.57 48.21 A18 18 0 0 1 68 62 L68 84"/><path stroke="${COLOR.logoR}" d="M32 84 L32 62 A18 18 0 0 1 61.57 48.21"/></svg>`;
// The view box above is the header's (26 6 48 84) grown by half the line width
// on each side, so the round ends are not cut; the size grows to match.
const LOGO_HEIGHT = (22 / 38) * 72 * (94 / 84);
const LOGO_WIDTH = LOGO_HEIGHT * (58 / 94);

// Static cuts of the site's fonts, built by scripts/og-fonts.py. Read from the
// project root, because a built endpoint no longer sits beside this file.
const font = (file: string) => readFileSync(join(process.cwd(), 'src/og/fonts', file));
const FONTS = [
  { name: 'Allo', data: font('allo-500-rond40-opsz32.ttf'), weight: 500 as const, style: 'normal' as const },
  { name: 'Inter', data: font('inter-500-latin.ttf'), weight: 500 as const, style: 'normal' as const },
];

/**
 * The title's size in pixels. A title that would run past three lines at the
 * display size steps down, so the longest still fits the card.
 */
export function titleFontSize(title: string): number {
  if (title.length <= 70) return 76;
  if (title.length <= 110) return 64;
  return 52;
}

type Element = { type: string; props: Record<string, unknown> };
const el = (type: string, props: Record<string, unknown>, children?: unknown): Element => ({
  type,
  props: children === undefined ? props : { ...props, children },
});

// A type, not an interface: Astro's route props need an index signature
export type OgCard = {
  title: string;
  /** Written after the site address. */
  section?: OgSection;
  /** A quieter line under the title. */
  subtitle?: string;
};

function card({ title, section, subtitle }: OgCard): Element {
  const address = { fontFamily: 'Inter', fontWeight: 500, fontSize: 30, letterSpacing: -0.3 };
  return el(
    'div',
    {
      style: {
        ...OG_SIZE,
        // Without this the padding is added to the size and the title leaves the card
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        backgroundColor: COLOR.bg,
      },
    },
    [
      el('div', { style: { display: 'flex', alignItems: 'center', gap: 18 } }, [
        el(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 72,
              height: 72,
              borderRadius: 21,
              backgroundColor: COLOR.tile,
            },
          },
          el('img', {
            src: `data:image/svg+xml,${encodeURIComponent(LOGO)}`,
            width: LOGO_WIDTH,
            height: LOGO_HEIGHT,
          }),
        ),
        el('div', { style: { display: 'flex', ...address } }, [
          el('span', { style: { color: COLOR.text } }, 'ronihelppi.com'),
          ...(section ? [el('span', { style: { color: COLOR.muted } }, `/${section}`)] : []),
        ]),
      ]),
      el('div', { style: { display: 'flex', flexDirection: 'column', gap: 12 } }, [
        el(
          'div',
          {
            style: {
              fontFamily: 'Allo',
              fontWeight: 500,
              fontSize: titleFontSize(title),
              lineHeight: 1.1,
              letterSpacing: -1.5,
              color: COLOR.text,
              textWrap: 'balance',
            },
          },
          title,
        ),
        ...(subtitle
          ? [el('div', { style: { fontFamily: 'Inter', fontWeight: 500, fontSize: 36, letterSpacing: -0.5, color: COLOR.muted } }, subtitle)]
          : []),
      ]),
    ],
  );
}

/** Draws a page's social thumbnail as a PNG. */
export async function renderOgImage(content: OgCard): Promise<Buffer> {
  // Satori takes React elements; these plain objects have the same shape
  const svg = await satori(card(content) as unknown as Parameters<typeof satori>[0], {
    ...OG_SIZE,
    fonts: FONTS,
  });
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** The sections whose pages get a generated social thumbnail. */
export type OgSection = 'writing' | 'projects' | 'lab';

/**
 * Site-root-relative path of a page's social thumbnail. The page's `og:image`
 * and the endpoint that draws it (`src/pages/og/[...path].png.ts`) both build
 * it here. Kept apart from `card.ts`, which loads fonts from disk.
 */
export function ogImagePath(section: OgSection, slug: string): string {
  return `/og/${section}/${slug}.png`;
}

/** The thumbnail of every page without one of its own: home, about, the section lists. */
export const OG_DEFAULT_PATH = '/og/default.png';

/** The size link previews are drawn at, in pixels. */
export const OG_SIZE = { width: 1200, height: 630 } as const;

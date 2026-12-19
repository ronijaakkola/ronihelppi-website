import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { HERO_PILL_SIZES, type PillPlacement } from './hero-swap';

/** A picture picked for the hero pills in /dev/hero-pictures, with its crop. */
export interface HeroPick extends PillPlacement {
  /** Path from the repo root */
  src: string;
}

/** A picked picture, ready for an `<img>` in a pill. */
export interface HeroPicture extends HeroPick {
  url: string;
  srcset?: string;
}

const PICKS_FILE = 'src/data/hero-pictures.json';

const assets = import.meta.glob<ImageMetadata>(
  ['/src/content/images/*.{png,jpg,jpeg,webp}', '/src/assets/*.{png,jpg,jpeg,webp}'],
  { eager: true, import: 'default' },
);

// The Lab demos' posters (the still frame of each preview video). They are
// static files in public/, so they are served as they are.
const posters = readdirSync('public/lab')
  .map((slug) => `/public/lab/${slug}/poster.webp`)
  .filter((path) => existsSync(path.slice(1)));

async function load(src: string): Promise<Pick<HeroPicture, 'url' | 'srcset'>> {
  if (!assets[src]) return { url: src.replace('/public', '') };
  const image = await getImage({ src: assets[src], width: 598, widths: [598, 299], sizes: HERO_PILL_SIZES });
  return { url: image.src, srcset: image.srcSet.attribute };
}

/** Every picture the hero pills could show: its path from the repo root, and the URL to load it from. */
export async function heroPictureUrls(): Promise<Record<string, string>> {
  const sources = [...Object.keys(assets), ...posters];
  return Object.fromEntries(await Promise.all(sources.map(async (src) => [src, (await load(src)).url] as const)));
}

/**
 * The picks as saved by the picker. Read from disk, not imported: the dev
 * server keeps this file out of its watcher (see src/dev/hero-pictures), so
 * an import would stay stale until a restart.
 */
export function readHeroPicks(): string {
  return readFileSync(PICKS_FILE, 'utf8');
}

/**
 * The pictures picked for the hero pills, in the order they were picked. The
 * pills start on the first three; the rest swap in.
 */
export async function heroPictures(): Promise<HeroPicture[]> {
  const known = [...Object.keys(assets), ...posters];
  const picks = (JSON.parse(readHeroPicks()) as HeroPick[]).filter((pick) => known.includes(pick.src));
  if (picks.length < 3) throw new Error(`The hero needs three pictures; ${PICKS_FILE} has ${picks.length}.`);
  return Promise.all(picks.map(async (pick) => ({ ...pick, ...(await load(pick.src)) })));
}

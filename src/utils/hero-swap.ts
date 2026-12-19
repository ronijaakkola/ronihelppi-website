/** `sizes` for a pill's picture: 299px wide in the desktop column, 114px in a phone column. */
export const HERO_PILL_SIZES = '(max-width: 600px) 114px, 299px';

/** Where a picture sits inside a hero pill: `x` and `y` from 0 to 100, `zoom` from 1 up. */
export interface PillPlacement {
  x: number;
  y: number;
  zoom: number;
}

/**
 * The inline style that crops a picture inside its pill. Zoom scales around
 * the same point the crop is anchored to, so the picture always fills the pill.
 */
export function placementStyle({ x, y, zoom }: PillPlacement): string {
  return `object-position: ${x}% ${y}%; transform-origin: ${x}% ${y}%; scale: ${zoom};`;
}

/**
 * The next swap in the hero: which pill changes, and to which picture.
 * `shown` holds the picture each pill is showing, as indexes into the `count`
 * pictures. The pill is never the one that swapped last, and the picture is
 * never one a pill is showing. Null when there is no spare picture.
 */
export function nextSwap(
  shown: number[],
  count: number,
  lastPill: number,
  random = Math.random,
): { pill: number; picture: number } | null {
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];
  const spare = Array.from({ length: count }, (_, i) => i).filter((i) => !shown.includes(i));
  if (!spare.length) return null;
  return { pill: pick(shown.map((_, i) => i).filter((i) => i !== lastPill)), picture: pick(spare) };
}

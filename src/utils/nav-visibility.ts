/**
 * When the fixed nav bar hides: it slides away while the reader scrolls down
 * and comes back on a small scroll up. Pure, so the rule can be unit tested; the
 * Header script feeds it `window.scrollY` on each scroll frame.
 */

export interface NavScroll {
  hidden: boolean;
  /** The last scroll position seen */
  y: number;
  /** Where the reader last changed direction */
  turnY: number;
  down: boolean;
}

export function initialNavScroll(y: number): NavScroll {
  return { hidden: false, y, turnY: y, down: true };
}

/**
 * The bar hides once the reader has scrolled `tolerance` pixels down from where
 * they last turned, past `topZone` (the top of the page, where the bar belongs),
 * and shows once they have scrolled `tolerance` pixels back up. Within `topZone`
 * it is always shown.
 */
export function nextNavScroll(
  prev: NavScroll,
  y: number,
  topZone: number,
  tolerance = 8
): NavScroll {
  if (y === prev.y) return prev;
  const down = y > prev.y;
  const turnY = down === prev.down ? prev.turnY : prev.y;
  let hidden = prev.hidden;
  if (y <= topZone) hidden = false;
  else if (down && y - turnY >= tolerance) hidden = true;
  else if (!down && turnY - y >= tolerance) hidden = false;
  return { hidden, y, turnY, down };
}

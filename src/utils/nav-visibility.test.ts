import { describe, it, expect } from 'vitest';
import { initialNavScroll, nextNavScroll, type NavScroll } from './nav-visibility';

const TOP = 104;

/** Feed a series of scroll positions through, starting from `start` */
function scrollThrough(start: number, ...ys: number[]): NavScroll {
  return ys.reduce((state, y) => nextNavScroll(state, y, TOP), initialNavScroll(start));
}

describe('nextNavScroll', () => {
  it('starts shown', () => {
    expect(initialNavScroll(900).hidden).toBe(false);
  });

  it('hides once the reader scrolls down past the top of the page', () => {
    expect(scrollThrough(0, 50, 120, 200).hidden).toBe(true);
  });

  it('stays shown while still within the top of the page', () => {
    expect(scrollThrough(0, 40, 80, 100).hidden).toBe(false);
  });

  it('ignores a downward nudge smaller than the tolerance', () => {
    expect(scrollThrough(800, 803, 806).hidden).toBe(false);
  });

  it('comes back on a small scroll up, even in small steps', () => {
    const hidden = scrollThrough(0, 400, 800);
    expect(hidden.hidden).toBe(true);
    expect(scrollThrough(0, 400, 800, 797, 794).hidden).toBe(true);
    expect(scrollThrough(0, 400, 800, 797, 794, 791).hidden).toBe(false);
  });

  it('measures a turn from where the direction changed', () => {
    // Down to 800, up 5 (not enough), then down again: still hidden
    expect(scrollThrough(0, 800, 795, 900).hidden).toBe(true);
    // Up from 800 to 700 shows it; a 5px dip down doesn't hide it again
    expect(scrollThrough(0, 800, 700, 705).hidden).toBe(false);
  });

  it('always shows at the top of the page', () => {
    expect(scrollThrough(0, 800, 900, 60).hidden).toBe(false);
  });

  it('returns the same state when the position has not changed', () => {
    const state = scrollThrough(0, 800);
    expect(nextNavScroll(state, 800, TOP)).toBe(state);
  });
});

import { useSyncExternalStore } from 'react';

// Each level keeps everything below it and adds its own parts.
export const LEVELS = [
  { name: 'Standard', price: 420, use: 'For pumps and fans' },
  { name: 'Cooled', price: 560, use: 'For nonstop, heavy duty' },
  { name: 'Drive', price: 790, use: 'For lines that change speed' },
  { name: 'Geared', price: 1040, use: 'For hoists and mixers' },
];

export const MAX_QTY = 5;

export const PRODUCT = 'Induction motor';

// Volume discount by quantity, from one unit to five.
const DISCOUNT = [0, 0.05, 0.1, 0.15, 0.2];

/** What the volume discount takes off the list price. */
export const saving = (level: number, qty: number) => Math.round(LEVELS[level].price * qty * DISCOUNT[qty - 1]);

export const total = (level: number, qty: number) => LEVELS[level].price * qty - saving(level, qty);

// The drawing is computed at a pixel width, so the demo picks a smaller one
// when the stage is narrow. The wide drawing (440px) and the panel (340px) need a
// 780px stage, which is where the container query makes both smaller. The
// stage is the viewport minus 64px of gutter and any scrollbar, so this switches
// a little earlier: a small drawing in a wide column fits, the reverse does not.
const narrow = window.matchMedia('(max-width: 860px)');
export const useNarrow = () =>
  useSyncExternalStore(
    (notify) => {
      narrow.addEventListener('change', notify);
      return () => narrow.removeEventListener('change', notify);
    },
    () => narrow.matches,
  );

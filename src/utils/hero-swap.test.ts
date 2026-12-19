import { describe, it, expect } from 'vitest';
import { nextSwap } from './hero-swap';

// Every value Math.random could return, coarsely
const randoms = Array.from({ length: 20 }, (_, i) => () => i / 20);

describe('nextSwap', () => {
  it('picks a picture that no pill is showing', () => {
    for (const random of randoms) {
      const swap = nextSwap([0, 1, 2], 6, -1, random);
      expect([3, 4, 5]).toContain(swap?.picture);
    }
  });

  it('never picks the pill that swapped last', () => {
    for (const random of randoms) {
      expect(nextSwap([0, 1, 2], 6, 1, random)?.pill).not.toBe(1);
    }
  });

  it('can pick any pill for the first swap', () => {
    const pills = new Set(randoms.map((random) => nextSwap([0, 1, 2], 6, -1, random)?.pill));
    expect([...pills].sort()).toEqual([0, 1, 2]);
  });

  it('reaches every spare picture', () => {
    const pictures = new Set(randoms.map((random) => nextSwap([4, 1, 2], 6, -1, random)?.picture));
    expect([...pictures].sort()).toEqual([0, 3, 5]);
  });

  it('does nothing when every picture is already showing', () => {
    expect(nextSwap([0, 1, 2], 3, -1)).toBeNull();
  });
});

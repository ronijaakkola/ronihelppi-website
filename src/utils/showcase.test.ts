import { describe, it, expect } from 'vitest';
import { showcaseOrders, showcaseRow, type ShowcaseProject } from './showcase';

const picture = (name: string) => ({ src: { src: name, width: 16, height: 9, format: 'png' as const }, alt: name });

const project = (id: string, data: Partial<ShowcaseProject['data']>): ShowcaseProject => ({ id, data });

/** A seeded stand-in for Math.random, so each run sees the same "random" numbers */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The fewest cards between two pictures of one project, counting across the loop */
const closestRepeat = (projects: string[]) => {
  let closest = Infinity;
  projects.forEach((id, i) => {
    for (let step = 1; step < projects.length; step++) {
      if (projects[(i + step) % projects.length] === id) {
        closest = Math.min(closest, step);
        break;
      }
    }
  });
  return closest;
};

const sorted = (order: number[]) => [...order].sort((a, b) => a - b);

describe('showcaseRow', () => {
  it("lists every project's showcase pictures", () => {
    const row = showcaseRow([
      project('a', { showcase: [picture('a1'), picture('a2')] }),
      project('b', { showcase: [picture('b1')] }),
    ]);

    expect(row.map((item) => [item.project.id, item.picture.alt])).toEqual([
      ['a', 'a1'],
      ['a', 'a2'],
      ['b', 'b1'],
    ]);
  });

  it('leaves out a project without showcase pictures, even when it has a cover', () => {
    // A real project entry carries its cover too; the row ignores it
    const withCover = { coverImage: picture('cover').src, coverImageAlt: 'The cover' } as ShowcaseProject['data'];
    expect(showcaseRow([project('a', withCover), project('b', {})])).toEqual([]);
  });
});

describe('showcaseOrders', () => {
  it("keeps each card's next two cards from other projects, across the loop too", () => {
    const projects = ['a', 'a', 'b', 'b', 'c', 'c'];
    const orders = showcaseOrders(projects, 12, seeded(1));

    expect(orders.length).toBeGreaterThan(0);
    for (const order of orders) {
      expect(sorted(order)).toEqual([0, 1, 2, 3, 4, 5]);
      expect(closestRepeat(order.map((i) => projects[i]))).toBeGreaterThanOrEqual(3);
    }
  });

  it('gives different orders to pick from', () => {
    const orders = showcaseOrders(['a', 'a', 'b', 'b', 'c', 'c'], 12, seeded(2));
    expect(new Set(orders.map((order) => order.join())).size).toBe(orders.length);
    expect(orders.length).toBeGreaterThan(1);
  });

  it('alternates two projects', () => {
    const projects = ['a', 'a', 'b', 'b'];
    for (const order of showcaseOrders(projects, 4, seeded(3))) {
      expect(closestRepeat(order.map((i) => projects[i]))).toBe(2);
    }
  });

  it('keeps every picture and spreads them as far as it can when a project has too many to keep apart', () => {
    const projects = ['a', 'a', 'a', 'b', 'b', 'c', 'c'];
    const orders = showcaseOrders(projects, 8, seeded(4));

    expect(orders.length).toBeGreaterThan(0);
    for (const order of orders) {
      expect(sorted(order)).toEqual([0, 1, 2, 3, 4, 5, 6]);
      expect(closestRepeat(order.map((i) => projects[i]))).toBe(2);
    }
  });

  it('shuffles cards that all come from different projects', () => {
    const orders = showcaseOrders(['a', 'b', 'c'], 6, seeded(5));
    expect(orders.length).toBe(6);
    for (const order of orders) expect(sorted(order)).toEqual([0, 1, 2]);
  });
});

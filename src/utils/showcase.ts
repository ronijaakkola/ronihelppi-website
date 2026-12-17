import type { ImageMetadata } from 'astro';

export interface ShowcasePicture {
  src: ImageMetadata;
  alt: string;
  /** CSS object-position for the crop */
  position?: string;
}

/** The parts of a project entry the home page's picture row reads. */
export interface ShowcaseProject {
  id: string;
  data: {
    showcase?: ShowcasePicture[];
  };
}

/**
 * The hand-picked pictures for the home page's Selected work row: each
 * project's `showcase` pictures. A project without them stays out of the row.
 */
export function showcaseRow<P extends ShowcaseProject>(projects: P[]): { project: P; picture: ShowcasePicture }[] {
  return projects.flatMap((project) => (project.data.showcase ?? []).map((picture) => ({ project, picture })));
}

/** How many cards in a row must come from different projects */
const SPREAD = 3;

/**
 * Orders for a looping row of cards, each a list of indexes into `projects`
 * (the project of every card). In every order, each card's next two cards come
 * from other projects, also where the row loops back to its start. When a
 * project has too many cards for that, its cards are kept as far apart as they
 * can be. Every card is in every order.
 */
export function showcaseOrders(projects: string[], count: number, random = Math.random): number[][] {
  const spread = Math.min(SPREAD, new Set(projects).size);
  const found = new Map<string, { order: number[]; score: number }>();

  for (let keepApart = spread; keepApart >= 1; keepApart--) {
    for (let attempt = 0; attempt < count * 20; attempt++) {
      const order = buildOrder(projects, keepApart, random);
      const score = Math.min(closestRepeat(order.map((i) => projects[i])), spread);
      found.set(order.join(), { order, score });
    }
  }

  const best = Math.max(...[...found.values()].map(({ score }) => score));
  return [...found.values()]
    .filter(({ score }) => score === best)
    .slice(0, count)
    .map(({ order }) => order);
}

/**
 * One order: each next card comes from the project with the most cards left
 * among those not in the last `keepApart - 1` cards (ties picked at random).
 */
function buildOrder(projects: string[], keepApart: number, random: () => number): number[] {
  const left = new Map<string, number[]>();
  projects.forEach((id, i) => left.set(id, [...(left.get(id) ?? []), i]));
  for (const cards of left.values()) shuffle(cards, random);

  const order: number[] = [];
  while (order.length < projects.length) {
    const recent = new Set((keepApart > 1 ? order.slice(1 - keepApart) : []).map((i) => projects[i]));
    const open = [...left.entries()].filter(([, cards]) => cards.length > 0);
    const allowed = open.filter(([id]) => !recent.has(id));
    const pool = allowed.length > 0 ? allowed : open;
    const most = Math.max(...pool.map(([, cards]) => cards.length));
    const choices = pool.filter(([, cards]) => cards.length === most);
    const [, cards] = choices[Math.floor(random() * choices.length)];
    order.push(cards.pop()!);
  }
  return order;
}

/** The fewest steps between two cards of one project, counting across the loop */
function closestRepeat(row: string[]): number {
  let closest = Infinity;
  row.forEach((id, i) => {
    for (let step = 1; step < row.length; step++) {
      if (row[(i + step) % row.length] === id) {
        closest = Math.min(closest, step);
        break;
      }
    }
  });
  return closest;
}

function shuffle<T>(list: T[], random: () => number): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
}

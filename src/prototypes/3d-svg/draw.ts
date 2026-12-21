// Prototype: the product options motor (src/lab/product-options/Motor.tsx), drawn at
// any turn about the vertical axis. World axes as in that demo's isometric.js: the shaft runs
// along x, z is up, and at turn 0 the viewer looks down from the corner with the largest x and y.

const COS30 = Math.cos(Math.PI / 6);
const RAD = Math.PI / 180;

const R = 36; // housing radius
const CZ = 46; // height of the shaft axis
const LEN = 130; // housing length
const PIVOT = 84; // the motor turns about the middle of its length with every option on
const REACH = 120; // how far the furthest corner is from the pivot
const TALL = 96; // the top of the drive

// Tones from Motor.module.css. RIGHT and LEFT are a wall that faces screen right, and one that
// faces screen left.
const RIGHT = 0x29;
const LEFT = 0x32;
const TOP = 0x3d;
const EDGE = 0x90;
const ETCH = 0x62;
const ACCENT = [0x86, 0xe5, 0x7f];
// How much of the accent each kind of path takes when its part is highlighted
const SHARE = { top: 0.1, wall: 0.2, edge: 1, etch: 0.5 };

// Lines along the barrels, in degrees around the shaft. They go all the way over the top, so
// both sides have them.
const FINS = Array.from({ length: 15 }, (_, i) => -50 + i * 20);
const VENTS = Array.from({ length: 10 }, (_, i) => i * 20);

type Point = readonly [number, number];
type Ground = readonly [number, number];

export const PARTS = ['cowl', 'housing', 'feet', 'drive', 'shaft', 'gearbox', 'output'] as const;
export type Part = (typeof PARTS)[number];
/** How far each part is highlighted, from 0 to 1. */
export type Glow = Partial<Record<Part, number>>;

type Role = 'top' | 'side' | 'cap' | 'edges' | 'etch' | 'light' | 'spot';
/** A path before it has its colours. `grey` is the tone of a wall, which depends on the turn. */
type Raw = { role: Role; d: string; grey?: number };
/** One path, in paint order. */
export type Item = { d: string; fill: string; stroke: string };
export type Frame = { scale: number; width: number; height: number };
/** How close the camera is, and the world point it holds in the middle of the frame. */
export type Camera = { zoom: number; focus: readonly [number, number, number] };
/** One stop on the way round the motor: where the camera goes, and the part it shows. */
export type Step = { name: string; note: string; turn: number; part?: Part; camera: Camera };
/** The whole motor: the frame is fitted around this view. */
export const WHOLE: Camera = { zoom: 1, focus: [PIVOT, 0, TALL / 2] };

/** The frame that holds the motor at every turn, `width` px wide. */
export function frameFor(width: number, pad = 8): Frame {
  const scale = (width - 2 * pad) / (2 * REACH * Math.SQRT2 * COS30);
  const above = (REACH * Math.SQRT2) / 2 + TALL;
  const below = (REACH * Math.SQRT2) / 2;
  return { scale, width, height: Math.ceil((above + below) * scale + 2 * pad) };
}

/** A rectangle on the ground, its corners rounded by r. */
function rect(x: number, y: number, w: number, d: number, r = 0): Ground[] {
  if (!r) return [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
  const corners = [
    [x + w - r, y + d - r, 0],
    [x + r, y + d - r, 90],
    [x + r, y + r, 180],
    [x + w - r, y + r, 270],
  ];
  return corners.flatMap(([cx, cy, from]) =>
    Array.from({ length: 7 }, (_, k): Ground => {
      const a = (from + k * 15) * RAD;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }),
  );
}

/**
 * The camera for one frame: where a world point lands in the frame, in px.
 *
 * @param turn Radians about the vertical axis.
 */
export function projector(turn: number, frame: Frame, camera = WHOLE) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  // A point as the turned motor would be drawn at 1 unit to the px, before the camera places it
  const flat = (x: number, y: number, z: number): Point => {
    const dx = x - PIVOT;
    const [rx, ry] = [c * dx - s * y, s * dx + c * y];
    return [(rx - ry) * COS30, (rx + ry) / 2 - z];
  };
  // The scale changes with the zoom and no group is scaled, so lines stay 1px wide.
  const scale = frame.scale * camera.zoom;
  const [fx, fy] = flat(...camera.focus);
  const iso = (x: number, y: number, z: number): Point => {
    const [px, py] = flat(x, y, z);
    return [frame.width / 2 + (px - fx) * scale, frame.height / 2 + (py - fy) * scale];
  };
  return { c, s, iso };
}

/**
 * Every path of the motor, back to front.
 *
 * @param turn Radians about the vertical axis.
 * @param level 0-based feature level, as in the demo.
 * @param spot How strongly the highlighted part's spot is lit, from 0 to 1. Each part has one
 *   spot, on a face that its step looks at.
 */
export function draw(turn: number, level: number, frame: Frame, glow: Glow = {}, camera = WHOLE, spot = 0): Item[] {
  const { c, s, iso } = projector(turn, frame, camera);
  // The direction to the viewer along the ground, in world axes. A wall is in view when its
  // normal points the same way, and of two parts apart along x, the one this points away from
  // is behind.
  const [vx, vy] = [c + s, c - s];

  const round = (value: number) => Math.round(value * 100) / 100;
  const pathOf = (points: readonly Point[], close = true) =>
    'M' + points.map(([px, py]) => `${round(px)} ${round(py)}`).join('L') + (close ? 'Z' : '');
  const seg = (a: Point, b: Point) => pathOf([a, b], false);

  /**
   * The tone of an upright wall with world normal (nx, ny). It runs evenly from the wall's first
   * sliver at the right of the drawing to its last at the left, through the demo's two tones when
   * it faces squarely right and left, so no wall changes tone at once.
   */
  const tone = (nx: number, ny: number) => {
    const deg = Math.atan2(s * nx + c * ny, c * nx - s * ny) / RAD;
    return RIGHT + ((LEFT - RIGHT) * deg) / 90;
  };

  /** Gives a part's paths their colours, with the accent mixed in as far as the part is highlighted. */
  const colour = (part: Part, raws: Raw[]): Item[] => {
    const lit = glow[part] ?? 0;
    const mix = (grey: number, share: number) =>
      `rgb(${ACCENT.map((channel) => Math.round(grey + (channel - grey) * share * lit)).join(' ')})`;
    const edge = mix(EDGE, SHARE.edge);
    const patch = Math.round(spot * lit * 100) / 100;
    return raws.flatMap(({ role, d, grey = 0 }): Item[] => {
      if (role === 'spot') return patch ? [{ d, fill: `rgb(${ACCENT.join(' ')} / ${patch})`, stroke: 'none' }] : [];
      return [paint(role, d, grey)];
    });
    function paint(role: Role, d: string, grey: number): Item {
      if (role === 'top') return { d, fill: mix(TOP, SHARE.top), stroke: edge };
      if (role === 'side') return { d, fill: mix(grey, SHARE.wall), stroke: 'none' };
      if (role === 'cap') return { d, fill: mix(grey, SHARE.wall), stroke: edge };
      if (role === 'edges') return { d, fill: 'none', stroke: edge };
      if (role === 'etch') return { d, fill: 'none', stroke: mix(ETCH, SHARE.etch) };
      return { d, fill: edge, stroke: 'none' };
    }
  };

  /** A convex outline on the ground, raised from z by h: only the walls in view, then the top. */
  function prism(points: Ground[], z: number, h: number): Raw[] {
    const n = points.length;
    const area = points.reduce((sum, [ax, ay], i) => {
      const [bx, by] = points[(i + 1) % n];
      return sum + ax * by - bx * ay;
    }, 0);
    const sign = Math.sign(area);
    const walls = points.map((a, i) => {
      const b = points[(i + 1) % n];
      const [nx, ny] = [(b[1] - a[1]) * sign, (a[0] - b[0]) * sign];
      return { a, b, nx, ny, seen: nx * vx + ny * vy > 1e-6 };
    });
    // Read from a hidden wall on, the walls in view come as one run.
    const start = walls.findIndex((wall) => !wall.seen);
    const run = walls.map((_, k) => walls[(start + k) % n]).filter((wall) => wall.seen);
    const low = ([px, py]: Ground) => iso(px, py, z);
    const high = ([px, py]: Ground) => iso(px, py, z + h);
    const items: Raw[] = [];

    if (run.length) {
      // A rounded corner takes the tone of the flat wall each half of it runs into.
      const side = (wall: (typeof walls)[number]) =>
        Math.abs(wall.nx) > Math.abs(wall.ny) ? [Math.sign(wall.nx), 0] : [0, Math.sign(wall.ny)];
      const same = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1];
      let group = [run[0]];
      const paint = () => {
        const [nx, ny] = side(group[0]);
        const line = [group[0].a, ...group.map((wall) => wall.b)];
        items.push({ role: 'side', d: pathOf([...line.map(low), ...line.map(high).reverse()]), grey: tone(nx, ny) });
      };
      for (const wall of run.slice(1)) {
        if (same(side(wall), side(group[0]))) group.push(wall);
        else {
          paint();
          group = [wall];
        }
      }
      paint();

      // The bottom edge, an upright at each end, and one wherever two walls meet at a corner.
      const line = [run[0].a, ...run.map((wall) => wall.b)];
      let edges = pathOf(line.map(low), false);
      line.forEach((point, i) => {
        const [before, after] = [run[i - 1], run[i]];
        const corner =
          before && after && Math.abs(Math.atan2(before.nx * after.ny - before.ny * after.nx, before.nx * after.nx + before.ny * after.ny)) > 0.5;
        if (!before || !after || corner) edges += seg(low(point), high(point));
      });
      items.push({ role: 'edges', d: edges });
    }
    items.push({ role: 'top', d: pathOf(points.map(high)) });
    return items;
  }

  // The middle of the half of a barrel that faces the viewer, in degrees around the shaft.
  const facing = Math.atan2(1, vy) / RAD;
  /** A point on a circle that faces along x, `deg` up from its +y side. */
  const around = (x: number, r: number, deg: number, cy = 0, cz = CZ) =>
    iso(x, cy + r * Math.cos(deg * RAD), cz + r * Math.sin(deg * RAD));
  const arc = (x: number, r: number, from: number, to: number) =>
    Array.from({ length: 25 }, (_, k) => around(x, r, from + ((to - from) * k) / 24));
  const ring = (x: number, r: number, cy = 0, cz = CZ) =>
    pathOf(Array.from({ length: 32 }, (_, k) => around(x, r, (k / 32) * 360, cy, cz)));

  /** A cylinder along x: its side, then whichever end faces the viewer. */
  const barrel = (x0: number, x1: number, r: number): Raw[] => {
    const [far, near] = vx > 0 ? [x0, x1] : [x1, x0];
    return [
      { role: 'top', d: pathOf([...arc(far, r, facing + 90, facing - 90), ...arc(near, r, facing - 90, facing - 270)]) },
      { role: 'cap', d: ring(near, r), grey: tone(vx > 0 ? 1 : -1, 0) },
    ];
  };
  /** Lines along a barrel, of which only those on the half in view are drawn. */
  const lines = (x0: number, x1: number, r: number, degs: number[]): Raw => ({
    role: 'etch',
    d: degs
      .filter(inView)
      .map((deg) => seg(around(x0, r, deg), around(x1, r, deg)))
      .join(''),
  });
  const etch = (d: string): Raw => ({ role: 'etch', d });
  const spotOn = (d: string): Raw => ({ role: 'spot', d });
  /** Whether a line along a barrel at `deg` is on the half in view. */
  const inView = (deg: number) => Math.cos((deg - facing) * RAD) > 0.05;

  const [cooled, drive, geared] = [1, 2, 3].map((n) => level >= n);
  // Details lie on one face each, and go when it turns away.
  const fromFront = vx > 0;
  const fromLeft = vy > 0;

  const feet = [18, 96].map((x) => prism(rect(x, -33, 16, 66), 0, 12));
  if (!fromFront) feet.reverse();

  const cowl = cooled ? colour('cowl', [...barrel(-30, 0, R), ...(fromFront ? [] : [spotOn(ring(-30, 22))]), lines(-24, -8, R, VENTS)]) : [];
  const housing = [...colour('feet', feet.flat()), ...colour('housing', [
      ...barrel(0, LEN, R),
      ...(inView(30) && inView(50) ? [spotOn(pathOf([around(8, R, 30), around(LEN - 8, R, 30), around(LEN - 8, R, 50), around(8, R, 50)]))] : []),
      ...(cooled ? [lines(8, LEN - 8, R, FINS)] : []),
    ])];
  const driveBox = drive
      ? colour('drive', [
          ...prism(rect(40, -16, 50, 32, 3), 78, 18),
          ...[spotOn, etch].map((as) => as(pathOf(rect(45, -11, 40, 22).map(([px, py]) => iso(px, py, 96))))),
          ...(fromLeft
            ? [{ role: 'light', d: pathOf([iso(46, 16, 91), iso(51, 16, 91), iso(51, 16, 86), iso(46, 16, 86)]) } as const]
            : []),
        ])
      : [];
  // The gearbox takes the place of the bare shaft end.
  const shaftEnd = geared
      ? []
      : colour('shaft', [
          ...(fromFront
            ? [etch(ring(LEN, 14)), etch([45, 135, 225, 315].map((deg) => ring(LEN, 2.5, 27 * Math.cos(deg * RAD), CZ + 27 * Math.sin(deg * RAD))).join(''))]
            : []),
          ...barrel(LEN, LEN + 32, 6),
          lines(LEN + 10, LEN + 28, 6, [45]),
        ]);
  const gearbox = geared
      ? colour('gearbox', [
          ...prism(rect(LEN, -29, 42, 58, 6), 0, 84),
          ...(fromLeft ? [spotOn, etch].map((as) => as(pathOf([iso(LEN + 9, 29, 70), iso(LEN + 33, 29, 70), iso(LEN + 33, 29, 16), iso(LEN + 9, 29, 16)]))) : []),
          ...(fromFront ? [etch(ring(LEN + 42, 18))] : []),
        ])
      : [];
  const output = geared ? colour('output', [...barrel(LEN + 42, LEN + 68, 8), ...(fromFront ? [spotOn(ring(LEN + 68, 7))] : [])]) : [];

  // The parts sit in a row along x, so they paint from the far end. The drive stands on the
  // housing and paints after it from either end.
  const parts = fromFront
    ? [cowl, housing, driveBox, shaftEnd, gearbox, output]
    : [output, gearbox, shaftEnd, housing, driveBox, cowl];
  return parts.flat();
}

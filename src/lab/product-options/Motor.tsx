import { memo, useId, useMemo, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { createIso, fit } from './isometric.js';
import { MAX_QTY } from './product';
import styles from './Motor.module.css';

// The product drawing: an electric motor, its shaft along
// x. One SVG holds every unit and every level's parts. A level shows its own
// parts and those of every level below it; the parts the current level adds take
// the accent. One drawn motor is one motor in the order.
const R = 36; // housing radius
const CZ = 46; // height of the shaft axis
const LEN = 130; // housing length
const STEP = 68; // distance between units, along y
const DROP = 30; // how far above its place a unit waits
const PAD = 8; // space around the drawing in its frame

const SPRING = { type: 'spring', visualDuration: 0.4, bounce: 0 } as const;
// Leaving is quicker than arriving, and is not staggered.
const LEAVE = { type: 'spring', visualDuration: 0.25, bounce: 0 } as const;
// What leaves stays solid while it moves, then fades.
const FADE_LATE = { duration: 0.12, delay: 0.1 } as const;

// A part at opacity 0 is still painted by Safari, so it is hidden once it has left.
// `inherit`, not `visible`: a visible part would show inside a hidden unit.
const SHOWN = { opacity: 1, visibility: 'inherit' } as const;
const GONE = { opacity: 0, transitionEnd: { visibility: 'hidden' } } as const;

type Faces = { left: string; right: string; edges: string; top: string };
type Offset = { x: number; y: number };

function Solid({ faces }: { faces: Faces }) {
  return (
    <>
      <path className={styles.left} d={faces.left} />
      <path className={styles.right} d={faces.right} />
      <path className={styles.edges} d={faces.edges} />
      <path className={styles.top} d={faces.top} />
    </>
  );
}

/** A cylinder lying along x: its side, then the end that faces the viewer. */
function Barrel({ faces }: { faces: { side: string; cap: string } }) {
  return (
    <>
      <path className={styles.top} d={faces.side} />
      <path className={styles.flat} d={faces.cap} />
    </>
  );
}

/** Flat detail on a face: its lines draw themselves in. */
function Flat({ d, on, order = 0, etch = false }: { d: string; on: boolean; order?: number; etch?: boolean }) {
  return (
    <motion.path
      className={etch ? styles.etch : styles.flat}
      d={d}
      initial={false}
      animate={on ? { pathLength: 1, fillOpacity: 1, ...SHOWN } : { pathLength: 0, fillOpacity: 0, ...GONE }}
      transition={on ? { ...SPRING, delay: order * 0.03 } : LEAVE}
    />
  );
}

/** A solid that rises out of the surface under it. */
function Rising({
  part,
  on,
  order = 0,
  children,
}: {
  part: Faces & { base: string; silhouette: string; drop: number };
  on: boolean;
  order?: number;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <motion.g
      initial={false}
      animate={on ? SHOWN : GONE}
      transition={on ? { duration: 0.05, delay: order * 0.03 } : FADE_LATE}
    >
      <clipPath id={id}>
        <path d={part.silhouette} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <motion.g initial={false} animate={{ y: on ? 0 : part.drop }} transition={on ? { ...SPRING, delay: order * 0.03 } : LEAVE}>
          <Solid faces={part} />
          {children}
        </motion.g>
      </g>
      <path className={styles.edges} d={part.base} />
    </motion.g>
  );
}

/**
 * A part that slides into place along a world axis. It turns solid early, so it
 * reads as arriving, and fades late on the way out, so it reads as leaving.
 */
function Slide({ from, on, order = 0, children }: { from: Offset; on: boolean; order?: number; children: ReactNode }) {
  const delay = order * 0.03;
  return (
    <motion.g
      initial={false}
      animate={on ? { x: 0, y: 0, ...SHOWN } : { x: from.x, y: from.y, ...GONE }}
      transition={on ? { ...SPRING, delay, opacity: { duration: 0.12, delay } } : { ...LEAVE, opacity: FADE_LATE }}
    >
      {children}
    </motion.g>
  );
}

/** The box around some path data. The kernel only writes absolute `x y` pairs. */
function bounds(paths: string[]) {
  const numbers = paths.join(' ').match(/-?[\d.]+/g)!.map(Number);
  const xs = numbers.filter((_, i) => i % 2 === 0);
  const ys = numbers.filter((_, i) => i % 2 === 1);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

function draw(width: number) {
  // The frame holds the most units an order can have; fewer are centred in it.
  const units = Array.from({ length: MAX_QTY }, (_, i) => ({ x: -30, y: i * STEP - 36, z: 0, w: 228, d: 72, h: 96 }));
  const frame = fit(units, { width, pad: PAD });
  const k = createIso(frame);

  /** A point on a circle around the shaft axis, `deg` up from the +y side. */
  const around = (x: number, r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return k.iso(x, r * Math.cos(a), CZ + r * Math.sin(a));
  };
  const arc = (x: number, r: number, from: number, to: number) =>
    Array.from({ length: 25 }, (_, n) => around(x, r, from + ((to - from) * n) / 24));
  // The silhouette of a cylinder along x touches its end circles at 135 and -45 degrees.
  const barrel = (x0: number, x1: number, r: number) => ({
    side: k.pathOf([...arc(x0, r, 135, -45), ...arc(x1, r, -45, -225)]),
    cap: k.ring('x', [x1, 0, CZ], r),
  });
  const lines = (x0: number, x1: number, r: number, degs: number[]) =>
    degs.map((deg) => k.seg(around(x0, r, deg), around(x1, r, deg))).join('');
  const foot = (x: number) => k.slab({ x, y: -33, z: 0, w: 16, d: 66, h: 12 });
  const place = (i: number) => k.shift(0, i * STEP, 0);

  const feet = [foot(18), foot(96)];
  const housing = barrel(0, LEN, R);
  const shaft = barrel(LEN, LEN + 32, 6);
  const cowl = barrel(-30, 0, R);
  const drive = k.rising({ x: 40, y: -16, z: 78, w: 50, d: 32, h: 18, r: 3 });
  const gearbox = k.slab({ x: LEN, y: -29, z: 0, w: 42, d: 58, h: 84, r: 6 });
  const output = barrel(LEN + 42, LEN + 68, 8);
  // The parts that make the outline of one unit, by the level that adds them
  const outline = [
    [...feet.flatMap((f) => [f.left, f.right, f.top]), housing.side, housing.cap, shaft.side, shaft.cap],
    [cowl.side],
    [drive.left, drive.right, drive.top],
    [gearbox.left, gearbox.right, gearbox.top, output.side, output.cap],
  ];
  const extents = outline.map((_, level) => bounds(outline.slice(0, level + 1).flat()));

  return {
    frame,
    feet,
    housing,
    boss: k.ring('x', [LEN, 0, CZ], 14),
    bolts: [45, 135, 225, 315].map((deg) => {
      const a = (deg * Math.PI) / 180;
      return k.ring('x', [LEN, 27 * Math.cos(a), CZ + 27 * Math.sin(a)], 2.5);
    }),
    shaft,
    shaftKey: lines(LEN + 10, LEN + 28, 6, [45]),
    // Cooled
    cowl,
    cowlVents: lines(-24, -8, R, [0, 20, 40, 60, 80, 100]),
    fins: lines(8, LEN - 8, R, [-30, -10, 10, 30, 50, 70, 90, 110]),
    // Drive
    drive,
    driveLid: k.quad(45, -11, 40, 22, 96),
    driveLight: k.face([
      [46, 16, 91],
      [51, 16, 91],
      [51, 16, 86],
      [46, 16, 86],
    ]),
    // Geared
    gearbox,
    gearPanel: k.face([
      [LEN + 9, 29, 70],
      [LEN + 33, 29, 70],
      [LEN + 33, 29, 16],
      [LEN + 9, 29, 16],
    ]),
    flange: k.ring('x', [LEN + 42, 0, CZ], 18),
    output,
    fromBack: k.shift(-36, 0, 0),
    fromFront: k.shift(36, 0, 0),
    above: k.shift(0, 0, DROP),
    place,
    /** Puts what is drawn, `count` units at `level`, in the middle of the frame. */
    centre: (level: number, count: number) => {
      const { left, right, top, bottom } = extents[level];
      const last = place(count - 1);
      return { x: (frame.width - left - right - last.x) / 2, y: (frame.height - top - bottom - last.y) / 2 };
    },
    /** How much larger `count` units can be drawn and still fit the frame. */
    zoom: (count: number) => {
      const own = fit(units.slice(0, count), { width, pad: PAD });
      const byHeight = (frame.height - 2 * PAD) / (own.height - 2 * PAD);
      return (own.scale * Math.min(1, byHeight)) / frame.scale;
    },
  };
}

type Drawing = ReturnType<typeof draw>;

function Unit({ g, level, index }: { g: Drawing; level: number; index: number }) {
  // A part is drawn from its level up, and takes the accent on its own level.
  // It keeps the accent below its level, so it is still green while it leaves.
  const tier = (n: number) => ({ on: level >= n, className: level <= n ? styles.accent : undefined });
  const [cooled, drive, geared] = [1, 2, 3].map(tier);
  // Units change one after the other, back to front.
  const order = index * 2;

  return (
    <>
      {g.feet.map((faces, i) => (
        <Solid key={i} faces={faces} />
      ))}
      <g className={cooled.className}>
        <Slide from={g.fromBack} on={cooled.on} order={order}>
          <Barrel faces={g.cowl} />
          <path className={styles.etch} d={g.cowlVents} />
        </Slide>
      </g>
      <Barrel faces={g.housing} />
      <g className={cooled.className}>
        <Flat d={g.fins} on={cooled.on} order={order + 2} etch />
      </g>
      <path className={styles.etch} d={g.boss} />
      {g.bolts.map((d, i) => (
        <path key={i} className={styles.etch} d={d} />
      ))}
      <Barrel faces={g.shaft} />
      <path className={styles.etch} d={g.shaftKey} />
      <g className={drive.className}>
        <Rising part={g.drive} on={drive.on} order={order}>
          <path className={styles.etch} d={g.driveLid} />
          <path className={styles.light} d={g.driveLight} />
        </Rising>
      </g>
      <g className={geared.className}>
        <Slide from={g.fromFront} on={geared.on} order={order}>
          <Solid faces={g.gearbox} />
          <path className={styles.etch} d={g.gearPanel} />
          <path className={styles.etch} d={g.flange} />
          <Barrel faces={g.output} />
        </Slide>
      </g>
    </>
  );
}

interface Props {
  /** 0-based feature level. */
  level: number;
  /** How many units are drawn. */
  qty: number;
  /** Drawn width in px. The drawing is computed at this width, so strokes stay 1px. */
  width: number;
  /** Draws the units as large as the frame allows, so fewer units are larger. */
  zoom?: boolean;
}

function Motor({ level, qty, width, zoom = false }: Props) {
  const g = useMemo(() => draw(width), [width]);
  const centre = g.centre(level, qty);
  const scale = zoom ? g.zoom(qty) : 1;

  return (
    <svg
      className={styles.iso}
      viewBox={`0 0 ${g.frame.width} ${g.frame.height}`}
      width={g.frame.width}
      height={g.frame.height}
      role="img"
      aria-label={`Isometric drawing of ${qty} ${qty === 1 ? 'motor' : 'motors'}`}
    >
      <motion.g
        initial={false}
        // Thinner strokes keep the lines 1px once zoomed. vector-effect:
        // non-scaling-stroke does too, but takes Safari most of a frame to paint.
        animate={{ scale, strokeWidth: 1 / scale }}
        transition={SPRING}
        // Scales about the middle of the frame, not of whatever is drawn
        style={{ transformBox: 'view-box', transformOrigin: 'center' }}
      >
      <motion.g initial={false} animate={centre} transition={SPRING}>
        {Array.from({ length: MAX_QTY }, (_, i) => {
          const on = i < qty;
          const place = g.place(i);
          return (
            <motion.g
              key={i}
              initial={false}
              // A unit comes down onto its place, in front of the one before it.
              animate={
                on
                  ? { x: place.x, y: place.y, ...SHOWN }
                  : { x: place.x, y: place.y + g.above.y, ...GONE }
              }
              transition={on ? { ...SPRING, opacity: { duration: 0.12 } } : { ...LEAVE, opacity: FADE_LATE }}
            >
              <Unit g={g} level={level} index={i} />
            </motion.g>
          );
        })}
      </motion.g>
      </motion.g>
    </svg>
  );
}

// Memoized, so picking a model does not render the drawing before its turn
export default memo(Motor);

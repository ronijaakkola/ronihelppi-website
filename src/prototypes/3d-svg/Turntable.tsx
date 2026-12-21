import { useEffect, useRef, useState } from 'react';
import { draw, frameFor, PARTS, WHOLE, type Glow, type Step } from './draw';
import { Segments } from './Nav';
import styles from './Turntable.module.css';

// Each step turns the camera to where its part shows best, moves in on the part, highlights
// it and flashes one spot on it (draw.ts has the spots). They run from the front of the motor to the back, so each step is a short
// turn. `focus` is the middle of the part, in the drawing's world units.
const STEPS: Step[] = [
  { name: 'Whole motor', note: 'Step through its parts, or drag to turn it.', turn: 0, camera: WHOLE },
  { name: 'Output shaft', note: 'Turns the load, slower and with more force.', turn: 50, part: 'output', camera: { zoom: 2.2, focus: [185, 0, 46] } },
  { name: 'Gearbox', note: 'For hoists and mixers.', turn: 15, part: 'gearbox', camera: { zoom: 1.7, focus: [151, 0, 42] } },
  { name: 'Drive', note: 'For lines that change speed.', turn: -20, part: 'drive', camera: { zoom: 2.2, focus: [65, 0, 87] } },
  { name: 'Housing', note: 'Its fins carry the heat away.', turn: -40, part: 'housing', camera: { zoom: 1.3, focus: [65, 0, 46] } },
  { name: 'Fan cowl', note: 'Pulls air along the fins.', turn: -105, part: 'cowl', camera: { zoom: 1.8, focus: [-15, 0, 46] } },
];
const LEVEL = 3; // every option on, so every step has its part
const DEG_PER_PX = 0.5; // how far a drag turns the motor
const SLOP = 4; // px a pointer moves before a press on the stage becomes a drag
const TURN_MS = 130; // the camera covers about two thirds of what is left in this time
const GLOW_MS = 70; // the same, for a highlight
const ARRIVE_MS = 350; // the camera is nearly on its part by then, and the spot flashes
const RISE_MS = 120; // the first flash comes up
const PULSE_MS = 1600; // from one flash to the next
const PEAK = 0.5; // how strongly the spot is lit at the top of a flash
const REST = 0.14; // and between two, so the spot never goes out

/** Prototype: the motor on a turntable, redrawn on every frame it turns. */
export default function Turntable() {
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [step, setStep] = useState(0);
  // What the frame loop reads. `target` is where the camera is heading, `went` is when the step
  // was chosen, which its flashes are timed from, and `stale` asks for a redraw.
  const view = useRef({ turn: STEPS[0].turn, target: null as number | null, went: null as number | null, step: 0, stale: true });
  // A press on the stage: where it is, and whether it has become a drag
  const press = useRef<{ x: number; dragging: boolean } | null>(null);

  useEffect(() => {
    const el = svg.current!;
    const frame = frameFor(Math.min(480, stage.current!.clientWidth));
    el.setAttribute('viewBox', `0 0 ${frame.width} ${frame.height}`);
    el.setAttribute('width', String(frame.width));
    el.setAttribute('height', String(frame.height));
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');

    // The drawing is a flat list of paths in paint order, so one pool of path elements holds
    // it at every turn: no element moves when the order changes.
    const paths: SVGPathElement[] = [];
    const glow: Glow = {};
    // Where the camera is now: zoom, then the focus point
    const lens = [WHOLE.zoom, ...WHOLE.focus];
    let spot = 0;
    let last = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const gap = now - last;
      last = now;
      const v = view.current;
      const current = STEPS[v.step];
      // How much of the way left a value covers this frame, so it eases out and a new
      // target can take over at any moment.
      const share = (ms: number) => (still.matches ? 1 : 1 - Math.exp(-gap / ms));

      if (v.target !== null) {
        // The short way round
        const left = ((((v.target - v.turn + 180) % 360) + 360) % 360) - 180;
        const done = Math.abs(left) < 0.05 || still.matches;
        v.turn = done ? v.target : v.turn + left * share(TURN_MS);
        if (done) v.target = null;
        v.stale = true;
      }
      // A drag turns the motor but leaves the camera on its part.
      [current.camera.zoom, ...current.camera.focus].forEach((goal, i) => {
        if (lens[i] === goal) return;
        lens[i] = Math.abs(goal - lens[i]) < 0.005 ? goal : lens[i] + (goal - lens[i]) * share(TURN_MS);
        v.stale = true;
      });
      for (const part of PARTS) {
        const [at, goal] = [glow[part] ?? 0, part === current.part ? 1 : 0];
        if (at === goal) continue;
        glow[part] = Math.abs(goal - at) < 0.01 ? goal : at + (goal - at) * share(GLOW_MS);
        v.stale = true;
      }

      // The spot waits for the camera, comes up fast, then keeps swelling and sinking for as
      // long as the step is shown. Under reduced motion it is lit steadily.
      if (v.went !== null && current.part) {
        const t = now - v.went - ARRIVE_MS;
        if (still.matches) v.went = null;
        const wave = (1 + Math.cos((2 * Math.PI * (t - RISE_MS)) / PULSE_MS)) / 2;
        const next = still.matches ? REST : t < 0 ? 0 : t < RISE_MS ? (PEAK * t) / RISE_MS : REST + (PEAK - REST) * wave;
        if (next !== spot) v.stale = true;
        spot = next;
      }

      if (v.stale) {
        v.stale = false;
        const turn = (v.turn * Math.PI) / 180;
        const camera = { zoom: lens[0], focus: [lens[1], lens[2], lens[3]] as const };
        const items = draw(turn, LEVEL, frame, glow, camera, spot);
        items.forEach((item, i) => {
          if (!paths[i]) {
            paths[i] = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            el.append(paths[i]);
          }
          paths[i].setAttribute('d', item.d);
          paths[i].setAttribute('fill', item.fill);
          paths[i].setAttribute('stroke', item.stroke);
        });
        for (let i = items.length; i < paths.length; i++) paths[i].setAttribute('d', '');
      }
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  /** Goes to a step, round the ends. Going to the current one brings the camera back after a drag and flashes its spot again. */
  const go = (index: number) => {
    const next = (index + STEPS.length) % STEPS.length;
    setStep(next);
    Object.assign(view.current, { step: next, target: STEPS[next].turn, went: performance.now() });
  };

  return (
    <div className={styles.root}>
      <div className={styles.card}>
        <div
          ref={stage}
          className={styles.stage}
          onPointerDown={(e) => (press.current = { x: e.clientX, dragging: false })}
          onPointerMove={(e) => {
            const p = press.current;
            if (!p) return;
            if (!p.dragging && Math.abs(e.clientX - p.x) < SLOP) return;
            if (!p.dragging) e.currentTarget.setPointerCapture(e.pointerId);
            // The near side follows the pointer, and the camera stops heading for its step
            view.current.turn -= (e.clientX - p.x) * DEG_PER_PX;
            view.current.target = null;
            view.current.stale = true;
            press.current = { x: e.clientX, dragging: true };
          }}
          onPointerUp={() => (press.current = null)}
          onPointerCancel={() => (press.current = null)}
        >
          <div className={styles.frame}>
            <svg ref={svg} className={styles.iso} role="img" aria-label="Isometric drawing of a motor. Drag to turn it." />
          </div>
        </div>
        <div className={styles.nav}>
          <Segments steps={STEPS} step={step} onGo={go} />
        </div>
      </div>

    </div>
  );
}

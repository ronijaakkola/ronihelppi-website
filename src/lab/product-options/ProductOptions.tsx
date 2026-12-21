import { useEffect, useState, type PointerEvent, type SyntheticEvent } from 'react';
import { AnimatePresence, motion, MotionGlobalConfig } from 'motion/react';
import Motor from './Motor';
import RollingPrice from './RollingPrice';
import Savings from './Savings';
import { LEVELS, MAX_QTY, PRODUCT, saving, total, useNarrow } from './product';
import styles from './ProductOptions.module.css';

// A spec sheet. The drawing takes one side; the other is a list of models that
// says what each is for, a stepper, and the total.

// The count rolls the way the price does: up when it grows, down when it shrinks.
const COUNT = {
  enter: (by: number) => ({ y: by * 10, opacity: 0 }),
  rest: { y: 0, opacity: 1 },
  exit: (by: number) => ({ y: by * -10, opacity: 0 }),
};

// What a key changes is there at once; the motion is for the pointer. Motion reads
// this when an animation starts, and the attribute does the same for CSS transitions.
const setInstant = (event: SyntheticEvent<HTMLElement>, instant: boolean) => {
  MotionGlobalConfig.skipAnimations = instant;
  event.currentTarget.toggleAttribute('data-instant', instant);
};

interface Props {
  level: number;
  qty: number;
  onLevel: (level: number) => void;
  onQty: (qty: number) => void;
}

export default function ProductOptions({ level, qty, onLevel, onQty }: Props) {
  const narrow = useNarrow();
  const [by, setBy] = useState(1);
  const step = (change: number) => {
    if (qty + change < 1 || qty + change > MAX_QTY) return;
    setBy(change);
    onQty(qty + change);
  };
  // The setting is global, so it does not outlive the demo
  useEffect(() => () => void (MotionGlobalConfig.skipAnimations = false), []);

  // The drawing and the total follow the highlight three frames later. Safari takes
  // over a moving element at the end of a frame, so a slow redraw in that frame
  // freezes the highlight (seen in the iOS simulator with the redraw slowed down).
  const [drawn, setDrawn] = useState(level);
  useEffect(() => {
    let frames = 3;
    const wait = () => {
      frames -= 1;
      if (frames > 0) id = requestAnimationFrame(wait);
      else setDrawn(level);
    };
    let id = requestAnimationFrame(wait);
    return () => cancelAnimationFrame(id);
  }, [level]);
  const pick = (i: number) => {
    onLevel(i);
    if (MotionGlobalConfig.skipAnimations) setDrawn(i);
  };

  // iOS Safari sends the click about 40ms after the finger lifts, so a touch picks
  // the row on the lift. A scroll cancels the pointer, so it never gets here; a
  // finger that slid off the row does, because touch keeps the row as its target.
  const lift = (event: PointerEvent<HTMLLabelElement>, i: number) => {
    if (event.pointerType !== 'touch') return;
    if (event.currentTarget.contains(document.elementFromPoint(event.clientX, event.clientY))) pick(i);
  };
  return (
    <div
      className={styles.root}
      onKeyDownCapture={(event) => setInstant(event, true)}
      onPointerDownCapture={(event) => setInstant(event, false)}
    >
     <div className={styles.layout}>
      <div className={styles.drawing}>
        <Motor level={drawn} qty={qty} width={narrow ? 300 : 440} zoom={narrow} />
      </div>
      <div className={styles.panel}>
        <header className={styles.header}>
          <h2 className={styles.title}>{PRODUCT}</h2>
          <p id="model-prompt" className={styles.prompt}>Choose your model</p>
        </header>
        <div className={styles.body}>
        <fieldset className={styles.models} aria-labelledby="model-prompt">
          {/* A transform string with a bezier runs in the browser, so it keeps moving while the
              drawing repaints. layoutId, x and y run in JavaScript, and iOS Safari stalls on a
              spring, which Motion writes as linear(). Rows are 2px apart. */}
          <motion.span
            className={styles.highlight}
            initial={false}
            animate={{ transform: `translateY(calc(${level * 100}% + ${level * 2}px))` }}
            transition={{ duration: 0.25, ease: [0.3, 0.28, 0.16, 1.05] }}
          />
          {LEVELS.map((item, i) => (
            <label key={item.name} className={styles.model} onPointerUp={(event) => lift(event, i)}>
              <input type="radio" name="model" checked={i === level} onChange={() => pick(i)} />
              <span className={styles.modelText}>
                <span className={styles.modelName}>{item.name}</span>
                <span className={styles.modelAdds}>{item.use}</span>
              </span>
              <span className={styles.modelPrice}>{item.price} €</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.footer}>
          <span id="quantity-label" className={styles.label}>Quantity</span>
          <span className={styles.note}>
            <span className={styles.label} data-hidden={saving(drawn, qty) > 0}>Total</span>
            <Savings value={saving(drawn, qty)} className={styles.savings} />
          </span>
          <div className={styles.stepper} role="group" aria-labelledby="quantity-label">
            {/* aria-disabled, not disabled: a disabled button drops the focus it was pressed with */}
            <button type="button" onClick={() => step(-1)} aria-disabled={qty === 1} aria-label="One fewer">−</button>
            <output>
              {/* The rolling count holds the old and the new number at once, so it is not the one read out */}
              <span className={styles.srOnly}>{qty}</span>
              <AnimatePresence mode="popLayout" initial={false} custom={by}>
                <motion.span key={qty} aria-hidden="true" className={styles.count} custom={by} variants={COUNT} initial="enter" animate="rest" exit="exit" transition={{ type: 'spring', duration: 0.25, bounce: 0 }}>
                  {qty}
                </motion.span>
              </AnimatePresence>
            </output>
            <button type="button" onClick={() => step(1)} aria-disabled={qty === MAX_QTY} aria-label="One more">+</button>
          </div>
          <RollingPrice value={total(drawn, qty)} className={styles.price} />
        </div>
        </div>
      </div>
     </div>
    </div>
  );
}

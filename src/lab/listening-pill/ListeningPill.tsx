import { useEffect, useLayoutEffect, useReducer, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useTransform,
  type MotionValue,
  type Transition,
} from 'motion/react';
import { initialState, isGrown, isListening, reduce } from './machine';
import { PHRASE, shareOfGap, voiceLevel, wordsHeard } from './fakeVoice';
import styles from './ListeningPill.module.css';

interface Props {
  /** Seconds the pill takes to grow over the button beside it. It gives the place back a little faster. */
  growDuration: number;
  /** ms a press lasts before the pill starts to grow. A tap is over sooner. */
  lingerDelay: number;
  /** ms a press lasts before it is a hold: letting go then stops the listening. */
  holdDelay: number;
}

const EASE: Transition['ease'] = [0.32, 0.72, 0, 1];
/** The round button's width plus the dock's gap: how far the pill grows. */
const GROW_BY = 60;
/** How far each bar reaches at full voice, so the five don't move as one block. */
const BAR_REACH = [0.35, 0.6, 0.8, 0.45, 0.65];
/** ms the sheen takes to drift one band along. */
const SHEEN_LOOP = 2400;
/** What leaves the pill goes quicker than what arrives, so the two never read as a pile. */
const LEAVE = { opacity: 0, filter: 'blur(2px)', transition: { duration: 0.1 } };

/**
 * A mic button beside a pill. A tap switches listening on until the next tap;
 * a hold listens until it is let go. Either way the pill grows over the button
 * to its left and shows what it hears: level bars, a sheen and the words.
 */
export default function ListeningPill({ growDuration, lingerDelay, holdDelay }: Props) {
  const [state, dispatch] = useReducer(reduce, initialState);
  const listening = isListening(state);
  const grown = isGrown(state);
  const holding = state.mode === 'holding';

  const timers = useRef<number[]>([]);
  // The key (Space or Enter) pressing the button, so only letting go of that key ends the press
  const pressKey = useRef<string | null>(null);

  const clearTimers = () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const press = () => {
    clearTimers();
    dispatch({ type: 'down' });
    timers.current = [
      window.setTimeout(() => dispatch({ type: 'linger' }), lingerDelay),
      window.setTimeout(() => dispatch({ type: 'held' }), holdDelay),
    ];
  };
  const release = (type: 'up' | 'cancel') => {
    clearTimers();
    dispatch({ type });
  };

  const pointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    // Captured, so the release still arrives here if the finger has drifted off the button
    event.currentTarget.setPointerCapture(event.pointerId);
    press();
  };

  // Space and Enter are handled here rather than through the click they would
  // send, so a key can be held to talk the same way a finger can.
  const keyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (event.repeat || pressKey.current) return;
    pressKey.current = event.key;
    press();
  };
  const keyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (event.key !== pressKey.current) return;
    pressKey.current = null;
    release('up');
  };
  const blur = () => {
    if (!pressKey.current) return;
    pressKey.current = null;
    release('cancel');
  };

  // The voice: 0 to 1, eased toward the scripted level each frame, and back to
  // rest once listening stops. A motion value, so it never re-renders.
  const level = useMotionValue(0);
  const startedAt = useRef<number | null>(null);
  const words = useRef(0);
  useAnimationFrame((time, delta) => {
    // Only while it shows: the band is invisible at rest
    if (listening || presence.get() > 0) drift.set(`${((time % SHEEN_LOOP) / SHEEN_LOOP - 1) * 50}%`);
    if (!listening) {
      startedAt.current = null;
      words.current = 0;
      level.set(level.get() * (1 - shareOfGap(0.2, delta)));
      return;
    }
    startedAt.current ??= time;
    const seconds = (time - startedAt.current) / 1000;
    level.set(level.get() + (voiceLevel(seconds) - level.get()) * shareOfGap(0.35, delta));
    const heard = wordsHeard(seconds);
    if (heard !== words.current) {
      words.current = heard;
      dispatch({ type: 'heard', words: heard });
    }
  });

  // Fades the sheen in and out around the level it follows
  const presence = useMotionValue(0);
  useEffect(() => {
    const controls = animate(presence, listening ? 1 : 0, { duration: 0.2 });
    return () => controls.stop();
  }, [listening, presence]);
  const sheen = useTransform(() => presence.get() * (0.3 + level.get() * 0.7));
  const drift = useMotionValue('-50%');

  const live = grown;
  const heard = PHRASE.slice(0, state.words);
  const note = PHRASE.slice(0, state.said).join(' ');

  return (
    <div className={styles.dock}>
      <motion.button
        type="button"
        className={styles.round}
        aria-label="Add"
        inert={grown}
        initial={false}
        animate={{ opacity: grown ? 0 : 1, scale: grown ? 0.9 : 1 }}
        // Waits a beat on the way back, so it reappears in a place the pill has already cleared
        transition={{ duration: 0.15, ease: EASE, delay: grown ? 0 : 0.08 }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </motion.button>

      {/* The pill really gets wider (a margin), so its text reflows and is never stretched */}
      <motion.div
        className={styles.pill}
        initial={false}
        animate={{ marginLeft: grown ? -GROW_BY : 0 }}
        transition={{ duration: grown ? growDuration : growDuration * 0.75, ease: EASE }}
      >
        <motion.span className={styles.sheen} style={{ opacity: sheen }} aria-hidden="true">
          <motion.span style={{ x: drift }} />
        </motion.span>
        {/* popLayout lifts what leaves out of the flow, so the two cross over in place.
            Nothing fades in on load: the stage's poster already hands over to the demo. */}
        <AnimatePresence mode="popLayout" initial={false}>
          {live ? (
            <motion.div
              key="live"
              className={styles.live}
              initial={{ opacity: 0, filter: 'blur(2px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={LEAVE}
              transition={{ duration: 0.2 }}
            >
              <span className={styles.bars} data-listening={listening || undefined} aria-hidden="true">
                {BAR_REACH.map((reach, i) => (
                  <Bar key={i} level={level} reach={reach} />
                ))}
              </span>
              <AnimatePresence mode="popLayout">
                {heard.length ? (
                  // Not animated itself: each word below makes its own entrance
                  <span key="words" className={styles.grow}>
                    <Line tail>
                      {heard.map((word, i) => (
                        <motion.span
                          key={i}
                          className={styles.word}
                          initial={{ opacity: 0, filter: 'blur(2px)' }}
                          animate={{ opacity: 1, filter: 'blur(0px)' }}
                          transition={{ duration: 0.15 }}
                        >
                          {i > 0 && ' '}
                          {word}
                        </motion.span>
                      ))}
                    </Line>
                  </span>
                ) : (
                  <motion.span key="waiting" className={`${styles.grow} ${styles.muted}`} exit={LEAVE}>
                    <Line>Listening…</Line>
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              className={styles.idle}
              initial={{ opacity: 0, filter: 'blur(2px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={LEAVE}
              transition={{ duration: 0.2 }}
            >
              <span className={styles.who}>{note ? 'You said' : 'Voice note'}</span>
              <Line>{note || 'Tap the mic, or hold it to talk.'}</Line>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <div className={styles.micWrap}>
        <AnimatePresence>
          {holding && (
            <motion.span
              className={styles.chip}
              aria-hidden="true"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              Release to finish
            </motion.span>
          )}
        </AnimatePresence>
        <motion.button
          type="button"
          className={styles.mic}
          aria-pressed={listening}
          initial={false}
          // Gives under the press at once; swells once the press has become a hold
          animate={{ scale: holding ? 1.08 : state.down ? 0.97 : 1 }}
          transition={{ duration: state.down && !holding ? 0.1 : 0.15 }}
          onPointerDown={pointerDown}
          onPointerUp={() => release('up')}
          onPointerCancel={() => release('cancel')}
          onLostPointerCapture={() => release('cancel')}
          onKeyDown={keyDown}
          onKeyUp={keyUp}
          onBlur={blur}
          // Phones answer a long press with a context menu; a hold must not open one
          onContextMenu={(event) => event.preventDefault()}
          // Pointers and keys are handled above. A click with no pointer behind
          // it (a screen reader's activation) is a tap.
          onClick={(event) => {
            if (event.detail !== 0) return;
            dispatch({ type: 'down' });
            dispatch({ type: 'up' });
          }}
        >
          {/* Both icons share the button's one grid cell and cross over in it */}
          <Icon shown={state.mode !== 'on'}>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
          </Icon>
          <Icon shown={state.mode === 'on'}>
            <rect x="7.5" y="7.5" width="9" height="9" rx="2" fill="currentColor" stroke="none" />
          </Icon>
          <span className={styles.visuallyHidden}>Dictate</span>
        </motion.button>
      </div>
    </div>
  );
}

function Icon({ shown, children }: { shown: boolean; children: ReactNode }) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      initial={false}
      animate={{ opacity: shown ? 1 : 0, scale: shown ? 1 : 0.9, filter: shown ? 'blur(0px)' : 'blur(2px)' }}
      transition={{ duration: 0.12 }}
    >
      {children}
    </motion.svg>
  );
}

function Bar({ level, reach }: { level: MotionValue<number>; reach: number }) {
  const scaleY = useTransform(level, (value) => 0.2 + value * reach);
  return <motion.i style={{ scaleY }} />;
}

/**
 * One line of the pill. Too long, it fades out instead of being cut: at its
 * end, or with `tail` at its start, so the newest words stay in view.
 */
function Line({ children, tail = false }: { children: ReactNode; tail?: boolean }) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  // After every render, as each new word can be the one that overflows; and
  // when the pill grows or shrinks.
  useLayoutEffect(() => {
    const line = lineRef.current;
    const inner = textRef.current;
    if (!line || !inner) return;
    const mark = () => line.toggleAttribute('data-overflow', inner.offsetWidth > line.clientWidth);
    mark();
    const observer = new ResizeObserver(mark);
    observer.observe(line);
    return () => observer.disconnect();
  });

  return (
    <span ref={lineRef} className={styles.line} data-tail={tail || undefined}>
      <span ref={textRef}>{children}</span>
    </span>
  );
}

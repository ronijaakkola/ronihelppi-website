import { useRef } from 'react';
import type { Step } from './draw';
import styles from './Nav.module.css';

// Prototype: every step at a glance, and the ways to move between them.

type NavProps = { steps: Step[]; step: number; onGo: (index: number) => void };

const SWIPE = 40; // px a finger travels along the caption to change step

/** One segment per step, and one caption that can be swiped or stepped with the arrows. */
export function Segments({ steps, step, onGo }: NavProps) {
  const downX = useRef<number | null>(null);
  const arrow = (by: number, label: string) => (
    <button type="button" className={styles.arrow} aria-label={label} onClick={() => onGo(step + by)}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={by < 0 ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'} />
      </svg>
    </button>
  );

  return (
    <>
      <div className={styles.segments}>
        {steps.map((s, i) => (
          <button key={s.name} type="button" className={styles.segment} aria-label={s.name} aria-current={i === step ? 'step' : undefined} onClick={() => onGo(i)} />
        ))}
      </div>
      <div
        className={styles.swipe}
        onPointerDown={(e) => (downX.current = e.clientX)}
        onPointerUp={(e) => {
          const moved = downX.current === null ? 0 : e.clientX - downX.current;
          downX.current = null;
          if (Math.abs(moved) > SWIPE) onGo(step + (moved < 0 ? 1 : -1));
        }}
        onPointerCancel={() => (downX.current = null)}
      >
        {arrow(-1, 'Previous part')}
        <p className={styles.caption} aria-live="polite">
          {/* Keyed, so each step's text fades in */}
          <span key={step} className={styles.text}>
            <span className={styles.number}>
              {step + 1} / {steps.length}
            </span>
            <strong>{steps[step].name}</strong>
            <span>{steps[step].note}</span>
          </span>
        </p>
        {arrow(1, 'Next part')}
      </div>
    </>
  );
}

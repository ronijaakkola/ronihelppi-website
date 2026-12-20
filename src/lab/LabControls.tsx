import type { CSSProperties, ReactNode } from 'react';
import styles from './LabControls.module.css';

/**
 * The bar along the bottom of the stage for a demo's own controls (a slider, a
 * switch). It lies over the stage, so the demo stays centred in the whole stage
 * and lines up with its poster. A recording leaves the bar out.
 */
export default function LabControls({ children }: { children: ReactNode }) {
  return <div className={styles.bar}>{children}</div>;
}

interface SliderProps {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
}

/** A labelled range for the bar, with its value beside it. */
export function LabSlider({ label, min, max, step = 1, value, onChange }: SliderProps) {
  return (
    <label className={styles.slider}>
      {label}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        // How far along the track the value is, for the filled part (Chrome and Safari cannot colour it themselves).
        style={{ '--value': (value - min) / (max - min) } as CSSProperties}
      />
      <output>{value}</output>
    </label>
  );
}

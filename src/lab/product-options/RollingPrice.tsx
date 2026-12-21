import { AnimatePresence, motion } from 'motion/react';
import styles from './RollingPrice.module.css';

// Each digit is a column of 0 to 9 that springs to its value, so a
// change mid-roll retargets instead of restarting.
const SPRING = { type: 'spring', visualDuration: 0.35, bounce: 0.15 } as const;
// A slot's width settles without overshoot, so the number does not wobble sideways.
const WIDTH = { ...SPRING, bounce: 0 } as const;
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export default function RollingPrice({ value, className }: { value: number; className?: string }) {
  const text = value.toLocaleString('en-US');
  const chars = text.split('');
  return (
    <span className={`${styles.price} ${className ?? ''}`}>
      <span className={styles.srOnly}>{text} €</span>
      <span aria-hidden="true" className={styles.row}>
        <AnimatePresence initial={false}>
          {chars.map((char, i) => {
            // Keyed from the right, so the ones digit stays the ones digit as the number grows.
            const place = chars.length - i;
            const digit = /\d/.test(char);
            return (
              <motion.span
                key={digit ? place : `sep${place}`}
                className={styles.char}
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 'auto', opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={WIDTH}
              >
                {digit ? (
                  <motion.span className={styles.column} initial={{ y: 0 }} animate={{ y: `${-Number(char) * 10}%` }} transition={SPRING}>
                    {DIGITS.map((n) => (
                      <span key={n}>{n}</span>
                    ))}
                  </motion.span>
                ) : (
                  char
                )}
              </motion.span>
            );
          })}
        </AnimatePresence>
        <span className={styles.unit}>€</span>
      </span>
    </span>
  );
}

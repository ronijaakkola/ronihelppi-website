import { AnimatePresence, motion } from 'motion/react';
import RollingPrice from './RollingPrice';
import styles from './Savings.module.css';

// The line keeps its height when it is empty, so nothing under it moves.
export default function Savings({ value, className }: { value: number; className?: string }) {
  return (
    <p className={`${styles.savings} ${className ?? ''}`}>
      <AnimatePresence initial={false}>
        {value > 0 && (
          <motion.span
            className={styles.text}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ type: 'spring', visualDuration: 0.25, bounce: 0 }}
          >
            You save <RollingPrice value={value} />
          </motion.span>
        )}
      </AnimatePresence>
    </p>
  );
}

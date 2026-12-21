import { useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, type Transition } from 'motion/react';
import styles from './DetachingAccordion.module.css';

const SECTIONS = [
  { title: 'Getting there', text: 'The ferry leaves the east pier at 9:40. Bikes travel free on weekdays.' },
  { title: 'Where to stay', text: 'Two nights at the harbour guesthouse. Breakfast is served until ten.' },
  { title: 'Coming back', text: 'The last ferry on Sunday is at 18:15. After that it is a long swim.' },
];

const EASE: Transition['ease'] = [0.32, 0.72, 0, 1];

interface Props {
  /** Seconds for the gap, the corners and the body, which all move together. */
  duration: number;
  /** px between the open section and its neighbours. */
  gap: number;
  /** px corner radius where a run of joined sections starts and ends. */
  radius: number;
}

/**
 * Sections joined into one card by shared hairlines. Opening one parts the
 * list around it: a gap grows above and below, and the corners facing each
 * gap round, on the open section and on both neighbours.
 */
export default function DetachingAccordion({ duration, gap, radius }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const transition: Transition = { duration, ease: EASE };

  return (
    // The frame reserves the height of the list with a middle section open, so
    // the list stays pinned by its top edge and only grows downward.
    <div className={styles.frame} style={{ '--rows': SECTIONS.length, '--gap': `${gap}px` } as CSSProperties}>
      {SECTIONS.map((section, i) => {
        const isOpen = open === i;
        // A run of joined sections starts after a gap and ends before one.
        const starts = i === 0 || isOpen || open === i - 1;
        const ends = i === SECTIONS.length - 1 || isOpen || open === i + 1;
        const top = starts ? radius : 0;
        const bottom = ends ? radius : 0;
        const marginTop = i > 0 && starts ? gap : 0;

        return (
          <motion.section
            key={section.title}
            className={styles.section}
            initial={false}
            animate={{
              marginTop,
              '--top-line': starts ? 1 : 0,
              borderTopLeftRadius: top,
              borderTopRightRadius: top,
              borderBottomLeftRadius: bottom,
              borderBottomRightRadius: bottom,
            }}
            transition={transition}
          >
            <h2 className={styles.heading}>
              <button
                type="button"
                className={styles.head}
                aria-expanded={isOpen}
                aria-controls={`detaching-accordion-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span className={styles.title}>{section.title}</span>
                <motion.svg
                  className={styles.chevron}
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  initial={false}
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={transition}
                >
                  <path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </motion.svg>
              </button>
            </h2>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={`detaching-accordion-${i}`}
                  role="region"
                  aria-label={section.title}
                  className={styles.body}
                  // Fades with its height, so the divider is gone before it meets the bottom border
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={transition}
                >
                  <p className={styles.text}>{section.text}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>
        );
      })}
    </div>
  );
}

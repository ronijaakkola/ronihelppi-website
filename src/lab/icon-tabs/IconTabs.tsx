import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, cubicBezier, motion } from 'motion/react';
import { CalendarIcon, InboxIcon, MusicIcon, NotesIcon, PhotosIcon, SettingsIcon } from './icons';
import styles from './IconTabs.module.css';

const TABS = [
  { label: 'Inbox', Icon: InboxIcon },
  { label: 'Calendar', Icon: CalendarIcon },
  { label: 'Notes', Icon: NotesIcon },
  { label: 'Photos', Icon: PhotosIcon },
  { label: 'Music', Icon: MusicIcon },
  { label: 'Settings', Icon: SettingsIcon },
];

// The row's padding and the gap between tabs (IconTabs.module.css uses the same 4px).
const GAP = 4;
const ICON = 16;
// What the active tab takes on top of an inactive one, and the row width from
// which that leaves room for a label. Narrower rows show icons only.
const EXTRA = 64;
const LABELS_FROM = 240;
const TOOLTIP_DELAY = 400;

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const easeOut = cubicBezier(...EASE_OUT);
const MOVE = { duration: 0.2, ease: EASE_OUT };
const TINT = { duration: 0.15, ease: EASE_OUT };
const INSTANT = { duration: 0 };

/**
 * How much of its duration a switch gets. A switch back to the tab the row is still leaving only
 * has the distance covered so far to undo, so it takes that share of the time, as a reversed CSS
 * transition does. `elapsed` is how long the switch being undone ran, and `previous` its own share.
 */
const shareOf = (duration: number, elapsed: number, previous: number) => {
  const progress = elapsed / (duration * 1000 * previous);
  return progress < 1 ? easeOut(progress) * previous + (1 - previous) : 1;
};

interface Measure {
  row: number;
  labels: number[];
}

/**
 * Icon tabs where only the active tab shows its label. The inactive tabs share
 * the row equally in whole pixels, the active one is EXTRA wider, and one pill
 * slides to the tab that takes over. A switch by pointer is animated; one from
 * the keyboard, and any change caused by a new measurement or a new number of
 * tabs (`count`, the first of TABS), is instant.
 */
export default function IconTabs({ count }: { count: number }) {
  const rowRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [measure, setMeasure] = useState<Measure>({ row: 0, labels: TABS.map(() => 0) });
  // `at` and `count` are the measurement and the number of tabs the switch was
  // made in. Once either is new the layout is replaced, not moved, so it takes
  // its place at once.
  const [change, setChange] = useState<{ active: number; at: Measure | null; count: number; move: number; tint: number }>({
    active: 0,
    at: null,
    count,
    move: 1,
    tint: 1,
  });
  const lastSwitch = useRef({ from: 0, time: -Infinity });
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [tip, setTip] = useState<{ index: number; x: number } | null>(null);
  const tipTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tipClosedAt = useRef(-Infinity);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const read = () => {
      const next = {
        row: row.getBoundingClientRect().width,
        labels: labelRefs.current.map((el) => Math.ceil(el?.getBoundingClientRect().width ?? 0)),
      };
      setMeasure((prev) =>
        prev.row === next.row &&
        prev.labels.length === next.labels.length &&
        prev.labels.every((width, i) => width === next.labels[i])
          ? prev
          : next,
      );
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(row);
    labelRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
    // Again for a new number of tabs: the labels that arrived need measuring.
  }, [count]);

  useEffect(() => () => clearTimeout(tipTimer.current), []);

  const tabs = TABS.slice(0, count);
  // The last tab takes over when the active one is taken away.
  const active = Math.min(change.active, count - 1);
  const labelsFit = measure.row >= LABELS_FROM;
  const extra = labelsFit ? EXTRA : 0;
  const inner = measure.row - 2 * GAP;
  // Whole pixels, so no icon lands between two and is drawn blurred. The last
  // tab takes the pixels the rounding left over. While widths are on the move
  // the active tab takes what the others leave (IconTabs.module.css), so the
  // row stays exactly full and the tabs outside a switch stay where they are.
  const tabWidth = Math.floor((inner - extra - (count - 1) * GAP) / count);
  const leftover = inner - extra - (count - 1) * GAP - count * tabWidth;

  const move =
    !keyboardFocus && change.at === measure && change.count === count ? { ...MOVE, duration: MOVE.duration * change.move } : INSTANT;
  const tint = keyboardFocus ? INSTANT : { ...TINT, duration: TINT.duration * change.tint };

  const select = (index: number) => {
    // Not `active`: choosing the tab that took over for one taken away has to be stored.
    if (index === change.active) return;
    const now = performance.now();
    const elapsed = now - lastSwitch.current.time;
    const back = index === lastSwitch.current.from;
    lastSwitch.current = { from: active, time: now };
    setChange({
      active: index,
      at: measure,
      count,
      move: back ? shareOf(MOVE.duration, elapsed, change.move) : 1,
      tint: back ? shareOf(TINT.duration, elapsed, change.tint) : 1,
    });
  };

  const closeTip = () => {
    clearTimeout(tipTimer.current);
    setTip((open) => {
      if (open) tipClosedAt.current = performance.now();
      return null;
    });
  };
  const openTip = (index: number) => {
    const tab = tabRefs.current[index];
    if (tab) setTip({ index, x: tab.offsetLeft + tab.offsetWidth / 2 });
  };
  const requestTip = (index: number) => {
    clearTimeout(tipTimer.current);
    // Straight after another tooltip closed, the next one skips the wait.
    const delay = performance.now() - tipClosedAt.current < TOOLTIP_DELAY ? 0 : TOOLTIP_DELAY;
    tipTimer.current = setTimeout(() => openTip(index), delay);
  };
  // The tooltip names a tab that shows no label.
  const tipOpen = tip !== null && tip.index < count && !(tip.index === active && labelsFit);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') return closeTip();
    // With a modifier these are the browser's own shortcuts (Alt+Left goes back).
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const next = {
      ArrowRight: (active + 1) % count,
      ArrowLeft: (active - 1 + count) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    lastSwitch.current.time = -Infinity;
    setChange({ active: next, at: null, count, move: 1, tint: 1 });
    tabRefs.current[next]?.focus();
  };

  return (
    <div
      className={styles.row}
      role="tablist"
      aria-label="Sections"
      ref={rowRef}
      onKeyDown={onKeyDown}
      style={{ visibility: measure.row ? undefined : 'hidden' }}
    >
      <motion.span
        className={styles.pill}
        data-tab-pill
        aria-hidden="true"
        initial={false}
        animate={{
          left: GAP + active * (tabWidth + GAP),
          width: tabWidth + extra + (active === count - 1 ? leftover : 0),
        }}
        transition={move}
      />
      {tabs.map(({ label, Icon }, i) => {
        const isActive = i === active;
        const width = tabWidth + (isActive ? extra : 0) + (i === count - 1 ? leftover : 0);
        // Centres the icon and label as a pair, which needs the label's measured width.
        const shown = isActive && labelsFit ? measure.labels[i] : 0;
        const paddingLeft = Math.floor((tabWidth + (isActive ? extra : 0) - ICON - shown) / 2);
        const rest = { color: isActive ? '#111111' : '#8e8e93', backgroundColor: 'rgba(255, 255, 255, 0)' };
        return (
          <motion.button
            key={label}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            className={styles.tab}
            initial={false}
            animate={{ flexBasis: `${width}px`, paddingLeft, ...rest }}
            // Only an inactive tab is tinted. The active one keeps the prop, with nothing to
            // change: Motion leaves the tint on a tab whose whileHover goes away mid-hover.
            whileHover={isActive ? rest : { color: '#d1d1d6', backgroundColor: 'rgba(255, 255, 255, 0.08)' }}
            transition={{ flexBasis: move, paddingLeft: move, default: tint }}
            onClick={() => {
              closeTip();
              select(i);
            }}
            // Safari leaves focus where it was on a click, so no focus event says the keyboard is done.
            onPointerDown={() => setKeyboardFocus(false)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && requestTip(i)}
            onPointerLeave={closeTip}
            onFocus={(event) => {
              const byKeyboard = event.currentTarget.matches(':focus-visible');
              setKeyboardFocus(byKeyboard);
              if (byKeyboard) openTip(i);
            }}
            onBlur={() => {
              setKeyboardFocus(false);
              closeTip();
            }}
          >
            <span className={styles.icon}>
              <Icon />
            </span>
            <motion.span
              className={styles.label}
              initial={false}
              animate={{ width: shown, opacity: shown ? 1 : 0 }}
              transition={move}
            >
              <span
                className={styles.labelText}
                ref={(el) => {
                  labelRefs.current[i] = el;
                }}
              >
                {label}
              </span>
            </motion.span>
          </motion.button>
        );
      })}
      <AnimatePresence>
        {tipOpen && (
          <motion.span
            key={tip.index}
            className={styles.tooltip}
            aria-hidden="true"
            style={{ left: tip.x, x: '-50%' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={TINT}
          >
            {TABS[tip.index].label}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

import { useDialKit } from 'dialkit';
import DetachingAccordion from './DetachingAccordion';
import styles from './styles.module.css';

// Tune live with DialKit in dev; these defaults ship.
export default function DetachingAccordionDemo() {
  const dial = useDialKit(
    'Detaching accordion',
    {
      duration: [0.35, 0.1, 1, 0.01],
      gap: [12, 0, 32, 1],
      radius: [14, 0, 24, 1],
    },
    { id: 'detaching-accordion', persist: true },
  );

  return (
    <div className={styles.root}>
      <DetachingAccordion duration={dial.duration} gap={dial.gap} radius={dial.radius} />
    </div>
  );
}

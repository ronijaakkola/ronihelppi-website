import { useDialKit } from 'dialkit';
import ListeningPill from './ListeningPill';
import styles from './styles.module.css';

// Tune live with DialKit in dev; these defaults ship.
export default function ListeningPillDemo() {
  const dial = useDialKit(
    'Listening pill',
    {
      growDuration: [0.3, 0.1, 1, 0.01],
      lingerDelay: [100, 0, 400, 10],
      holdDelay: [400, 150, 1000, 10],
    },
    { id: 'listening-pill', persist: true },
  );

  return (
    <div className={styles.root}>
      <ListeningPill growDuration={dial.growDuration} lingerDelay={dial.lingerDelay} holdDelay={dial.holdDelay} />
    </div>
  );
}

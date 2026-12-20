import { useState } from 'react';
import LabControls, { LabSlider } from '../LabControls';
import IconTabs from './IconTabs';
import styles from './styles.module.css';

export default function IconTabsDemo() {
  const [count, setCount] = useState(5);

  return (
    <div className={styles.root}>
      <IconTabs count={count} />
      <LabControls>
        <LabSlider label="Tabs" min={3} max={6} value={count} onChange={setCount} />
      </LabControls>
    </div>
  );
}

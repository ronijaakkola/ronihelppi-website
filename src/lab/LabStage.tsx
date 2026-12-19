import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { DialRoot } from 'dialkit';
import 'dialkit/styles.css';
import styles from './LabStage.module.css';
import { SHELL } from './stage-contract.mjs';
import { loaderFor } from './demo-loaders';

const demoComponents = new Map<string, ReturnType<typeof lazy>>();

function demoFor(slug: string) {
  let component = demoComponents.get(slug);
  if (!component) {
    const load = loaderFor(slug);
    if (!load) throw new Error(`No lab demo found for slug "${slug}"`);
    component = lazy(load);
    demoComponents.set(slug, component);
  }
  return component;
}

// Rendered next to the lazy demo inside the same Suspense boundary, so its
// effect only runs once the demo has actually committed to the DOM.
function Mounted({ onMount }: { onMount: () => void }) {
  useEffect(() => {
    onMount();
  }, [onMount]);
  return null;
}

interface Props {
  slug: string;
}

// Fills the server-rendered shell in `pages/lab/[slug].astro`. The stage marks
// itself and its shell `data-ready="true"` once the demo has committed (see
// stage-contract.mjs); the shell fades its poster from its own attribute, so the
// reveal does not need `:has()`. Tests and the recorder wait on the stage's.
// Nothing is on a timer. The server renders only the empty stage: demos are browser-only,
// so they wait for `mounted`.
export default function LabStage({ slug }: Props) {
  const Demo = demoFor(slug);
  const stage = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setMounted(true), []);
  const markReady = useCallback(() => {
    setReady(true);
    stage.current?.closest(SHELL)?.setAttribute('data-ready', 'true');
  }, []);
  return (
    <div ref={stage} className={styles.stage} data-lab-stage data-ready={ready}>
      {mounted && (
        <>
          <Suspense fallback={null}>
            <Demo />
            <Mounted onMount={markReady} />
          </Suspense>
          <DialRoot />
        </>
      )}
    </div>
  );
}

// Downloads a demo's chunk ahead of its page (warm-demo.ts). On the component,
// because this module may only export components.
LabStage.loadDemo = (slug: string) => loaderFor(slug)?.();

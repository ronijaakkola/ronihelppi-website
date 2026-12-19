// Pointing at or focusing a link to a demo downloads the code its page will
// need, so the demo is there when the page is. Astro's own prefetch only
// fetches the page's HTML; this reads the island's script URLs from that HTML.
// Importing the modules by name here would make Astro put every demo's CSS on
// the page that has the links.
const warmed = new Set<string>();

async function warmDemo(href: string) {
  const html = await (await fetch(href)).text();
  const island = new DOMParser().parseFromString(html, 'text/html').querySelector('astro-island');
  if (!island) return;
  const [stage] = await Promise.all([
    import(/* @vite-ignore */ island.getAttribute('component-url')!) as Promise<typeof import('./LabStage')>,
    import(/* @vite-ignore */ island.getAttribute('renderer-url')!),
  ]);
  await stage.default.loadDemo(href.split('/')[2]);
}

function onIntent(event: Event) {
  const link = event.target instanceof Element ? event.target.closest('a[href^="/lab/"]') : null;
  const href = link?.getAttribute('href');
  if (!href || warmed.has(href)) return;
  warmed.add(href);
  // On failure the demo page still loads its own code
  warmDemo(href).catch(() => warmed.delete(href));
}

// Not in dev: components need the React refresh preamble, which only a page with an island has.
// Delegated from document, so it survives page swaps. A touch has no hover, and
// may be the start of a scroll, so only a mouse or pen counts.
if (import.meta.env.PROD) {
  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'touch') onIntent(event);
  }, { passive: true });
  document.addEventListener('focusin', onIntent);
}

export {};

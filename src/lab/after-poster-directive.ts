import type { ClientDirective } from 'astro';
import { SHELL } from './stage-contract.mjs';

// `client:after-poster`: loads React once the stage's poster has settled. The
// poster is the page's largest paint, and React would share its bandwidth.
// Registered in astro.config.mjs, typed in client-directives.d.ts.
const afterPoster: ClientDirective = async (load, _options, el) => {
  // The island starts while the HTML is still parsing, and the poster comes after it
  if (document.readyState === 'loading') {
    await new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  }
  const poster = el.closest(SHELL)?.querySelector('img');
  // `complete` is also true for an image that failed
  if (poster && !poster.complete) {
    await new Promise((resolve) => {
      poster.addEventListener('load', resolve, { once: true });
      poster.addEventListener('error', resolve, { once: true });
    });
  }
  const hydrate = await load();
  await hydrate();
};

export default afterPoster;

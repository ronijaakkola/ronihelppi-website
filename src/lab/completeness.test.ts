import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { labSlugs, labEntries } from './index';
import { hasDemo } from './demo-loaders';
import { labPreviewFiles } from './preview-assets.mjs';

// A demo is spread over files that only agree by convention (meta.ts, index.tsx,
// the preview assets in public/). Check the real folders agree here, so a missing
// piece fails `npm test` instead of the browser or the build.
describe('every lab demo is complete', () => {
  it.each(labSlugs)('%s has a component in index.tsx', (slug) => {
    expect(hasDemo(slug), `src/lab/${slug}/index.tsx`).toBe(true);
  });

  it.each(labEntries.map((e) => e.slug))('%s (published) has its preview clip and poster', (slug) => {
    const { video, poster } = labPreviewFiles(slug);
    for (const file of [video, poster]) {
      expect(existsSync(file), `${file} (render it with npm run lab:record)`).toBe(true);
    }
  });

  it.each(labEntries.map((e) => [e.slug, e.meta] as const))('%s (published) has a line for search results', (slug, meta) => {
    expect(meta.description ?? meta.seoDescription, `description or seoDescription in src/lab/${slug}/meta.ts`).toBeTruthy();
  });

  it.each(labEntries.filter((e) => e.meta.phoneAspectRatio).map((e) => e.slug))(
    '%s (phone layout) has its phone poster',
    (slug) => {
      const { posterPhone } = labPreviewFiles(slug);
      expect(existsSync(posterPhone), `${posterPhone} (render it with npm run lab:record -- ${slug} --phone-poster)`).toBe(true);
    },
  );
});

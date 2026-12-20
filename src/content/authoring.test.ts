import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { duplicateSlugs } from '../utils/content-slugs';

// The collection schemas themselves are validated by `astro build` / `astro
// check` against the real content in src/content.config.ts.
describe('Posts content authoring', () => {
  it('post heroImage frontmatter uses relative image paths so Astro can manage them', () => {
    const postFile = readFileSync(
      join(process.cwd(), 'content/posts/A practical guide to writing your own Obsidian skills.md'),
      'utf-8'
    );

    expect(postFile).not.toContain('heroImage: /images/');
    expect(postFile).toContain('heroImage: ../images/');
  });
});

// Two files with one slug build one page: the loader keeps a single entry and
// drops the other without a warning.
describe('Content filenames', () => {
  it.each(['posts', 'projects'])('every file in content/%s has its own slug', (collection) => {
    const files = readdirSync(join(process.cwd(), 'content', collection)).filter((file) => file.endsWith('.md'));
    expect(duplicateSlugs(files)).toEqual([]);
  });
});

import { slug } from 'github-slugger';

/**
 * Slugs that more than one content filename maps to, slugged as the content
 * loader slugs entry ids. Two such files would build a single page.
 */
export function duplicateSlugs(filenames: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const filename of filenames) {
    const id = slug(filename.replace(/\.md$/, ''));
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates];
}

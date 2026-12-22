import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const SECTIONS = ['/writing/', '/projects/', '/lab/'];

function pageDate(file: string): string | undefined {
  if (!existsSync(file)) return undefined;
  const html = readFileSync(file, 'utf-8');
  const date = (name: string) => html.match(new RegExp(`<meta property="article:${name}_time" content="([^"]+)"`))?.[1];
  return date('modified') ?? date('published');
}

/**
 * When a built page last changed, for the sitemap. A post, project or demo
 * gives the date in its own metadata; a section gives its newest page's. Other
 * pages have no known date and get none: search engines stop trusting a
 * sitemap whose dates are wrong, such as the build time on every page.
 */
export function lastmodOf(distDir: string, pathname: string): string | undefined {
  const dir = join(distDir, pathname);
  if (!SECTIONS.includes(pathname)) return pageDate(join(dir, 'index.html'));
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => pageDate(join(dir, entry.name, 'index.html')))
    .filter((date) => date !== undefined)
    .sort()
    .at(-1);
}

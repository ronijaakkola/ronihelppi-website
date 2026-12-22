import { labMetaSchema, type LabMeta, type LabMetaInput } from './schema';

export { labPreviewPaths } from './preview-assets.mjs';

export interface LabEntry {
  slug: string;
  meta: LabMeta;
}

export const GITHUB_REPO_URL = 'https://github.com/ronijaakkola/ronihelppi-website';

// Every `src/lab/<slug>/meta.ts` is a demo. Eager so the registry is plain data
// at build time; the React component in `<slug>/index.tsx` is loaded lazily by
// LabStage on the client instead.
const metaModules = import.meta.glob<{ default: LabMetaInput }>('./*/meta.ts', { eager: true });

function slugFromPath(path: string): string {
  const match = path.match(/^\.\/([^/]+)\/meta\.ts$/);
  if (!match) throw new Error(`Unexpected lab meta path: ${path}`);
  return match[1];
}

export function loadLabEntries(modules: Record<string, { default: LabMetaInput }> = metaModules): LabEntry[] {
  return Object.entries(modules)
    .map(([path, mod]) => {
      const slug = slugFromPath(path);
      const parsed = labMetaSchema.safeParse(mod.default);
      if (!parsed.success) {
        throw new Error(`Invalid lab meta for "${slug}": ${parsed.error.message}`);
      }
      return { slug, meta: parsed.data };
    })
    .filter((entry) => entry.meta.published)
    .sort((a, b) => b.meta.date.getTime() - a.meta.date.getTime());
}

/** Every demo folder, published or not. */
export const labSlugs: string[] = Object.keys(metaModules).map(slugFromPath);

/** Published demos, newest first. */
export const labEntries: LabEntry[] = loadLabEntries();

/** Entries are newest first: "Next" is the newer entry (index - 1), "Previous" the older one (index + 1). */
export function labNeighbours(entries: LabEntry[], index: number): { newer: LabEntry | null; older: LabEntry | null } {
  return { newer: entries[index - 1] ?? null, older: entries[index + 1] ?? null };
}

/** What a demo is, in one line, for search results and llms.txt. */
export function labDescription(meta: LabMeta): string {
  return meta.description ?? meta.seoDescription ?? `${meta.title}, an interaction prototype from Roni Helppi's lab.`;
}

export function labSourceUrl(slug: string): string {
  return `${GITHUB_REPO_URL}/tree/master/src/lab/${slug}`;
}

export function formatLabDate(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

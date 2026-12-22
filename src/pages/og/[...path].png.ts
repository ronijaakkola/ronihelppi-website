import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { labEntries } from '../../lab';
import { renderOgImage, type OgCard } from '../../og/card';
import type { OgSection } from '../../og/path';
import { SITE_NAME } from '../../utils/page-title';
import { getTitleFromEntry } from '../../utils/title';

// One thumbnail per post, project and published Lab demo, at the path
// `ogImagePath` gives: /og/<section>/<slug>.png. Every other page shares the
// site's own, at `OG_DEFAULT_PATH`.
export const getStaticPaths = (async () => {
  const [posts, projects] = await Promise.all([getCollection('posts'), getCollection('projects')]);
  const pages: { section: OgSection; slug: string; title: string }[] = [
    ...posts.map((post) => ({ section: 'writing' as const, slug: post.id, title: getTitleFromEntry(post) })),
    ...projects.map((item) => ({ section: 'projects' as const, slug: item.id, title: getTitleFromEntry(item) })),
    ...labEntries.map(({ slug, meta }) => ({ section: 'lab' as const, slug, title: meta.title })),
  ];
  return [
    { params: { path: 'default' }, props: { title: SITE_NAME, subtitle: 'Designer & Engineer' } as OgCard },
    ...pages.map(({ section, slug, title }) => ({
      params: { path: `${section}/${slug}` },
      props: { title, section } as OgCard,
    })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<OgCard> = async ({ props }) =>
  new Response(new Uint8Array(await renderOgImage(props)), { headers: { 'Content-Type': 'image/png' } });

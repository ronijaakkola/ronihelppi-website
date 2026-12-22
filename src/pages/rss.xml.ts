import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { getTitleFromEntry } from '../utils/title';
import { sortByDateDesc } from '../utils/sortByDate';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const sortedPosts = sortByDateDesc(await getCollection('posts'));

  return rss({
    title: 'Roni Helppi',
    description: 'Writing by Roni Helppi',
    site: context.site!,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<language>en</language><atom:link href="${new URL('/rss.xml', context.site).href}" rel="self" type="application/rss+xml"/>`,
    items: sortedPosts.map((post) => ({
      title: getTitleFromEntry(post),
      pubDate: post.data.date,
      description: post.data.description,
      categories: post.data.tags,
      link: `/writing/${post.id}/`,
    })),
  });
}

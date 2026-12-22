import { getCollection } from 'astro:content';
import { bio, tagline, contact } from '../data/profile';
import { labDescription, labEntries } from '../lab';
import { sortByDateDesc } from '../utils/sortByDate';
import { sortProjects } from '../utils/sortProjects';
import { getTitleFromEntry } from '../utils/title';
import type { APIContext } from 'astro';

// The llms.txt index (llmstxt.org): who this is, then a described link to every
// page worth reading. Built from src/data/profile.ts and the content itself, so
// it can't fall behind the site. The full-content companion is llms-full.txt.
export async function GET(context: APIContext) {
  const posts = sortByDateDesc(await getCollection('posts'));
  const projects = sortProjects(await getCollection('projects'));
  const link = (title: string, path: string, note: string) => `- [${title}](${new URL(path, context.site).href}): ${note}`;

  const lines = [
    '# Roni Helppi',
    '',
    `> ${tagline}`,
    '',
    '## About',
    '',
    bio,
    '',
    `- Site: ${context.site!.origin}`,
    `- Email: ${contact.email}`,
    `- LinkedIn: ${contact.linkedin}`,
    `- GitHub: ${contact.github}`,
    `- X: ${contact.x}`,
    '',
    '## Sections',
    '',
    link('About', '/about/', 'Background and work experience'),
    link('Writing', '/writing/', 'Articles on design, software, and AI tooling'),
    link('Projects', '/projects/', 'Apps and games, with notes on how each was made'),
    link('Lab', '/lab/', 'Small interaction and animation prototypes built in React'),
    link('Contact', '/contact/', 'LinkedIn, X, and GitHub links'),
    '',
    '## Writing',
    '',
    ...posts.map((post) => link(getTitleFromEntry(post), `/writing/${post.id}.md`, post.data.description)),
    '',
    '## Projects',
    '',
    ...projects.map((project) => link(getTitleFromEntry(project), `/projects/${project.id}.md`, project.data.description)),
    '',
    '## Lab',
    '',
    ...labEntries.map(({ slug, meta }) => link(meta.title, `/lab/${slug}/`, labDescription(meta))),
    '',
    '## Content Feeds',
    '',
    link('Full Content for LLMs', '/llms-full.txt', 'All writing, projects, and Lab write-ups in one Markdown file'),
    link('RSS Feed', '/rss.xml', 'Blog posts in XML format'),
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

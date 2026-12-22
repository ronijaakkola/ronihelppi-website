import { getCollection } from 'astro:content';
import { getTitleFromEntry } from '../utils/title';
import { sortByDateDesc } from '../utils/sortByDate';
import { sortProjects } from '../utils/sortProjects';
import { llmMarkdown } from '../utils/llm-markdown';
import { tagName } from '../utils/tag-name';
import { bio, experience, contact } from '../data/profile';
import { labDescription, labEntries, labSourceUrl } from '../lab';
import type { APIContext } from 'astro';

const labWriteups = import.meta.glob<string>('../lab/*/description.md', { query: '?raw', import: 'default', eager: true });

const day = (date: Date) => date.toISOString().split('T')[0];

export async function GET(context: APIContext) {
  const site = context.site!;
  const posts = sortByDateDesc(await getCollection('posts'));
  const projects = sortProjects(await getCollection('projects'));

  const entry = (title: string, facts: (string | false | undefined)[], body = '') =>
    [`### ${title}`, '', ...facts.filter(Boolean).map((fact) => `- ${fact}`), '', llmMarkdown(body, site), '', '---', ''];

  const lines = [
    '# Roni Helppi — Full Site Content',
    '',
    '> This file contains all writing, projects, and Lab write-ups from ronihelppi.com in Markdown, intended for LLM ingestion.',
    `> For a summary, see ${new URL('/llms.txt', site).href}`,
    '',
    `> Generated: ${day(new Date())}`,
    '',
    '---',
    '',
    '## About',
    '',
    bio,
    '',
    '### Experience',
    '',
    ...experience.map((item) => `- ${item.date} — ${item.role}, ${item.company}`),
    '',
    '### Contact',
    '',
    `- Email: ${contact.email}`,
    `- LinkedIn: ${contact.linkedin}`,
    `- GitHub: ${contact.github}`,
    `- X: ${contact.x}`,
    '',
    '---',
    '',
    '## Writing',
    '',
    ...posts.flatMap((post) =>
      entry(getTitleFromEntry(post), [
        `Date: ${day(post.data.date)}`,
        post.data.dateModified && `Updated: ${day(post.data.dateModified)}`,
        `URL: ${new URL(`/writing/${post.id}/`, site).href}`,
        `Summary: ${post.data.description}`,
      ], post.body),
    ),
    '## Projects',
    '',
    ...projects.flatMap((project) =>
      entry(getTitleFromEntry(project), [
        `Date: ${day(project.data.date)}`,
        `URL: ${new URL(`/projects/${project.id}/`, site).href}`,
        `Summary: ${project.data.description}`,
        project.data.tags && `Tags: ${project.data.tags.map(tagName).join(', ')}`,
        ...(project.data.meta ?? []).map(({ label, value }) => `${label}: ${value}`),
        ...(project.data.links ?? []).map(({ label, url }) => `${label}: ${url}`),
      ], project.body),
    ),
    '## Lab',
    '',
    ...labEntries.flatMap(({ slug, meta }) =>
      entry(meta.title, [
        `Date: ${day(meta.date)}`,
        `URL: ${new URL(`/lab/${slug}/`, site).href}`,
        `Source: ${labSourceUrl(slug)}`,
        `Summary: ${labDescription(meta)}`,
        meta.tags.length > 0 && `Tags: ${meta.tags.join(', ')}`,
      ], labWriteups[`../lab/${slug}/description.md`]),
    ),
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

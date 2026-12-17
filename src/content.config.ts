import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const postsCollection = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: ({ image }) => z.object({
    date: z.coerce.date(),
    dateModified: z.coerce.date().optional(),
    description: z.string().min(1),
    /** One line under the title on the home page; the description otherwise. */
    summary: z.string().optional(),
    heroImage: image().optional(),
    heroImageAlt: z.string().optional(),
    tags: z.array(z.string()).optional(),
    relatedPosts: z.array(z.string()).optional(),
  }),
});

const projectsCollection = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    date: z.coerce.date(),
    order: z.number().int().optional(),
    description: z.string().min(1),
    tags: z.array(z.string()).optional(),
    coverImage: image().optional(),
    subtitle: z.string().optional(),
    coverImageAlt: z.string().optional(),
    /** Pictures for the home page's moving project row, first one first. */
    showcase: z.array(z.object({
      src: image(),
      alt: z.string(),
      /** What to keep in view when the picture is cropped (CSS object-position) */
      position: z.string().optional(),
    })).optional(),
    meta: z.array(z.object({
      label: z.string(),
      value: z.string(),
      list: z.boolean().optional(),
    })).optional(),
    links: z.array(z.object({
      label: z.string(),
      url: z.url(),
    })).optional(),
  }),
});

export const collections = {
  posts: postsCollection,
  projects: projectsCollection,
};

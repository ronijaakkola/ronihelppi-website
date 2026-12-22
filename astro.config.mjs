// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import { createCssVariablesTheme } from 'shiki';
import sitemap from '@astrojs/sitemap';
import { remarkObsidianImages } from './src/utils/remark-obsidian-images';
import rehypeExternalLinks from 'rehype-external-links';
import { rehypeExternalLinkPunctuation } from './src/utils/rehype-external-link-punctuation';
import { rehypeCodeBlocks } from './src/utils/rehype-code-blocks';
import { rehypeArticleImages } from './src/utils/rehype-article-images';
import { rehypeImageFigure } from './src/utils/rehype-image-figure';
import { rehypeHeadingLinks } from './src/utils/rehype-heading-links';
import { rehypeTableScroll } from './src/utils/rehype-table-scroll';
import { remarkCodeTitle } from './src/utils/remark-code-title';
import { remarkToc } from './src/utils/remark-toc';
import { lastmodOf } from './src/utils/sitemap-lastmod';
import { fileURLToPath } from 'node:url';
import { heroPicturesTool } from './src/dev/hero-pictures/integration';
import { labPreviewTool } from './src/dev/lab-preview/integration';

// DialKit is a dev-only tuning panel for the Lab demos. Production builds swap
// it for a stub that returns each control's default, so demo code imports
// "dialkit" unchanged and visitors download none of it.
const isBuild = process.argv.includes('build');
/** @param {string} file */
const labPath = (file) => fileURLToPath(new URL(`./src/lab/${file}`, import.meta.url));

import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  site: 'https://ronihelppi.com',
  devToolbar: { enabled: false },
  // Prefetch pages as their links enter the viewport (the default prefetches
  // on tap, which can't hide network latency on touch devices where there's
  // no hover). Pages are small static HTML, so the bandwidth cost is tiny.
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'viewport',
  },
  integrations: [
    // Hidden pages, /hidden itself included, are reached by their address only
    sitemap({
      filter: (page) => !page.includes('/hidden/'),
      serialize: (item) => ({
        ...item,
        lastmod: lastmodOf(fileURLToPath(new URL('./dist/', import.meta.url)), new URL(item.url).pathname),
      }),
    }),
    react(),
    heroPicturesTool(),
    labPreviewTool(),
    {
      name: 'after-poster-directive',
      hooks: {
        'astro:config:setup': ({ addClientDirective }) => {
          addClientDirective({ name: 'after-poster', entrypoint: labPath('after-poster-directive.ts') });
        },
      },
    },
  ],
  vite: {
    resolve: {
      alias: isBuild
        ? [
            { find: 'dialkit/styles.css', replacement: labPath('dialkit-empty.css') },
            { find: /^dialkit$/, replacement: labPath('dialkit-stub.ts') },
          ]
        : [],
    },
  },
  markdown: {
    shikiConfig: {
      // Token colours come from CSS variables (src/styles/global.css), so code
      // follows the site palette in both themes.
      theme: createCssVariablesTheme({ name: 'calm', variablePrefix: '--shiki-', fontStyle: true }),
    },
    processor: unified({
      remarkPlugins: [remarkObsidianImages, remarkCodeTitle, remarkToc],
      rehypePlugins: [
        rehypeCodeBlocks,
        rehypeArticleImages,
        rehypeImageFigure,
        rehypeTableScroll,
        rehypeHeadingLinks,
        [rehypeExternalLinks, {
          target: '_blank',
          rel: ['noopener', 'noreferrer'],
          content: {
            type: 'element',
            tagName: 'span',
            properties: { className: ['visually-hidden'] },
            children: [{ type: 'text', value: ' (opens in new tab)' }],
          },
        }],
        // Must follow rehypeExternalLinks so it sees the final anchors.
        rehypeExternalLinkPunctuation,
      ],
    }),
  },
});
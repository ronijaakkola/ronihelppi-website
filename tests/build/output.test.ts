import { describe, it, expect } from 'vitest';
import { access, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { labEntries } from '../../src/lab';
import { labPreviewPaths } from '../../src/lab/preview-assets.mjs';
import { parse, type DefaultTreeAdapterTypes } from 'parse5';
import sharp from 'sharp';
import { OG_SIZE } from '../../src/og/path';

/** The content of the first <meta> whose `attr` equals `value`. */
function metaContent(html: string, attr: string, value: string): string | undefined {
  const walk = (node: DefaultTreeAdapterTypes.Node): string | undefined => {
    if ('attrs' in node && node.tagName === 'meta' && node.attrs.some((a) => a.name === attr && a.value === value)) {
      return node.attrs.find((a) => a.name === 'content')?.value;
    }
    if (!('childNodes' in node)) return undefined;
    for (const child of node.childNodes) {
      const found = walk(child);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  return walk(parse(html));
}

/** Every JSON-LD block on the page, parsed. */
function jsonLd(html: string): Record<string, any>[] {
  const found: Record<string, any>[] = [];
  const walk = (node: DefaultTreeAdapterTypes.Node) => {
    if ('tagName' in node && node.tagName === 'script' && node.attrs.some((a) => a.name === 'type' && a.value === 'application/ld+json')) {
      found.push(JSON.parse(node.childNodes.map((c) => ('value' in c ? c.value : '')).join('')));
    }
    if ('childNodes' in node) node.childNodes.forEach(walk);
  };
  walk(parse(html));
  return found;
}

/** The text of the page's <title>. */
function titleText(html: string): string | undefined {
  const walk = (node: DefaultTreeAdapterTypes.Node): string | undefined => {
    if ('tagName' in node && node.tagName === 'title') {
      return node.childNodes.map((c) => ('value' in c ? c.value : '')).join('');
    }
    if (!('childNodes' in node)) return undefined;
    for (const child of node.childNodes) {
      const found = walk(child);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  return walk(parse(html));
}

/** The ids and class names used anywhere on the page. */
function idsAndClasses(html: string): Set<string> {
  const names = new Set<string>();
  const walk = (node: DefaultTreeAdapterTypes.Node) => {
    if ('attrs' in node) {
      for (const { name, value } of node.attrs) {
        if (name === 'id' || name === 'class') value.split(/\s+/).forEach((v) => names.add(v));
      }
    }
    if ('childNodes' in node) node.childNodes.forEach(walk);
  };
  walk(parse(html));
  return names;
}

/** The attributes of every <img> on the page. */
function images(html: string): Record<string, string>[] {
  const found: Record<string, string>[] = [];
  const walk = (node: DefaultTreeAdapterTypes.Node) => {
    if ('tagName' in node && node.tagName === 'img') {
      found.push(Object.fromEntries(node.attrs.map((a) => [a.name, a.value])));
    }
    if ('childNodes' in node) node.childNodes.forEach(walk);
  };
  walk(parse(html));
  return found;
}

/** Every link on the page: its address and its text. */
function links(html: string): { href: string; text: string }[] {
  const textOf = (node: DefaultTreeAdapterTypes.Node): string => {
    if (node.nodeName === '#text' && 'value' in node) return node.value;
    return 'childNodes' in node ? node.childNodes.map(textOf).join('') : '';
  };
  const found: { href: string; text: string }[] = [];
  const walk = (node: DefaultTreeAdapterTypes.Node) => {
    if ('tagName' in node && node.tagName === 'a') {
      found.push({ href: node.attrs.find((a) => a.name === 'href')?.value ?? '', text: textOf(node) });
    }
    if ('childNodes' in node) node.childNodes.forEach(walk);
  };
  walk(parse(html));
  return found;
}

describe('Build Output Validation', () => {
  const distPath = join(process.cwd(), 'dist');

  // Note: These tests assume the build has been run before testing
  // In CI, the build step should run before tests

  describe('Basic Structure', () => {
    it('dist directory exists', async () => {
      await expect(access(distPath)).resolves.not.toThrow();
    });

    it('index.html exists in dist root', async () => {
      const indexPath = join(distPath, 'index.html');
      await expect(access(indexPath)).resolves.not.toThrow();
    });

    it('index.html contains expected content', async () => {
      const indexPath = join(distPath, 'index.html');
      const content = await readFile(indexPath, 'utf-8');

      // Should have HTML structure
      expect(content).toContain('<!DOCTYPE html>');
      expect(content).toContain('<html');
      expect(content).toContain('</html>');

      // Should have title
      expect(content).toContain('<title>');
    });
  });

  describe('Dynamic Routes - Lab', () => {
    it('generates the lab index and one page per published demo', async () => {
      const labPath = join(distPath, 'lab');
      const index = await readFile(join(labPath, 'index.html'), 'utf-8');
      const entries = await readdir(labPath, { withFileTypes: true });
      const demoDirs = entries.filter((e) => e.isDirectory()).map((e) => e.name);
      expect(demoDirs.length).toBeGreaterThan(0);
      for (const dir of demoDirs) {
        await expect(access(join(labPath, dir, 'index.html'))).resolves.not.toThrow();
        expect(index).toContain(`href="/lab/${dir}"`);
        // Every demo ships its preview assets under the same slug.
        // (The phone poster is optional; completeness.test.ts checks it where a demo has a phone layout.)
        const { video, poster } = labPreviewPaths(dir);
        for (const url of [video, poster]) {
          await expect(access(join(distPath, url))).resolves.not.toThrow();
        }
      }
    });

    it('renders a colocated description.md as prose beneath the stage', async () => {
      // sliding-tabs ships a description.md: plain paragraphs with inline code.
      // Headings and fenced blocks are optional, so only assert that markdown
      // was actually processed (paragraphs and `code` spans become elements).
      const content = await readFile(join(distPath, 'lab', 'sliding-tabs', 'index.html'), 'utf-8');
      const start = content.indexOf('class="lab-writeup prose-content"');
      expect(start, 'lab-writeup wrapper').toBeGreaterThan(-1);
      const writeup = content.slice(start, content.indexOf('</div>', start));
      expect(writeup).toMatch(/<p[^>]*>/);
      expect(writeup).toMatch(/<code[^>]*>/);
      expect(writeup).not.toContain('`');
    });

    it('links a demo to its related post only when that post was built', async () => {
      // `meta.post` becomes `/writing/<post>` on the demo page; posts are slugged by Astro's loader.
      for (const { slug, meta } of labEntries) {
        if (!meta.post) continue;
        await expect(access(join(distPath, 'writing', meta.post, 'index.html')), `${slug}: post "${meta.post}"`).resolves.not.toThrow();
      }
    });

    it('does not bundle DialKit into production JS', async () => {
      const astroDir = join(distPath, '_astro');
      const files = (await readdir(astroDir)).filter((f) => f.endsWith('.js'));
      for (const file of files) {
        const js = await readFile(join(astroDir, file), 'utf-8');
        expect(js, file).not.toMatch(/dialkit:|dialkit-panel/);
      }
    });
  });

  describe('Dynamic Routes - Posts', () => {
    it('writing directory exists', async () => {
      const postsPath = join(distPath, 'writing');
      await expect(access(postsPath)).resolves.not.toThrow();
    });

    it('generates HTML for each post', async () => {
      const postsPath = join(distPath, 'writing');
      const entries = await readdir(postsPath, { withFileTypes: true });
      const postDirs = entries.filter(e => e.isDirectory()).map(e => e.name);

      // Should have at least one post (Digital tangibleness)
      expect(postDirs.length).toBeGreaterThan(0);

      // Each post should have an index.html
      for (const postDir of postDirs) {
        const postIndexPath = join(postsPath, postDir, 'index.html');
        await expect(access(postIndexPath)).resolves.not.toThrow();
      }
    });

    it('post HTML contains proper structure', async () => {
      const postsPath = join(distPath, 'writing');
      const entries = await readdir(postsPath, { withFileTypes: true });
      const postDirs = entries.filter(e => e.isDirectory()).map(e => e.name);

      // Check the first post
      expect(postDirs.length).toBeGreaterThan(0);
      const firstPostPath = join(postsPath, postDirs[0], 'index.html');
      const content = await readFile(firstPostPath, 'utf-8');

      expect(content).toContain('<!DOCTYPE html>');
      expect(content).toContain('<html');
      expect(content).toContain('</html>');
      expect(content).toMatch(/<h1[^>]*>/);
      expect(content).toMatch(/<time|class="post-meta"/);
    });
  });

  describe('Dynamic Routes - Projects', () => {
    it('projects directory exists', async () => {
      const projectsPath = join(distPath, 'projects');
      await expect(access(projectsPath)).resolves.not.toThrow();
    });

    it('generates HTML for each project', async () => {
      const projectsPath = join(distPath, 'projects');
      const entries = await readdir(projectsPath, { withFileTypes: true });
      const projectDirs = entries.filter(e => e.isDirectory()).map(e => e.name);

      // Should have at least one project (RESOKILL)
      expect(projectDirs.length).toBeGreaterThan(0);

      // Each project should have an index.html
      for (const projectDir of projectDirs) {
        const projectIndexPath = join(projectsPath, projectDir, 'index.html');
        await expect(access(projectIndexPath)).resolves.not.toThrow();
      }
    });

    it('project HTML contains proper structure', async () => {
      const projectsPath = join(distPath, 'projects');
      const entries = await readdir(projectsPath, { withFileTypes: true });
      const projectDirs = entries.filter(e => e.isDirectory()).map(e => e.name);

      // Check the first project
      expect(projectDirs.length).toBeGreaterThan(0);
      const firstProjectPath = join(projectsPath, projectDirs[0], 'index.html');
      const content = await readFile(firstProjectPath, 'utf-8');

      expect(content).toContain('<!DOCTYPE html>');
      expect(content).toContain('<html');
      expect(content).toContain('</html>');
      expect(content).toMatch(/<h1[^>]*>/);
      expect(content).toMatch(/<time|class=".*meta"/);
    });

    it('projects index prioritizes above-the-fold cover images correctly', async () => {
      const projectsIndexPath = join(distPath, 'projects', 'index.html');
      const content = await readFile(projectsIndexPath, 'utf-8');

      const gridImages = Array.from(content.matchAll(/<img[^>]+class="grid-item-image[^"]*"[^>]*>/g)).map((match) => match[0]);
      const cards = Array.from(content.matchAll(/<a[^>]+class="([^"]*grid-item[^"]*)"[^>]*>/g)).map((match) => match[1]);

      // The first row (three cards on the desktop grid) loads eagerly, and only
      // the first card's picture is fetched at high priority.
      expect(gridImages.length).toBeGreaterThan(1);
      expect(gridImages[0]).toContain('loading="eager"');
      expect(gridImages[0]).toContain('fetchpriority="high"');
      for (const image of gridImages.slice(1, 3)) {
        expect(image).toContain('loading="eager"');
        expect(image).not.toContain('fetchpriority="high"');
      }
      for (const image of gridImages.slice(3)) {
        expect(image).toContain('loading="lazy"');
        expect(image).not.toContain('fetchpriority="high"');
      }

      // The first row is on screen at once; cards below it join the cascade.
      for (const card of cards.slice(0, 3)) {
        expect(card).not.toContain('cascade-item');
      }
      for (const card of cards.slice(3)) {
        expect(card).toContain('cascade-item');
      }
    });

    it('orders project cards by explicit order first, then unordered by date desc', async () => {
      const projectsIndexPath = join(distPath, 'projects', 'index.html');
      const content = await readFile(projectsIndexPath, 'utf-8');

      const slugs = Array.from(
        content.matchAll(/<a\s+href="\/projects\/([^/"]+)"[^>]*class="[^"]*grid-item[^"]*"/g)
      ).map((match) => match[1]);

      // Explicit `order` (Vuoro 1, Clear Skies 2, RESOKILL 3) drives the
      // sequence over date. Clear Skies (2025-10) precedes the newer RESOKILL
      // (2025-12) only because its `order` is lower — proving order overrides date.
      expect(slugs).toEqual(['vuoro', 'clear-skies', 'resokill']);
    });

    it('sizes every project card picture for the three-column grid', async () => {
      const projectsIndexPath = join(distPath, 'projects', 'index.html');
      const content = await readFile(projectsIndexPath, 'utf-8');

      const images = Array.from(
        content.matchAll(/<img[^>]+class="grid-item-image[^"]*"[^>]*>/g)
      ).map((match) => match[0]);

      // One column on phones, three columns from tablet up (282px at desktop).
      const sizes = 'sizes="(max-width: 600px) calc(100vw - 40px), (max-width: 960px) calc((100vw - 96px) / 3), 282px"';
      expect(images.length).toBeGreaterThan(0);
      for (const image of images) {
        expect(image).toContain(sizes);
      }
    });

    it('home page keeps the hero out of the cascade while preserving lower sections', async () => {
      const indexPath = join(distPath, 'index.html');
      const content = await readFile(indexPath, 'utf-8');

      expect(content).toMatch(/<section class="hero-section[^"]*"[^>]*>/);
      expect(content).not.toMatch(/class="[^"]*hero-section[^"]*cascade-item/);
      expect(content).toContain('<section class="section cascade-item');
    });

    it('uses preloaded local font assets to avoid about-page layout shifts from late web font swaps', async () => {
      const aboutPath = join(distPath, 'about', 'index.html');
      const content = await readFile(aboutPath, 'utf-8');

      expect(content).toMatch(/<link rel="preload" href="\/fonts\/inter-latin-wght\.woff2"/);
      expect(content).toMatch(/<link rel="preload" href="\/fonts\/allo-500-rond40-latin\.woff2"/);
      expect(content).not.toContain('fonts.googleapis.com');
      expect(content).not.toContain('fonts.gstatic.com');
    });
  });

  describe('Content Rendering', () => {
    it('home page lists posts and projects', async () => {
      const indexPath = join(distPath, 'index.html');
      const content = await readFile(indexPath, 'utf-8');

      // Should have sections for writing and projects
      expect(content.toLowerCase()).toMatch(/writing/);
      expect(content.toLowerCase()).toMatch(/projects?/);

      // Should have links to writing and project pages
      expect(content).toContain('/writing/');
      expect(content).toContain('/projects/');
    });

    it('post pages link back to home', async () => {
      const postsPath = join(distPath, 'writing');
      const entries = await readdir(postsPath, { withFileTypes: true });
      const postDirs = entries.filter(e => e.isDirectory()).map(e => e.name);

      expect(postDirs.length).toBeGreaterThan(0);
      const firstPostPath = join(postsPath, postDirs[0], 'index.html');
      const content = await readFile(firstPostPath, 'utf-8');

      // Should have a back link
      expect(content).toMatch(/href=["']\//);
    });

    it('project pages link back to home', async () => {
      const projectsPath = join(distPath, 'projects');
      const entries = await readdir(projectsPath, { withFileTypes: true });
      const projectDirs = entries.filter(e => e.isDirectory()).map(e => e.name);

      expect(projectDirs.length).toBeGreaterThan(0);
      const firstProjectPath = join(projectsPath, projectDirs[0], 'index.html');
      const content = await readFile(firstProjectPath, 'utf-8');

      // Should have a back link
      expect(content).toMatch(/href=["']\//);
    });
  });

  describe('Image Paths', () => {
    it('content images use Astro-optimized asset paths', async () => {
      const htmlFiles = [
        join(distPath, 'projects', 'resokill', 'index.html'),
        join(distPath, 'projects', 'clear-skies', 'index.html'),
        join(distPath, 'writing', 'a-practical-guide-to-writing-your-own-obsidian-skills', 'index.html'),
      ];

      for (const htmlFile of htmlFiles) {
        const content = await readFile(htmlFile, 'utf-8');
        const imageSources = Array.from(content.matchAll(/<img[^>]+src=["']([^"']+)["']/g))
          .map((match) => match[1])
          .filter((src) => src.startsWith('/'));

        expect(imageSources.length).toBeGreaterThan(0);
        expect(imageSources.every((src) => src.startsWith('/_astro/'))).toBe(true);
      }
    });

    it('writing hero images use Astro-optimized asset paths', async () => {
      const postPath = join(distPath, 'writing', 'a-practical-guide-to-writing-your-own-obsidian-skills', 'index.html');
      const content = await readFile(postPath, 'utf-8');
      const heroImageTag = content.match(/<img[^>]+class="hero-image"[^>]*>|<img[^>]*class="hero-image"[^>]+>/)?.[0];

      expect(heroImageTag).toBeDefined();
      expect(heroImageTag).toContain('class="hero-image"');
      expect(heroImageTag).toMatch(/src="\/_astro\//);
      expect(heroImageTag).not.toContain('/images/');
    });

    it('writing markdown body images use Astro-optimized asset paths', async () => {
      const postPath = join(distPath, 'writing', 'a-practical-guide-to-writing-your-own-obsidian-skills', 'index.html');
      const content = await readFile(postPath, 'utf-8');
      const bodyImageTag = content.match(/<img[^>]+alt="An example where Claude Code automatically invokes a skill based on my messages\."[^>]*>|<img[^>]*alt="An example where Claude Code automatically invokes a skill based on my messages\."[^>]+>/)?.[0];

      expect(bodyImageTag).toBeDefined();
      expect(bodyImageTag).toMatch(/src="\/_astro\//);
      expect(bodyImageTag).not.toContain('/images/');
    });
  });

  describe('Image sizes', () => {
    /** Every project and post page, as [path, html]. */
    async function articlePages(): Promise<[string, string][]> {
      const pages: [string, string][] = [];
      for (const section of ['projects', 'writing']) {
        const entries = await readdir(join(distPath, section), { withFileTypes: true });
        for (const entry of entries.filter((e) => e.isDirectory())) {
          const file = join(section, entry.name, 'index.html');
          pages.push([file, await readFile(join(distPath, file), 'utf-8')]);
        }
      }
      return pages;
    }

    it('offers every article picture in several widths', async () => {
      // The cover and the pictures in the text; the lightbox's own <img> has no src yet.
      const pictures = (await articlePages()).flatMap(([file, html]) =>
        images(html).filter((img) => img.src).map((img) => ({ file, ...img }) as Record<string, string>),
      );
      expect(pictures.length).toBeGreaterThan(0);
      for (const picture of pictures) {
        const label = `${picture.file}: ${picture.src}`;
        expect(picture.srcset?.split(', ').length, label).toBeGreaterThan(1);
        expect(picture.sizes, label).toBeTruthy();
      }
    });

    it('uses no CSS variable in a sizes attribute', async () => {
      // Browsers drop a size they can't parse, and var() is one: phones then
      // fall through to the desktop size.
      const files = (await readdir(distPath, { recursive: true })).filter((f) => f.endsWith('.html'));
      const sizes = (await Promise.all(files.map(async (f) => images(await readFile(join(distPath, f), 'utf-8')))))
        .flat()
        .flatMap((img) => img.sizes ?? []);
      expect(sizes.length).toBeGreaterThan(0);
      for (const value of sizes) expect(value).not.toContain('var(');
    });
  });

  describe('Static Assets', () => {
    it('no page or stylesheet loads a font from Google', async () => {
      // Small stylesheets are inlined into the pages, so check both.
      const files = (await readdir(distPath, { recursive: true })).filter((f) => /\.(html|css)$/.test(f));
      expect(files.length).toBeGreaterThan(0);
      for (const file of files) {
        expect(await readFile(join(distPath, file), 'utf-8'), file).not.toContain('fonts.googleapis.com');
      }
    });

    it('favicon exists', async () => {
      const faviconPath = join(distPath, 'favicon.svg');
      await expect(access(faviconPath)).resolves.not.toThrow();
    });

    it('the favicon recolours itself for a dark browser', async () => {
      const favicon = await readFile(join(distPath, 'favicon.svg'), 'utf-8');
      expect(favicon).toContain('@media (prefers-color-scheme: dark)');
    });

    it('the fallback and touch icons exist', async () => {
      for (const file of ['favicon.ico', 'apple-touch-icon.png']) {
        await expect(access(join(distPath, file))).resolves.not.toThrow();
      }
    });
  });

  describe('Agent-friendly outputs', () => {
    it('serves a valid XML sitemap index at the conventional /sitemap.xml path', async () => {
      const sitemapPath = join(distPath, 'sitemap.xml');
      const content = await readFile(sitemapPath, 'utf-8');

      // Must be real XML, not the HTML app shell (the previous soft-404)
      expect(content).toContain('<?xml');
      expect(content).not.toContain('<!DOCTYPE html>');
      expect(content).toContain('<sitemapindex');
      expect(content).toContain('https://ronihelppi.com/sitemap-0.xml');
    });

    it('generates a plain-markdown twin for every post', async () => {
      const postsPath = join(distPath, 'writing');
      const entries = await readdir(postsPath, { withFileTypes: true });
      const postDirs = entries.filter((e) => e.isDirectory()).map((e) => e.name);

      expect(postDirs.length).toBeGreaterThan(0);

      for (const postDir of postDirs) {
        const mdPath = join(postsPath, `${postDir}.md`);
        await expect(access(mdPath)).resolves.not.toThrow();

        const content = await readFile(mdPath, 'utf-8');
        // Markdown source, not HTML: starts with the title as an H1
        expect(content.startsWith('# ')).toBe(true);
        expect(content).not.toContain('<!DOCTYPE html>');
      }
    });

    it('generates a plain-markdown twin for every project', async () => {
      const projectsPath = join(distPath, 'projects');
      const entries = await readdir(projectsPath, { withFileTypes: true });
      const projectDirs = entries.filter((e) => e.isDirectory()).map((e) => e.name);

      expect(projectDirs.length).toBeGreaterThan(0);

      for (const projectDir of projectDirs) {
        const mdPath = join(projectsPath, `${projectDir}.md`);
        await expect(access(mdPath)).resolves.not.toThrow();

        const content = await readFile(mdPath, 'utf-8');
        expect(content.startsWith('# ')).toBe(true);
        expect(content).not.toContain('<!DOCTYPE html>');
      }
    });

    it('links each post page to its markdown twin via rel=alternate', async () => {
      const postPath = join(
        distPath,
        'writing',
        'a-practical-guide-to-writing-your-own-obsidian-skills',
        'index.html'
      );
      const content = await readFile(postPath, 'utf-8');

      expect(content).toContain('type="text/markdown"');
      expect(content).toContain('/writing/a-practical-guide-to-writing-your-own-obsidian-skills.md');
    });

    it('generates the llms.txt index with bio, sections, and apex-host links', async () => {
      const llmsPath = join(distPath, 'llms.txt');
      const content = await readFile(llmsPath, 'utf-8');

      expect(content).toContain('# Roni Helppi');
      expect(content).toContain('## About');
      expect(content).toContain('## Sections');
      expect(content).toContain('## Content Feeds');
      // Bio + contact sourced from src/data/profile.ts
      expect(content).toContain('Senior Product Designer at Reaktor');
      expect(content).toContain('hello@ronihelppi.com');
      // Internal links use the apex host, never www
      expect(content).toContain('https://ronihelppi.com/writing');
      expect(content).toContain('https://ronihelppi.com/llms-full.txt');
      expect(content).not.toContain('www.ronihelppi.com');
    });

    it('includes the About section and apex host in llms-full.txt', async () => {
      const llmsFullPath = join(distPath, 'llms-full.txt');
      const content = await readFile(llmsFullPath, 'utf-8');

      expect(content).toContain('## About');
      expect(content).toContain('### Experience');
      expect(content).toContain('Reaktor');
      // Host must be the apex, never www (matches canonical)
      expect(content).toContain('https://ronihelppi.com/llms.txt');
      expect(content).not.toContain('www.ronihelppi.com');
    });

    it('strips presentation-only markup from llms-full.txt', async () => {
      const llmsFullPath = join(distPath, 'llms-full.txt');
      const content = await readFile(llmsFullPath, 'utf-8');

      // Decorative pull-quote asides duplicate a body sentence and are
      // aria-hidden in HTML — they must not reach the plain-text output.
      expect(content).not.toContain('<aside');
      expect(content).not.toContain('pull-quote');
      // The [toc] marker is a rendering directive, not content.
      expect(content).not.toContain('[toc]');
    });

    it('exposes an enriched Person schema on the home page', async () => {
      const indexPath = join(distPath, 'index.html');
      const content = await readFile(indexPath, 'utf-8');

      expect(content).toContain('"knowsAbout"');
      expect(content).toContain('"alumniOf"');
    });

    it('surfaces the strengthened Obsidian skills post description and keywords for search/LLM discovery', async () => {
      const postPath = join(distPath, 'writing', 'a-practical-guide-to-writing-your-own-obsidian-skills', 'index.html');
      const postContent = await readFile(postPath, 'utf-8');

      const expectedDescription =
        "Stop copying skills. Build your own Obsidian agent skills for Claude Code, Codex, or Gemini CLI, tailored to your vault and workflow, not someone else's.";

      // Meta description carries the descriptive, keyword-bearing frontmatter
      // description (not the old bare tagline).
      const metaMatch = postContent.match(/<meta name="description" content="([^"]*)"/);
      expect(metaMatch?.[1]).toBe(expectedDescription);

      // Parse every ld+json block on the page and pick out the BlogPosting
      // entry, so the assertion checks the actual structured-data fields
      // rather than matching a raw substring against serialized JSON.
      const ldJsonBlocks = Array.from(
        postContent.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
      ).map((match) => JSON.parse(match[1]));
      const blogPosting = ldJsonBlocks.find((schema) => schema['@type'] === 'BlogPosting');

      expect(blogPosting).toBeDefined();
      expect(blogPosting.description).toBe(expectedDescription);
      expect(blogPosting.keywords).toEqual(['Obsidian', 'agent skills', 'Claude Code', 'AI agents']);

      const llmsFullPath = join(distPath, 'llms-full.txt');
      const llmsFullContent = await readFile(llmsFullPath, 'utf-8');
      expect(llmsFullContent).toContain(`Summary: ${expectedDescription}`);
    });
  });

  describe('Search and agent metadata', () => {
    const read = (path: string) => readFile(join(distPath, path), 'utf-8');
    const pagesIn = async (section: string) =>
      (await readdir(join(distPath, section), { withFileTypes: true })).filter((e) => e.isDirectory()).map((e) => e.name);
    const guide = 'writing/a-practical-guide-to-writing-your-own-obsidian-skills';

    it('dates every post, project and demo in the sitemap, and each section by its newest page', async () => {
      const sitemap = await read('sitemap-0.xml');
      const lastmod = new Map(
        [...sitemap.matchAll(/<url><loc>https:\/\/ronihelppi\.com\/(.*?)<\/loc>(?:<lastmod>(.*?)<\/lastmod>)?/g)].map((m) => [m[1], m[2]]),
      );
      for (const section of ['writing', 'projects', 'lab']) {
        const dates: string[] = [];
        for (const slug of await pagesIn(section)) {
          const html = await read(`${section}/${slug}/index.html`);
          const expected =
            metaContent(html, 'property', 'article:modified_time') ?? metaContent(html, 'property', 'article:published_time');
          expect(expected, slug).toBeTruthy();
          expect(lastmod.get(`${section}/${slug}/`), slug).toBe(expected);
          dates.push(expected!);
        }
        expect(lastmod.get(`${section}/`), section).toBe(dates.sort().at(-1));
      }
      // No date is known for these, so none is claimed
      expect(lastmod.has('about/')).toBe(true);
      expect(lastmod.get('about/')).toBeUndefined();
    });

    it('gives an edited post its modified time', async () => {
      const html = await read(`${guide}/index.html`);
      const post = jsonLd(html).find((s) => s['@type'] === 'BlogPosting')!;
      expect(post.dateModified).not.toBe(post.datePublished);
      expect(metaContent(html, 'property', 'article:modified_time')).toBe(post.dateModified);
    });

    it('lists every post, project and demo by name in llms.txt and llms-full.txt', async () => {
      const [index, full] = [await read('llms.txt'), await read('llms-full.txt')];
      for (const section of ['writing', 'projects', 'lab']) {
        for (const slug of await pagesIn(section)) {
          const title = metaContent(await read(`${section}/${slug}/index.html`), 'property', 'og:title');
          // Posts and projects link to their markdown twin, demos to their page
          const path = section === 'lab' ? `${section}/${slug}/` : `${section}/${slug}.md`;
          expect(index).toContain(`- [${title}](https://ronihelppi.com/${path}): `);
          expect(full).toContain(`### ${title}\n`);
          expect(full).toContain(`URL: https://ronihelppi.com/${section}/${slug}/`);
        }
      }
    });

    it('keeps code samples and links in llms-full.txt', async () => {
      const [full, source] = [await read('llms-full.txt'), await read(`${guide}.md`)];
      const samples = source.match(/^```[\s\S]*?^```/gm) ?? [];
      expect(samples.length).toBeGreaterThan(0);
      for (const sample of samples) expect(full).toContain(sample);
      expect(full).toMatch(/\[[^\]]+\]\(https:\/\//);
    });

    it('names the current page in its breadcrumb by its title', async () => {
      const last = async (path: string) =>
        jsonLd(await read(path)).find((s) => s['@type'] === 'BreadcrumbList')!.itemListElement.at(-1).name;
      expect(await last('projects/resokill/index.html')).toBe('RESOKILL');
      expect(await last(`${guide}/index.html`)).toBe('A practical guide to writing your own Obsidian skills');
    });

    it('describes one person, by one id, with a portrait that was built', async () => {
      const id = 'https://ronihelppi.com/#person';
      const home = jsonLd(await read('index.html')).filter((s) => s['@type'] === 'Person');
      expect(home).toHaveLength(1);
      expect(home[0]['@id']).toBe(id);
      expect(home[0].image).not.toContain('/og/');
      await access(join(distPath, new URL(home[0].image).pathname));

      const about = jsonLd(await read('about/index.html'));
      expect(about.filter((s) => s['@type'] !== 'BreadcrumbList')).toHaveLength(1);
      expect(about.find((s) => s['@type'] === 'ProfilePage')!.mainEntity['@id']).toBe(id);

      const post = jsonLd(await read(`${guide}/index.html`)).find((s) => s['@type'] === 'BlogPosting')!;
      expect(post.author['@id']).toBe(id);
    });

    it('writes project keywords without the tag mark', async () => {
      for (const slug of await pagesIn('projects')) {
        const work = jsonLd(await read(`projects/${slug}/index.html`)).find((s) => s['@type'] === 'CreativeWork')!;
        expect(work.keywords.length, slug).toBeGreaterThan(0);
        for (const keyword of work.keywords) expect(keyword).not.toContain('#');
      }
    });

    it('keeps the error page out of search results', async () => {
      const html = await read('404.html');
      expect(metaContent(html, 'name', 'robots')).toBe('noindex');
      expect(jsonLd(html)).toEqual([]);
    });

    it('shares pages without their own thumbnail under the generated site card', async () => {
      for (const page of ['about', 'contact', 'writing', 'projects', 'lab']) {
        expect(metaContent(await read(`${page}/index.html`), 'property', 'og:image'), page).toBe('https://ronihelppi.com/og/default.png');
      }
      const html = await read('index.html');
      expect(metaContent(html, 'property', 'og:image')).toBe('https://ronihelppi.com/og/default.png');
      const meta = await sharp(join(distPath, 'og/default.png')).metadata();
      expect(metaContent(html, 'property', 'og:image:width')).toBe(String(meta.width));
      expect(metaContent(html, 'property', 'og:image:height')).toBe(String(meta.height));
      expect(metaContent(html, 'name', 'twitter:card')).toBe('summary_large_image');
    });
  });

  describe('Link previews', () => {
    it.each([
      ['index.html', 'Roni Helppi', 'Roni Helppi'],
      ['about/index.html', 'About', 'About | Roni Helppi'],
      ['contact/index.html', 'Contact', 'Contact | Roni Helppi'],
      ['writing/index.html', 'Writing', 'Writing | Roni Helppi'],
      ['projects/index.html', 'Projects', 'Projects | Roni Helppi'],
      ['lab/index.html', 'Lab', 'Lab | Roni Helppi'],
      ['404.html', 'Page Not Found', 'Page Not Found | Roni Helppi'],
      ['projects/vuoro/index.html', 'Vuoro', 'Vuoro | Roni Helppi'],
      ['lab/sliding-tabs/index.html', 'Sliding tabs', 'Sliding tabs | Roni Helppi'],
      [
        'writing/a-practical-guide-to-writing-your-own-obsidian-skills/index.html',
        'A practical guide to writing your own Obsidian skills',
        'A practical guide to writing your own Obsidian skills | Roni Helppi',
      ],
    ])('%s is shared as the page name alone and titled with the site name after it', async (file, shared, tab) => {
      const html = await readFile(join(distPath, file), 'utf-8');
      expect(metaContent(html, 'property', 'og:title')).toBe(shared);
      expect(metaContent(html, 'name', 'twitter:title')).toBe(shared);
      expect(metaContent(html, 'property', 'og:site_name')).toBe('Roni Helppi');
      expect(titleText(html)).toBe(tab);
    });

    it.each(['writing', 'projects', 'lab'])('every %s page points og:image at its own generated card', async (section) => {
      const sectionPath = join(distPath, section);
      const entries = await readdir(sectionPath, { withFileTypes: true });
      const slugs = entries.filter((e) => e.isDirectory()).map((e) => e.name);
      expect(slugs.length).toBeGreaterThan(0);
      for (const slug of slugs) {
        const html = await readFile(join(sectionPath, slug, 'index.html'), 'utf-8');
        const expected = `https://ronihelppi.com/og/${section}/${slug}.png`;
        expect(metaContent(html, 'property', 'og:image')).toBe(expected);
        expect(metaContent(html, 'name', 'twitter:image')).toBe(expected);
        expect(metaContent(html, 'name', 'twitter:card')).toBe('summary_large_image');
        expect(metaContent(html, 'property', 'og:image:width')).toBe(String(OG_SIZE.width));
        expect(metaContent(html, 'property', 'og:image:height')).toBe(String(OG_SIZE.height));
        const meta = await sharp(join(distPath, 'og', section, `${slug}.png`)).metadata();
        expect(meta.format).toBe('png');
        expect({ width: meta.width, height: meta.height }).toEqual(OG_SIZE);
      }
    });
  });

  describe('robots.txt', () => {
    it('preserves every pre-existing named crawler and explicitly allows OAI-SearchBot', async () => {
      const robotsPath = join(distPath, 'robots.txt');
      const content = await readFile(robotsPath, 'utf-8');

      // Every crawler that was already explicitly allowed must survive
      // untouched, plus the newly added OAI-SearchBot.
      const allowedUserAgents = [
        '*',
        'GPTBot',
        'ChatGPT-User',
        'OAI-SearchBot',
        'Google-Extended',
        'anthropic-ai',
        'ClaudeBot',
        'Claude-User',
        'Claude-SearchBot',
        'CCBot',
        'PerplexityBot',
        'Bytespider',
        'cohere-ai',
      ];

      for (const userAgent of allowedUserAgents) {
        expect(content).toContain(`User-agent: ${userAgent}\nAllow: /`);
      }

      expect(content).toContain('Sitemap: https://ronihelppi.com/sitemap-index.xml');
    });
  });

  describe('Hidden pages', () => {
    const hiddenPages = async () =>
      (await readdir(join(distPath, 'hidden'), { recursive: true }))
        .filter((path) => path.endsWith('index.html'))
        .map((path) => join('hidden', path))
        .sort();
    const read = (path: string) => readFile(join(distPath, path), 'utf-8');

    it('builds the list and the 3D SVG prototype', async () => {
      expect(await hiddenPages()).toEqual(
        expect.arrayContaining(['hidden/index.html', 'hidden/prototypes/3d-svg-prototype/index.html'])
      );
      expect(titleText(await read('hidden/index.html'))).toBe('Hidden pages | Roni Helppi');
      expect(titleText(await read('hidden/prototypes/3d-svg-prototype/index.html'))).toBe('3D SVG | Roni Helppi');
    });

    it('keeps every hidden page out of search results and the sitemap', async () => {
      for (const path of await hiddenPages()) {
        expect(metaContent(await read(path), 'name', 'robots'), path).toBe('noindex');
      }
      // A page that is listed has no such tag
      expect(metaContent(await read('about/index.html'), 'name', 'robots')).toBe('max-image-preview:large');

      const sitemap = await read('sitemap-0.xml');
      expect(sitemap).toContain('https://ronihelppi.com/about/');
      expect(sitemap).not.toMatch(/\/hidden\b/);
    });

    it('lists every other hidden page at /hidden, under its own title', async () => {
      const others = (await hiddenPages()).filter((path) => path !== 'hidden/index.html');
      const expected = await Promise.all(
        others.map(async (path) => ({
          href: `/${path.replace('/index.html', '')}`,
          title: metaContent(await read(path), 'property', 'og:title'),
        }))
      );
      const listed = links(await read('hidden/index.html'));
      expect(listed.map(({ href }) => href).sort()).toEqual(expected.map(({ href }) => href));
      for (const { href, title } of expected) {
        expect(listed.find((link) => link.href === href)?.text).toContain(title);
      }
    });

    it('leaves the site header, footer, menu and contact dialog off every hidden page', async () => {
      const siteParts = ['header', 'mobile-menu', 'site-footer', 'contact-dialog', 'skip-link'];
      const found = async (path: string) => {
        const names = idsAndClasses(await read(path));
        return siteParts.filter((part) => names.has(part));
      };
      for (const path of await hiddenPages()) expect(await found(path), path).toEqual([]);
      // The names still match something on a listed page
      expect(await found('about/index.html')).toEqual(siteParts);
    });

    it('no other page links to a hidden page', async () => {
      const linked: string[] = [];
      const walk = async (dir: string) => {
        for (const entry of await readdir(dir, { withFileTypes: true })) {
          const fullPath = join(dir, entry.name);
          if (entry.isDirectory()) {
            if (fullPath !== join(distPath, 'hidden')) await walk(fullPath);
          } else if (/\.(html|xml|txt|md)$/.test(entry.name) && /\/hidden\b/.test(await readFile(fullPath, 'utf-8'))) {
            linked.push(fullPath);
          }
        }
      };
      await walk(distPath);
      expect(linked).toEqual([]);
    });
  });

  describe('HTML Validation', () => {
    it('all HTML files have proper DOCTYPE', async () => {
      const checkHTMLFiles = async (dir: string) => {
        const entries = await readdir(dir, { withFileTypes: true });

        for (const entry of entries) {
          const fullPath = join(dir, entry.name);

          if (entry.isDirectory()) {
            await checkHTMLFiles(fullPath);
          } else if (entry.name.endsWith('.html')) {
            const content = await readFile(fullPath, 'utf-8');
            expect(content).toContain('<!DOCTYPE html>');
          }
        }
      };

      await checkHTMLFiles(distPath);
    });

    it('all HTML files have closing tags', async () => {
      const checkHTMLFiles = async (dir: string) => {
        const entries = await readdir(dir, { withFileTypes: true });

        for (const entry of entries) {
          const fullPath = join(dir, entry.name);

          if (entry.isDirectory()) {
            await checkHTMLFiles(fullPath);
          } else if (entry.name.endsWith('.html')) {
            const content = await readFile(fullPath, 'utf-8');
            expect(content).toContain('</html>');
            expect(content).toContain('</head>');
            expect(content).toContain('</body>');
          }
        }
      };

      await checkHTMLFiles(distPath);
    });
  });
});

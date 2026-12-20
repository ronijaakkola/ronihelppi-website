import { test, expect } from '@playwright/test';

test.describe('Post Pages', () => {
  test('should load a post page successfully', async ({ page }) => {
    // Navigate to home first
    await page.goto('/');

    // Click on a post link
    const firstPostLink = page.locator('a[href^="/writing/"]').first();
    await firstPostLink.click();

    // Should be on a post page
    await expect(page).toHaveURL(/\/writing\/.+/);
  });

  test('should display post title', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href^="/writing/"]').first().click();

    // Should have an h1 title
    const title = page.locator('h1.page-title');
    await expect(title).toBeVisible();
    await expect(title).not.toBeEmpty();
  });

  test('should display post date', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href^="/writing/"]').first().click();

    // Should have a time element
    const time = page.locator('.post-meta time');
    await expect(time).toBeVisible();
    await expect(time).toHaveAttribute('datetime');
  });

  test('should display post content', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href^="/writing/"]').first().click();

    // Should have content in the body
    const body = page.locator('body');
    const textContent = await body.textContent();
    expect(textContent).toBeTruthy();
    expect(textContent!.length).toBeGreaterThan(100);
  });

  test('should have back navigation link', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href^="/writing/"]').first().click();

    // Should have the logo link back to home
    const backLink = page.locator('.logo');
    await expect(backLink).toBeVisible();
  });

  test('should navigate back to home when clicking back link', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href^="/writing/"]').first().click();

    // Click logo to go back home
    const backLink = page.locator('.logo');
    await backLink.click();

    // Should be back on home page
    await expect(page).toHaveURL('/');
  });

  test('should render markdown content as HTML', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href^="/writing/"]').first().click();

    // Check for HTML elements that indicate markdown was rendered
    // (paragraphs, headings, etc.)
    const paragraphs = page.locator('p');
    const count = await paragraphs.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should have proper meta tags', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href^="/writing/"]').first().click();

    // Check for basic meta tags
    await expect(page.locator('meta[charset]')).toBeAttached();
    await expect(page.locator('meta[name="viewport"]')).toBeAttached();
  });

  test('should format date correctly', async ({ page }) => {
    await page.goto('/');
    await page.locator('a[href^="/writing/"]').first().click();

    // Check that datetime attribute is a valid ISO date
    const time = page.locator('.post-meta time');
    const datetime = await time.getAttribute('datetime');
    expect(datetime).toBeTruthy();

    // Should be a valid date format
    const dateObj = new Date(datetime!);
    expect(dateObj.toString()).not.toBe('Invalid Date');
  });

  test('should be accessible via direct URL', async ({ page }) => {
    // Directly navigate to a known post URL
    await page.goto('/writing/a-practical-guide-to-writing-your-own-obsidian-skills/');

    // Should load successfully
    await expect(page.locator('h1.page-title')).toBeVisible();
    await expect(page.locator('.post-meta time')).toBeVisible();
  });

  test('should display post ingress when description exists', async ({ page }) => {
    await page.goto('/writing/a-practical-guide-to-writing-your-own-obsidian-skills/');

    const ingress = page.locator('.post-ingress');
    await expect(ingress).toBeVisible();
    await expect(ingress).not.toBeEmpty();
  });
});

test.describe('Copy post button', () => {
  // Page scripts must bind exactly once per page. A double-bound click handler
  // shows up as two clipboard writes for one click.
  type Counters = { __clipboardWrites: number; __pageLoads: number };

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as Counters;
      w.__clipboardWrites = 0;
      w.__pageLoads = 0;
      navigator.clipboard.writeText = () => {
        w.__clipboardWrites++;
        return Promise.resolve();
      };
      // Astro fires astro:page-load on the initial load and after every
      // navigation; waiting for it means every listener has had its chance.
      document.addEventListener('astro:page-load', () => w.__pageLoads++);
    });
  });

  const pageLoads = (page: import('@playwright/test').Page) =>
    page.evaluate(() => (window as unknown as Counters).__pageLoads);

  async function copyPostWrites(page: import('@playwright/test').Page) {
    const before = await page.evaluate(() => (window as unknown as Counters).__clipboardWrites);
    await page.locator('.copy-markdown-btn').click();
    const after = await page.evaluate(() => (window as unknown as Counters).__clipboardWrites);
    return after - before;
  }

  test('writes to the clipboard once per click on a hard load', async ({ page }) => {
    await page.goto('/writing/every-monday-my-agent-ships-me-a-magazine/');
    await expect.poll(() => pageLoads(page)).toBe(1);

    expect(await copyPostWrites(page)).toBe(1);
  });

  test('writes to the clipboard once per click after client-side navigation', async ({ page }) => {
    // Home → post: the post script first executes during the navigation.
    await page.goto('/');
    await expect.poll(() => pageLoads(page)).toBe(1);
    await page.locator('a[href="/writing/every-monday-my-agent-ships-me-a-magazine"]').first().click();
    await expect.poll(() => pageLoads(page)).toBe(2);
    await expect(page).toHaveURL(/every-monday/);

    expect(await copyPostWrites(page)).toBe(1);

    // Post → post: the already-loaded script runs again for the new page.
    await page
      .locator('.related-posts a[href="/writing/a-practical-guide-to-writing-your-own-obsidian-skills"]')
      .click();
    await expect.poll(() => pageLoads(page)).toBe(3);
    await expect(page).toHaveURL(/a-practical-guide/);

    expect(await copyPostWrites(page)).toBe(1);
  });
});

test.describe('Copy post text', () => {
  test('copies the markdown source, not HTML entities', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const url = '/writing/every-monday-my-agent-ships-me-a-magazine';
    await page.goto(url);
    await page.locator('.copy-markdown-btn').click();
    await expect(page.locator('.copy-markdown-btn')).toContainText('Copied');

    // The .md twin of the page is the same title and body
    const source = await (await page.request.get(`${url}.md`)).text();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied.trim()).toBe(source.trim());
  });
});

test.describe('Copy button motion', () => {
  const POST = '/writing/a-practical-guide-to-writing-your-own-obsidian-skills/';

  type Frame = {
    copyOpacity: number;
    checkOpacity: number;
    checkScale: number;
    checkBlur: number;
    labelText: string;
    labelY: number;
    labelBlur: number;
  };

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () => Promise.resolve();
    });
  });

  // Click the button and read both icons and the label on every frame until
  // the swap has settled. `icons` names the two icon boxes: elements for
  // "Copy post", pseudo-elements for a code block's button.
  async function clickAndSample(
    page: import('@playwright/test').Page,
    selector: string,
    icons: { copy: string; check: string; pseudo: boolean },
  ): Promise<Frame[]> {
    return page.evaluate(
      ({ selector, icons }) =>
        new Promise<Frame[]>((resolve) => {
          const btn = document.querySelector<HTMLButtonElement>(selector)!;
          const label = btn.querySelector<HTMLElement>('.copy-label')!;
          const styleOf = (name: string) =>
            icons.pseudo ? getComputedStyle(btn, name) : getComputedStyle(btn.querySelector(name)!);
          const matrix = (transform: string) =>
            transform === 'none' ? [1, 0, 0, 1, 0, 0] : transform.slice(7, -1).split(',').map(Number);
          const blur = (filter: string) => Number(/blur\(([\d.]+)px\)/.exec(filter)?.[1] ?? 0);

          const frames: Frame[] = [];
          const start = performance.now();
          const read = () => {
            const check = styleOf(icons.check);
            const labelStyle = getComputedStyle(label);
            frames.push({
              copyOpacity: Number(styleOf(icons.copy).opacity),
              checkOpacity: Number(check.opacity),
              checkScale: matrix(check.transform)[0],
              checkBlur: blur(check.filter),
              labelText: label.textContent ?? '',
              labelY: matrix(labelStyle.transform)[5],
              labelBlur: blur(labelStyle.filter),
            });
            if (performance.now() - start < 700) requestAnimationFrame(read);
            else resolve(frames);
          };
          btn.click();
          requestAnimationFrame(read);
        }),
      { selector, icons },
    );
  }

  const buttons = [
    {
      name: '"Copy post"',
      selector: '.copy-markdown-btn',
      icons: { copy: '.copy-icon', check: '.copied-icon', pseudo: false },
    },
    {
      name: 'a code block\'s "Copy"',
      selector: '.code-copy-btn',
      icons: { copy: '::before', check: '::after', pseudo: true },
    },
  ];

  for (const { name, selector, icons } of buttons) {
    test(`${name} morphs its icon and drops the new label in from above`, async ({ page }) => {
      await page.goto(POST);
      const frames = await clickAndSample(page, selector, icons);
      const last = frames[frames.length - 1];

      // The icons cross over: for a while both show, the check small and blurred
      expect(frames.some((f) => f.copyOpacity > 0 && f.copyOpacity < 1 && f.checkOpacity > 0 && f.checkOpacity < 1)).toBe(true);
      expect(frames.some((f) => f.checkScale < 1 && f.checkBlur > 0)).toBe(true);
      expect(last).toMatchObject({ copyOpacity: 0, checkOpacity: 1, checkScale: 1, checkBlur: 0 });

      // "Copied" arrives from above and comes to rest
      expect(frames.some((f) => f.labelText === 'Copied' && f.labelY < 0 && f.labelBlur > 0)).toBe(true);
      expect(last).toMatchObject({ labelText: 'Copied', labelY: 0, labelBlur: 0 });
    });

    test(`${name} only fades under reduced motion`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(POST);
      const frames = await clickAndSample(page, selector, icons);
      const last = frames[frames.length - 1];

      expect(frames.every((f) => f.checkScale === 1 && f.checkBlur === 0 && f.labelY === 0 && f.labelBlur === 0)).toBe(true);
      expect(last).toMatchObject({ copyOpacity: 0, checkOpacity: 1, labelText: 'Copied' });
    });
  }

  test('a second click restarts the two seconds of "Copied"', async ({ page }) => {
    await page.goto(POST);
    const btn = page.locator('.copy-markdown-btn');
    await btn.click();
    await page.waitForTimeout(1500);
    await btn.click();
    // Past the first click's two seconds, inside the second's
    await page.waitForTimeout(1000);
    await expect(btn).toHaveClass(/is-copied/);
    await expect(btn).toContainText('Copied');
    await expect(btn).not.toHaveClass(/is-copied/, { timeout: 2000 });
    await expect(btn).toContainText('Copy post');
  });
});

test.describe('Inline video embeds', () => {
  const POST = '/writing/every-monday-my-agent-ships-me-a-magazine/';
  // In document order.
  const VIDEOS = [
    { src: '/images/hermes-issue.mp4', poster: '/images/hermes-issue-poster.webp' },
    { src: '/images/hermes-chat.mp4', poster: '/images/hermes-chat-poster.webp' },
  ];

  const videoBySrc = (page: import('@playwright/test').Page, src: string) =>
    page.locator(`.prose-content video:has(source[src="${src}"])`);

  test('renders each clip as a looping muted video with native playback controls', async ({ page }) => {
    await page.goto(POST);

    for (const { src } of VIDEOS) {
      const video = videoBySrc(page, src);
      await expect(video).toBeVisible();
      await expect(video).toHaveJSProperty('controls', true);
      await expect(video).toHaveJSProperty('loop', true);
      await expect(video).toHaveJSProperty('muted', true);
    }
  });

  test('serves each video from the public /images path and it loads', async ({ page }) => {
    await page.goto(POST);

    for (const { src } of VIDEOS) {
      await expect(page.locator(`.prose-content video source[src="${src}"]`)).toBeAttached();

      // The referenced file must actually exist and be served as a video.
      const response = await page.request.get(src);
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('video');
    }
  });

  test('each has a poster still that exists, so it never paints blank when paused', async ({ page }) => {
    await page.goto(POST);

    for (const { src, poster } of VIDEOS) {
      await expect(videoBySrc(page, src)).toHaveAttribute('poster', poster);

      // The poster must actually be served (otherwise the box is blank when paused).
      const response = await page.request.get(poster);
      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('image');
    }
  });

  test('image caption renders its markdown link as a real anchor', async ({ page }) => {
    await page.goto(POST);

    const caption = page.locator('figure.prose-figure figcaption', {
      hasText: 'Karri Saarinen',
    });
    const link = caption.locator(
      'a[href="https://x.com/karrisaarinen/status/2043378194938777813"]',
    );
    await expect(link).toBeVisible();
    // No raw markdown syntax may leak into the rendered caption or body.
    await expect(caption).not.toContainText('](');
    await expect(page.locator('.prose-content')).not.toContainText('![[');
  });

  test('captioned videos are wrapped in figures with figcaptions', async ({ page }) => {
    await page.goto(POST);

    const figures = page.locator('.prose-content figure.prose-figure', {
      has: page.locator('video'),
    });
    await expect(figures).toHaveCount(VIDEOS.length);
    for (let i = 0; i < VIDEOS.length; i++) {
      await expect(figures.nth(i).locator('figcaption')).not.toBeEmpty();
    }
  });

  test('plays only while in view: paused off-screen, plays once scrolled to', async ({ page }) => {
    await page.goto(POST);

    const isPaused = (src: string) =>
      videoBySrc(page, src).evaluate((v: HTMLVideoElement) => v.paused);

    // Every clip sits well below the fold, so none may be playing on load —
    // they should not decode off-screen.
    for (const { src } of VIDEOS) {
      await expect.poll(() => isPaused(src)).toBe(true);
    }

    // Scrolling each clip into view starts its playback from the
    // (still-at-start) loop.
    for (const { src } of VIDEOS) {
      await videoBySrc(page, src).scrollIntoViewIfNeeded();
      await expect.poll(() => isPaused(src)).toBe(false);
    }

    // Scrolling away again pauses.
    await page.evaluate(() => window.scrollTo(0, 0));
    for (const { src } of VIDEOS) {
      await expect.poll(() => isPaused(src)).toBe(true);
    }
  });
});

test.describe('Pull quote', () => {
  const POST = '/writing/every-monday-my-agent-ships-me-a-magazine/';
  const SENTENCE = 'I am the only consumer of this magazine';

  test('repeats a body sentence print-style, hidden from assistive tech', async ({ page }) => {
    await page.goto(POST);

    // The decorative pull quote renders visibly but is aria-hidden — the
    // same words are read from the body paragraph, not twice.
    const pull = page.locator('.prose-content .pull-quote');
    await expect(pull).toBeVisible();
    await expect(pull).toHaveAttribute('aria-hidden', 'true');
    await expect(pull).toContainText(SENTENCE);

    // The original sentence still lives in its body paragraph.
    await expect(
      page.locator('.prose-content p', { hasText: SENTENCE }),
    ).toHaveCount(1);
  });

  test('sits far from the source sentence, in an earlier section', async ({ page }) => {
    await page.goto(POST);

    // The pull quote must precede the paragraph that owns the sentence —
    // print-style pull quotes tease content the reader has not hit yet.
    const positions = await page.evaluate((sentence) => {
      const pull = document.querySelector('.prose-content .pull-quote');
      const para = Array.from(
        document.querySelectorAll('.prose-content p'),
      ).find((p) => p.textContent?.includes(sentence));
      if (!pull || !para) return null;
      return {
        pullTop: pull.getBoundingClientRect().top + window.scrollY,
        paraTop: para.getBoundingClientRect().top + window.scrollY,
      };
    }, SENTENCE);

    expect(positions).not.toBeNull();
    // "Far" = at least a viewport of reading between the two.
    expect(positions!.paraTop - positions!.pullTop).toBeGreaterThan(800);
  });
});

test.describe('You might also enjoy', () => {
  // The two posts cross-link each other via relatedPosts frontmatter.
  const POSTS = [
    {
      url: '/writing/every-monday-my-agent-ships-me-a-magazine/',
      relatedHref: '/writing/a-practical-guide-to-writing-your-own-obsidian-skills',
    },
    {
      url: '/writing/a-practical-guide-to-writing-your-own-obsidian-skills/',
      relatedHref: '/writing/every-monday-my-agent-ships-me-a-magazine',
    },
  ];

  for (const { url, relatedHref } of POSTS) {
    test(`${url} ends with a card linking to the other post`, async ({ page }) => {
      await page.goto(url);

      const section = page.locator('.related-posts');
      await expect(section.locator('.section-heading')).toHaveText('You might also enjoy');

      // A single plain link to the other post — no bullet/icon decoration.
      const link = section.locator(`a[href="${relatedHref}"]`);
      await expect(link).toBeVisible();
      await expect(section.locator('.related-post-icon')).toHaveCount(0);
    });
  }
});

test.describe('Post heading anchor links', () => {
  const POST = '/writing/a-practical-guide-to-writing-your-own-obsidian-skills/';

  test('every content heading has an anchor link matching its id', async ({ page }) => {
    await page.goto(POST);

    const headings = page.locator('.prose-content :is(h1, h2, h3, h4, h5, h6)');
    const count = await headings.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const heading = headings.nth(i);
      const id = await heading.getAttribute('id');
      expect(id).toBeTruthy();

      const anchor = heading.locator('a.heading-anchor');
      await expect(anchor).toHaveAttribute('href', `#${id}`);
      // The icon is decorative, so the link must carry an accessible name.
      await expect(anchor).toHaveAttribute('aria-label', /.+/);
    }
  });

  test('anchor is hidden until the heading is hovered', async ({ page }) => {
    await page.goto(POST);

    const heading = page.locator('.prose-content h2').first();
    const anchor = heading.locator('a.heading-anchor');

    await expect(anchor).toHaveCSS('opacity', '0');
    await heading.hover();
    await expect(anchor).toHaveCSS('opacity', '1');
  });

  test('anchor is keyboard focusable and revealed on focus', async ({ page }) => {
    await page.goto(POST);

    const anchor = page.locator('.prose-content h2').first().locator('a.heading-anchor');
    await anchor.focus();

    await expect(anchor).toBeFocused();
    await expect(anchor).toHaveCSS('opacity', '1');
  });

  test('clicking an anchor updates the URL hash and scrolls to the heading', async ({ page }) => {
    await page.goto(POST);

    const heading = page.locator('.prose-content h2').nth(1);
    const id = await heading.getAttribute('id');
    await heading.locator('a.heading-anchor').click();

    await expect(page).toHaveURL(new RegExp(`#${id}$`));

    // Heading should end up scrolled into view, clear of the sticky header.
    // In-page jumps animate (CSS scroll-behavior: smooth), so poll until the
    // scroll settles instead of sampling mid-animation. The scroll approaches
    // from below toward a positive offset (scroll-margin-top), so once the
    // top is under 200px it is also non-negative.
    await expect
      .poll(
        () => heading.evaluate((el) => el.getBoundingClientRect().top),
        { timeout: 5000 },
      )
      .toBeLessThan(200);
    const topInViewport = await heading.evaluate(
      (el) => el.getBoundingClientRect().top,
    );
    expect(topInViewport).toBeGreaterThanOrEqual(0);
  });

  test('clicking an anchor does not write to the clipboard', async ({ page }) => {
    await page.goto(POST);

    // Track any clipboard writes; heading anchors must never trigger one.
    await page.addInitScript(() => {
      (window as unknown as { __clipboardWrites: number }).__clipboardWrites = 0;
      if (navigator.clipboard) {
        navigator.clipboard.writeText = () => {
          (window as unknown as { __clipboardWrites: number }).__clipboardWrites++;
          return Promise.resolve();
        };
      }
    });
    await page.reload();

    await page.locator('.prose-content h2').first().locator('a.heading-anchor').click();

    const writes = await page.evaluate(
      () => (window as unknown as { __clipboardWrites: number }).__clipboardWrites,
    );
    expect(writes).toBe(0);
  });

  test('table-of-contents links resolve to real heading ids', async ({ page }) => {
    await page.goto(POST);

    const tocLinks = page.locator('.toc-link');
    const count = await tocLinks.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const href = await tocLinks.nth(i).getAttribute('href');
      expect(href).toMatch(/^#.+/);
      await expect(page.locator(`[id="${href!.slice(1)}"]`)).toHaveCount(1);
    }
  });
});

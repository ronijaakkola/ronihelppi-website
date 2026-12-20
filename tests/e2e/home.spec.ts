import { test, expect } from '@playwright/test';
import { splitWords } from './helpers/split-words';

test.describe('Home Page', () => {
  test('should load successfully', async ({ page }) => {
    await page.goto('/');
    // Check that page has a title (actual title is "Roni Helppi")
    await expect(page).toHaveTitle(/Roni Helppi/);
  });

  test('should display writing section', async ({ page }) => {
    await page.goto('/');

    // Check for writing heading
    const writingHeading = page.locator('h2', { hasText: /writing/i });
    await expect(writingHeading).toBeVisible();
  });

  test('should display projects section', async ({ page }) => {
    await page.goto('/');

    // A showcase of all projects, whatever their date
    const projectsHeading = page.locator('h2', { hasText: 'Selected work' });
    await expect(projectsHeading).toBeVisible();
  });

  test('selected work shows a picture for every project and no descriptions', async ({ page }) => {
    await page.goto('/');

    const projectsSection = page.locator('section', { has: page.locator('h2', { hasText: 'Selected work' }) });
    const hrefs = await projectsSection
      .locator('.marquee-set:not([aria-hidden]) a')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    for (const slug of ['vuoro', 'resokill', 'clear-skies']) {
      expect(hrefs).toContain(`/projects/${slug}`);
    }

    // Pictures only: no description text in the row
    await expect(projectsSection.locator('.post-description')).toHaveCount(0);
  });

  // The project of each card in a row, read from its link
  const rowProjects = (page: import('@playwright/test').Page, list: string) =>
    page.locator(list).first().locator('li > a').evaluateAll((links) => links.map((a) => a.getAttribute('href')));

  // The order a visitor sees is the order of the pictures. Comparing projects
  // alone is not enough: each project has several pictures, so two different
  // orders can share one sequence of projects.
  const rowPictures = (page: import('@playwright/test').Page, list: string) =>
    page.locator(list).first().locator('li > a img').evaluateAll((images) => images.map((img) => img.getAttribute('src')));

  // Every card's next two cards come from other projects, also across the loop
  const expectSpreadOut = (row: (string | null)[]) => {
    row.forEach((href, i) => {
      expect(row[(i + 1) % row.length], `card ${i + 1}`).not.toBe(href);
      expect(row[(i + 2) % row.length], `card ${i + 2}`).not.toBe(href);
    });
  };

  test('the selected work row comes in a new order on every visit, keeping projects apart', async ({ page }) => {
    const orders: string[] = [];
    for (const pick of [0.01, 0.99]) {
      await page.addInitScript((value) => {
        Math.random = () => value;
      }, pick);
      await page.goto('/');

      const row = await rowProjects(page, '.marquee-set');
      expectSpreadOut(row);
      // A repeated copy, which carries the loop, is in the same order
      expect(await rowProjects(page, '.marquee-set[aria-hidden]')).toEqual(row);
      orders.push((await rowPictures(page, '.marquee-set')).join());
      orders.push((await rowPictures(page, '.swipe-track')).join());
    }
    expect(orders[0], 'moving row').not.toBe(orders[2]);
    expect(orders[1], 'swipe row').not.toBe(orders[3]);
  });

  // The row loops by sliding one copy's width, so past the first copy there
  // must be at least a screen's width of pictures
  test('the selected work row fills a wide screen through its whole loop', async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 900 });
    await page.goto('/');

    const { rest, strip } = await page.locator('.project-marquee').evaluate((row) => ({
      rest: row.querySelector<HTMLElement>('.marquee-track')!.offsetWidth - row.querySelector<HTMLElement>('.marquee-set')!.offsetWidth,
      strip: (row as HTMLElement).offsetWidth,
    }));
    expect(rest).toBeGreaterThanOrEqual(strip);
  });

  test('the selected work row is in a fitting order after navigating back home', async ({ page }) => {
    await page.goto('/about');
    await page.locator('header a[href="/"]').first().click();
    await expect(page).toHaveURL(/\/$/);
    await page.locator('html:not(.is-navigating)').waitFor();

    await expect(page.locator('.project-marquee')).toHaveAttribute('data-arranged', '');
    expectSpreadOut(await rowProjects(page, '.marquee-set'));
  });

  test('pointing at the moving project row stops it', async ({ page }) => {
    await page.goto('/');
    const track = page.locator('.marquee-track');
    await expect(track).toHaveCSS('animation-play-state', 'running');
    await page.locator('.project-marquee').hover({ force: true });
    await expect(track).toHaveCSS('animation-play-state', 'paused');
  });

  test('should have links to post pages', async ({ page }) => {
    await page.goto('/');

    // Should have at least one link to posts
    const postLinks = page.locator('a[href^="/writing/"]');
    await expect(postLinks.first()).toBeVisible();
    const count = await postLinks.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should have links to project pages', async ({ page }) => {
    await page.goto('/');

    // Should have at least one link to projects
    const projectLinks = page.locator('a[href^="/projects/"]');
    await expect(projectLinks.first()).toBeVisible();
    const count = await projectLinks.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should navigate to post page when clicking post link', async ({ page }) => {
    await page.goto('/');

    // Click the first post link
    const firstPostLink = page.locator('a[href^="/writing/"]').first();
    await firstPostLink.click();

    // Should navigate to post page
    await expect(page).toHaveURL(/\/writing\//);
  });

  test('should navigate to project page when clicking project link', async ({ page }) => {
    await page.goto('/');

    // The row moves; pointing at it stops it, so the picture can be clicked
    await page.locator('.project-marquee').hover({ force: true });
    await page.locator('.marquee-set:not([aria-hidden]) a[href^="/projects/"]').first().click();

    // Should navigate to project page
    await expect(page).toHaveURL(/\/projects\//);
  });

  test('should have proper HTML structure', async ({ page }) => {
    await page.goto('/');

    // Check for basic HTML elements
    await expect(page.locator('html')).toBeVisible();
    await expect(page.locator('head')).toBeAttached();
    await expect(page.locator('body')).toBeVisible();
  });

  test('every section below the hero joins the entrance cascade in order', async ({ page }) => {
    await page.goto('/');
    const items = page.locator('.cascade-animate .cascade-item');
    const count = await items.count();
    expect(count).toBeGreaterThan(1);

    const delays = await items.evaluateAll((els) =>
      els.map((el) => parseFloat(getComputedStyle(el).animationDelay))
    );
    for (let i = 1; i < count; i++) {
      expect(delays[i], `item ${i} delay`).toBeGreaterThan(delays[i - 1]);
    }
  });

  test('should have favicon', async ({ page }) => {
    await page.goto('/');

    // Check for favicon link
    const favicon = page.locator('link[rel="icon"]');
    await expect(favicon.first()).toBeAttached();
  });

  test('marks the current section in the nav and the logo only on home', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.logo')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('nav[aria-label="Main"] a[aria-current="page"]')).toHaveCount(0);

    await page.locator('a[href^="/writing/"]').first().click();
    await page.waitForURL(/\/writing\//);

    await expect(page.locator('nav[aria-label="Main"] a[href="/writing"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.locator('.logo')).not.toHaveAttribute('aria-current', 'page');

    await page.locator('.logo').click();
    await page.waitForURL('/');
    await expect(page.locator('nav[aria-label="Main"] a[aria-current="page"]')).toHaveCount(0);
  });

  test.describe('hero pills', () => {
    const shown = (page: import('@playwright/test').Page) =>
      page.locator('.hero-pill').evaluateAll((pills) =>
        pills.map((pill) => [...pill.querySelectorAll('img')].map((img) => img.getAttribute('src'))),
      );

    test('show three different pictures', async ({ page }) => {
      await page.goto('/');

      const pictures = (await shown(page)).flat();
      expect(pictures).toHaveLength(3);
      expect(new Set(pictures).size).toBe(3);
    });

    test('swap one picture at a time for one no pill is showing', async ({ page }) => {
      await page.goto('/');
      const before = (await shown(page)).flat();

      // A swap starts every few seconds; wait for the first to finish
      await expect
        .poll(async () => {
          const now = await shown(page);
          return now.every((pill) => pill.length === 1) && now.flat().join() !== before.join();
        }, { timeout: 8000 })
        .toBe(true);

      const after = (await shown(page)).flat();
      expect(new Set(after).size).toBe(3);
      expect(after.filter((src, i) => src !== before[i])).toHaveLength(1);
    });

    test('start the first swap soon after the page loads', async ({ page }) => {
      await page.goto('/');

      // A second picture in a pill means a swap is under way
      await expect
        .poll(async () => (await shown(page)).some((pill) => pill.length === 2), {
          timeout: 2000,
          intervals: [50],
        })
        .toBe(true);
    });

    test('stay as they are when the visitor asks for reduced motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const before = await shown(page);

      await page.waitForTimeout(4000);
      expect(await shown(page)).toEqual(before);
    });
  });
});

// As phones: no scrollbar, so the page gets the whole width
for (const width of [320, 360, 375]) {
  test.describe(`Home Lab card on a ${width}px phone`, () => {
    test.use({ viewport: { width, height: 700 }, isMobile: true, hasTouch: true });

    test('the mock tabs keep each label on one line, inside the card', async ({ page }) => {
      await page.goto('/');
      const tabs = page.locator('.mock-tabs');
      await tabs.scrollIntoViewIfNeeded();

      expect(await tabs.evaluate(splitWords)).toEqual([]);

      // Bounding boxes include the tilt and scale, so this is the pill as drawn
      const pill = (await tabs.boundingBox())!;
      const card = (await page.locator('.lab-stage').boundingBox())!;
      expect(pill.x).toBeGreaterThanOrEqual(card.x);
      expect(pill.x + pill.width).toBeLessThanOrEqual(card.x + card.width);
    });
  });
}

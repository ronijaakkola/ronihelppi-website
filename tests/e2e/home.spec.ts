import { test, expect } from '@playwright/test';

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

    // Check for projects heading
    const projectsHeading = page.locator('h2', { hasText: /projects/i });
    await expect(projectsHeading).toBeVisible();
  });

  test('recent projects show a picture for every project and no descriptions', async ({ page }) => {
    await page.goto('/');

    const projectsSection = page.locator('section', { has: page.locator('h2', { hasText: /projects/i }) });
    const hrefs = await projectsSection
      .locator('.marquee-set:not([aria-hidden]) a')
      .evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    for (const slug of ['vuoro', 'resokill', 'clear-skies']) {
      expect(hrefs).toContain(`/projects/${slug}`);
    }

    // Pictures only: no description text in the row
    await expect(projectsSection.locator('.post-description')).toHaveCount(0);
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
});

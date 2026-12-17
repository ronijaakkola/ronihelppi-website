import { test, expect } from '@playwright/test';

// The nav pill marks the section you are in; detail pages lead back with a
// back link (they replaced the old header breadcrumb).
const current = (page: import('@playwright/test').Page) => page.locator('nav[aria-label="Main"] a[aria-current="page"]');

test('marks Writing as current when visiting /writing directly', async ({ page }) => {
  await page.goto('/writing');
  await expect(current(page)).toHaveCount(1);
  await expect(current(page)).toHaveAttribute('href', '/writing');
});

test('keeps the section current on a post and leads back to the list', async ({ page }) => {
  await page.goto('/writing/a-practical-guide-to-writing-your-own-obsidian-skills');
  await expect(current(page)).toHaveAttribute('href', '/writing');

  await page.locator('.back-link', { hasText: 'Writing' }).click();
  await page.waitForURL('/writing');
  await expect(current(page)).toHaveAttribute('href', '/writing');
});

test('moves the current pill when following a nav link', async ({ page }) => {
  await page.goto('/about');
  await expect(current(page)).toHaveAttribute('href', '/about');

  await page.locator('a.nav-link', { hasText: 'Lab' }).click();
  await page.waitForURL('/lab');
  await expect(current(page)).toHaveCount(1);
  await expect(current(page)).toHaveAttribute('href', '/lab');
});

test('the nav shrinks once the page scrolls and the screen edges appear', async ({ page }) => {
  await page.goto('/writing/every-monday-my-agent-ships-me-a-magazine');
  const bar = page.locator('.nav-bar');
  await expect.poll(async () => (await bar.boundingBox())!.height).toBe(104);
  await expect(page.locator('html')).not.toHaveAttribute('data-scrolled', '');

  await page.mouse.wheel(0, 600);
  await expect(page.locator('html')).toHaveAttribute('data-scrolled', '');
  await expect.poll(async () => (await bar.boundingBox())!.height).toBe(72);
  await expect(page.locator('.edge-top')).toHaveCSS('opacity', '1');

  // At the end of the page the bottom fade goes away, so the footer is clear
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('html')).toHaveAttribute('data-at-end', '');
  await expect(page.locator('.edge-bottom')).toHaveCSS('opacity', '0');
});

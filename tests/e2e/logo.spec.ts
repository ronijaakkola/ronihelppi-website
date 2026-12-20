import { test, expect, type Page } from '@playwright/test';

// The header logo: an r on a tile whose line carries on into an h.

/** How much of the h is still undrawn: above 1 at rest, 0 once it has grown. */
const undrawn = (page: Page) =>
  page.locator('.mark-grow').first().evaluate((el) => parseFloat(getComputedStyle(el).strokeDashoffset));

const logoLink = (page: Page) => page.getByRole('link', { name: 'Roni Helppi, home', exact: true });

test('the logo is the mark on its tile beside the name', async ({ page }) => {
  await page.goto('/');
  await expect(logoLink(page)).toBeVisible();
  await expect(page.locator('.logo-tile')).toBeVisible();
  await expect(page.locator('.logo-name')).toBeVisible();

  const tile = (await page.locator('.logo-tile').boundingBox())!;
  const name = (await page.locator('.logo-name').boundingBox())!;
  expect(tile.x + tile.width).toBeLessThan(name.x);
  // Tile and name share a centre line
  expect(Math.abs(tile.y + tile.height / 2 - (name.y + name.height / 2))).toBeLessThanOrEqual(1);
});

test('the logo looks the same on home and on another page', async ({ page }) => {
  const look = () =>
    page.locator('.logo').evaluate((logo) => ({
      name: getComputedStyle(logo.querySelector('.logo-name')!).color,
      tile: getComputedStyle(logo.querySelector('.logo-tile')!).backgroundColor,
      r: getComputedStyle(logo.querySelector('.mark-r')!).stroke,
    }));

  await page.goto('/');
  const home = await look();
  await page.goto('/about');
  expect(await look()).toEqual(home);
});

test('pointing at the logo draws the h, and moving away takes it back', async ({ page }) => {
  await page.goto('/');
  expect(await undrawn(page)).toBeGreaterThan(1);

  await page.locator('.logo').hover();
  await expect.poll(() => undrawn(page)).toBe(0);

  await page.mouse.move(600, 500);
  await expect.poll(() => undrawn(page)).toBeGreaterThan(1);
});

test('keyboard focus on the logo draws the h', async ({ page }) => {
  await page.goto('/');
  await page.locator('.logo').focus();
  await expect.poll(() => undrawn(page)).toBe(0);
});

test('the mark is written when a page loads, not on navigation within the site', async ({ page }) => {
  await page.addInitScript(() => {
    const started: string[] = [];
    (window as unknown as { __markAnimations: string[] }).__markAnimations = started;
    document.addEventListener('animationstart', (event) => {
      if ((event.target as Element).closest?.('.logo-mark')) started.push(event.animationName);
    }, true);
  });
  const markAnimations = () =>
    page.evaluate(() => (window as unknown as { __markAnimations: string[] }).__markAnimations.length);

  await page.goto('/');
  await expect(page.locator('.logo')).toHaveClass(/logo-intro/);
  // The r and both ends of the h
  await expect.poll(markAnimations).toBe(3);

  await page.locator('.nav-link[href="/about"]').click();
  await expect(page).toHaveURL(/\/about\/?$/);
  await expect(page.locator('html:not(.is-navigating)')).toBeAttached();
  await expect(page.locator('.logo')).not.toHaveClass(/logo-intro/);
  expect(await markAnimations()).toBe(3);
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the mark is not written, and the h fades in under the pointer', async ({ page }) => {
    await page.goto('/');
    const mark = () =>
      page.locator('.logo-mark').evaluate((svg) => ({
        animation: getComputedStyle(svg.querySelector('.mark-r')!).animationName,
        grown: getComputedStyle(svg.querySelector('.mark-grow')!).opacity,
      }));

    expect(await mark()).toEqual({ animation: 'none', grown: '0' });
    await page.locator('.logo').hover();
    await expect.poll(async () => (await mark()).grown).toBe('1');
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the mark stands in for the name, which stays the link’s name', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.logo-tile')).toBeVisible();
    const name = (await page.locator('.logo-name').boundingBox())!;
    expect(name.width).toBeLessThanOrEqual(1);
    await expect(logoLink(page)).toBeVisible();

    const logo = (await page.locator('.logo').boundingBox())!;
    expect(logo.height).toBeGreaterThanOrEqual(44);
  });
});

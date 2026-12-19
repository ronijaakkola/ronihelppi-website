import { test, expect, type Locator } from '@playwright/test';

// Nothing should move unless the visitor moved it: these cover the places
// where content changes after first paint.

const POST = '/writing/a-practical-guide-to-writing-your-own-obsidian-skills/';

const width = (locator: Locator) => locator.evaluate((el) => el.getBoundingClientRect().width);

test.describe('Copy buttons keep their size', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () => Promise.resolve();
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(POST);
    await page.evaluate(() => document.fonts.ready);
  });

  test('"Copy post" is as wide as "Copied"', async ({ page }) => {
    const btn = page.locator('.copy-markdown-btn');
    const before = await width(btn);
    await btn.click();
    await expect(btn).toHaveClass(/is-copied/);
    expect(await width(btn)).toBe(before);
  });

  test('"Copy" on a code block is as wide as "Copied"', async ({ page }) => {
    const btn = page.locator('.code-copy-btn').first();
    await btn.scrollIntoViewIfNeeded();
    const before = await width(btn);
    await btn.click();
    await expect(btn).toHaveClass(/is-copied/);
    expect(await width(btn)).toBe(before);
  });
});

test('a shared project filter link is filtered before the page scripts load', async ({ page }) => {
  // Module scripts arrive after first paint on a slow connection; without them
  // the grid must already show the filtered set, or it paints twice.
  await page.route('**/_astro/*.js', (route) => route.abort());
  await page.goto('/projects/?filter=games');

  const cards = page.locator('.grid-item');
  const hidden = page.locator('.grid-item.hidden');
  await expect(hidden).not.toHaveCount(0);
  for (const card of await cards.all()) {
    const categories: string[] = JSON.parse((await card.getAttribute('data-categories')) ?? '[]');
    if (categories.includes('games')) await expect(card).toBeVisible();
    else await expect(card).toBeHidden();
  }
  await expect(page.locator('.filter-chip[data-filter="games"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.filter-chip[data-filter="all"]')).toHaveAttribute('aria-pressed', 'false');
});

test('the lightbox picture has its final size before the file arrives', async ({ page }) => {
  await page.goto('/projects/clear-skies/');
  const trigger = page.locator('.lightbox-trigger').first();
  await trigger.scrollIntoViewIfNeeded();
  const source = trigger.locator('img');
  const ratio = Number(await source.getAttribute('width')) / Number(await source.getAttribute('height'));

  // Hold every picture request from here on, so the lightbox opens on a
  // picture that has not loaded.
  await page.route(/\.webp/, () => {});
  await page.evaluate(() => {
    const img = document.querySelector<HTMLImageElement>('.lightbox-trigger img')!;
    img.src = img.src + '?uncached';
  });
  await trigger.click();

  const image = page.locator('.lightbox-image');
  await expect(page.locator('#lightbox')).toHaveClass(/is-open/);
  const box = await image.evaluate((el) => ({ w: el.clientWidth, h: el.clientHeight, complete: (el as HTMLImageElement).complete }));
  expect(box.complete).toBe(false);
  expect(box.h).toBeGreaterThan(100);
  expect(box.w / box.h).toBeCloseTo(ratio, 1);
});

test('the lightbox arrows stay put from picture to picture on a phone', async ({ page }) => {
  // Captions differ in length; a longer one must not push the arrows down
  // just as the visitor taps Next again.
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/projects/clear-skies/');
  const trigger = page.locator('.lightbox-trigger').first();
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  await expect(page.locator('#lightbox')).toHaveClass(/is-open/);

  const next = page.locator('.lightbox-next');
  const caption = page.locator('.lightbox-caption');
  const heights = new Set<number>();
  const texts = new Set<string>();
  for (;;) {
    heights.add(await caption.evaluate((el) => el.getBoundingClientRect().height));
    texts.add((await caption.textContent()) ?? '');
    if (await next.isDisabled()) break;
    const shown = await page.locator('.lightbox-image').getAttribute('src');
    await next.click();
    await expect(page.locator('.lightbox-image')).not.toHaveAttribute('src', shown!);
  }
  expect(texts.size).toBeGreaterThan(1);
  expect([...heights]).toHaveLength(1);
});

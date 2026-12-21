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

test('the bar keeps one height, and the screen edges appear once the page scrolls', async ({ page }) => {
  await page.goto('/writing/every-monday-my-agent-ships-me-a-magazine');
  const bar = page.locator('.nav-bar');
  // Compact at the top too, so the logo and links sit where they do while scrolling
  await expect.poll(async () => (await bar.boundingBox())!.height).toBe(72);
  await expect(page.locator('html')).not.toHaveAttribute('data-scrolled', '');
  await expect(page.locator('.edge-top')).toHaveCSS('opacity', '0');

  await page.mouse.wheel(0, 600);
  await expect(page.locator('html')).toHaveAttribute('data-scrolled', '');
  // A small scroll up brings the bar back, the same height, with the dimmed edge
  await page.mouse.wheel(0, -40);
  await expect.poll(async () => (await bar.boundingBox())!.y).toBe(0);
  expect((await bar.boundingBox())!.height).toBe(72);
  await expect(page.locator('.edge-top')).toHaveCSS('opacity', '1');

  // At the end of the page the bottom fade goes away, so the footer is clear
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('html')).toHaveAttribute('data-at-end', '');
  await expect(page.locator('.edge-bottom')).toHaveCSS('opacity', '0');
});

// ---- The bar gets out of the way while reading --------------------------------

const POST = '/writing/every-monday-my-agent-ships-me-a-magazine';
const barBottom = (page: import('@playwright/test').Page) =>
  page.locator('.nav-bar').evaluate((el) => el.getBoundingClientRect().bottom);

test('the nav slides away while scrolling down and returns on a small scroll up', async ({ page }) => {
  await page.goto(POST);
  const edge = page.locator('.edge-top');

  await page.mouse.wheel(0, 800);
  // Off screen, and the dimmed edge goes with it
  await expect.poll(() => barBottom(page)).toBeLessThanOrEqual(0);
  await expect.poll(() => edge.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);

  await page.mouse.wheel(0, -40);
  await expect.poll(() => page.locator('.nav-bar').evaluate((el) => el.getBoundingClientRect().top)).toBe(0);

  // Scrolling on down hides it again
  await page.mouse.wheel(0, 300);
  await expect.poll(() => barBottom(page)).toBeLessThanOrEqual(0);
});

test('the dimmed band ends sharply at the bottom of the bar', async ({ page }) => {
  await page.goto(POST);
  await page.mouse.wheel(0, 800);
  await page.mouse.wheel(0, -40);
  await expect(page.locator('.edge-top')).toHaveCSS('opacity', '1');
  const [bar, edge] = await Promise.all([
    page.locator('.nav-bar').boundingBox(),
    page.locator('.edge-top').boundingBox(),
  ]);
  expect(edge!.y + edge!.height).toBe(bar!.y + bar!.height);
  // One flat colour, no fade
  const dim = await page.locator('.edge-top').evaluate((el) => getComputedStyle(el, '::after').backgroundImage);
  expect(dim).toBe('none');
});

// iOS Safari leaves the strip under the status bar above the viewport's top
// edge, and the page scrolls through it. The band reaches up into it, so the
// strip stays covered whether the bar is shown or hidden.
test('the dimmed band covers the strip above the screen top, bar shown or hidden', async ({ page }) => {
  await page.goto(POST);
  const edge = page.locator('.edge-top');
  const box = () => edge.evaluate((el) => {
    const { top, bottom } = el.getBoundingClientRect();
    return { top, bottom };
  });

  await page.mouse.wheel(0, 800);
  await expect.poll(() => barBottom(page)).toBeLessThanOrEqual(0);
  await expect.poll(async () => (await box()).bottom).toBe(0);
  expect((await box()).top).toBeLessThanOrEqual(-80);

  await page.mouse.wheel(0, -40);
  await expect.poll(() => page.locator('.nav-bar').evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
  await expect.poll(async () => (await box()).bottom).toBe(await barBottom(page));
  expect((await box()).top).toBeLessThanOrEqual(-80);
});

test('the open mobile menu covers the strip above the screen top', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(POST);
  await page.locator('#menu-button').click();
  const top = await page.locator('#mobile-menu').evaluate(
    (el) => el.getBoundingClientRect().top + parseFloat(getComputedStyle(el, '::before').top),
  );
  expect(top).toBeLessThanOrEqual(-80);
  expect(await page.locator('#mobile-menu').evaluate((el) => getComputedStyle(el, '::before').backgroundColor))
    .toBe(await page.locator('#mobile-menu').evaluate((el) => getComputedStyle(el).backgroundColor));
});

// iOS 26 Safari fills the strip under the status bar only from a fixed,
// full-width element on the top edge whose own background is a solid colour
// and which has no backdrop-filter. Without one, the page shows through the
// strip. Safari itself can't run here, so this checks those conditions.
test.describe('status bar tint on touch screens', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const theme of ['dark', 'light'] as const) {
    test(`a solid strip in the page colour sits on the top edge (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      await page.goto(POST);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

      const read = () => page.evaluate(() => {
        const el = document.querySelector('.status-tint')!;
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return {
          position: style.position,
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          viewport: document.documentElement.clientWidth,
          background: style.backgroundColor,
          page: getComputedStyle(document.body).backgroundColor,
          backdrop: style.backdropFilter,
          opacity: style.opacity,
          topmost: document.elementFromPoint(rect.width / 2, 1) === el,
        };
      });
      const expectTint = async () => {
        const tint = await read();
        expect(tint.position).toBe('fixed');
        expect(tint.top).toBe(0);
        expect(tint.left).toBe(0);
        expect(tint.width).toBe(tint.viewport);
        expect(tint.height).toBeGreaterThanOrEqual(6);
        expect(tint.background).toMatch(/^rgb\(/);
        expect(tint.background).toBe(tint.page);
        expect(tint.backdrop).toBe('none');
        expect(tint.opacity).toBe('1');
        expect(tint.topmost).toBe(true);
      };

      await expectTint();

      // Still there while the bar is away
      await page.evaluate(() => window.scrollTo(0, 800));
      await expect(page.locator('html')).toHaveAttribute('data-nav-hidden', '');
      await expectTint();
    });
  }
});

test('the status bar tint strip stays off pointer devices', async ({ page }) => {
  await page.goto(POST);
  await expect(page.locator('.status-tint')).toBeHidden();
});

test('keyboard focus in the nav brings it back', async ({ page }) => {
  await page.goto(POST);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => barBottom(page)).toBeLessThanOrEqual(0);

  await page.locator('.logo').focus();
  await expect.poll(() => page.locator('.nav-bar').evaluate((el) => el.getBoundingClientRect().top)).toBe(0);
});

test('a jump to a heading leaves the nav as it is until the reader scrolls', async ({ page }) => {
  await page.goto(POST);
  // Partway down the post with the Contents card on screen, the bar shown
  const link = page.locator('.toc-card a').last();
  await page.evaluate(() => {
    const card = document.querySelector<HTMLElement>('.toc-card')!;
    window.scrollTo({ top: window.scrollY + card.getBoundingClientRect().top - 300, behavior: 'instant' });
  });
  await page.mouse.wheel(0, -40);
  await expect.poll(() => page.locator('.nav-bar').evaluate((el) => el.getBoundingClientRect().top)).toBe(0);

  // Its last link jumps far down the page
  await link.click();
  const target = decodeURIComponent((await link.getAttribute('href'))!);
  await expect(page.locator(target)).toBeInViewport();
  await page.waitForTimeout(800);
  expect(await page.locator('.nav-bar').evaluate((el) => el.getBoundingClientRect().top)).toBe(0);

  // The reader's own scroll down hides it as usual
  await page.mouse.wheel(0, 200);
  await expect.poll(() => barBottom(page)).toBeLessThanOrEqual(0);
});

// ---- Page transitions --------------------------------------------------------

test('page navigations are a plain fade: besides the page, only the header has its own transition layer', async ({ page }) => {
  const named = () =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll('*'))
        .map((el) => getComputedStyle(el).viewTransitionName)
        .filter((name) => name && name !== 'none')
    );

  // The list pages and the pages their cards lead to (where pictures used to morph)
  await page.goto('/projects');
  expect(await named()).toEqual(['root', 'header']);
  await page.locator('.project-card').first().click();
  await expect(page).toHaveURL(/\/projects\/.+/);
  expect(await named()).toEqual(['root', 'header']);

  await page.goto('/lab');
  expect(await named()).toEqual(['root', 'header']);
  await page.locator('.lab-card').first().click();
  await expect(page).toHaveURL(/\/lab\/.+/);
  expect(await named()).toEqual(['root', 'header']);
});

test('a link followed mid-scroll opens the new page at its top, with the nav shown', async ({ page }) => {
  // Served at once, as from the prefetch cache: the swap then lands while the
  // old page's smooth scroll is still running
  const post = await page.request.get('/writing/a-practical-guide-to-writing-your-own-obsidian-skills');
  const body = await post.text();
  await page.route('**/writing/**', (route) => route.fulfill({ body, contentType: 'text/html' }));

  await page.goto('/');
  await page.evaluate(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
    return new Promise<void>((resolve) => setTimeout(() => {
      document.querySelector<HTMLAnchorElement>('a[href^="/writing/"]')!.click();
      resolve();
    }, 150));
  });
  await page.waitForURL(/\/writing\/.+/);
  await page.locator('html:not(.is-navigating)').waitFor({ state: 'attached' });

  // The furthest the new page scrolls over the next 40 frames
  const furthest = await page.evaluate(() => new Promise<number>((resolve) => {
    let max = 0;
    let frames = 0;
    const read = () => {
      max = Math.max(max, window.scrollY);
      if (++frames < 40) requestAnimationFrame(read);
      else resolve(max);
    };
    read();
  }));
  expect(furthest).toBe(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-nav-hidden', '');
  await expect(page.locator('.logo')).toBeInViewport();
});

// iOS 26 Safari fills the area under its floating toolbar with the colour of
// any fixed element at the bottom edge, which turns the glass bar into a solid
// band. Touch screens get no bottom fade, so the page runs under the toolbar.
test.describe('on a touch phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('no fixed element sits on the bottom edge while scrolling', async ({ page }) => {
    await page.goto(POST);
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect(page.locator('html')).toHaveAttribute('data-scrolled', '');
    await expect(page.locator('.edge-bottom')).toBeHidden();
  });
});

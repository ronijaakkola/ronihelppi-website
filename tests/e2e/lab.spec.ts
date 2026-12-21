import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { STAGE, STAGE_READY, SHELL, SHELL_READY, CAPTURE_ATTRIBUTE } from '../../src/lab/stage-contract.mjs';
import { labPreviewPaths } from '../../src/lab/preview-assets.mjs';
import { splitWords } from './helpers/split-words';

test.describe('Lab', () => {
  test('nav links to the lab and marks it current', async ({ page }) => {
    await page.goto('/');
    await page.locator('nav[aria-label="Main"] a[href="/lab"]').click();
    await expect(page).toHaveURL(/\/lab\/?$/);
    await expect(page.locator('nav[aria-label="Main"] a[href="/lab"]')).toHaveAttribute('aria-current', 'page');
  });

  test('lists demos with a poster-backed looping preview', async ({ page }) => {
    await page.goto('/lab');
    await expect(page.locator('h1')).toContainText('Lab');

    const items = page.locator('.lab-item');
    expect(await items.count()).toBeGreaterThan(0);

    const slug = (await items.first().locator('.lab-card').getAttribute('href'))!.split('/').pop()!;
    const video = items.first().locator('video');
    await expect(video).toHaveAttribute('poster', labPreviewPaths(slug).poster);
    await expect(video).toHaveAttribute('src', labPreviewPaths(slug).video);
    await expect(video).toHaveAttribute('loop', '');
    await expect(video).toHaveAttribute('muted', '');
    await expect(video).not.toHaveAttribute('autoplay');

    await expect(items.first().locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
  });

  test('preview plays once in view and stays still under reduced motion', async ({ page }) => {
    await page.goto('/lab');
    const video = page.locator('.lab-video').first();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 5000 }).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await page.waitForTimeout(500);
    expect(await page.locator('.lab-video').first().evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  });

  test('demo page mounts the React demo and shows source and neighbours', async ({ page }) => {
    await page.goto('/lab');
    const hrefs = await page.locator('.lab-card').evaluateAll((cards) => cards.map((c) => c.getAttribute('href')));
    const href = hrefs[0];
    expect(href).toMatch(/^\/lab\/.+/);
    await page.goto(href!);

    await expect(page.locator('article h1')).not.toBeEmpty();
    await expect(page.locator('article time')).toHaveAttribute('datetime');

    await expect(page.locator(STAGE)).toBeVisible();
    // The demo renders only in the browser; the stage says when it has committed, whatever the demo renders.
    await expect(page.locator(STAGE_READY)).toBeVisible();

    const source = page.locator('a.meta-link', { hasText: 'Source' });
    await expect(source).toHaveAttribute('href', new RegExp(`github\\.com/.+/tree/master/src${href}$`));
    await expect(source).toHaveAttribute('target', '_blank');

    // The list is newest first, so the first demo's "Previous" is the second card and it has no "Next".
    // Holds for any number of demos; labNeighbours' unit tests cover the cases in between.
    const linked = (rel: string) =>
      page.locator(`nav[aria-label="Neighbouring demos"] a[rel="${rel}"]`).evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(await linked('prev')).toEqual(hrefs.slice(1, 2));
    expect(await linked('next')).toEqual([]);
  });

  // Each demo page sets its date the same way, whether it opens with a one-line
  // description (expanding search) or goes straight into its write-up (sliding tabs)
  for (const slug of ['expanding-search', 'sliding-tabs']) {
    test(`${slug}: the date sits on the right of the first line of text`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/lab/${slug}`);
      const date = await page.locator('article time').boundingBox();
      const shell = await page.locator(STAGE).boundingBox();
      const firstLine = await page.locator('.lab-summary :is(.lab-description, .lab-writeup p)').first().evaluate((el) => {
        const range = document.createRange();
        range.setStart(el.firstChild!, 0);
        range.setEnd(el.firstChild!, 1);
        const r = range.getClientRects()[0];
        return { top: r.top + scrollY, bottom: r.bottom + scrollY, right: el.getBoundingClientRect().right };
      });

      expect(Math.abs(date!.x + date!.width - (shell!.x + shell!.width)), 'right edge').toBeLessThan(1);
      const middle = date!.y + date!.height / 2;
      expect(middle, 'on the first line').toBeGreaterThan(firstLine.top);
      expect(middle, 'on the first line').toBeLessThan(firstLine.bottom);
    });
  }

  test('on phones the date sits above the write-up', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/lab/sliding-tabs');
    const date = await page.locator('article time').boundingBox();
    const writeup = await page.locator('.lab-writeup').boundingBox();
    expect(date!.y + date!.height).toBeLessThanOrEqual(writeup!.y);
  });

  test('demo page renders the markdown write-up as prose', async ({ page }) => {
    await page.goto('/lab/sliding-tabs');
    const writeup = page.locator('.lab-writeup.prose-content');
    await expect(writeup).toBeVisible();
    await expect(writeup.locator('p').first()).toBeVisible();
    // Markdown was processed, not dumped raw: inline code is an element.
    await expect(writeup.locator('code').first()).toBeVisible();
    await expect(writeup).not.toContainText('`');
  });

  test('ships no DialKit in production', async ({ page }) => {
    await page.goto('/lab');
    const href = await page.locator('.lab-card').first().getAttribute('href');
    const scripts: string[] = [];
    page.on('response', async (res) => {
      if (res.request().resourceType() === 'script') scripts.push(await res.text().catch(() => ''));
    });
    await page.goto(href!);
    await page.locator(STAGE_READY).waitFor();
    await page.waitForTimeout(1000);
    expect(scripts.length).toBeGreaterThan(0);
    // DialKit's panel registers this storage key prefix and renders these class names.
    expect(scripts.some((s) => /dialkit:|dialkit-panel|DialRoot/.test(s))).toBe(false);
  });
});

// As phones: no scrollbar, so the page gets the whole width
for (const width of [320, 375]) {
  test.describe(`Lab demo title on a ${width}px phone`, () => {
    test.use({ viewport: { width, height: 700 }, isMobile: true, hasTouch: true });

    test('no title word breaks across lines, and the title row stays on screen', async ({ page }) => {
      await page.goto('/lab');
      const hrefs = await page.locator('.lab-card').evaluateAll((cards) => cards.map((c) => c.getAttribute('href')!));
      expect(hrefs.length).toBeGreaterThan(0);

      for (const href of hrefs) {
        await page.goto(href);
        const title = page.locator('.lab-title');
        expect(await title.evaluate(splitWords), href).toEqual([]);
        for (const el of [title, page.locator('.lab-header .meta-link')]) {
          const box = (await el.boundingBox())!;
          expect(box.x + box.width, href).toBeLessThanOrEqual(width);
        }
      }
    });
  });
}

test.describe('Lab demo title on a 320px phone with a long word', () => {
  test.use({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true });

  test('a single word longer than the screen breaks instead of widening the page', async ({ page }) => {
    await page.goto('/lab');
    await page.goto((await page.locator('.lab-card').first().getAttribute('href'))!);
    await page.locator('.lab-title').evaluate((h) => { h.textContent = 'Supercalifragilisticexpialidocious'; });

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const box = (await page.locator('.lab-title').boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(320);
  });
});

test.describe('Lab preview to demo handoff', () => {
  for (const viewport of [
    { name: 'mobile', width: 375, height: 667 },
    { name: 'desktop', width: 1280, height: 800 },
  ]) {
    test(`${viewport.name}: the stage box is server-rendered and the poster only leaves once the demo is mounted`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/lab');
      const card = page.locator('.lab-card').first();
      const href = (await card.getAttribute('href'))!;
      const slug = href.split('/').pop()!;

      // Before any JavaScript runs, the demo page already reserves the stage box with the poster in it.
      const html = await (await page.request.get(href)).text();
      expect(html).toMatch(/<div[^>]*style="--lab-ratio: [^"]+"[^>]*data-lab-shell/);
      expect(html).toContain(`src="${labPreviewPaths(slug).poster}"`);

      await card.click();
      await expect(page).toHaveURL(new RegExp(`${href}/?$`));
      const shell = page.locator(SHELL);

      // The preview video is gone and the demo has taken over. There is one poster, the server-rendered
      // one, and it fades out only once the stage reports the demo has mounted.
      await expect(page.locator('video')).toHaveCount(0);
      await expect(page.locator(STAGE_READY)).toHaveCount(1);
      // The stage marks the shell itself, so the poster's fade does not depend on `:has()`.
      await expect(page.locator(SHELL_READY)).toHaveCount(1);
      const poster = shell.locator(`img[src="${labPreviewPaths(slug).poster}"]`);
      await expect(poster).toHaveCount(1);
      await expect(poster).toBeHidden();
      // It comes after the stage in the shell (no z-index), so until then it paints over the demo.
      expect(
        await poster.evaluate(
          (img, [shell, stage]) => !!(img.closest(shell)!.querySelector(stage)!.compareDocumentPosition(img) & Node.DOCUMENT_POSITION_FOLLOWING),
          [SHELL, STAGE] as const,
        ),
      ).toBe(true);

      // The React stage fills exactly the box the server reserved (inside the shell's border),
      // so nothing jumps when it hydrates.
      const shellInner = await shell.evaluate((el) => ({ width: el.clientWidth, height: el.clientHeight }));
      const stageBox = (await page.locator(STAGE).boundingBox())!;
      expect(Math.abs(shellInner.width - stageBox.width)).toBeLessThan(1);
      expect(Math.abs(shellInner.height - stageBox.height)).toBeLessThan(1);
    });
  }

  for (const outcome of ['loads', 'fails'] as const) {
    test(`React waits until the poster ${outcome}, so it never competes with the first paint`, async ({ page }) => {
      const scripts: string[] = [];
      page.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(new URL(r.url()).pathname); });
      let settlePoster!: () => void;
      const held = new Promise<void>((resolve) => { settlePoster = resolve; });
      await page.route(`**${labPreviewPaths('sliding-tabs').poster}`, async (route) => {
        await held;
        await (outcome === 'loads' ? route.continue() : route.abort());
      });

      await page.goto('/lab/sliding-tabs', { waitUntil: 'domcontentloaded' });
      const renderer = (await page.locator('astro-island').getAttribute('renderer-url'))!;
      // The header script has run, so the page's own scripts are in and an eager island would have started.
      await expect(page.locator('nav[aria-label="Main"] a[href="/lab"]')).toHaveAttribute('aria-current', 'page');
      await page.evaluate(() => new Promise((resolve) => requestIdleCallback(resolve)));
      expect(scripts).not.toContain(renderer);

      settlePoster();
      await expect(page.locator(STAGE_READY)).toHaveCount(1);
      expect(scripts).toContain(renderer);
    });
  }

  for (const how of ['hover', 'focus'] as const) {
    test(`${how} on a demo link fetches the code its page needs`, async ({ page }) => {
      const scripts: string[] = [];
      page.on('request', (r) => { if (r.resourceType() === 'script') scripts.push(new URL(r.url()).pathname); });
      await page.goto('/lab');
      const island = await page.evaluate(async () => {
        const html = await (await fetch('/lab/sliding-tabs/')).text();
        const el = new DOMParser().parseFromString(html, 'text/html').querySelector('astro-island')!;
        return [el.getAttribute('component-url')!, el.getAttribute('renderer-url')!];
      });
      expect(scripts.filter((s) => island.includes(s))).toEqual([]);

      const link = page.locator('.lab-card[href="/lab/sliding-tabs"]');
      await link[how]();
      await expect.poll(() => scripts).toEqual(expect.arrayContaining(island));
      await expect.poll(() => scripts.some((s) => s.includes('/sliding-tabs.'))).toBe(true);

      // The demo page reuses those chunks: nothing is requested twice.
      await link.click();
      await expect(page.locator(STAGE_READY)).toHaveCount(1);
      expect(scripts.length).toBe(new Set(scripts).size);
    });
  }

  test('capture mode drops the shell corners and hairline so a stage screenshot is a bare rectangle', async ({ page }) => {
    await page.goto('/lab/sliding-tabs');
    const shell = page.locator(SHELL);
    await expect(shell).not.toHaveCSS('border-top-left-radius', '0px');
    expect(await shell.evaluate((el) => getComputedStyle(el, '::after').display)).not.toBe('none');

    await shell.evaluate((el, attribute) => el.setAttribute(attribute, ''), CAPTURE_ATTRIBUTE);
    await expect(shell).toHaveCSS('border-top-left-radius', '0px');
    expect(await shell.evaluate((el) => getComputedStyle(el, '::after').display)).toBe('none');
  });
});

test.describe('Lab: expanding search', () => {
  const stage = (page: import('@playwright/test').Page) => page.locator(STAGE);
  const card = (page: import('@playwright/test').Page) => page.locator('[data-search-card]');

  test('starts as a lone input and walks idle → expanding → loading → results on Enter', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const input = stage(page).getByRole('searchbox');
    await expect(input).toBeVisible();
    await expect(card(page)).toHaveAttribute('data-state', 'idle');
    await expect(stage(page).locator('[data-search-results] li')).toHaveCount(0);
    // The search button is always there, even before anything is typed.
    await expect(stage(page).getByRole('button', { name: 'Search', exact: true })).toBeVisible();

    const seen: string[] = [];
    await page.exposeFunction('__recordState', (s: string) => seen.push(s));
    await card(page).evaluate((el) => {
      new MutationObserver(() => (window as unknown as { __recordState: (s: string) => void }).__recordState(el.dataset.state!)).observe(el, {
        attributes: true,
        attributeFilter: ['data-state'],
      });
    });

    await input.fill('berry');
    await input.press('Enter');

    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
    expect(seen).toEqual(['expanding', 'loading', 'results']);

    const rows = stage(page).locator('[data-search-results] li');
    await expect(rows).toHaveCount(4);
    await expect(rows.first()).toContainText('Strawberry');
    // The matched letters are emphasised inside the name.
    await expect(rows.first().locator('span[class*="hit"]')).toHaveText('berry');
    await expect(rows.last().locator('span[class*="hit"]')).toHaveCount(0);
    await expect(stage(page).getByRole('button', { name: 'Search', exact: true })).toBeVisible();
    // The input is the anchor: it has not moved while the card grew below it.
    const box = await input.boundingBox();
    expect(box!.y).toBeGreaterThan(0);
  });

  test('the input stays put while the card grows below it', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const input = stage(page).getByRole('searchbox');
    const before = (await input.boundingBox())!;
    await input.fill('herdr');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
    const after = (await input.boundingBox())!;
    expect(Math.abs(after.y - before.y)).toBeLessThan(2);
    const cardBox = (await card(page).boundingBox())!;
    expect(cardBox.y + cardBox.height).toBeGreaterThan(before.y + before.height + 50);
    expect(Math.abs(cardBox.y - before.y)).toBeLessThan(20);
  });

  test('hovering a result moves the shared highlight behind that row', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const input = stage(page).getByRole('searchbox');
    await input.fill('pe');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
    const rows = stage(page).locator('[data-search-results] li');
    const highlight = stage(page).locator('[data-search-highlight]');
    await rows.nth(2).hover();
    await expect.poll(async () => {
      const r = (await rows.nth(2).boundingBox())!;
      const h = (await highlight.boundingBox())!;
      return Math.abs(r.y - h.y) < 2 && Math.abs(r.height - h.height) < 2 && (await highlight.evaluate((el) => getComputedStyle(el).opacity)) === '1';
    }).toBe(true);
  });

  test('the card body is exactly the same height while loading and once results are in', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const input = stage(page).getByRole('searchbox');
    await input.fill('tabs');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'loading', { timeout: 5000 });
    // Wait for the growth to finish: the height stops changing.
    const body = stage(page).locator('[data-search-body]');
    await expect.poll(async () => {
      const a = (await body.boundingBox())!.height;
      await page.waitForTimeout(120);
      const b = (await body.boundingBox())!.height;
      return Math.abs(a - b) < 0.5;
    }).toBe(true);
    const loadingHeight = (await body.boundingBox())!.height;
    const skeletonRows = stage(page).locator('[data-search-skeleton] li');
    await expect(skeletonRows).toHaveCount(4);
    const skeletonRowHeight = (await skeletonRows.first().boundingBox())!.height;

    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
    await page.waitForTimeout(600);
    const resultsHeight = (await body.boundingBox())!.height;
    const rowHeight = (await stage(page).locator('[data-search-results] li').first().boundingBox())!.height;
    expect(Math.abs(resultsHeight - loadingHeight)).toBeLessThan(0.5);
    expect(Math.abs(rowHeight - skeletonRowHeight)).toBeLessThan(0.5);
  });

  test('arrow keys move between the input and the results, and the highlight follows focus', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const input = stage(page).getByRole('searchbox');
    await input.fill('tabs');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
    const rows = stage(page).locator('[data-search-results] li button');
    const highlight = stage(page).locator('[data-search-highlight]');

    await input.press('ArrowDown');
    await expect(rows.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(rows.nth(2)).toBeFocused();
    await expect.poll(async () => {
      const r = (await rows.nth(2).boundingBox())!;
      const h = (await highlight.boundingBox())!;
      return Math.abs(r.y - h.y) < 2 && (await highlight.evaluate((el) => getComputedStyle(el).opacity)) === '1';
    }).toBe(true);
    // End and Home jump; Up from the first row returns to the input.
    await page.keyboard.press('End');
    await expect(rows.nth(3)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(rows.nth(0)).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(input).toBeFocused();
    // Keyboard navigation starts from the focused row, not from whatever the pointer happens to rest on,
    // and moving the pointer off the list does not hide the highlight from a focused row.
    await input.press('ArrowDown');
    await expect(rows.nth(0)).toBeFocused();
    await rows.nth(3).hover();
    await page.keyboard.press('ArrowDown');
    await expect(rows.nth(1)).toBeFocused();
    await page.mouse.move(5, 5);
    await expect.poll(async () => {
      const r = (await rows.nth(1).boundingBox())!;
      const h = (await highlight.boundingBox())!;
      return Math.abs(r.y - h.y) < 2 && (await highlight.evaluate((el) => getComputedStyle(el).opacity)) === '1';
    }).toBe(true);
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(input).toBeFocused();
    // Only one row is in the tab order, so Tab leaves the list instead of walking it.
    expect(await rows.evaluateAll((els) => els.filter((el) => el.tabIndex === 0).length)).toBe(1);
    // Escape from a focused row collapses the card and returns focus to the input.
    await input.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(card(page)).toHaveAttribute('data-state', 'idle');
    await expect(input).toBeFocused();
  });

  test('Escape collapses back to the lone input and a late response cannot reopen it', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const input = stage(page).getByRole('searchbox');
    await input.fill('tabs');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'loading', { timeout: 5000 });
    await input.press('Escape');
    await expect(card(page)).toHaveAttribute('data-state', 'idle');
    await page.waitForTimeout(1500);
    await expect(card(page)).toHaveAttribute('data-state', 'idle');
    await expect(stage(page).locator('[data-search-results] li')).toHaveCount(0);
    // The term survives Escape and is selected, ready to be typed over.
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('tabs');
    expect(await input.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd])).toEqual([0, 4]);
  });

  test('Escape from a focused result keeps and selects the term', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const input = stage(page).getByRole('searchbox');
    await input.fill('berry');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
    await input.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(card(page)).toHaveAttribute('data-state', 'idle');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('berry');
    expect(await input.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd])).toEqual([0, 5]);
    // Typing replaces the whole term.
    await page.keyboard.type('pe');
    await expect(input).toHaveValue('pe');
  });

  test('selecting a result by click or Enter collapses the card and clears the input', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const input = stage(page).getByRole('searchbox');
    const rows = stage(page).locator('[data-search-results] li button');

    await input.fill('tabs');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
    // Acknowledge, then leave: the chosen row's highlight brightens and holds briefly before the collapse.
    const highlight = stage(page).locator('[data-search-highlight]');
    await rows.nth(1).hover();
    await expect(highlight).toHaveAttribute('data-selected', 'false');
    const hoverColor = await highlight.evaluate((el) => getComputedStyle(el).backgroundColor);
    // Click in-page and sample every frame, so Playwright round-trips cannot eat the ~120ms hold.
    const samples = await rows.nth(1).evaluate(
      (btn) =>
        new Promise<[string | undefined, string | null, string | undefined][]>((resolve) => {
          const out: [string | undefined, string | null, string | undefined][] = [];
          const t0 = performance.now();
          (btn as HTMLButtonElement).click();
          const tick = () => {
            const h = document.querySelector<HTMLElement>('[data-search-highlight]');
            const c = document.querySelector<HTMLElement>('[data-search-card]');
            out.push([h?.dataset.selected, h ? getComputedStyle(h).backgroundColor : null, c?.dataset.state]);
            if (performance.now() - t0 < 300) requestAnimationFrame(tick);
            else resolve(out);
          };
          requestAnimationFrame(tick);
        }),
    );
    const lit = samples.filter(([sel, color, state]) => sel === 'true' && color !== hoverColor && state === 'results');
    // Held lit for several frames before the card left.
    expect(lit.length).toBeGreaterThan(3);
    expect(samples[0][2]).toBe('results');
    expect(samples.at(-1)![2]).toBe('idle');
    await expect(card(page)).toHaveAttribute('data-state', 'idle');
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
    await expect(stage(page).locator('[data-search-results] li')).toHaveCount(0);

    await input.fill('herdr');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
    await input.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'idle');
    await expect(input).toHaveValue('');
    await expect(input).toBeFocused();
  });

  test('keeps its full motion under reduced motion: the card grows over frames and the skeleton shimmers', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/lab/expanding-search');
    await expect(card(page)).toHaveAttribute('data-state', 'idle');

    // Sample the body height every frame inside the page; a snap shows one jump, a grow many steps.
    await stage(page).locator('[data-search-body]').evaluate((el) => {
      const heights: number[] = [];
      (window as unknown as { __heights: number[] }).__heights = heights;
      const sample = () => {
        heights.push(Math.round(el.getBoundingClientRect().height));
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    const input = stage(page).getByRole('searchbox');
    await input.fill('tabs');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'loading', { timeout: 5000 });
    const bone = stage(page).locator('[data-search-skeleton] span').first();
    expect(await bone.evaluate((el) => getComputedStyle(el, '::before').animationName)).not.toBe('none');
    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });

    const heights = await page.evaluate(() => (window as unknown as { __heights: number[] }).__heights);
    const steps = new Set(heights.filter((h) => h > 0));
    expect(steps.size, `distinct body heights while growing: ${[...steps].join(', ')}`).toBeGreaterThan(2);
  });

  test('reaches results under reduced motion and passes axe in every state', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/lab/expanding-search');
    await expect(card(page)).toHaveAttribute('data-state', 'idle');
    await page.waitForTimeout(700);
    const idle = await new AxeBuilder({ page }).include(STAGE).analyze();
    expect(idle.violations).toEqual([]);

    const input = stage(page).getByRole('searchbox');
    await input.fill('tabs');
    await input.press('Enter');
    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
    // Rows keep their full entrance; check contrast once the last one has landed.
    await expect(stage(page).locator('[data-search-results] li').last()).toHaveCSS('opacity', '1');
    const results = await new AxeBuilder({ page }).include(STAGE).analyze();
    expect(results.violations).toEqual([]);
  });
});

// A phone gets a taller stage (meta.phoneAspectRatio) and the demo lays itself out
// for it: text at the size a native control has, the card nearly as wide as the stage.
test.describe('Lab: expanding search on a phone', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
  const stage = (page: import('@playwright/test').Page) => page.locator(STAGE);
  const card = (page: import('@playwright/test').Page) => page.locator('[data-search-card]');

  test('the stage is portrait and its poster is the phone one, in the same proportions', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const shell = (await page.locator(SHELL).boundingBox())!;
    expect(shell.height).toBeGreaterThan(shell.width);
    const poster = await page.locator(`${SHELL} img`).evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return { src: new URL(img.currentSrc).pathname, ratio: img.naturalWidth / img.naturalHeight };
    });
    expect(poster.src).toBe(labPreviewPaths('expanding-search').posterPhone);
    expect(Math.abs(poster.ratio - shell.width / shell.height)).toBeLessThan(0.02);
  });

  for (const width of [320, 375, 430]) {
    test(`${width}px: text is 16px, the card spans the stage and stays inside it when open`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto('/lab/expanding-search');
      const input = stage(page).getByRole('searchbox');
      await page.locator(STAGE_READY).waitFor();
      // Below 16px iOS Safari zooms the page when the input is focused.
      expect(await input.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBe(16);

      await input.fill('berry');
      await input.press('Enter');
      await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
      await expect(stage(page).locator('[data-search-results] li')).toHaveCount(4);
      const stageBox = (await stage(page).boundingBox())!;
      const cardBox = (await card(page).boundingBox())!;
      expect(stageBox.width - cardBox.width).toBeLessThanOrEqual(40);
      expect(cardBox.y).toBeGreaterThanOrEqual(stageBox.y + 8);
      expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(stageBox.y + stageBox.height - 8);
      // The search button is a full-size tap target.
      const go = await stage(page)
        .getByRole('button', { name: 'Search', exact: true })
        .evaluate((el) => {
          const hit = getComputedStyle(el, '::before');
          return { width: parseFloat(hit.width), height: parseFloat(hit.height) };
        });
      expect(go.width).toBeGreaterThanOrEqual(44);
      expect(go.height).toBeGreaterThanOrEqual(44);
    });
  }

  // Touch screens that get the landscape stage: a tablet, a small tablet just
  // past the phone breakpoint, a phone on its side.
  for (const [name, width, height] of [
    ['tablet', 820, 1180],
    ['small tablet', 620, 900],
    ['phone on its side', 844, 390],
  ] as const) {
    test(`${name}: the input is still 16px, so focusing it never zooms the page, and the open card fits`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/lab/expanding-search');
      await page.locator(STAGE_READY).waitFor();
      const shell = (await page.locator(SHELL).boundingBox())!;
      expect(shell.width).toBeGreaterThan(shell.height);
      const input = stage(page).getByRole('searchbox');
      expect(await input.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBe(16);

      await input.fill('berry');
      await input.press('Enter');
      await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });
      await expect(stage(page).locator('[data-search-results] li')).toHaveCount(4);
      const stageBox = (await stage(page).boundingBox())!;
      const cardBox = (await card(page).boundingBox())!;
      expect(cardBox.y).toBeGreaterThanOrEqual(stageBox.y + 8);
      expect(cardBox.y + cardBox.height).toBeLessThanOrEqual(stageBox.y + stageBox.height - 8);
    });
  }

  test('searching puts the keyboard away, and picking a result does not bring it back', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    const input = stage(page).getByRole('searchbox');
    await input.tap();
    await expect(input).toBeFocused();
    await input.fill('berry');
    await input.press('Enter');
    // An unfocused input is what closes the on-screen keyboard.
    await expect(input).not.toBeFocused();
    await expect(card(page)).toHaveAttribute('data-state', 'results', { timeout: 5000 });

    await stage(page).locator('[data-search-results] button').first().tap();
    await expect(card(page)).toHaveAttribute('data-state', 'idle');
    await expect(input).toHaveValue('');
    await expect(input).not.toBeFocused();
  });
});

test.describe('Lab: icon tabs', () => {
  const tabs = (page: import('@playwright/test').Page) => page.locator(STAGE).getByRole('tab');
  const pill = (page: import('@playwright/test').Page) => page.locator(`${STAGE} [data-tab-pill]`);
  const open = async (page: import('@playwright/test').Page) => {
    await page.goto('/lab/icon-tabs');
    await expect(page.locator(STAGE_READY)).toHaveCount(1);
    await expect(tabs(page).first()).toBeVisible();
  };
  // Records the pill's left edge on every frame from now on.
  const samplePill = (page: import('@playwright/test').Page) =>
    pill(page).evaluate((el) => {
      const samples: { t: number; left: number }[] = [];
      (window as unknown as { __pill: typeof samples }).__pill = samples;
      const start = performance.now();
      const tick = () => {
        samples.push({ t: performance.now() - start, left: el.getBoundingClientRect().left });
        requestAnimationFrame(tick);
      };
      tick();
    });
  const pillSamples = (page: import('@playwright/test').Page) =>
    page.evaluate(() => (window as unknown as { __pill: { t: number; left: number }[] }).__pill);

  test('only the selected tab shows its label, and it is the wider one', async ({ page }) => {
    await open(page);
    await expect(tabs(page)).toHaveCount(5);
    const labelWidths = () => tabs(page).evaluateAll((els) => els.map((el) => el.lastElementChild!.getBoundingClientRect().width));
    const widths = () => tabs(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));

    await expect(tabs(page).nth(0)).toHaveAttribute('aria-selected', 'true');
    expect((await labelWidths()).map((w) => w > 0)).toEqual([true, false, false, false, false]);
    const [first, second, third] = await widths();
    expect(first - second).toBe(64);
    expect(second).toBe(third);
    expect(Number.isInteger(second)).toBe(true);

    await tabs(page).nth(2).click();
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
    await expect.poll(async () => (await labelWidths()).map((w) => w > 0)).toEqual([false, false, true, false, false]);
    await expect.poll(async () => {
      const p = (await pill(page).boundingBox())!;
      const t = (await tabs(page).nth(2).boundingBox())!;
      return Math.abs(p.x - t.x) < 0.5 && Math.abs(p.width - t.width) < 0.5;
    }).toBe(true);

    // The hover tint leaves with the pointer, also from the tab that was clicked.
    await tabs(page).nth(0).hover();
    await page.mouse.move(0, 0);
    await expect.poll(() => tabs(page).evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor))).toEqual(
      Array(5).fill('rgba(255, 255, 255, 0)'),
    );
  });

  test('a click slides the pill over 200ms', async ({ page }) => {
    await open(page);
    const from = (await pill(page).boundingBox())!.x;
    await samplePill(page);
    await tabs(page).nth(4).click();
    await page.waitForTimeout(500);
    const samples = await pillSamples(page);
    const to = samples.at(-1)!.left;
    expect(to).toBeGreaterThan(from + 100);
    const moving = samples.filter((s) => s.left > from + 0.5 && s.left < to - 0.5);
    expect(moving.length, 'frames between the two tabs').toBeGreaterThan(3);
    const duration = samples.find((s) => s.left >= to - 0.5)!.t - samples.findLast((s) => s.left <= from + 0.5)!.t;
    expect(duration).toBeGreaterThan(100);
    expect(duration).toBeLessThan(260);
  });

  // Every frame from now on: the left edges of the tabs after the first three.
  const sampleRest = (page: import('@playwright/test').Page) =>
    tabs(page).first().evaluate((first) => {
      const rest = [...first.parentElement!.querySelectorAll('[role=tab]')].slice(3);
      const frames: number[][] = [];
      (window as unknown as { __rest: number[][] }).__rest = frames;
      const tick = () => {
        frames.push(rest.map((el) => el.getBoundingClientRect().left));
        requestAnimationFrame(tick);
      };
      tick();
    });
  const movedFrames = async (page: import('@playwright/test').Page) => {
    const frames = await page.evaluate(() => (window as unknown as { __rest: number[][] }).__rest);
    expect(frames.length).toBeGreaterThan(10);
    return frames.filter((lefts) => lefts.some((left, i) => left !== frames[0][i]));
  };

  test('tabs outside a switch stay where they are while it runs', async ({ page }) => {
    await open(page);
    await sampleRest(page);
    await tabs(page).nth(1).click();
    await page.waitForTimeout(400);
    // A tab that drifts by a 64th of a pixel is drawn a whole pixel off where the row sits on a half pixel.
    expect(await movedFrames(page)).toEqual([]);
  });

  test('tabs outside stay put when a second switch starts before the first ends', async ({ page }) => {
    await open(page);
    await sampleRest(page);
    // Clicked inside the page: Playwright's own click waits for the tab to stop moving.
    await tabs(page).evaluateAll((els) => {
      (els[1] as HTMLElement).click();
      setTimeout(() => (els[2] as HTMLElement).click(), 60);
    });
    await page.waitForTimeout(500);
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
    expect(await movedFrames(page)).toEqual([]);
  });

  test('arrow keys select the next tab at once, and wrap around', async ({ page }) => {
    await open(page);
    await tabs(page).first().focus();
    const from = (await pill(page).boundingBox())!.x;
    await samplePill(page);
    await page.keyboard.press('ArrowRight');
    await expect(tabs(page).nth(1)).toHaveAttribute('aria-selected', 'true');
    await expect(tabs(page).nth(1)).toBeFocused();
    await page.waitForTimeout(300);
    const samples = await pillSamples(page);
    const to = samples.at(-1)!.left;
    expect(to).toBeGreaterThan(from + 10);
    expect(samples.filter((s) => s.left > from + 0.5 && s.left < to - 0.5), 'frames between the two tabs').toEqual([]);

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(tabs(page).nth(4)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(tabs(page).nth(0)).toHaveAttribute('aria-selected', 'true');
    // With a modifier the key is the browser's shortcut, not a tab switch.
    await page.keyboard.press('Alt+ArrowRight');
    await expect(tabs(page).nth(0)).toHaveAttribute('aria-selected', 'true');
  });

  test('pointing at a tab without a label names it in a tooltip', async ({ page }) => {
    await open(page);
    const tooltip = page.locator(`${STAGE} [class*="tooltip"]`);
    await tabs(page).nth(0).hover();
    await page.waitForTimeout(600);
    await expect(tooltip).toHaveCount(0);
    await tabs(page).nth(1).hover();
    await expect(tooltip).toHaveText('Calendar');
    await tabs(page).nth(1).click();
    await expect(tooltip).toHaveCount(0);
  });

  test('a row too narrow for a label shows icons only, in equal tabs', async ({ page }) => {
    await page.setViewportSize({ width: 280, height: 700 });
    await open(page);
    const row = (await page.locator(`${STAGE} [role="tablist"]`).boundingBox())!;
    expect(row.width).toBeLessThan(240);
    const widths = await tabs(page).evaluateAll((els) => els.slice(0, 3).map((el) => el.getBoundingClientRect().width));
    expect(new Set(widths).size).toBe(1);
    expect(await tabs(page).first().evaluate((el) => el.lastElementChild!.getBoundingClientRect().width)).toBe(0);
    await expect(tabs(page).first()).toHaveAccessibleName('Inbox');
  });

  test('the slider sets the number of tabs, and they take their new places at once', async ({ page }) => {
    await open(page);
    const slider = page.locator(STAGE).getByRole('slider', { name: 'Tabs' });
    const row = () => page.locator(`${STAGE} [role="tablist"]`).boundingBox();
    const filled = async () => {
      const boxes = await tabs(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width));
      return boxes.reduce((sum, width) => sum + width, 0) + (boxes.length + 1) * 4;
    };

    // A tab the slider adds shows its label like the others.
    await slider.fill('6');
    await tabs(page).nth(5).click();
    await expect.poll(() => tabs(page).nth(5).evaluate((el) => el.lastElementChild!.getBoundingClientRect().width)).toBeGreaterThan(20);

    for (const count of [3, 4, 6]) {
      await slider.fill(String(count));
      await expect(tabs(page)).toHaveCount(count);
      // The filled part of the track follows the value.
      expect(await slider.evaluate((el) => Number((el as HTMLElement).style.getPropertyValue('--value')))).toBeCloseTo((count - 3) / 3);
      const width = (await row())!.width;
      await expect.poll(async () => Math.abs((await filled()) - width)).toBeLessThan(0.1);
    }

    // The selected tab is taken away: the last one left takes over at once, pill and label with it.
    await tabs(page).nth(5).click();
    await expect(tabs(page).nth(5)).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(300);
    await samplePill(page);
    await slider.fill('3');
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(300);
    const samples = await pillSamples(page);
    const from = samples[0].left;
    const to = samples.at(-1)!.left;
    expect(to).toBeLessThan(from - 10);
    expect(samples.filter((s) => s.left < from - 0.5 && s.left > to + 0.5), 'frames between the two places').toEqual([]);
    const pillBox = (await pill(page).boundingBox())!;
    const tabBox = (await tabs(page).nth(2).boundingBox())!;
    expect(Math.abs(pillBox.x - tabBox.x)).toBeLessThan(0.5);
    expect(Math.abs(pillBox.width - tabBox.width)).toBeLessThan(0.5);
  });

  test('choosing the tab that took over keeps it when the taken-away tabs come back', async ({ page }) => {
    await open(page);
    const slider = page.locator(STAGE).getByRole('slider', { name: 'Tabs', exact: true });
    await slider.fill('6');
    await tabs(page).nth(5).click();
    await slider.fill('3');
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
    await tabs(page).nth(2).click();
    await slider.fill('6');
    await expect(tabs(page)).toHaveCount(6);
    await expect(tabs(page).nth(2)).toHaveAttribute('aria-selected', 'true');
  });

  test('the slider and its focus ring are drawn in forced colors too', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await open(page);
    const slider = page.locator(STAGE).getByRole('slider', { name: 'Tabs', exact: true });
    // How many pixels of the slider stand out from its background, which is the colour of its corner.
    const drawn = async () => {
      const png = (await slider.screenshot()).toString('base64');
      return page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        const { data: px } = context.getImageData(0, 0, image.width, image.height);
        let count = 0;
        for (let i = 0; i < px.length; i += 4) {
          if (Math.abs(px[i] - px[0]) + Math.abs(px[i + 1] - px[1]) + Math.abs(px[i + 2] - px[2]) > 150) count++;
        }
        return count;
      }, png);
    };
    const resting = await drawn();
    expect(resting, 'track (120 x 2px) and thumb (14px across)').toBeGreaterThan(300);
    await slider.focus();
    await page.keyboard.press('ArrowRight');
    expect(await drawn(), 'with the ring').toBeGreaterThan(resting + 50);
  });

  test('the slider sits in a bar along the bottom of the stage, and a recording leaves it out', async ({ page }) => {
    await open(page);
    const slider = page.locator(STAGE).getByRole('slider', { name: 'Tabs' });
    await expect(slider).toBeVisible();
    // The controls sit in a bar across the bottom of the stage.
    const stage = (await page.locator(STAGE).boundingBox())!;
    const bar = (await slider.locator('xpath=ancestor::div[1]').boundingBox())!;
    expect(bar.width).toBeCloseTo(stage.width, 0);
    expect(bar.y + bar.height).toBeCloseTo(stage.y + stage.height, 0);
    await page.locator(SHELL).evaluate((el, attribute) => el.setAttribute(attribute, ''), CAPTURE_ATTRIBUTE);
    await expect(slider).toBeHidden();
    await expect(tabs(page).first()).toBeVisible();
  });
});

test.describe('Lab: product options', () => {
  type Page = import('@playwright/test').Page;
  const models = (page: Page) => page.locator(STAGE).getByRole('radio');
  const rows = (page: Page) => page.locator(`${STAGE} label`);
  const open = async (page: Page) => {
    await page.goto('/lab/product-options');
    await page.locator(STAGE_READY).waitFor();
  };
  // Every frame from now on: where the highlight is, and what the live count says.
  const sample = (page: Page) =>
    page.locator(`${STAGE} fieldset`).evaluate((list) => {
      const highlight = list.querySelector('[class*="highlight"]')!;
      const count = document.querySelector('output')!;
      const frames: { top: number; count: string }[] = [];
      (window as unknown as { __options: typeof frames }).__options = frames;
      const tick = () => {
        const read = [...count.childNodes].filter((node) => !(node instanceof Element && node.ariaHidden === 'true'));
        frames.push({
          top: highlight.getBoundingClientRect().top - list.getBoundingClientRect().top,
          count: read.map((node) => node.textContent).join(''),
        });
        requestAnimationFrame(tick);
      };
      tick();
    });
  const frames = (page: Page) =>
    page.evaluate(() => (window as unknown as { __options: { top: number; count: string }[] }).__options);
  const between = (samples: { top: number }[]) => {
    const [from, to] = [samples[0].top, samples.at(-1)!.top];
    expect(to).toBeGreaterThan(from + 10);
    return samples.filter(({ top }) => top > from + 0.5 && top < to - 0.5).length;
  };

  test('a click slides the highlight, an arrow key moves it at once', async ({ page }) => {
    await open(page);
    await sample(page);
    await rows(page).nth(2).click();
    await page.waitForTimeout(500);
    expect(between(await frames(page)), 'frames on the way, by pointer').toBeGreaterThan(3);

    await sample(page);
    await page.keyboard.press('ArrowDown');
    await expect(models(page).nth(3)).toBeChecked();
    await page.waitForTimeout(300);
    expect(between(await frames(page)), 'frames on the way, by key').toBe(0);
  });

  test('a press on a row counts while the highlight lies over it', async ({ page }) => {
    await open(page);
    // The edge of the chosen row, where no text lies over the highlight
    const hit = await rows(page).first().evaluate((row) => {
      const { left, top } = row.getBoundingClientRect();
      return row.contains(document.elementFromPoint(left + 100, top + 3));
    });
    expect(hit).toBe(true);
  });

  test('the drawing stays put when the model changes, and moves when the quantity does', async ({ page }) => {
    await open(page);
    // Where the first motor is drawn on screen, after every transform above it
    const place = () =>
      page.locator(`${STAGE} svg > g > g > g`).first().evaluate((unit) => {
        const { e, f } = (unit as SVGGraphicsElement).getScreenCTM()!;
        return { x: e, y: f };
      });
    const start = await place();
    for (const i of [1, 2, 3, 0]) {
      await rows(page).nth(i).click();
      await page.waitForTimeout(700);
      const now = await place();
      expect(now.x, `model ${i}`).toBeCloseTo(start.x, 0);
      expect(now.y, `model ${i}`).toBeCloseTo(start.y, 0);
    }
    await page.getByRole('button', { name: 'One more', exact: true }).click();
    await page.waitForTimeout(700);
    const moved = await place();
    expect(Math.hypot(moved.x - start.x, moved.y - start.y)).toBeGreaterThan(5);
  });

  test('the count is read out as one number while it rolls', async ({ page }) => {
    await open(page);
    await sample(page);
    await page.getByRole('button', { name: 'One more', exact: true }).click();
    await page.waitForTimeout(400);
    expect([...new Set((await frames(page)).map(({ count }) => count))]).toEqual(['1', '2']);
  });

  // Phones get the portrait stage, the rest the landscape one: around the size where
  // the drawing gets smaller, and the largest stage.
  for (const width of [320, 375, 430, 620, 860, 862, 1280]) {
    test(`${width}px: five geared motors and the panel fit the stage`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await rows(page).nth(3).click();
      for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'One more', exact: true }).click();
      const spill = () =>
        page.locator(STAGE).evaluate((stage) => {
          const box = (el: Element) => el.getBoundingClientRect();
          const area = box(stage.querySelector('[class*="drawing"]')!);
          const ink = [...stage.querySelectorAll('svg path')].filter((path) => !path.closest('clipPath')).map(box);
          const panel = box(stage.querySelector('[class*="panel"]')!);
          const footer = box(stage.querySelector('[class*="footer"]')!);
          return Math.max(
            area.left - Math.min(...ink.map((b) => b.left)),
            area.top - Math.min(...ink.map((b) => b.top)),
            Math.max(...ink.map((b) => b.right)) - area.right,
            Math.max(...ink.map((b) => b.bottom)) - area.bottom,
            footer.bottom - box(stage).bottom,
            footer.right - panel.right,
          );
        });
      await expect.poll(spill).toBeLessThanOrEqual(0);
    });
  }

  test('has no accessibility violations', async ({ page }) => {
    await open(page);
    const results = await new AxeBuilder({ page }).include(STAGE).analyze();
    expect(results.violations).toEqual([]);
  });
});

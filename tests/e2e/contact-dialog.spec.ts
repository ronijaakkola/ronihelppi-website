import { test, expect } from '@playwright/test';

// Contact details open over any page from the Contact button, the menu's
// Contact link, About's Contact me button or the C key. The triggers stay
// real links to /contact.
const dialog = (page: import('@playwright/test').Page) => page.locator('#contact-dialog');

test.describe('Contact dialog', () => {
  test('the Contact button opens the dialog over the page, Escape closes it', async ({ page }) => {
    await page.goto('/about');
    const button = page.locator('.contact-button');
    await expect(button).toHaveAttribute('href', '/contact');

    await button.click();
    await expect(dialog(page)).toBeVisible();
    await expect(page).toHaveURL(/\/about\/?$/);
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(dialog(page).locator('.contact-dialog-grabber')).toHaveCSS('display', 'none');

    for (const [label, host] of [['LinkedIn', 'linkedin.com'], ['X', 'x.com'], ['GitHub', 'github.com']]) {
      const row = dialog(page).locator('.contact-dialog-row', { hasText: label });
      await expect(row).toHaveAttribute('href', new RegExp(host));
      await expect(row).toHaveAttribute('target', '_blank');
    }

    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  test("About's Contact me button opens the dialog and gets focus back", async ({ page }) => {
    await page.goto('/about');
    const button = page.locator('.contact-me');
    await button.click();
    await expect(dialog(page)).toBeVisible();
    await expect(page).toHaveURL(/\/about\/?$/);

    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(button).toBeFocused();
  });

  test('focus back on a pill button keeps its pill shape', async ({ page }) => {
    await page.goto('/about');
    const button = page.locator('.contact-me');
    const pill = await button.evaluate((el) => getComputedStyle(el).borderRadius);
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    expect(await button.evaluate((el) => el.matches(':focus-visible'))).toBe(true);
    expect(await button.evaluate((el) => getComputedStyle(el).borderRadius)).toBe(pill);
  });

  test('focus back after a tap shows no focus ring', async ({ page }) => {
    await page.goto('/about');
    const button = page.locator('.contact-me');
    await button.click();
    await expect(dialog(page)).toBeVisible();
    await page.locator('.contact-dialog-close').click();
    await expect(dialog(page)).toBeHidden();
    await expect(button).toBeFocused();
    expect(await button.evaluate((el) => el.matches(':focus-visible'))).toBe(false);
  });

  test('the C key opens it, but not while typing or on a focused control', async ({ page }) => {
    await page.goto('/lab/expanding-search');
    await page.locator('body').click({ position: { x: 5, y: 300 } });
    await page.keyboard.press('c');
    await expect(dialog(page)).toBeVisible();
    await page.locator('[data-contact-close]').click();
    await expect(dialog(page)).toBeHidden();

    await page.getByRole('searchbox').fill('');
    await page.getByRole('searchbox').press('c');
    await expect(dialog(page)).toBeHidden();
    await expect(page.getByRole('searchbox')).toHaveValue('c');
  });

  test('the C key opens it without the entrance animation; a click keeps it', async ({ page }) => {
    await page.goto('/');
    // animationstart is recorded in the page: the entrance is over within 260ms,
    // and Chrome may hold its start for a few frames after showModal().
    await page.evaluate(() => {
      const w = window as unknown as { __entrances: string[] };
      w.__entrances = [];
      document.getElementById('contact-dialog')!.addEventListener('animationstart', (e) => w.__entrances.push(e.animationName));
    });
    const entrances = () => page.evaluate(() => (window as unknown as { __entrances: string[] }).__entrances);

    await page.locator('.contact-button').click();
    await expect(dialog(page)).toBeVisible();
    await expect.poll(entrances).toContain('contact-card-in');
    await page.locator('[data-contact-close]').click();
    await expect(dialog(page)).toBeHidden();
    // Cleared once closed: the close button's exit is an animation too
    await page.evaluate(() => { (window as unknown as { __entrances: string[] }).__entrances.length = 0; });

    await page.locator('body').click({ position: { x: 5, y: 300 } });
    await page.keyboard.press('c');
    await expect(dialog(page)).toBeVisible();
    // Longer than the click path took to report its entrance above.
    await page.waitForTimeout(500);
    expect(await entrances()).toEqual([]);
  });

  test('a click on the dimmed page outside the card closes it', async ({ page }) => {
    await page.goto('/');
    await page.locator('.contact-button').click();
    await expect(dialog(page)).toBeVisible();
    await page.mouse.click(10, 10);
    await expect(dialog(page)).toBeHidden();
  });

  // The exit is over within 260ms, so animationstart is recorded in the page.
  async function recordAnimations(page: import('@playwright/test').Page) {
    await page.evaluate(() => {
      const w = window as unknown as { __started: string[] };
      w.__started = [];
      document.getElementById('contact-dialog')!.addEventListener('animationstart', (e) => w.__started.push(e.animationName));
    });
    return () => page.evaluate(() => (window as unknown as { __started: string[] }).__started);
  }

  test('the close button and the scrim play the exit before it closes; Escape closes at once', async ({ page }) => {
    await page.goto('/');
    const started = await recordAnimations(page);
    const opener = page.locator('.contact-button');

    await opener.click();
    await expect(dialog(page)).toBeVisible();
    await page.locator('[data-contact-close]').click();
    await expect.poll(started).toContain('contact-card-out');
    expect(await started()).toContain('contact-scrim-out');
    await expect(dialog(page)).toBeHidden();
    await expect(dialog(page)).not.toHaveClass(/is-closing/);

    await opener.click();
    await expect(dialog(page)).toBeVisible();
    await page.evaluate(() => { (window as unknown as { __started: string[] }).__started.length = 0; });
    await page.mouse.click(10, 10);
    await expect.poll(started).toContain('contact-card-out');
    await expect(dialog(page)).toBeHidden();

    await opener.click();
    await expect(dialog(page)).toBeVisible();
    await expect.poll(started).toContain('contact-card-in');
    await page.evaluate(() => { (window as unknown as { __started: string[] }).__started.length = 0; });
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    expect(await started()).toEqual([]);

    // Enter on the close button is a keyboard action too
    await opener.click();
    await expect(dialog(page)).toBeVisible();
    await expect.poll(started).toContain('contact-card-in');
    await page.evaluate(() => { (window as unknown as { __started: string[] }).__started.length = 0; });
    await page.locator('[data-contact-close]').focus();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeHidden();
    expect(await started()).toEqual([]);
  });

  test('with reduced motion the close button closes it at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const started = await recordAnimations(page);
    await page.locator('.contact-button').click();
    await expect(dialog(page)).toBeVisible();
    await page.locator('[data-contact-close]').click();
    await expect(dialog(page)).toBeHidden();
    expect(await started()).toEqual([]);
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 375, height: 667 } });

    test("the menu's Contact link opens a sheet from the bottom", async ({ page }) => {
      await page.goto('/');
      await page.click('#menu-button');
      await page.locator('.mobile-menu-link', { hasText: 'Contact' }).click();

      await expect(dialog(page)).toBeVisible();
      await expect(page.locator('#mobile-menu')).not.toHaveClass(/open/);
      const box = (await dialog(page).boundingBox())!;
      expect(Math.round(box.y + box.height)).toBe(667);

      await page.keyboard.press('Escape');
      await expect(dialog(page)).toBeHidden();
      await expect(page.locator('#menu-button')).toBeFocused();
    });

    const panel = (page: import('@playwright/test').Page) => page.locator('.contact-dialog-panel');

    // Opens the sheet and waits for it to finish sliding in: a drag only
    // starts on a sheet at rest
    async function openSheet(page: import('@playwright/test').Page) {
      await page.goto('/');
      await page.click('#menu-button');
      await page.locator('.mobile-menu-link', { hasText: 'Contact' }).click();
      await expect(dialog(page)).toBeVisible();
      await expect.poll(() => panel(page).evaluate((el) => el.getAnimations().length)).toBe(0);
    }

    test('the sheet shows a drag handle, centred at its top edge', async ({ page }) => {
      await openSheet(page);
      const sheet = (await panel(page).boundingBox())!;
      const bar = (await page.locator('.contact-dialog-grabber-bar').boundingBox())!;
      expect(bar.width).toBe(36);
      expect(bar.height).toBe(4);
      expect(bar.y - sheet.y).toBe(8);
      expect(bar.x + bar.width / 2).toBe(sheet.x + sheet.width / 2);
    });

    test('dragging the handle down closes the sheet, and it opens in place again', async ({ page }) => {
      await openSheet(page);
      const sheet = (await panel(page).boundingBox())!;
      await page.mouse.move(187, sheet.y + 10);
      await page.mouse.down();
      await page.mouse.move(187, sheet.y + 110, { steps: 5 });
      // The sheet follows the pointer
      expect(Math.round((await panel(page).boundingBox())!.y - sheet.y)).toBe(100);
      await page.mouse.move(187, sheet.y + 260, { steps: 5 });
      await page.mouse.up();

      await expect(dialog(page)).toBeHidden();
      await expect(page.locator('#menu-button')).toBeFocused();

      await page.click('#menu-button');
      await page.locator('.mobile-menu-link', { hasText: 'Contact' }).click();
      await expect(dialog(page)).toBeVisible();
      await expect.poll(async () => Math.round((await panel(page).boundingBox())!.y)).toBe(Math.round(sheet.y));
    });

    test('a short drag lets the sheet settle back, and the close button still works', async ({ page }) => {
      await openSheet(page);
      const sheet = (await panel(page).boundingBox())!;
      await page.mouse.move(187, sheet.y + 10);
      await page.mouse.down();
      await page.mouse.move(187, sheet.y + 50, { steps: 5 });
      expect(Math.round((await panel(page).boundingBox())!.y - sheet.y)).toBe(40);
      // Held still before letting go, so it is not a flick
      await page.waitForTimeout(200);
      await page.mouse.up();

      await expect.poll(async () => Math.round((await panel(page).boundingBox())!.y)).toBe(Math.round(sheet.y));
      await expect(dialog(page)).toBeVisible();

      await page.locator('[data-contact-close]').click();
      await expect(dialog(page)).toBeHidden();
    });

    test('the close button slides the sheet off the bottom edge before it closes', async ({ page }) => {
      await openSheet(page);
      const started = await recordAnimations(page);
      await page.locator('[data-contact-close]').click();
      await expect.poll(started).toContain('contact-sheet-out');
      await expect(dialog(page)).toBeHidden();
      await expect(page.locator('#menu-button')).toBeFocused();
    });

    test('a quick flick down closes the sheet', async ({ page }) => {
      await openSheet(page);
      const sheet = (await panel(page).boundingBox())!;
      await page.mouse.move(187, sheet.y + 10);
      await page.mouse.down();
      await page.mouse.move(187, sheet.y + 60, { steps: 2 });
      await page.mouse.up();
      await expect(dialog(page)).toBeHidden();
    });

    // A finger, not a mouse: without touch-action on the handle the browser
    // takes the gesture for a scroll and cancels the drag
    test('dragging the handle by touch closes the sheet', async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true });
      const page = await context.newPage();
      await openSheet(page);
      const sheet = (await panel(page).boundingBox())!;
      const cdp = await page.context().newCDPSession(page);
      const touch = (type: string, y?: number) =>
        cdp.send('Input.dispatchTouchEvent', {
          type: type as 'touchStart',
          touchPoints: y === undefined ? [] : [{ x: 187, y }],
        });
      await touch('touchStart', sheet.y + 10);
      for (let dy = 30; dy <= 270; dy += 30) await touch('touchMove', sheet.y + 10 + dy);
      await touch('touchEnd');
      await expect(dialog(page)).toBeHidden();
      await context.close();
    });
  });
});

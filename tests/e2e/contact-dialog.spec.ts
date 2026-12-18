import { test, expect } from '@playwright/test';

// Contact details open over any page from the Contact button, the menu's
// Contact link or the C key. The triggers stay real links to /contact.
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
    await page.evaluate(() => { (window as unknown as { __entrances: string[] }).__entrances.length = 0; });
    await page.locator('[data-contact-close]').click();
    await expect(dialog(page)).toBeHidden();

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
  });
});

import { test, expect } from '@playwright/test';

test.describe('Lightbox', () => {
  test('cover image is not clickable', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    const coverImage = page.locator('.cover-image');
    await expect(coverImage).toBeVisible();

    // Cover image should NOT be wrapped in a lightbox trigger
    const parent = coverImage.locator('..');
    const tagName = await parent.evaluate(el => el.tagName.toLowerCase());
    expect(tagName).not.toBe('button');
  });

  test('hero image is not clickable', async ({ page }) => {
    await page.goto('/writing/a-practical-guide-to-writing-your-own-obsidian-skills');
    await page.waitForLoadState('networkidle');

    const heroImage = page.locator('.hero-image');
    await expect(heroImage).toBeVisible();

    // Hero image should NOT be wrapped in a lightbox trigger
    const parent = heroImage.locator('..');
    const tagName = await parent.evaluate(el => el.tagName.toLowerCase());
    expect(tagName).not.toBe('button');
  });

  test('opens when clicking prose content image', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    const proseImage = page.locator('.prose-content img').first();
    await expect(proseImage).toBeVisible();

    await proseImage.click();

    const lightbox = page.locator('#lightbox');
    await expect(lightbox).toHaveAttribute('open');
  });

  test('closes when clicking X button', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    await page.locator('.lightbox-close').click();
    await expect(page.locator('#lightbox')).not.toHaveAttribute('open');
  });

  test('closes when pressing Escape key', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    await page.keyboard.press('Escape');
    await expect(page.locator('#lightbox')).not.toHaveAttribute('open');
  });

  test('closes when clicking backdrop', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    // Click on the dialog backdrop (the dialog element itself, not content)
    const lightbox = page.locator('#lightbox');
    const box = await lightbox.boundingBox();
    if (box) {
      // Click near the edge (on backdrop)
      await page.mouse.click(box.x + 5, box.y + 5);
    }
    await expect(page.locator('#lightbox')).not.toHaveAttribute('open');
  });

  test('closes when clicking the image', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    await page.locator('.lightbox-image').click();
    await expect(page.locator('#lightbox')).not.toHaveAttribute('open');
  });

  test('image has zoom-out cursor', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    const lightboxImage = page.locator('.lightbox-image');
    await expect(lightboxImage).toHaveCSS('cursor', 'zoom-out');
  });

  test('displays image and caption', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    const proseImage = page.locator('.prose-content img').first();
    const altText = await proseImage.getAttribute('alt');

    await proseImage.click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    // Image should be displayed
    const lightboxImage = page.locator('.lightbox-image');
    await expect(lightboxImage).toBeVisible();
    await expect(lightboxImage).toHaveAttribute('src', /.+/);

    // Caption should show the alt text
    const caption = page.locator('.lightbox-caption');
    if (altText) {
      await expect(caption).toHaveText(altText);
    }
  });
});

test.describe('Lightbox Keyboard Accessibility', () => {
  test('opens with Enter key when trigger button is focused', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    const triggerButton = page.locator('.lightbox-trigger').first();
    await triggerButton.focus();
    await page.keyboard.press('Enter');

    await expect(page.locator('#lightbox')).toHaveAttribute('open');
  });

  test('opens with Space key when trigger button is focused', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    const triggerButton = page.locator('.lightbox-trigger').first();
    await triggerButton.focus();
    await page.keyboard.press(' ');

    await expect(page.locator('#lightbox')).toHaveAttribute('open');
  });

  test('focus moves to close button on open', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    // Wait for animation to complete and focus to be set
    await page.waitForTimeout(350);
    await expect(page.locator('.lightbox-close')).toBeFocused();
  });

  test('returns focus to trigger element on close', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    const triggerButton = page.locator('.lightbox-trigger').first();
    await triggerButton.click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    await page.keyboard.press('Escape');
    await expect(page.locator('#lightbox')).not.toHaveAttribute('open');
    await expect(triggerButton).toBeFocused();
  });

  test('image is wrapped in a button element', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    const triggerButton = page.locator('.lightbox-trigger').first();
    await expect(triggerButton).toBeVisible();
    // The trigger should be a button element
    const tagName = await triggerButton.evaluate(el => el.tagName.toLowerCase());
    expect(tagName).toBe('button');
  });

  test('trigger button has aria-label', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    const triggerButton = page.locator('.lightbox-trigger').first();
    const ariaLabel = await triggerButton.getAttribute('aria-label');
    expect(ariaLabel).toMatch(/View .* in fullscreen/);
  });
});

test.describe('Lightbox Navigation', () => {
  test('navigation buttons exist', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    await expect(page.locator('.lightbox-prev')).toBeVisible();
    await expect(page.locator('.lightbox-next')).toBeVisible();
    await expect(page.locator('.lightbox-close')).toBeVisible();
  });

  test('prev button is disabled on first image', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    const prevBtn = page.locator('.lightbox-prev');
    await expect(prevBtn).toBeDisabled();
  });
});

test.describe('Lightbox arrow keys', () => {
  test('swap the image without a fade', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    const image = page.locator('.lightbox-image');
    await expect(image).toHaveCSS('opacity', '1');
    const firstSrc = await image.getAttribute('src');

    // Sample every frame: a 150ms fade is over before a locator read returns.
    await page.evaluate(() => {
      const img = document.querySelector('.lightbox-image')!;
      const w = window as unknown as { __minOpacity: number };
      w.__minOpacity = 1;
      const start = performance.now();
      const tick = () => {
        w.__minOpacity = Math.min(w.__minOpacity, parseFloat(getComputedStyle(img).opacity));
        if (performance.now() - start < 500) requestAnimationFrame(tick);
      };
      tick();
    });
    await page.keyboard.press('ArrowRight');
    await expect(image).not.toHaveAttribute('src', firstSrc!);
    await page.waitForTimeout(500);

    expect(await page.evaluate(() => (window as unknown as { __minOpacity: number }).__minOpacity)).toBe(1);
  });
});

test.describe('Lightbox Mobile', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('opens on mobile viewport', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    const proseImage = page.locator('.prose-content img').first();
    await proseImage.click();

    await expect(page.locator('#lightbox')).toHaveAttribute('open');
  });

  test('close button is accessible on mobile', async ({ page }) => {
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    const closeBtn = page.locator('.lightbox-close');
    await expect(closeBtn).toBeVisible();
    await closeBtn.click();

    await expect(page.locator('#lightbox')).not.toHaveAttribute('open');
  });

  test('close button stays on screen in a short viewport with a long caption', async ({ page }) => {
    // A phone in landscape
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/projects/resokill');
    await page.waitForLoadState('networkidle');

    await page.locator('.prose-content img').first().click();
    await expect(page.locator('#lightbox')).toHaveAttribute('open');

    // Fixture caption: long enough to wrap to several lines
    await page.locator('.lightbox-caption').evaluate((el) => {
      el.textContent = 'A caption that runs long enough to wrap. '.repeat(6);
    });

    const close = await page.locator('.lightbox-close').boundingBox();
    const image = await page.locator('.lightbox-image').boundingBox();
    expect(close!.y).toBeGreaterThanOrEqual(0);
    expect(close!.y + close!.height).toBeLessThanOrEqual(image!.y);
  });
});

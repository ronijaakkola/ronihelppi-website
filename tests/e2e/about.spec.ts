import { test, expect } from '@playwright/test';

test.describe('About Page', () => {
  test('should load successfully', async ({ page }) => {
    await page.goto('/about');
    await expect(page).toHaveTitle(/About — Roni Helppi/);
  });

  test('should display About heading', async ({ page }) => {
    await page.goto('/about');
    const heading = page.locator('h1', { hasText: 'About me' });
    await expect(heading).toBeVisible();
  });

  test('should display intro paragraph with Reaktor link', async ({ page }) => {
    await page.goto('/about');
    const intro = page.locator('.intro');
    await expect(intro).toBeVisible();
    await expect(intro).toContainText("I design things, build things");

    const reaktorLink = intro.locator('a', { hasText: 'Reaktor' });
    await expect(reaktorLink).toHaveAttribute('href', 'https://reaktor.com');
  });

  test('should display Experience section with table', async ({ page }) => {
    await page.goto('/about');

    const experienceHeading = page.locator('h2', { hasText: 'Experience' });
    await expect(experienceHeading).toBeVisible();

    const table = page.locator('.experience-table');
    await expect(table).toBeVisible();

    // Check table headers
    await expect(page.locator('th', { hasText: 'Date' })).toBeVisible();
    await expect(page.locator('th', { hasText: 'Company' })).toBeVisible();
    await expect(page.locator('th', { hasText: 'Role' })).toBeVisible();

    // Check at least one row of experience data
    await expect(page.locator('td', { hasText: 'Reaktor' })).toBeVisible();
    await expect(page.locator('td', { hasText: 'Senior Product Designer' })).toBeVisible();
  });

  test('should display How to reach me section', async ({ page }) => {
    await page.goto('/about');

    const section = page.locator('.section', {
      has: page.locator('h2', { hasText: 'How to reach me' }),
    });
    await expect(section).toBeVisible();

    // Every link to the contact page opens the dialog instead
    await expect(section.locator('a[href="/contact"]:not([data-contact-trigger])')).toHaveCount(0);

    // Contact me falls back to the contact page without JavaScript (the dialog is
    // covered in contact-dialog.spec.ts); LinkedIn and GitHub open in a new tab
    await expect(section.locator('a.button', { hasText: 'Contact me' })).toHaveAttribute('href', '/contact');
    const linkedinLink = section.locator('a.button', { hasText: 'LinkedIn' });
    await expect(linkedinLink).toHaveAttribute('href', 'https://www.linkedin.com/in/ronihelppi/');
    await expect(linkedinLink).toHaveAttribute('target', '_blank');
    const githubLink = section.locator('a.button', { hasText: 'GitHub' });
    await expect(githubLink).toHaveAttribute('href', 'https://github.com/ronijaakkola');
  });

  test('marks About as the current section in the nav', async ({ page }) => {
    await page.goto('/about');
    await expect(page.locator('nav[aria-label="Main"] a[aria-current="page"]')).toHaveAttribute('href', '/about');
  });

  test('should navigate to about page from header link', async ({ page }) => {
    await page.goto('/');

    const aboutLink = page.locator('.nav-link', { hasText: 'About' });
    await aboutLink.click();

    await expect(page).toHaveURL('/about');
    await expect(page).toHaveTitle(/About — Roni Helppi/);
  });

  test('should have proper HTML structure', async ({ page }) => {
    await page.goto('/about');

    await expect(page.locator('main.main')).toBeVisible();
    await expect(page.locator('.about-layout')).toBeVisible();
    await expect(page.locator('.about-layout .hero')).toBeVisible();
    await expect(page.locator('.section').first()).toBeVisible();
  });

  test('should display experience table in stacked layout on narrow mobile', async ({ page }) => {
    // Set narrow mobile viewport (below 400px breakpoint)
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/about');

    // Table headers should be visually hidden on mobile (but accessible to screen readers)
    const tableHeaders = page.locator('.experience-table thead');
    await expect(tableHeaders).toHaveCSS('position', 'absolute');
    await expect(tableHeaders).toHaveCSS('width', '1px');
    await expect(tableHeaders).toHaveCSS('height', '1px');

    // Experience data should still be visible
    await expect(page.locator('.company-cell', { hasText: 'Reaktor' })).toBeVisible();
    await expect(page.locator('.role-cell', { hasText: 'Senior Product Designer' })).toBeVisible();
    // Scope to the Reaktor row's date so the assertion stays unique
    // (the Gofore row also ends in 08/2022)
    const reaktorRow = page.locator('tr', { hasText: 'Reaktor' });
    await expect(reaktorRow.locator('.date-cell time')).toHaveAttribute('datetime', '2022-08');
  });
});

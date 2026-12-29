import { test, expect } from '@playwright/test';

// The alternates are only drawn when the subset font kept them: a font without
// a feature ignores the CSS silently.
for (const [letter, feature] of [['I', 'cv08'], ['l', 'cv05'], ['6', 'cv03'], ['9', 'cv04'], ['u', 'cv06']]) {
  for (const tag of ['p', 'button']) {
    test(`Inter draws its alternate ${letter} (${feature}) in a ${tag}`, async ({ page }) => {
      await page.goto('/');
      const draw = async (features: string) => {
        await page.evaluate(
          async ([tag, letter, features]) => {
            document.querySelector('#specimen')?.remove();
            const el = document.createElement(tag);
            el.id = 'specimen';
            el.textContent = letter;
            // Fixed box and colours: only the letter's shape can differ
            el.style.cssText =
              'all: revert-layer; position: fixed; inset: 0 auto auto 0; z-index: 9999; width: 120px; height: 120px;' +
              'margin: 0; padding: 0; border: 0; border-radius: 0; transition: none; animation: none;' +
              'background: #fff; color: #000; font-family: Inter; font-size: 96px; line-height: 120px;';
            if (features) el.style.fontFeatureSettings = features;
            document.body.append(el);
            await document.fonts.load('96px Inter', letter);
          },
          [tag, letter, features],
        );
        return page.locator('#specimen').screenshot();
      };
      const plain = await draw('normal');
      const asSet = await draw('');
      expect(asSet.equals(await draw(`"${feature}"`)), 'the site turns the feature on').toBe(true);
      expect(asSet.equals(plain), 'the font has the alternate').toBe(false);
    });
  }
}

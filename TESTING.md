# Testing Documentation

This project uses a comprehensive test setup to ensure code quality, accessibility, and performance.

## Test Stack

- **Vitest** - Unit and integration tests
- **Playwright** - End-to-end browser tests
- **axe-core** - Accessibility testing
- **Lighthouse CI** - Performance, accessibility, SEO, and best practices validation
- **@astrojs/check** - TypeScript validation for Astro files

## Running Tests

```bash
# Run unit tests (excludes build validation tests)
npm test

# Run unit tests in watch mode
npm run test:watch

# Run unit tests with UI
npm run test:ui

# Build the project
npm run build

# Run build validation tests (requires build first)
npm run test:build

# Run E2E tests (requires build first)
npx playwright test

# Run E2E tests in UI mode
npx playwright test --ui

# Run type checking
npm run check
```

**Note:** Build validation tests are excluded from the main `npm test` command because they require the project to be built first. Run them separately after building with `npm run test:build`.

## Test Structure

```
├── src/
│   ├── lab/
│   │   ├── schema.test.ts                    # Lab metadata schema tests
│   │   ├── index.test.ts                     # Lab registry (slug, sort, published, neighbours) tests
│   │   ├── completeness.test.ts              # Every demo folder has its index.tsx; every published demo its preview.mp4 and poster.webp, every demo with a phone layout its poster-phone.webp
│   │   ├── expanding-search/machine.test.ts  # Search state machine (idle → expanding → loading → results)
│   │   ├── expanding-search/mockSearch.test.ts # Fake result ranking
│   │   ├── listening-pill/machine.test.ts    # Mic tap-or-hold state machine (tap toggles, a hold listens until release)
│   │   ├── listening-pill/fakeVoice.test.ts  # Scripted voice: words heard and loudness over time, smoothing that ignores the frame rate
│   │   └── dialkit-stub.test.ts              # Production DialKit stub tests
│   ├── utils/
│   │   ├── remark-obsidian-images.test.ts    # Remark plugin tests
│   │   ├── rehype-table-scroll.test.ts       # Tables get a scroll wrapper
│   │   ├── rehype-article-images.test.ts     # Markdown pictures get the article widths and sizes
│   │   ├── content-slugs.test.ts             # Filenames that would share one slug
│   │   ├── llm-markdown.test.ts              # Markdown bodies made ready for llms-full.txt
│   │   ├── sortByDate.test.ts                # Date sorting tests
│   │   ├── readTime.test.ts                  # Read time calculation tests
│   │   ├── title.test.ts                     # Title extraction tests
│   │   ├── page-title.test.ts                # Browser title: page name, then the site name; home is the site name alone
│   │   ├── hero-swap.test.ts                 # Hero pill swap: which pill changes next, and to which picture
│   │   ├── showcase.test.ts                  # Selected work row: curated pictures only, orders that keep a project's pictures apart
│   │   └── page-lifecycle.test.ts            # onPage: once per page, teardown before next
│   ├── data/
│   │   └── years.test.ts                     # About page experience years from date ranges
│   ├── og/
│   │   └── card.test.ts                      # Social thumbnails: path, title size steps, PNG size, padding kept clear for long titles
│   └── content/
│       └── authoring.test.ts                 # Content authoring checks: relative hero paths, one slug per file (schemas are validated by the build)
└── tests/
    ├── build/
    │   └── output.test.ts                    # Build validation tests
    └── e2e/
        ├── home.spec.ts                      # Home page E2E tests
        ├── about.spec.ts                     # About page E2E tests
        ├── writing.spec.ts                    # Writing pages E2E tests (incl. Copy post binds once per page, copy button motion)
        ├── logo.spec.ts                      # Header logo: mark and name, same look on every page, drawing on hover and focus, intro on a full load only, reduced motion, phone
        ├── navigation.spec.ts                # Current-section nav pill, back links, nav shrink and screen edges on scroll, a link followed mid-scroll opening the new page at its top, status bar tint strip on touch screens
        ├── contact-dialog.spec.ts            # Contact dialog: button, C key, scrim click, bottom sheet on phones and its drag handle
        ├── projects.spec.ts                   # Project pages E2E tests
        ├── lab.spec.ts                       # Lab list, demo pages, markdown write-up, preview video, preview→demo handoff, stage capture mode, React waiting for the poster, demo code fetched on hover/focus, DialKit absence, demo titles keeping words whole on narrow phones (a word longer than the line still breaks), expanding search demo and its phone layout (portrait stage, 16px text, keyboard put away on search, 16px input on every touch screen), icon tabs demo, product options demo (motion by pointer but not by key, the drawing still when the model changes and moving with the quantity, presses through the highlight, one number read out, fits every stage size)
        ├── 404.spec.ts                       # Error page tests
        ├── accessibility.spec.ts             # Accessibility tests (axe-core)
        ├── inter-alternates.spec.ts          # Inter's alternate I, l, 6, 9 and u: on in text and buttons, and present in the subset font
        ├── layout-shift.spec.ts              # Nothing moves on its own: copy buttons keep their width, ?filter= links are filtered before scripts load, the lightbox box is sized before its picture arrives and its arrows stay put between pictures
        └── mobile.spec.ts                    # Mobile/tablet viewport tests
```

## What's Tested

### Unit Tests (253 tests)
- **Remark Plugin** (16 tests): Obsidian image syntax transformation
- **Article images** (3 tests): markdown pictures that Astro processes get widths and sizes, others are left alone
- **Content Authoring** (1 test): post hero images use relative paths. The collection schemas themselves are validated by `astro build` / `astro check` against the real content
- **Utility Functions** (41 tests): sortByDate, readTime, title extraction, the home project row order, the hero pill swap, experience years
- **Lab completeness** (1 test per demo folder + 1 per published demo): each `meta.ts` has a component LabStage can load, and each published demo has its preview assets in `public/` and a line for search results
- **llms-full.txt markdown** (6 tests): headings, embeds and links are adapted, fenced code is left as written
- **Social thumbnails** (8 tests): the card is a 1200×630 PNG, draws the title and the section, steps the title size down for long titles and keeps its padding clear

### Build Validation Tests (69 tests)
- HTML structure and file generation
- Dynamic route generation for posts, projects and Lab demos (including that a demo's `post` names a built post)
- Image path validation
- Image sizes: every picture in a post or project comes in several widths, and no `sizes` attribute uses a CSS variable (browsers drop it)
- No page or stylesheet loads a font from Google
- DOCTYPE and tag closure validation
- Favicons: the SVG carries its dark-scheme colours, the `.ico` and touch icon exist
- Titles: each kind of page is shared under its own name (`og:title`, `twitter:title`) and titled `<name> | Roni Helppi` in the browser
- Social thumbnails: every post, project and Lab demo page names its own generated card in `og:image` and `twitter:image`, and that PNG was built at 1200×630; every other page shares the generated site card
- Search and agent metadata: `lastmod` in the sitemap matches each page's own dates, `llms.txt` and `llms-full.txt` list every post, project and demo, one Person in the structured data, breadcrumbs by title, the 404 page `noindex`
- Hidden pages (`src/pages/hidden/`): every one marked `noindex`, left out of the sitemap, without the site header and footer, listed at `/hidden` under its own title, and linked from no page outside `/hidden`

### E2E Tests (316 tests)
- **Home Page** (23 tests): Navigation, content display, the hero pills (three different pictures, one swaps at a time, the first soon after load, none under reduced motion), the Selected work row (new order per visit, projects kept apart), the Lab card's tabs keeping each label on one line on 320–375px phones, current-section marking
- **About Page** (12 tests): Content sections, responsive table layout
- **Post Pages** (16 tests): Post rendering, dates, markdown, back navigation, the copy buttons' swap to "Copied" (icon morph, label from above, fade only under reduced motion, a second click restarts the two seconds)
- **Project Pages** (15 tests): Project rendering, images, tags, team info
- **404 Page** (9 tests): Error page display and navigation
- **Navigation** (5 tests): Current-section pill across pages, back links, nav shrink on scroll, a link followed mid-scroll opening the new page at its top with the nav shown, the solid strip iOS Safari reads to colour the status bar area
- **Logo** (7 tests): The mark on its tile beside the name, the same look on home and elsewhere, the h drawn on hover and keyboard focus, the intro on a full page load but not on in-site navigation, reduced motion, the mark standing in for the name on phones
- **Contact dialog** (16 tests): Opening from the button, About's Contact me button, the C key and the mobile menu; closing and focus return; the exit animation on the close button and the scrim (none on Escape or under reduced motion); the phone sheet's drag handle (drag or flick down to close, by mouse and by touch; a short drag settles back)
- **Accessibility** (8 tests): WCAG compliance via axe-core on all pages
- **Layout shift** (5 tests): Copy buttons, shared project filter links, lightbox picture size and arrows
- **Inter alternates** (10 tests): The I, l, 6, 9 and u alternates are switched on in text and in buttons, and the font file has them
- **Mobile/Tablet** (27 tests): Responsive layout validation at 375px and 768px viewports, the mobile menu scrolling to its last links on a phone held sideways (667×375), card border frame (single `::after` border, integer geometry)

## Testing Flow

| Stage | What Runs | Purpose |
|-------|-----------|---------|
| **Commit** | Type check + Unit tests | Fast feedback, catch obvious errors |
| **Pull request to master** | Type check, unit, build, build validation, E2E | Required CI gate before merge |
| **Pull request to master (optional)** | Lighthouse CI | Early signal for performance/accessibility/SEO regressions without blocking merge on flaky runs |
| **Push to master** | Type check, unit, build, build validation, E2E, deploy | Final verification before GitHub Pages deployment |

## CI/CD

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs on pull requests and pushes to `master`:

1. **test** job: Type checking, unit tests, build, build validation tests, E2E tests
2. **lighthouse** job (pull requests only, optional): Lighthouse CI quality validation
3. **deploy** job (pushes to `master` only, after test passes): GitHub Pages deployment

### Branch protection

To actually stop broken E2E suites from landing on `master`, require the `test` job in GitHub branch protection for `master`. The workflow now exposes that same required test job on pull requests before merge and on pushes before deploy.

### Lighthouse CI

Lighthouse CI now runs during PR validation instead of deploy-time verification:

- **Performance**: >= 90/100 (threshold accommodates CI variance)
- **Accessibility**: 100/100
- **Best Practices**: 100/100
- **SEO**: 100/100

It audits the five main pages plus one project, one post and one Lab demo, because those templates load different images and scripts.

Configuration is in `lighthouserc.json`. Assert category scores only; the `lighthouse:recommended` preset adds strict per-audit assertions that fail on CI variance.

## Pre-commit Hook

The pre-commit hook (via Husky) runs before every commit:

```bash
npm run check && npm test
```

This ensures type errors and unit test failures are caught before commits.

## Local Gotchas

- **Preview server.** Astro 7's `astro preview` runs as a daemon and Playwright reuses it locally, so a stale or stray daemon serves old `dist/` or leaves nothing on 4321 (it may sit on 4322). After every build, run `npx astro preview stop` before `npx playwright test`; "webServer exited early" on a first run is the daemon starting, so re-run once. If your element is in `dist/*.html` but missing in the test DOM, the server is stale. The server on 4321 can also belong to another worktree, and Playwright reuses it without checking: confirm with `lsof -a -p $(lsof -tiTCP:4321 -sTCP:LISTEN) -d cwd` before trusting a red or green run. When it is another worktree's, leave it running and use a spare port: a temporary config at the repo root that spreads `playwright.config.ts` and overrides `use.baseURL` and `webServer` (`npx astro preview --port 4332`, `reuseExistingServer: true`), run with `--config`.
- **Stale styles in the dev server.** After an edit, the dev server can keep serving a component's old `<style>` module, even though the page's HTML is new. If the layout doesn't change, `curl` the `?astro&type=style` URL. If it shows the old rules, restart the dev server.
- **Markdown plugin edits** need a clean build, because the content layer caches rendered entries: `rm -rf .astro dist node_modules/.astro && npm run build`. The plugin's unit tests turn green while the built page still lags.
- **Reading results.** Judge a run by its exit code or by grepping `passed|failed|flaky` (for `npm run check`, `^- [0-9]+ error`: its summary spreads over several lines, so `tail` can hide the error count), and check that the count went up after adding a test. Chain a push after tests with `&&`, never `;`.
- **Fresh worktrees** need a real `npm ci` (Astro will not build through a symlinked `node_modules`) and `npx playwright install chromium`. Run the install again after a pull bumps Playwright.
- **Scratch scripts** that import repo dependencies (`@playwright/test`, `sharp`, `motion`) only resolve from inside the repo. Put them in `test-results/` (gitignored; the next Playwright run clears it).
- **Measure motion in headless Playwright.** A background Chrome tab is hidden, so transitions finish instantly there.
- **Roughness reported from a phone.** Before tuning anything, measure the gaps between animation frames on that phone, with a plain CSS-animated box as the control. The product options highlight got three fixes before its frames were measured: the phone drew the plain box at 24 fps too, while the simulator and Mac showed 60.
- **Client-side navigation and page scripts.** After clicking a link, the router updates the URL before the new page's scripts run on `astro:page-load`. A test that exercises page scripts right after navigating waits for `html:not(.is-navigating)` first (BaseLayout drops the class in the same dispatch), as `heading-rail.spec.ts` does.
- **Smooth scroll across a navigation.** `html` scrolls smoothly, and Playwright's own scroll into view before a click starts a smooth scroll too. A click that lands mid-scroll used to carry the scroll into the next page (BaseLayout now stops it on `astro:before-preparation`). Locally the page is fetched before the scroll ends, so it hid in a full run and showed up only in CI. To reproduce, start a smooth scroll and follow a link before it ends, as `navigation.spec.ts` does.
- **The home page's project row moves.** Playwright won't click an element that never settles. Hover `.project-marquee` first (pointing at it stops the row), or start from the projects grid.
- **Sandboxes without outside network.** The theme test that expects no console errors fails where the analytics host (`gc.zgo.at`) is blocked, on master too. Check the error is `ERR_TUNNEL_CONNECTION_FAILED` before chasing it.
- **Server-only modules in page scripts.** `npm run check` passes when a page `<script>` imports a value from a module that uses `node:fs` or `astro:assets` (`src/utils/hero-pictures.ts`); it only fails in the browser console. Import types from such a module, and keep values a script shares with the server in a plain module (`src/utils/hero-swap.ts`).
- **`sharp().extract().stats()` measures the whole image.** `stats()` reads the input, not the pipeline, so cut the region to a buffer first and take the stats of that (`src/og/card.test.ts`).
- **Vitest 5 `--reporter=json`** writes to `.vitest/json/output.json` instead of stdout; pass `--outputFile` to choose the path.

## When Tests Fail

When a test fails, **think before you act**:

1. **Diagnose first** - Read the failure message and understand what the test is asserting. Is the test catching a real bug, or is the test outdated?
2. **Fix the implementation, not the test** - The default assumption should be that the test is correct and the implementation is broken. Only update a test if:
   - You are intentionally changing behavior as part of a feature
   - The test is genuinely wrong (testing the wrong thing, flawed assertion)
   - The test is testing implementation details that legitimately changed
3. **Never silently weaken tests** - Do not lower thresholds, remove assertions, or broaden expected values just to make tests pass. If a threshold needs changing, justify it explicitly.

### Red/Green Testing for New Features

When building new features, follow the red/green approach where applicable:

1. **Red** - Write or update tests that describe the expected behavior. Run them and confirm they fail.
2. **Green** - Implement the feature until the tests pass.
3. **Refactor** - Clean up the implementation while keeping tests green.

This applies naturally to unit tests and E2E tests for well-defined behavior. Skip this for exploratory or visual work where the behavior isn't known upfront.

## Adding New Tests

### Unit Tests
Create `.test.ts` files next to the code you're testing:
```typescript
import { describe, it, expect } from 'vitest';

describe('My Feature', () => {
  it('should work correctly', () => {
    expect(true).toBe(true);
  });
});
```

### E2E Tests
Create `.spec.ts` files in `tests/e2e/`:
```typescript
import { test, expect } from '@playwright/test';

test('my test', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
});
```

### Accessibility Tests
Add axe-core assertions to E2E tests:
```typescript
import AxeBuilder from '@axe-core/playwright';

test('should have no accessibility violations', async ({ page }) => {
  await page.goto('/my-page');
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
```

## Notes

- E2E tests require the project to be built first (`npm run build`)
- Playwright tests run against the preview server (`npm run preview`)
- Vitest excludes the `tests/e2e/` directory to avoid conflicts with Playwright
- Accessibility tests wait 700ms for cascade animations to complete
- Mobile tests use viewport sizes: 375x667 (phone), 768x1024 (tablet)
- All tests run in CI before deployment
- CI only runs on pushes to master (pre-commit hook handles local validation)

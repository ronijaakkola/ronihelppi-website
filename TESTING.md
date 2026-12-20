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
│   │   ├── content-slugs.test.ts             # Filenames that would share one slug
│   │   ├── sortByDate.test.ts                # Date sorting tests
│   │   ├── readTime.test.ts                  # Read time calculation tests
│   │   ├── title.test.ts                     # Title extraction tests
│   │   ├── hero-swap.test.ts                 # Hero pill swap: which pill changes next, and to which picture
│   │   ├── showcase.test.ts                  # Selected work row: curated pictures only, orders that keep a project's pictures apart
│   │   └── page-lifecycle.test.ts            # onPage: once per page, teardown before next
│   ├── data/
│   │   └── years.test.ts                     # About page experience years from date ranges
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
        ├── navigation.spec.ts                # Current-section nav pill, back links, nav shrink and screen edges on scroll, status bar tint strip on touch screens
        ├── contact-dialog.spec.ts            # Contact dialog: button, C key, scrim click, bottom sheet on phones and its drag handle
        ├── projects.spec.ts                   # Project pages E2E tests
        ├── lab.spec.ts                       # Lab list, demo pages, markdown write-up, preview video, preview→demo handoff, stage capture mode, React waiting for the poster, demo code fetched on hover/focus, DialKit absence, demo titles keeping words whole on narrow phones (a word longer than the line still breaks), expanding search demo and its phone layout (portrait stage, 16px text, keyboard put away on search, 16px input on every touch screen), icon tabs demo
        ├── 404.spec.ts                       # Error page tests
        ├── accessibility.spec.ts             # Accessibility tests (axe-core)
        ├── layout-shift.spec.ts              # Nothing moves on its own: copy buttons keep their width, ?filter= links are filtered before scripts load, the lightbox box is sized before its picture arrives and its arrows stay put between pictures
        └── mobile.spec.ts                    # Mobile/tablet viewport tests
```

## What's Tested

### Unit Tests (225 tests)

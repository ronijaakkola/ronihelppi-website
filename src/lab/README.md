# Lab

Small React prototypes shown at `/lab`. Each demo is one folder here.

## Adding a demo

1. Create `src/lab/<slug>/` with:
   - `meta.ts` — default-exports the metadata (`title`, `date`, `published`,
     optional `description` (shown under the demo), `tags`, `aspectRatio` like `"16 / 9"`,
     `phoneAspectRatio`, `requiresPointer`, `post`). See `schema.ts`. The folder name is the slug.
   - `index.tsx` — default-exports the demo component. It renders inside
     `LabStage`, a `position: absolute; inset: 0` box (clipped by its shell) with a reset font
     and colour; position your content absolutely or fill it with a grid. The stage marks
     itself `data-ready="true"` once the demo has mounted (`stage-contract.mjs`); the
     tests and the recorder wait on that, so a new demo needs no test changes to be detected.
     A root that centres with `display: grid; place-items: center` also needs
     `grid-template-columns: 100%`: an auto column sizes to the longest unwrapped line of
     text, and the demo is then centred in that column and drifts off the stage. Headings
     inside a demo start at `h2`, as the page already has the `h1`.
   - `styles.module.css` — CSS Modules keep each demo's styles to itself.
   - Controls of the demo itself (a slider that sets how many tabs it has) go in
     `<LabControls>` (`LabControls.tsx`): a bar along the bottom of the stage. Its
     `<LabSlider>` is a labelled range drawn the same in every browser. The bar lies over the stage,
     so centre the demo in the whole stage, and recordings leave it out.
   - `description.md` (optional) — a long-form write-up rendered under the
     stage, after the short `description` and the "Read the post" link. See
     "Writing a description" below.
2. Render the preview. Build and start the preview server
   (`npm run build && npm run preview`), then:
   `npm run lab:record -- <slug> "Balances@0.5,Billing@1.3" --duration 4`
   Steps are `<button or label text>@<seconds>`; add `~<seconds>` to hold a press
   (`"Press me@0.5~0.3"`), `type:<text>@<s>` to fill the stage's search box
   and press Enter, `hover:<text>@<s>` to hover a button, `key:<Key>@<s>` to
   press a key (e.g. `key:ArrowDown`). Demos that fake
   latency with `setTimeout` need `--timers` so the timer runs on the virtual
   clock too. The recorder steps a virtual clock at 60fps and
   screenshots the stage at 2x, so the clip is smooth regardless of machine
   load, then writes `public/lab/<slug>/preview.mp4` and `poster.webp`.
   For demos that need real input (drag, scroll), screen-record instead and run
   `npm run lab:preview -- <slug> recording.mov`.
   Keep the exact command in the list below so the clip can be re-rendered
   after a visual change without guessing the timings.
3. To see it before it is published, open `/dev/lab/<slug>` on the dev server.
4. If the demo is too small to use on a phone, give it a phone layout (see
   "Phone layout" below).
5. Set `published: true`. Unpublished demos are excluded from every page.

`npm test` (`completeness.test.ts`) fails when a `meta.ts` has no `index.tsx`, or
a published demo is missing `preview.mp4` or `poster.webp`, naming the slug and
the missing file. `npm run test:build` also fails when `post` names a writing
entry that was not built. The preview paths come from `preview-assets.mjs`;
the pages, scripts and tests all read them from there.

Animations: `motion/react`, or CSS transitions for simple colour and opacity
changes. `lab:record` steps `requestAnimationFrame` and CSS transitions, so both
record at their real speed; `setTimeout` needs `--timers`. Motion would also run
`opacity` and `filter` as browser animations on the wall clock, so the recorder
deletes `Element.prototype.animate` and Motion falls back to the frame loop. Each
demo is its own lazy chunk, so Motion is only downloaded by demos that import it.

Keep a `whileHover` prop on an element for as long as it is mounted. When the prop
goes to `undefined` while the pointer is over the element (a tab that becomes
active on click), Motion leaves the hover values on it after the pointer leaves.
Give the state that should not react a target equal to its resting values
(`icon-tabs/IconTabs.tsx`).

When animated sizes must add up to a fixed total (tabs trading width in a flex
row), animate all but one and let that one take what is left (`flex: 1 1` on the
active tab in `icon-tabs/IconTabs.module.css`). Animated on their own they miss
the total: Chromium drops what is finer than a 64th of a pixel from each value,
and a change that starts mid-move puts three sizes on two clocks. The siblings
after them then shift, by a whole drawn pixel where the row sits on a half pixel.

React and the demo load after the stage's poster (`client:after-poster`,
`after-poster-directive.ts`), because the poster is the page's largest paint.
Pointing at or focusing a link to a demo downloads them early (`warm-demo.ts`,
production builds only).

## Phone layout

A demo that scales down with the stage ends up too small to touch on a phone.
Set `phoneAspectRatio` in `meta.ts` (portrait, e.g. `'4 / 5'`): viewports up to
600px then get a stage of that shape, and nothing else changes. The demo's root
uses `container-type: size` and switches layout in
`@container (max-aspect-ratio: 1 / 1)`, so it follows the stage's shape, and the
4:3 recording is untouched. In that layout use fixed sizes a thumb can hit: 16px
text and 44px targets. See `expanding-search`.

A text input is 16px or more on every touch screen, tablets included, because
iOS Safari zooms the page when a smaller one is focused: pin the size under
`@media (pointer: coarse)`, not only in the phone layout.

The page shows a poster of that layout on phones. Render it with
`npm run lab:record -- <slug> --phone-poster` (writes `poster-phone.webp`) after
any visual change to the idle state; `npm test` fails when it is missing.

A text input also has the on-screen keyboard to deal with: it covers the lower
half of the screen while the input has focus. Blur the input when the demo
moves on to showing something, and do not refocus it by script on touch
devices.

## Recording commands

The clips in `public/lab/` were rendered with these commands (production build,
preview server running). If a Lab card shows a doubled border, check the clip
before the CSS: sample the poster's outer pixels with `sharp(...).raw()`. A
light ring there means the frame was baked into the media.

- `npm run lab:record -- sliding-tabs "Albums@0.4,Places@1.2,Photos@2.0,People@2.8,Albums@3.6,Places@4.4,Photos@5.2" --duration 6.6 --width 480 --dpr 4`
- `npm run lab:record -- icon-tabs "Calendar@0.5,Notes@1.3,Photos@2.1,Music@2.9,Inbox@3.7" --duration 4.6 --width 480 --dpr 4`
- `npm run lab:record -- expanding-search "type:berry@0.5,key:ArrowDown@2.0,key:ArrowDown@2.4,key:ArrowDown@2.8,key:ArrowDown@3.1,key:ArrowUp@3.7,key:ArrowUp@4.1,key:Enter@4.6" --duration 5.4 --timers --width 480 --dpr 4`
- `npm run lab:record -- expanding-search --phone-poster`
- `npm run lab:record -- detaching-accordion "Where to stay@0.5,Coming back@1.7,Coming back@2.9,Getting there@3.7,Getting there@4.9" --duration 5.8 --width 480 --dpr 4`
- `npm run lab:record -- listening-pill "Dictate@0.5,Dictate@4.3" --duration 5.6 --timers --width 480 --dpr 4`
- `npm run lab:record -- product-options "Cooled@1.2,Drive@2.0,Geared@2.8,+@3.6,+@4.0,+@4.4,−@5.2,−@5.5,−@5.8,Standard@6.5" --duration 7.4 --width 1200 --dpr 2`
- `npm run lab:record -- product-options --phone-poster`

## Writing a description

`meta.description` stays a one-liner: it is shown on the demo page and doubles as
the SEO meta description. Most demos leave it out and give `meta.seoDescription`
instead: one line for search results, link previews and `llms.txt` that is not
shown on the page. A published demo needs one of the two. For anything longer, add `src/lab/<slug>/description.md`.
When the file exists the page renders it beneath the stage inside the same
`.prose-content` styles the writing posts use; when it is absent nothing changes.

The file goes through the same markdown pipeline as `content/posts`, so
headings (with anchor links), paragraphs, fenced code blocks with a language
tag, external links (opening in a new tab) and `![[file|Caption|WxH]]` embeds all
behave as in a post. Write body copy only, no frontmatter and no top-level `# title`
(the page already has one). A couple of plain paragraphs is fine; if you do add
sections, start them at `##`.

Caveats:
- Image embeds resolve relative to the markdown file, so a `![[still.jpg]]`
  must live in `src/lab/images/` (not `content/images/`). Videos are served
  from `/images/`, so `.mp4` embeds still go in `content/images/` with a poster.
- `[toc]` works but is usually overkill here; the heading rail from posts is not
  rendered on demo pages.
- The "Copy post" button, read time and `.md` mirror are post-only features.

## Tuning with DialKit

Import `useDialKit` from `dialkit` inside a demo; the panel appears in `astro dev`
only. Production builds alias `dialkit` to `dialkit-stub.ts`, which returns each
control's default, so the defaults in code are what ships. Copy tuned values
back into the config by hand.

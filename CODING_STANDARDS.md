# Coding standards

Review rules for this repo. A reviewer checks the diff against every rule and flags each violation by the rule's heading. Each rule exists because an agent once got it wrong; the **Why** line names the incident.

Only judgement calls belong here. A mistake a tool can catch deterministically (a fixed pattern, a missing file, a banned API) gets a test, lint rule or hook instead. Tooling and environment gotchas go to `TESTING.md` or the README beside the code.

**Adding a rule:** the heading states the behaviour the reviewer should see in the diff. One to three lines say what to check, then **Why** gives the incident (with a PR number when there is one). File it under the matching area. If a rule already covers the mistake, sharpen that rule instead of adding a near-duplicate. Delete a rule once a check enforces it or the code it names is gone.

## Interaction and accessibility

### `:focus-visible` gets the same feedback as `:hover`
Every `:hover` rule that changes colour, underline or background lists `:focus-visible` beside it. Outline and radius stay in their own focus-visible rule.
**Why:** keyboard users got no feedback on links that changed on hover.

### Focusable items in a flex column hug their content
A link or button in a flex column gets `width: fit-content`, so its focus outline wraps the text, not the column.
**Why:** focus rings stretched across the whole container.

### Hover motion is gated to hover-capable pointers
Hover effects that move, scale or would stick after a tap sit inside `@media (hover: hover)` (Lab demos use `(hover: hover) and (pointer: fine)`). Tap targets in Lab demos reach a 44px hit area.
**Why:** sliding tabs shipped ungated hover and 34px tabs (#117 review).

### Focus handed back by script rings only after keyboard use
A dialog or menu that moves focus on open or close calls `focusByScript()` (`src/utils/focus-by-script.ts`), not `.focus()`, so the ring shows only when the keyboard was the last input.
**Why:** iOS Safari ringed About's Contact me button after the contact sheet was closed by touch.

### Text inputs are 16px or more on touch screens
An `input`, `textarea` or `select` computes to at least 16px wherever the pointer is coarse, at every viewport and stage size, not only on phones. iOS Safari zooms the page when a smaller one is focused. A control that scales with its container pins the size under `@media (pointer: coarse)`.
**Why:** expanding search scaled its input to 9px on phones; the phone layout fixed that and left tablets and phones on their side at 14px, and the user asked for zoom on focus never to happen (#162).

### Lists you pick from work with the arrow keys
A result list or option set supports Up/Down, Home/End and Escape behind one tab stop. Keyboard position comes from the focused item, never from hover state. A `type="search"` input that must keep its value calls `preventDefault` on Escape, because Chrome clears it natively.
**Why:** expanding search shipped Tab-only, then started arrow navigation from the hovered row (#125).

### Key handlers leave modified keys to the browser
A handler that takes over arrows, Home or End returns early when Alt, Ctrl, Meta or Shift is held, before `preventDefault`.
**Why:** the icon tabs' arrow handler cancelled Alt+Left (back) and switched tab instead (code review, Dec 2026).

### Keyboard-mode state is cleared by the pointer too
A flag that follows `:focus-visible` (to skip animation, show a ring or a tooltip) is also cleared on `pointerdown`, not only on focus and blur. Safari does not move focus to a button on click, so no focus event arrives.
**Why:** after one arrow-key switch, the icon tabs would have stayed instant for every later click in Safari (code review, Dec 2026).

### A "nothing changed" check over a list compares its length
A state update skipped because every item of the old list equals the new one also checks that the lists are the same length. `prev.every((v, i) => v === next[i])` is true when `next` has grown.
**Why:** the icon tabs kept their old label measurements when the slider added a sixth tab, so that tab never showed its label (Dec 2026).

### A clamped selection is compared with the stored one
When a stored index is clamped for display (the list got shorter), a "this one is already selected" early return compares with the stored index, not the clamped one.
**Why:** with the icon tabs' sixth tab selected and then taken away, clicking the tab that took over stored nothing, so the sixth came back selected when the slider went up again (code review, Dec 2026).

### Hand-drawn controls stay visible in forced colors
A control drawn only with backgrounds and `box-shadow` (a custom range, a ring after `outline: none`) has a `@media (forced-colors: active)` rule that draws it with system colours.
**Why:** the Lab slider's track, thumb and focus ring all vanished in Windows High Contrast (code review, Dec 2026).

### Keyboard actions skip the animation
A shortcut or arrow-key handler changes state at once; the fade or slide stays on the pointer path. Check that a handler shared by a button and a key does not animate for both.
**Why:** the lightbox arrow keys ran the 150ms-out, 300ms-in crossfade the buttons use, so each keypress waited through a fade before the next image showed (motion review, Dec 2026).

### A button that reaches its limit keeps focus
A button that its own press can turn off (a stepper at its last value) uses `aria-disabled` and ignores the press, not the native `disabled` attribute.
**Why:** the product options stepper went `disabled` at 1 and 5 and dropped keyboard focus to the page (review, Dec 2026).

### Selected state survives forced colours
A selection shown only by `background` or `box-shadow` also has a border or a transparent `outline`, which forced colours paint.
**Why:** the chosen model in product options looked like every other row in high contrast mode (review, Dec 2026).

### Decoration over a control lets the press through
A highlight, ring or overlay that lies on or slides across something you can press has `pointer-events: none`.
**Why:** the product options highlight swallowed presses on the rows it covered or was passing (review, Dec 2026).

### A live region holds one value at a time
Text that rolls or crossfades inside an `<output>` or `aria-live` element is `aria-hidden`, beside one visually hidden copy of the current value.
**Why:** the product options count read "12" while it rolled from 1 to 2 (review, Dec 2026).

### Matches are shown by emphasis
Mark the matched text (an underline, a weight change) and leave the rest at full contrast.
**Why:** dimming the unmatched letters made non-matching results look like the hits (#125).

### Pull quotes are hidden from screen readers
A pull quote repeats body text, so it is raw `<aside class="pull-quote" aria-hidden="true">` HTML at a section boundary, far from its source sentence. `>` blockquotes are for quoting other sources.
**Why:** a blockquote pull quote is read aloud twice.

### Dimmed text uses a colour token, not opacity
Text that steps back (a muted label, a caption) takes `--color-text-muted` or another palette token, never `opacity`. Each token is checked for contrast in both themes; an opacity is not.
**Why:** the logo at 60% opacity passed in dark but fell to 4.39:1 on the light background, and only axe caught it.

## CSS and layout

### Button rows on phones follow the site's phone pattern
Below 600px a row of buttons goes full width: a two-column grid where the main button takes its own row, the rest pair up, and an odd one out takes a row too (About's "How to reach me", Home's "Elsewhere", the project facts card). Don't switch a row's alignment on phones some other way.
**Why:** the project link buttons were centred on desktop but switched to left-aligned on phones, unlike every other button row; the user spotted it (#147).

### A breakpoint leaves room for fixed-width content
Where a layout holds something that can't shrink, its breakpoint is at least the sum of the column widths, checked at the narrowest width that still uses the wide layout. The narrow layout is checked at 320px.
**Why:** the product options panel covered the 440px drawing between the 620px breakpoint and the 780px the two needed, and its 300px phone drawing was cut off on a 320px screen (review, Dec 2026).

### A scaled SVG thins its strokes itself
An SVG group that animates `scale` keeps its line width by animating `strokeWidth: 1 / scale`, not with `vector-effect: non-scaling-stroke`. Parts faded to `opacity: 0` also get `visibility: hidden`.
**Why:** the zoomed product options drawing stuttered on an iPhone; in WebKit the vector effect took 8ms a frame against 2ms without, and motors at opacity 0 were still painted (user report, Dec 2026).

### A touch pick answers the lift, not the click
Where a tap moves something the user is watching, a touch acts on `pointerup`, after checking the finger is still over the control; mouse and keyboard keep `click`/`change`. Not on `pointerdown`, which would turn a scroll into a pick.
**Why:** iOS Safari sends `click` about 40ms after the finger lifts, so the product options highlight answered late; picking on the lift felt faster on the phone (user report, Dec 2026).

### Element-level defaults don't outrank classes
A global rule on a bare element plus a pseudo-class (`a:focus-visible`) that sets a shape or colour is wrapped in `:where()`, so a class on that element (`.button`) keeps its own value.
**Why:** `a:focus-visible { border-radius: 4px }` squared every link styled as a pill button on keyboard focus.

### A pattern fix covers every occurrence
When a diff fixes a CSS pattern (clipping, borders, stagger delays), `src/` is searched for the same pattern and every copy is fixed in the same change.
**Why:** `overflow: hidden` clipping focus outlines was fixed on some pages and the user found it on three more; #109 and #110 fixed article borders and left the cards broken.

### Text in a flex row keeps its words whole
`.main` sets `overflow-wrap: anywhere`, which lets a flex item shrink to one letter's width. A flex row holding text either wraps before a word would break (`flex-wrap` with the text item at `flex-basis: min-content`) or keeps a short label on one line (`white-space: nowrap`). Check new rows at 320px and 360px as a phone.
**Why:** the Lab title read "Expandin / g search" beside its Source button, and the home Lab card's tabs read "Phot / os", on phones down to 360px wide (viewport audit, Dec 2026).

### Media cards draw their border with `.card-frame`
An element that clips media (`overflow: hidden` + `border-radius` over an image or video) has no `border` of its own. It takes the `card-frame` class, whose `::after` paints the hairline above the media.
**Why:** on WebKit at DPR 3 a 0.5px border on the clipping box thinned at the corners and doubled on fractional edges (#123).

### Browser chrome fixes cite the rule they rely on
A fix for something the browser draws outside the page (iOS Safari's status bar strip, its toolbar tint) names the browser rule it depends on in a comment, taken from a source read for that change. The PR says it is unverified until someone has seen it on a device. Fixed elements can't paint above the viewport: Safari 26 colours the status bar strip from a fixed, full-width element on the top edge with its own solid `background-color` and no `backdrop-filter`.
**Why:** #154 reached the blurred band 100px above the viewport on a guess; nothing painted there, and it only looked fixed in the dark theme.

### Staggered items take their delay from an index
Each item carries its position (`style="--i: 3"`) and the delay is computed from it, so items added later join the cascade.
**Why:** hard-coded `:nth-child(1..5)` delays silently dropped Contact from the mobile menu once Lab was added (#119).

### Skeletons match the content box
A loading placeholder reuses the real row's padding, gap and line height, so the container keeps its height when content arrives.
**Why:** the expanding-search card changed height when results replaced the skeleton (#125).

### One layer animates each entrance
Either a container or its children animate in, not both.
**Why:** the results wrapper and its rows both faded in, which muddied the stagger (#125).

### View-transition clip paths use percentages
`clip-path` shapes on view-transition snapshots give positions and radii in `%`.
**Why:** a px `circle()` covered only half the screen on 2x displays, so the theme wipe stalled mid-way; it was misdiagnosed twice as easing (#116).

### Anchor jumps are offset in one place
The sticky-nav clearance is `scroll-padding-top` on `html`; elements don't add their own `scroll-margin-top` on top of it. A scroll-spy's activation line sits below where a jump lands.
**Why:** headings carried both offsets, so a rail jump landed below the spy's line and the previous section lit up (#147).

### Visibility of primary content has a non-`:has()` path
Content that must become visible (a demo under its poster) is revealed by a state the script sets directly, with `:has()` as an enhancement at most.
**Why:** a `:has()`-only poster fade would leave the demo covered forever where `:has()` is unsupported (#133 review).

## Astro

### Page scripts run once per page
Per-page client logic goes through `onPage` from `src/utils/page-lifecycle.ts`, with no guards or `astro:page-load`/`astro:after-swap` listeners of its own. A setup that binds to `document`/`window`, observers or timers returns a cleanup. Session-wide wiring (document-level delegation) is bound once at the top of the script. `is:inline` scripts that must run before first paint (the BaseLayout theme script, `CascadeAnimation`) cannot import it and keep their window flags. A flag that one of them reads is set by a listener in BaseLayout, which is on every page.
**Why:** the old `init(); addEventListener('astro:page-load', init)` recipe bound "Copy post" twice; Header listened to both `after-swap` and `page-load` and ran its work twice (#132). `CascadeAnimation` bound its own `after-swap` listener, so the entrance replayed on the first client navigation of a session that began on a page without one.

### `transition:persist` sits on an element or a `client:*` island
On an Astro component tag it compiles to a prop the component ignores. Check for `data-astro-transition-persist` in the built HTML.
**Why:** `<Header transition:persist />` never persisted anything, and three comments described a header that did (#132).

### Islands that render only in the browser sit in a server-rendered shell
The shell has the final size (`aspect-ratio`) and a static stand-in such as the poster; the island fills it with `position: absolute; inset: 0`. The stand-in hides from mount state, not a timer.
**Why:** the Lab stage popped in after hydration with three separate snaps and a layout shift (#121).

### Component modules export only components
A `.tsx` file that exports a React component exports nothing else; helpers live in a sibling `.ts`.
**Why:** exporting `hasDemo` from `LabStage.tsx` turned Fast Refresh into full reloads (#134 review).

## Lab demos

### Recorded demos run on a clock the recorder steps
`lab:record` steps `requestAnimationFrame` and CSS transitions, and keeps Motion from handing animations to the browser (it removes `Element.prototype.animate`); a script that steps the clock to measure a demo does the same. A demo that calls `element.animate()` itself can't be recorded. `setTimeout` runs on the wall clock and records wrong unless the clip is made with `--timers`.
**Why:** CSS transitions finished in two frames of the expanding-search clip (#125). The listening pill's fades did the same until the recorder took `animate` away, and the recorder did not step the product options highlight until a review caught it (Dec 2026).

### Styles follow the element that is leaving, not the state flag
A style that must hold while an `AnimatePresence` child is still on screen is keyed to that child being there (`:has()`), not to `aria-expanded` or another flag that flips at once. Step the exit frame by frame with the pointer resting on the control.
**Why:** the detaching accordion's heading rounded its lower corners above a body that was still closing, and the hover fill showed it in the clip (motion review, Dec 2026).

### Layout motion ends on whole pixels, with nothing left to land
Borders and text are painted on whole screen pixels, so a moving row gets a whole-pixel height and its text an offset to match, and joined boxes draw their seam once (fade one line) instead of animating to a `-1px` margin. Check the last frames of the close by reading painted pixels, not `getBoundingClientRect()`.
**Why:** the detaching accordion's seam sat doubled for 200ms, then dropped a pixel on the last frame and took the text below with it; the user spotted it (Dec 2026).

### A drawing moves only for the change it shows
A drawing that gains parts as options are picked is placed by the extent of its largest form, so adding a part fills in around it. Re-centring belongs to the change that alters its size or count, not to every option.
**Why:** the product options motor re-centred on its own outline and slid about 11px each time a model was picked; the user wanted it to move only when the quantity changes (user report, Dec 2026).

### Smoothing in a frame loop uses the frame's delta
A value eased toward a target each frame takes its share from the `delta` that `useAnimationFrame` passes, not a fixed fraction per frame.
**Why:** the listening pill's level moved by 35% a frame, twice as fast on a 120Hz screen as in its 60fps clip (motion review, Dec 2026).

### Shell decoration stays out of the capture
Any new decoration on `[data-lab-shell]` is also switched off under `[data-lab-capture]` in the shell's own stylesheet in `src/pages/lab/[slug].astro`. The recorder only sets the attribute and knows nothing about the shell's internals.
**Why:** the shell's `::after` hairline got baked into every preview clip, so each Lab card drew two borders (#126).

### Demos ship only the chosen variant
Once a variant or tuned value is final, the alternative code paths, their DialKit controls and decision-history comments are removed in the same change. Comments that remain explain what would break.
**Why:** with `lag: false` tuned in, the dead two-spring path stayed until the user asked twice; expanding search needed the same cleanup (#125).

### Demos keep their full motion
A Lab demo has no reduced-motion variant of its own: a visitor who opens a demo has chosen to see it. The list previews already sit on their poster under `prefers-reduced-motion`.
**Why:** the user's stated policy when the Lab was built (#117).

## Tests

### Tests import the code under test
A test never re-declares the schema or function it checks.
**Why:** `config.test.ts` tested a hand-copied schema that had drifted from `content.config.ts` (#130).

### Every assertion can fail
For each new assertion, ask whether it would still pass with the bug present; red-check it by breaking the implementation once.
**Why:** the read-time "strips HTML" test passed whether or not tags were counted (#130).

### Assertions hold regardless of how much content exists
No `if (count > 1)` guards around assertions, and no assertions on authored prose. Cover the missing case with a fixture.
**Why:** Lab prev/next nav has been untested since its check was wrapped in `demoCount > 1` (#117); `description.md` tests broke when the user rewrote their note (#122).

### Generic Lab checks wait on the stage's readiness signal
Mount detection in shared Lab specs and `lab:record` waits on `STAGE_READY` from `src/lab/stage-contract.mjs`, never on which elements a demo renders.
**Why:** "a `button` is visible" timed out on the input-only expanding-search demo (#125).

### Random outcomes are compared by what the visitor sees
A test that checks two random picks differ compares the rendered result (which pictures, in which order), not a stand-in such as the project links, which can coincide while the result differs.
**Why:** the home row's "new order every visit" test compared project links and failed on about one build in six (#147).

### Short accessible names use `exact: true`
`getByRole` with a short name inside a container that renders content text passes `exact: true`.
**Why:** `{ name: 'Search' }` also matched a result row and failed strict mode (#125).

### Fast timing is sampled inside the page
Behaviour that lasts under ~200ms, or a sequenced swap, is measured with `page.evaluate` sampling every animation frame (opacity, computed style), not with repeated locator reads or element counts. Whether a CSS animation ran at all is read from an `animationstart` listener with `expect.poll`, never after a fixed number of frames.
**Why:** Playwright round trips swallowed a 120ms hold (#125); `AnimatePresence mode="wait"` swaps children in one commit, so an element-count check never saw the gap. Chrome held a dialog's entrance for more than two frames after `showModal()`, so a two-frame wait read "no animation" on a path that animates (motion review, Dec 2026).

### Built HTML is parsed, not regex-matched
Tests over `dist/` HTML select elements with a DOM parser.
**Why:** regexes broke on attribute order and ran into an inline script (#121, #122).

## Change hygiene

### Consumers change with the contract
When a diff changes a data attribute, selector or DOM contract, its consumers in `scripts/` and `tests/` change in the same diff.
**Why:** #121 kept the poster in the DOM, and `lab:record` hung for 30s on its stale readiness check.

### Comments and docs follow changed values
When a constant or convention changes, every comment and doc that states the old value changes too.
**Why:** CRF went from 24 to 22 while the script header still said 24, and a prev/next comment described the opposite order (#117 review).

### Prose describes code as it is
Comments, write-ups, placeholders and PR bodies make technical claims only about code that was read, and label guesses as guesses.
**Why:** a Lab description placeholder invented an implementation and a code sample (#122); a PR body stated a guessed minifier cause as fact (#130).

### Working files stay out of the diff
Motion briefs, prototype variants, scratch scripts and throwaway pages live in the scratchpad or a `prototype/<slug>` branch.
**Why:** the expanding-search motion brief and prototype page were committed to the feature branch (#125).

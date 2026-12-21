# Social thumbnails

Every post, project and published Lab demo gets its own link preview image, drawn at build time: the header's logo tile, `ronihelppi.com/<section>` and the page title, 1200×630, in the light theme.

Nothing needs doing for new content. The build writes `dist/og/<section>/<slug>.png` and the page's `og:image` and `twitter:image` point at it. Other pages (home, about, the section lists) keep `public/og-default.png`.

## Where things are

- `src/og/card.ts` draws the card: layout, colours and the title size steps for long titles. It builds an SVG with Satori and turns it into a PNG with sharp.
- `src/og/path.ts` gives the image's path and size. Pages and the endpoint both take the path from here.
- `src/pages/og/[...path].png.ts` lists the pages that get a card and serves each PNG.
- `src/og/fonts/` holds static cuts of Allo and Inter. Satori reads no WOFF2 and no variable axes, so the web fonts in `public/fonts` can't be used as they are. Rebuild the cuts with `python3 scripts/og-fonts.py` after changing a web font.

## Changing the design

Edit `card.ts`, run `npm run dev` and open `/og/writing/<slug>.png`. Satori supports flexbox and a subset of CSS; a `div` with more than one child needs `display: flex`.

Link previews are cached by the sites that show them, often for days. After a design change, an already shared link keeps its old image until that cache expires.

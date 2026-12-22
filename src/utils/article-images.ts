/**
 * How wide a post's or project's pictures are drawn: the cover and the
 * pictures in the text alike span the page between its gutters, up to
 * --content-width. The gutters are the --page-gutter values in global.css
 * (20px on phones, 32px on tablets), written out because a `sizes` attribute
 * can't read a CSS variable: the browser drops that size and takes the next.
 */
export const ARTICLE_IMAGE_SIZES =
  '(max-width: 600px) calc(100vw - 40px), (max-width: 960px) calc(100vw - 64px), 880px';

/** From a 2x phone (720) and a 3x phone (1080) up to a 2x desktop (1760). */
export const ARTICLE_IMAGE_WIDTHS = [640, 720, 880, 1080, 1320, 1760];

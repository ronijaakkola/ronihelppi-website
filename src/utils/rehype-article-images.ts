import { visit } from 'unist-util-visit';
import type { Root, Element } from 'hast';
import { ARTICLE_IMAGE_SIZES, ARTICLE_IMAGE_WIDTHS } from './article-images';

/**
 * Gives markdown pictures a `srcset`. Astro hands an image's properties to
 * getImage(), which turns `widths` into the files and the attribute; without
 * them it writes one file at the original's full size. `src` stays that
 * full-size file, and the lightbox opens it.
 *
 * Only relative paths go through Astro's asset pipeline, so others are left alone.
 */
export function rehypeArticleImages() {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element) => {
      if (node.tagName !== 'img') return;
      const src = node.properties?.src;
      if (typeof src !== 'string' || !src.startsWith('.')) return;
      Object.assign(node.properties, { widths: ARTICLE_IMAGE_WIDTHS, sizes: ARTICLE_IMAGE_SIZES });
    });
  };
}

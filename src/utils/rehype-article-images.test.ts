import { describe, it, expect } from 'vitest';
import type { Element, Root } from 'hast';
import { rehypeArticleImages } from './rehype-article-images';
import { ARTICLE_IMAGE_SIZES, ARTICLE_IMAGE_WIDTHS } from './article-images';

function run(src: string): Element['properties'] {
  const img: Element = { type: 'element', tagName: 'img', properties: { src }, children: [] };
  const tree: Root = { type: 'root', children: [{ type: 'element', tagName: 'p', properties: {}, children: [img] }] };
  rehypeArticleImages()(tree);
  return img.properties;
}

describe('rehypeArticleImages', () => {
  it('asks Astro for the article widths on a picture it processes', () => {
    expect(run('../images/photo.jpg')).toEqual({
      src: '../images/photo.jpg',
      widths: ARTICLE_IMAGE_WIDTHS,
      sizes: ARTICLE_IMAGE_SIZES,
    });
  });

  it.each(['https://example.com/photo.jpg', '/images/photo.jpg'])(
    'leaves %s alone, which Astro serves as it is',
    (src) => {
      expect(run(src)).toEqual({ src });
    },
  );
});

import { describe, it, expect } from 'vitest';
import type { Root, Element } from 'hast';
import { rehypeTableScroll } from './rehype-table-scroll';

const el = (tagName: string, children: Element[] = []): Element => ({ type: 'element', tagName, properties: {}, children });

describe('rehypeTableScroll', () => {
  it('wraps a table in a focusable scroll container', () => {
    const table = el('table');
    const tree: Root = { type: 'root', children: [el('p'), table] };
    rehypeTableScroll()(tree);

    const wrapper = tree.children[1] as Element;
    expect(wrapper.tagName).toBe('div');
    expect(wrapper.properties.className).toEqual(['table-scroll']);
    expect(wrapper.properties.tabIndex).toBe(0);
    expect(wrapper.children).toEqual([table]);
  });

  it('wraps each table once', () => {
    const tree: Root = { type: 'root', children: [el('table'), el('table')] };
    rehypeTableScroll()(tree);
    rehypeTableScroll()(tree);

    expect(tree.children.map((node) => (node as Element).tagName)).toEqual(['div', 'div']);
    expect(tree.children.map((node) => ((node as Element).children[0] as Element).tagName)).toEqual(['table', 'table']);
  });
});

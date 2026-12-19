import { visit, SKIP } from 'unist-util-visit';
import type { Root, Element } from 'hast';

/**
 * Wraps every table in a `.table-scroll` container, so a table wider than the
 * text column scrolls sideways inside it instead of widening the page. The
 * container takes keyboard focus so it can be scrolled without a pointer.
 */
export function rehypeTableScroll() {
  return (tree: Root) => {
    visit(tree, 'element', (node: Element, index, parent) => {
      if (node.tagName !== 'table' || !parent || index === undefined) return;
      const className = parent.type === 'element' ? parent.properties.className : undefined;
      if (Array.isArray(className) && className.includes('table-scroll')) return SKIP;

      parent.children[index] = {
        type: 'element',
        tagName: 'div',
        properties: { className: ['table-scroll'], tabIndex: 0 },
        children: [node],
      };
      return SKIP;
    });
  };
}

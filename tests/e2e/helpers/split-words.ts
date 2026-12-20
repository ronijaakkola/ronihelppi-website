/**
 * Words inside `el` that the browser broke across two lines. Pass to
 * `locator.evaluate`. A word counts as split when its text boxes sit on more
 * than one line; breaks at a hyphen, slash or dash are left out, since the
 * browser may break there on purpose.
 */
export function splitWords(el: Element): string[] {
  const split: string[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? '';
    for (const match of text.matchAll(/[^\s\-/–—]{2,}/g)) {
      const range = document.createRange();
      range.setStart(node, match.index!);
      range.setEnd(node, match.index! + match[0].length);
      const lines = new Set(
        [...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.bottom)),
      );
      if (lines.size > 1) split.push(match[0]);
    }
  }
  return split;
}

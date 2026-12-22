import { describe, it, expect } from 'vitest';
import { llmMarkdown } from './llm-markdown';

const site = new URL('https://example.com');
const convert = (body: string) => llmMarkdown(body, site);

describe('llmMarkdown', () => {
  it('moves headings two levels down, no deeper than six', () => {
    expect(convert('## Part\n\n##### Deep')).toBe('#### Part\n\n###### Deep');
  });

  it('leaves fenced code as written', () => {
    const code = '```\n# Title\n[toc]\n![[a.png|b]]\n\n\n\n<aside aria-hidden="true">x</aside>\n```';
    expect(convert(`Before\n\n${code}\n\n## After`)).toBe(`Before\n\n${code}\n\n#### After`);
  });

  it('closes a fence only with one at least as long', () => {
    const code = '````\n```\n# Inner\n```\n````';
    expect(convert(code)).toBe(code);
  });

  it('turns media embeds into their captions', () => {
    expect(convert('![[a.png|A [linked](https://a.b) caption.|800x600]]')).toBe('[Image: A [linked](https://a.b) caption.]');
    expect(convert('![[clip.mp4|A clip|1600x900]]')).toBe('[Video: A clip]');
    expect(convert('![Alt text](a.png)')).toBe('[Image: Alt text]');
    expect(convert('One\n\n![[a.png|800x600]]\n\nTwo')).toBe('One\n\nTwo');
  });

  it('drops the table of contents marker and pull quotes', () => {
    expect(convert('One\n\n[toc]\n\n<aside class="pull-quote" aria-hidden="true">Quote\nmore</aside>\n\nTwo')).toBe('One\n\nTwo');
  });

  it('makes links within the site absolute', () => {
    expect(convert('See [about](/about) and [x](https://x.com/).')).toBe('See [about](https://example.com/about) and [x](https://x.com/).');
  });
});

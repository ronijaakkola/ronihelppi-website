import { describe, it, expect } from 'vitest';
import { showcaseRow, type ShowcaseProject } from './showcase';

const picture = (name: string) => ({ src: { src: name, width: 16, height: 9, format: 'png' as const }, alt: name });

const project = (id: string, data: Partial<ShowcaseProject['data']>): ShowcaseProject => ({ id, data });

describe('showcaseRow', () => {
  it("alternates projects: every project's first picture, then every project's second", () => {
    const row = showcaseRow([
      project('a', { showcase: [picture('a1'), picture('a2')] }),
      project('b', { showcase: [picture('b1'), picture('b2')] }),
    ]);

    expect(row.map((item) => item.picture.alt)).toEqual(['a1', 'b1', 'a2', 'b2']);
    expect(row.map((item) => item.project.id)).toEqual(['a', 'b', 'a', 'b']);
  });

  it('skips a project once it has run out of pictures', () => {
    const row = showcaseRow([
      project('a', { showcase: [picture('a1')] }),
      project('b', { showcase: [picture('b1'), picture('b2'), picture('b3')] }),
    ]);

    expect(row.map((item) => item.picture.alt)).toEqual(['a1', 'b1', 'b2', 'b3']);
  });

  it('falls back to the cover picture for a project without a showcase', () => {
    const cover = picture('cover').src;
    const row = showcaseRow([project('a', { coverImage: cover, coverImageAlt: 'The cover' })]);

    expect(row).toEqual([{ project: expect.objectContaining({ id: 'a' }), picture: { src: cover, alt: 'The cover' } }]);
  });

  it('leaves out a project with no pictures at all', () => {
    expect(showcaseRow([project('a', {})])).toEqual([]);
  });
});

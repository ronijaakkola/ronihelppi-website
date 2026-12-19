import { describe, it, expect } from 'vitest';
import { duplicateSlugs } from './content-slugs';

describe('duplicateSlugs', () => {
  it('finds filenames that differ only by punctuation or case', () => {
    expect(duplicateSlugs(['Things I got wrong.md', 'Things I got wrong!.md', 'Notes.md'])).toEqual([
      'things-i-got-wrong',
    ]);
    expect(duplicateSlugs(['On taste.md', 'on Taste.md'])).toEqual(['on-taste']);
  });

  it('returns nothing when every filename has its own slug', () => {
    expect(duplicateSlugs(['Notes.md', 'Notes 2.md'])).toEqual([]);
  });
});

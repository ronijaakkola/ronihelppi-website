import { describe, it, expect } from 'vitest';
import { SITE_NAME, documentTitle } from './page-title';

describe('documentTitle', () => {
  it('puts the site name after the page name', () => {
    expect(documentTitle('About')).toBe('About | Roni Helppi');
  });

  it('leaves the home page as the site name alone', () => {
    expect(documentTitle(SITE_NAME)).toBe('Roni Helppi');
  });
});

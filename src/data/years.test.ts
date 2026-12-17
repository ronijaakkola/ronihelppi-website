import { describe, it, expect } from 'vitest';
import { yearsOf } from './years';

describe('yearsOf', () => {
  it('shows an open range for a current role', () => {
    expect(yearsOf('2022-08')).toBe('2022–');
  });

  it('shows the start and end years of a finished role', () => {
    expect(yearsOf('2017-12/2022-08')).toBe('2017–2022');
  });

  it('shows one year when a role started and ended in the same year', () => {
    expect(yearsOf('2017-02/2017-12')).toBe('2017');
  });
});

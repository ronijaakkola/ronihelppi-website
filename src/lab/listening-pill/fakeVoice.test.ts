import { describe, it, expect } from 'vitest';
import { PHRASE, shareOfGap, voiceLevel, wordsHeard } from './fakeVoice';

describe('fake voice', () => {
  it('hears nothing at first, then the phrase word by word, and stops at its end', () => {
    expect(wordsHeard(0)).toBe(0);
    expect(wordsHeard(0.59)).toBe(0);
    expect(wordsHeard(0.61)).toBe(1);
    expect(wordsHeard(0.85)).toBe(2);
    expect(wordsHeard(60)).toBe(PHRASE.length);
  });

  it('is quiet around the phrase and louder during it, within 0 to 1', () => {
    const quiet = voiceLevel(0.2);
    expect(voiceLevel(60)).toBe(quiet);
    for (let s = 0.6; s < 3; s += 0.05) {
      const level = voiceLevel(s);
      expect(level).toBeGreaterThan(quiet);
      expect(level).toBeLessThanOrEqual(1);
    }
  });

  it('closes the same gap in the same time at any frame rate', () => {
    const frame = 1000 / 60;
    expect(shareOfGap(0.35, frame)).toBeCloseTo(0.35);
    // Two 120Hz frames leave what one 60Hz frame leaves
    expect((1 - shareOfGap(0.35, frame / 2)) ** 2).toBeCloseTo(1 - 0.35);
  });
});

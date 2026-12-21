// No microphone is opened: the demo plays a scripted voice. Both functions
// take the seconds since listening began, so they run off the frame loop and
// come out the same in every recording.

export const PHRASE = 'Water the ferns on Thursday and ask the framer about the big print'.split(' ');

/** Seconds of silence before the first word, and between words. */
const LEAD = 0.6;
const PER_WORD = 0.24;
const QUIET = 0.06;

/** How many words of the phrase have been heard. */
export function wordsHeard(seconds: number): number {
  return Math.max(0, Math.min(PHRASE.length, Math.floor((seconds - LEAD) / PER_WORD) + 1));
}

/** Loudness from 0 to 1: near silent before and after the phrase, syllable-like swells during it. */
export function voiceLevel(seconds: number): number {
  if (seconds < LEAD || seconds > LEAD + PHRASE.length * PER_WORD) return QUIET;
  const syllable = 0.5 + 0.5 * Math.sin(seconds * 13);
  const drift = 0.5 + 0.5 * Math.sin(seconds * 4.1 + 1);
  return Math.min(1, 0.25 + 0.55 * syllable + 0.2 * drift);
}

/**
 * The share of a gap to close this frame, given the share closed in one frame
 * at 60fps. Smoothing by a fixed share per frame would run twice as fast on a
 * 120Hz screen.
 */
export function shareOfGap(perFrame: number, delta: number): number {
  return 1 - Math.pow(1 - perFrame, delta / (1000 / 60));
}

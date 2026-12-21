import { describe, it, expect } from 'vitest';
import { initialState, isGrown, isListening, reduce, type MicEvent, type MicState } from './machine';

const run = (events: MicEvent[], from: MicState = initialState) => events.reduce(reduce, from);
const down: MicEvent = { type: 'down' };
const linger: MicEvent = { type: 'linger' };
const held: MicEvent = { type: 'held' };
const up: MicEvent = { type: 'up' };
const cancel: MicEvent = { type: 'cancel' };
const heard = (words: number): MicEvent => ({ type: 'heard', words });

describe('listening pill machine', () => {
  it('a tap switches listening on, and a second tap switches it off', () => {
    const on = run([down, up]);
    expect(on.mode).toBe('on');
    expect(isListening(on)).toBe(true);
    expect(run([down, up], on).mode).toBe('off');
  });

  it('a hold listens until it is let go, and the release does not toggle it back on', () => {
    const holding = run([down, linger, held]);
    expect(holding.mode).toBe('holding');
    expect(run([up], holding).mode).toBe('off');
  });

  it('grows the pill once the finger lingers, before the press is known to be a hold', () => {
    expect(isGrown(run([down]))).toBe(false);
    const lingering = run([down, linger]);
    expect(isGrown(lingering)).toBe(true);
    expect(isListening(lingering)).toBe(false);
  });

  it('a long press while listening is still the tap that stops it', () => {
    const on = run([down, up]);
    expect(run([down, linger, held, up], on).mode).toBe('off');
  });

  it('ignores timers that fire after the finger has left', () => {
    const on = run([down, up, linger, held]);
    expect(on.mode).toBe('on');
    expect(run([linger, held]).mode).toBe('off');
    expect(isGrown(run([linger]))).toBe(false);
  });

  it('a cancelled press ends a hold but never toggles', () => {
    expect(run([down, linger, cancel])).toEqual(initialState);
    expect(run([down, linger, held, cancel]).mode).toBe('off');
    const on = run([down, up]);
    expect(run([down, cancel], on).mode).toBe('on');
  });

  it('keeps what was heard once listening stops', () => {
    const stopped = run([down, up, heard(3), heard(5), down, up]);
    expect(stopped.words).toBe(0);
    expect(stopped.said).toBe(5);
  });

  it('keeps the earlier note when a later round hears nothing', () => {
    const first = run([down, up, heard(4), down, up]);
    expect(run([down, linger, held, up], first).said).toBe(4);
  });

  it('hears nothing while off', () => {
    expect(run([heard(2)])).toEqual(initialState);
  });
});

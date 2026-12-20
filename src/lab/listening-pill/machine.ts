// The mic button's tap-or-hold logic as a pure reducer, so it can be tested
// without React, pointers or timers. The component owns the two timers that
// fire `linger` and `held`, and the frame loop that fires `heard`.

/** `on`: switched on by a tap, until the next tap. `holding`: listening until the press is let go. */
export type MicMode = 'off' | 'on' | 'holding';

export interface MicState {
  mode: MicMode;
  /** A pointer or key is on the button. */
  down: boolean;
  /** The press has lasted long enough to look like a hold: the pill grows already. */
  lingering: boolean;
  /** Words heard so far in this round of listening. */
  words: number;
  /** Words of the last finished round, shown as the note; 0 before the first. */
  said: number;
}

export type MicEvent =
  | { type: 'down' }
  | { type: 'linger' }
  | { type: 'held' }
  | { type: 'up' }
  | { type: 'cancel' }
  | { type: 'heard'; words: number };

export const initialState: MicState = { mode: 'off', down: false, lingering: false, words: 0, said: 0 };

const stop = (state: MicState): MicState => ({ ...initialState, said: state.words || state.said });

export function reduce(state: MicState, event: MicEvent): MicState {
  switch (event.type) {
    case 'down':
      return { ...state, down: true, lingering: false };
    case 'linger':
      return state.down ? { ...state, lingering: true } : state;
    case 'held':
      // Only from off: while listening, a press of any length is the tap that stops it.
      return state.down && state.mode === 'off' ? { ...state, mode: 'holding' } : state;
    case 'up':
      if (!state.down) return state;
      return state.mode === 'off' ? { ...state, mode: 'on', down: false, lingering: false } : stop(state);
    case 'cancel':
      if (!state.down) return state;
      return state.mode === 'holding' ? stop(state) : { ...state, down: false, lingering: false };
    case 'heard':
      return state.mode === 'off' ? state : { ...state, words: event.words };
  }
}

export const isListening = (state: MicState) => state.mode !== 'off';

/** The pill takes the neighbouring button's place for as long as it listens, and from the moment a press lingers. */
export const isGrown = (state: MicState) => state.lingering || isListening(state);

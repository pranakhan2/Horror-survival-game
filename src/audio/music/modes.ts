/**
 * Scales and pitches. Everything in the score hangs from one tonic, D, so that any cue can
 * give way to any other without a jolt; what changes from place to place is the mode.
 */

/** Seven steps of a scale, in semitones above its tonic. */
export type Mode = readonly [number, number, number, number, number, number, number];

export const MODES = {
  /** Plain daylight; only home, remembering and two of the endings are allowed it. */
  major: [0, 2, 4, 5, 7, 9, 11],
  /** Minor with a hopeful sixth: old hymns and sea songs. */
  dorian: [0, 2, 3, 5, 7, 9, 10],
  /** Ordinary minor. */
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  /** Minor with the second step pressed down onto the first. The Order's own colour. */
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  /** Phrygian with the fifth collapsed too: no firm ground anywhere in it. */
  locrian: [0, 1, 3, 5, 6, 8, 10],
  /** Major with the fourth step raised: light with nobody in it. */
  lydian: [0, 2, 4, 6, 7, 9, 11],
  /** Major with a worn, flattened seventh: fields gone to seed. */
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  /** Belongs to no music of ours: tight clusters with gaps between, for the Colour. */
  outside: [0, 1, 2, 6, 7, 8, 11],
} as const satisfies Record<string, Mode>;

export type ModeName = keyof typeof MODES;

/** D above the bass clef's middle line, as a MIDI note number (60 is middle C). */
export const TONIC_MIDI = 50;
export const OCTAVE = 12;
const STEPS_PER_OCTAVE = 7;

/** The pitch of a scale step. Steps count from 0 at the tonic, and carry on above and below the octave. */
export function pitchOfStep(modeName: ModeName, step: number, tonicMidi = TONIC_MIDI): number {
  const octave = Math.floor(step / STEPS_PER_OCTAVE);
  const semitones = MODES[modeName][step - octave * STEPS_PER_OCTAVE] ?? 0;
  return tonicMidi + octave * OCTAVE + semitones;
}

export function midiToHertz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / OCTAVE);
}

/** Semitones to move something so that its note lands on the same note name as another, by the shortest way. */
export function shortestTransposition(fromMidi: number, toMidi: number): number {
  const difference = (((toMidi - fromMidi) % OCTAVE) + OCTAVE) % OCTAVE;
  return difference > OCTAVE / 2 ? difference - OCTAVE : difference;
}

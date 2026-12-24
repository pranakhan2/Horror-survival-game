/** What a one-shot sound is: how to perform it, and how it sits in the mix. */
import type { BusName } from '../mixer';
import type { Patch } from '../patch';

/** Which sounds survive when too many play at once. */
export const PRIORITY = { incidental: 0, ordinary: 1, important: 2, essential: 3 } as const;

export interface SoundDefinition {
  /** Builds the sound out of patch nodes, starting at the given context time. */
  perform: (patch: Patch, startTime: number) => void;
  /** Linear gain. The levels were set from the table printed by audio-test.html. */
  level: number;
  /** How much of it echoes: 0 is at your ear, 1 is far out in the fog. */
  reverb: number;
  bus: BusName;
  priority: number;
  /** Repeats closer together than this are dropped. */
  shortestGapSeconds: number;
  /** For sounds with a clear pitch: the note (MIDI number) that should fall on the root of the music's harmony. */
  tuneToRootMidi?: number;
  /** Loud sounds push the music down to `level` for so many seconds. */
  duckMusic?: { level: number; seconds: number };
}

const ORDINARY_EFFECT = {
  level: 0.5, reverb: 0.12, bus: 'effects', priority: PRIORITY.ordinary, shortestGapSeconds: 0.07,
} as const satisfies Omit<SoundDefinition, 'perform'>;

/** Defines a sound as an ordinary effect, apart from whatever is stated otherwise. */
export function defineSound(
  perform: SoundDefinition['perform'], settings: Partial<Omit<SoundDefinition, 'perform'>> = {},
): SoundDefinition {
  return { ...ORDINARY_EFFECT, ...settings, perform };
}

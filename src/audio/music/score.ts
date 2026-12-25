/** The vocabulary shared by those who write the music and those who play it. */
import type { Rng } from '../../core/rng';
import type { MonsterKind } from '../../content/ids';
import type { InstrumentName } from './instruments';

/** What a note is for. Only `melody` counts as music "being played"; the rest is ground beneath it. */
export type NoteRole = 'melody' | 'harmony' | 'bass' | 'pulse' | 'colour';

export interface Note {
  /** Seconds from the start of its passage. */
  at: number;
  midi: number;
  seconds: number;
  /** 0..1: how hard it is struck, bowed or blown. */
  velocity: number;
  instrument: InstrumentName;
  role: NoteRole;
  /** -1 left .. 1 right */
  pan?: number;
  detuneCents?: number;
  /** True for a note deliberately outside the mode: the hymn's wrong step, a slip of memory, a clash. */
  altered?: boolean;
  /** Which note of the Order's hymn this is, when it is one. */
  hymnIndex?: number;
}

/** A stretch of music, or of silence, written in one go. */
export interface Passage {
  seconds: number;
  notes: Note[];
  /** Root of the harmony, so that stingers can land on it. */
  rootMidi: number;
}

/** The situation a composer writes for, refreshed at every control step. */
export interface Moment {
  rng: Rng;
  /** 0..1 */
  combatIntensity: number;
  /** 0 with a clear head, 1 with none. */
  unease: number;
  nearRitualSite: number;
  /** 0..1: the unease of the walk to the house. */
  dread: number;
  threatKind: MonsterKind | null;
  /** How long the current cue has lasted. */
  secondsInCue: number;
}

/** Writes one kind of music, a passage at a time. One is made afresh each time a cue begins. */
export interface Composer {
  compose(moment: Moment): Passage;
}

/** True with the given probability. */
export function chance(rng: Rng, probability: number): boolean {
  return rng.next() < probability;
}

export function pick<Choices extends readonly [unknown, ...unknown[]]>(rng: Rng, choices: Choices): Choices[number] {
  return choices[rng.int(0, choices.length - 1)] ?? choices[0];
}

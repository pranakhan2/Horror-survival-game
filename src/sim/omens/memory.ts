/**
 * What the director of omens remembers. It lives in `state.flags`, so it is saved with
 * the game, and is only ever touched through the functions here.
 */
import type { Omen, OmenKind } from '../events';
import type { GameState } from '../types';

const PREFIX = 'omens.';

/** Figures kept, and what each is before anything has been written. */
const FIGURES = {
  /** The director's own clock: seconds of play outside fights and panels. */
  seconds: 0,
  /** Tiles walked in all. */
  tilesWalked: 0,
  /** Tiles walked since the player last stood still. */
  tilesThisWalk: 0,
  /** The greatest share, 0..1, of the way to the house the player has yet covered. */
  furthestShare: 0,
  lookAt: 0,
  /** Nothing is to happen before this second. */
  holdUntil: 0,
  /** Clock and distance at the last omen, and at the last sharp one. */
  lastSeconds: -Infinity,
  lastTiles: -Infinity,
  lastSharpSeconds: -Infinity,
  lastSharpTiles: -Infinity,
  /** The quiet wanted after the last omen: in tiles on the road, in seconds later on. */
  quietTiles: 0,
  quietSeconds: 0,
  /** Omens before the first fight, and how many of those were sharp. */
  openingCount: 0,
  openingSharpCount: 0,
  /** How many beats have been played at the house, and when it was first entered. */
  houseBeats: 0,
  houseSeconds: -1,
  /** The night attack, by its appointed minute, that has already been heralded. */
  heraldedAttack: 0,
  /** Until when a newly found place is still waiting for its omen. */
  newPlaceUntil: 0,
  laterCount: 0,
} as const;
type FigureName = keyof typeof FIGURES;

export function recall(state: GameState, name: FigureName): number {
  const value = state.flags[PREFIX + name];
  return typeof value === 'number' ? value : FIGURES[name];
}

export function note(state: GameState, name: FigureName, value: number): void {
  state.flags[PREFIX + name] = value;
}

/** Ends of the quiet are only ever pushed back, never brought forward. */
export function holdOff(state: GameState, seconds: number): void {
  note(state, 'holdUntil', Math.max(recall(state, 'holdUntil'), recall(state, 'seconds') + seconds));
}

export function secondsSinceOmen(state: GameState): number {
  return recall(state, 'seconds') - recall(state, 'lastSeconds');
}

export function tilesSinceOmen(state: GameState): number {
  return recall(state, 'tilesWalked') - recall(state, 'lastTiles');
}

// -- Lists, kept as text ------------------------------------------------------

type ListName = 'beatsPlayed' | 'kindsSoFar';

function recallList(state: GameState, name: ListName): string[] {
  const text = state.flags[PREFIX + name];
  return typeof text === 'string' && text !== '' ? text.split(',') : [];
}

/** Beats of the walk that have been played, by their index in the arc. */
export function hasPlayedBeat(state: GameState, beat: number): boolean {
  return recallList(state, 'beatsPlayed').includes(String(beat));
}

export function notePlayedBeat(state: GameState, beat: number): void {
  state.flags[`${PREFIX}beatsPlayed`] = [...recallList(state, 'beatsPlayed'), beat].join(',');
}

/** More than the whole opening can hold. */
const KINDS_REMEMBERED = 16;

/** The latest omens by kind, oldest first. */
export function kindsSoFar(state: GameState): OmenKind[] {
  return recallList(state, 'kindsSoFar') as OmenKind[];
}

/** Writes an omen into the books. */
export function rememberOmen(state: GameState, { kind, intensity }: Omen): void {
  const now = recall(state, 'seconds');
  const tiles = recall(state, 'tilesWalked');
  note(state, 'lastSeconds', now);
  note(state, 'lastTiles', tiles);
  if (intensity === 'sharp') {
    note(state, 'lastSharpSeconds', now);
    note(state, 'lastSharpTiles', tiles);
  }
  state.flags[`${PREFIX}kindsSoFar`] = [...kindsSoFar(state), kind].slice(-KINDS_REMEMBERED).join(',');
}

// -- Lines ---------------------------------------------------------------------

const LAST_LINE = `${PREFIX}lastLine.`;
const LAST_WAS_SPOKEN = `${PREFIX}lastWasSpoken`;

/** Which of its lines a kind used last, or -1. */
export function lastLineOf(state: GameState, group: string): number {
  const value = state.flags[LAST_LINE + group];
  return typeof value === 'number' ? value : -1;
}

export function rememberLine(state: GameState, group: string, index: number): void {
  state.flags[LAST_LINE + group] = index;
}

export function wasLastSpoken(state: GameState): boolean {
  return state.flags[LAST_WAS_SPOKEN] === true;
}

export function noteSpoken(state: GameState, spoken: boolean): void {
  state.flags[LAST_WAS_SPOKEN] = spoken;
}

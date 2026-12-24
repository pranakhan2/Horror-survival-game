/** Lasting debug settings, read by the systems they affect. Changed only through debugTools.ts. */
import type { GameState } from '../types';

export const DEBUG_OPTIONS = ['invulnerable', 'steadyMind', 'unseen', 'freeCrafting', 'freeActions'] as const;

/**
 * invulnerable – the player loses no health.
 * steadyMind   – the player loses no sanity.
 * unseen       – monsters never notice the player, and those hunting him lose interest.
 * freeCrafting – recipes need no materials, tools or structures.
 * freeActions  – the player's actions in a fight cost no points; only ending the turn ends it.
 */
export type DebugOption = (typeof DEBUG_OPTIONS)[number];

/** Set for good the first time any debug tool is used, so that an assisted game can be told from an honest one. */
export const DEBUG_USED_FLAG = 'debug.used';
const OPTION_PREFIX = 'gameplay.debug.';

export function isDebugOptionOn(state: GameState, option: DebugOption): boolean {
  return state.flags[OPTION_PREFIX + option] === true;
}

export function setDebugOption(state: GameState, option: DebugOption, on: boolean): void {
  if (on) state.flags[OPTION_PREFIX + option] = true;
  else delete state.flags[OPTION_PREFIX + option];
}

export function markDebugUsed(state: GameState): void {
  state.flags[DEBUG_USED_FLAG] = true;
}

/**
 * Whether the story has the player's attention. Anything that would otherwise speak up of its own
 * accord (omens, chance encounters, the storyteller) should ask first, and wait if it has.
 */
import { flagNumber, flagText } from './flags';
import type { GameState } from '../types';

const CARD_FLAG = 'story.lastCardAt';
const TALK_FLAG = 'story.lastTalkAt';
/** The encounter in front of the player; see encounters.ts. */
export const ENCOUNTER_FLAG = 'story.encounter';
/** The guardian in front of the player; see chapters/guardians.ts. */
export const FACING_FLAG = 'story.facingGuardian';
/** How long after a card or a remark the player is taken to be still thinking about it, in game minutes (two seconds each). */
const ATTENTION_MINUTES = 3;

export function noteCardShown(state: GameState): void {
  state.flags[CARD_FLAG] = state.clockMinutes;
}

export function noteTalking(state: GameState): void {
  state.flags[TALK_FLAG] = state.clockMinutes;
}

/** Read-only: a card was shown or someone spoke to a moment ago, or a decision is waiting. The clock stands still while a card is up, so this holds until it is put away. */
export function isStoryBusy(state: GameState): boolean {
  if (flagText(state, ENCOUNTER_FLAG) !== null || flagText(state, FACING_FLAG) !== null) return true;
  const last = Math.max(flagNumber(state, CARD_FLAG, -Infinity), flagNumber(state, TALK_FLAG, -Infinity));
  return state.clockMinutes - last < ATTENTION_MINUTES;
}

/**
 * How dangerous the island is allowed to be yet. Until the family home has been
 * found nothing hunts the player at all; for a day afterwards the island is still
 * waking up; then the ordinary rules apply. The same on every difficulty.
 */
import { GameState, MINUTES_PER_DAY } from '../types';
import { establishedMinute, setEstablishedMinute } from './scratchState';

/** Whether the player has yet to reach the family home. Monsters keep their distance and never start a fight. */
export function isOpeningGrace(state: GameState): boolean {
  return !state.base.established;
}

/** Whether this is the first day after reaching the family home: monsters are less watchful, and seldom come in numbers. */
export function isSettlingIn(state: GameState): boolean {
  if (isOpeningGrace(state)) return false;
  return state.clockMinutes - (establishedMinute(state) ?? state.clockMinutes) < MINUTES_PER_DAY;
}

/** Notes when the home was reached, the first time it is seen to have been. Call every update. */
export function watchForEstablishment(state: GameState): void {
  if (state.base.established && establishedMinute(state) === null) setEstablishedMinute(state, state.clockMinutes);
}

/**
 * When the player runs, and what it costs him. He does it of his own accord, when
 * something is after him: it is heard further off than walking, and he cannot keep it
 * up for ever. He runs from figments too, since he does not know them for what they
 * are; to walk away from one would tell the player that it was not real.
 */
import { distance } from '../../core/grid';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import { livingMonsters } from '../queries';
import { GAME_MINUTES_PER_SECOND, PLAYER_RUN_SPEED, PLAYER_WALK_SPEED } from '../types';
import { isShelterSecure } from './fortifications';
import { isHomeSecure, isPlayerHome } from './homeBase';
import { OUT_OF_BREATH_LINE } from './narration';
import { makeNoise } from './noise';
import { breathSpent, isStillRunning, isWinded, setBreathSpent, setRunningUntil, setWindedUntil } from './scratchState';
import { breathMultiplier, noticeMultiplier } from './talents';
import {
  LOSE_INTEREST_RANGE_TILES, RUN_BREATH_SECONDS, RUN_LINGER_SECONDS, RUN_NOISE, STALK_MEMORY_SECONDS, WINDED_SECONDS,
} from './tuning';

/**
 * Whether the player runs rather than walks, if he is moving at all: something is after
 * him, or was a moment ago, and he has the breath for it.
 */
export function isPlayerRunning(context: SimContext): boolean {
  const { state } = context;
  return !state.combat && !isWinded(state) && (isStillRunning(state) || isPursued(context));
}

/** Tiles a second on a road, just now. */
export function playerPace(context: SimContext): number {
  return isPlayerRunning(context) ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED;
}

/** Keeps the player running for a while whatever is behind him. */
export function runFor(context: SimContext, seconds: number): void {
  setRunningUntil(context.state, context.state.clockMinutes + seconds * GAME_MINUTES_PER_SECOND);
}

/** Lets the player drop back to a walk with his breath his own again. */
export function stopRunning({ state }: SimContext): void {
  setRunningUntil(state, null);
  setWindedUntil(state, null);
  setBreathSpent(state, 0);
}

/** Spends the player's breath while he runs, and gives it back while he does not. */
export function updateRunning(context: SimContext, seconds: number): void {
  const { state, events } = context;
  if (isPursued(context)) runFor(context, RUN_LINGER_SECONDS);
  const isOnTheRun = state.player.path.length > 0 && isPlayerRunning(context);
  const spent = Math.max(0, breathSpent(state) + (isOnTheRun ? seconds : -seconds));
  const { recovery } = difficultyOf(state);
  if (spent < RUN_BREATH_SECONDS * recovery * breathMultiplier(state)) return setBreathSpent(state, spent);
  setBreathSpent(state, 0);
  setWindedUntil(state, state.clockMinutes + (WINDED_SECONDS / recovery) * GAME_MINUTES_PER_SECOND);
  events.emit('log', { text: OUT_OF_BREATH_LINE, tone: 'bad' });
}

/** Running feet, on each new tile. What hears them comes to look, but the chase is made no longer for it. */
export function makeFootfall(context: SimContext): void {
  if (!isPlayerRunning(context)) return;
  makeNoise(context, context.state.player.tile, RUN_NOISE * noticeMultiplier(context.state), STALK_MEMORY_SECONDS);
}

/** Whether anything close enough to matter is after the player, with no shut door to keep it from him. */
function isPursued(context: SimContext): boolean {
  if (isShelterSecure(context) || (isHomeSecure(context) && isPlayerHome(context))) return false;
  const { tile } = context.state.player;
  return livingMonsters(context.state).some(
    (monster) => monster.mood === 'stalking' && distance(monster.tile, tile) <= LOSE_INTEREST_RANGE_TILES);
}

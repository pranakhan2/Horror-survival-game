/**
 * Small pieces of gameplay bookkeeping that have no field of their own in
 * `GameState`. They live in `state.flags` (so they are saved) under a common
 * prefix, and are only ever touched through these functions.
 */
import type { GridPoint } from '../../core/grid';
import { tileIndex } from '../../core/grid';
import type { ItemId } from '../../content/ids';
import type { GameState } from '../types';

const LAST_CLOCK = 'gameplay.lastClockMinute';
const GOAL_BEYOND_DOOR = 'gameplay.goalBeyondDoor';
const HEAD_START_UNTIL = 'gameplay.headStartUntilMinute';
const RUNNING_UNTIL = 'gameplay.runningUntilMinute';
const WINDED_UNTIL = 'gameplay.windedUntilMinute';
const BREATH_SPENT = 'gameplay.breathSpentSeconds';
const FUEL_LEFT = 'gameplay.fuelLeft.';
const LAST_USED = 'gameplay.lastUsed.';
const SECOND_WIND_SPENT = 'gameplay.secondWindSpent';
const LEARNED = 'gameplay.learned.';
const ESTABLISHED_AT = 'gameplay.establishedAtMinute';
const LAST_GLIMPSE = 'gameplay.lastGlimpseMinute';
const INTRUDER_NOTED = 'gameplay.intruderNoted';
const HEMMED_IN_NOTED = 'gameplay.hemmedInNoted';

function readNumber(state: GameState, key: string): number | null {
  const value = state.flags[key];
  return typeof value === 'number' ? value : null;
}

function writeNumber(state: GameState, key: string, value: number | null): void {
  if (value === null) delete state.flags[key];
  else state.flags[key] = value;
}

/** The clock as the day/night watcher last saw it; the current time on the very first look. */
export function lastSeenClock(state: GameState): number {
  return readNumber(state, LAST_CLOCK) ?? state.clockMinutes;
}

export function rememberClock(state: GameState): void {
  state.flags[LAST_CLOCK] = state.clockMinutes;
}

/** Where the player means to go once the locked door in the way has been dealt with. */
export function goalBeyondDoor(state: GameState, mapSize: number): GridPoint | null {
  const index = readNumber(state, GOAL_BEYOND_DOOR);
  return index === null ? null : { x: index % mapSize, y: Math.floor(index / mapSize) };
}

export function setGoalBeyondDoor(state: GameState, mapSize: number, goal: GridPoint | null): void {
  if (goal) state.flags[GOAL_BEYOND_DOOR] = tileIndex(mapSize, goal.x, goal.y);
  else delete state.flags[GOAL_BEYOND_DOOR];
}

/** Until this clock minute, monsters the player has just fled from hang back. */
export function setHeadStart(state: GameState, untilMinute: number): void {
  state.flags[HEAD_START_UNTIL] = untilMinute;
}

export function hasHeadStart(state: GameState): boolean {
  return state.clockMinutes < (readNumber(state, HEAD_START_UNTIL) ?? 0);
}

/** Until this clock minute the player keeps running though nothing may be after him; null for not at all. */
export function setRunningUntil(state: GameState, untilMinute: number | null): void {
  writeNumber(state, RUNNING_UNTIL, untilMinute);
}

export function isStillRunning(state: GameState): boolean {
  return state.clockMinutes < (readNumber(state, RUNNING_UNTIL) ?? 0);
}

/** Until this clock minute the player is too short of breath to run; null for not at all. */
export function setWindedUntil(state: GameState, untilMinute: number | null): void {
  writeNumber(state, WINDED_UNTIL, untilMinute);
}

export function isWinded(state: GameState): boolean {
  return state.clockMinutes < (readNumber(state, WINDED_UNTIL) ?? 0);
}

/** Seconds of running the player has not yet got his breath back from. */
export function breathSpent(state: GameState): number {
  return readNumber(state, BREATH_SPENT) ?? 0;
}

export function setBreathSpent(state: GameState, seconds: number): void {
  writeNumber(state, BREATH_SPENT, seconds > 0 ? seconds : null);
}

/** Fuel left in a light that is not currently equipped. */
export function storedFuel(state: GameState, light: ItemId): number {
  return readNumber(state, FUEL_LEFT + light) ?? 0;
}

export function storeFuel(state: GameState, light: ItemId, minutes: number): void {
  state.flags[FUEL_LEFT + light] = minutes;
}

/** Clock minute at which a reusable item last helped, or null. */
export function lastUsedMinute(state: GameState, item: ItemId): number | null {
  return readNumber(state, LAST_USED + item);
}

export function rememberUse(state: GameState, item: ItemId): void {
  state.flags[LAST_USED + item] = state.clockMinutes;
}

/** Whether the player's second wind has already come in this fight. */
export function isSecondWindSpent(state: GameState): boolean {
  return state.flags[SECOND_WIND_SPENT] === true;
}

export function setSecondWindSpent(state: GameState, spent: boolean): void {
  if (spent) state.flags[SECOND_WIND_SPENT] = true;
  else delete state.flags[SECOND_WIND_SPENT];
}

/** Notes that something has taught the player what it can. Returns false if it already had. */
export function learnOnce(state: GameState, lesson: string): boolean {
  if (state.flags[LEARNED + lesson] === true) return false;
  state.flags[LEARNED + lesson] = true;
  return true;
}

/** Clock minute at which the family home was found, or null. */
export function establishedMinute(state: GameState): number | null {
  return readNumber(state, ESTABLISHED_AT);
}

export function setEstablishedMinute(state: GameState, minute: number): void {
  state.flags[ESTABLISHED_AT] = minute;
}

/** Clock minute at which the player was last told of something drawing back into the fog, or null. */
export function lastGlimpseMinute(state: GameState): number | null {
  return readNumber(state, LAST_GLIMPSE);
}

export function rememberGlimpse(state: GameState): void {
  state.flags[LAST_GLIMPSE] = state.clockMinutes;
}

/** Whether the player has been told that something is in the house with him. */
export function isIntruderNoted(state: GameState): boolean {
  return state.flags[INTRUDER_NOTED] === true;
}

export function setIntruderNoted(state: GameState, noted: boolean): void {
  if (noted) state.flags[INTRUDER_NOTED] = true;
  else delete state.flags[INTRUDER_NOTED];
}

/** Whether the player already knows that he cannot get at anyone in this fight. */
export function isHemmedInNoted(state: GameState): boolean {
  return state.flags[HEMMED_IN_NOTED] === true;
}

export function setHemmedInNoted(state: GameState, noted: boolean): void {
  if (noted) state.flags[HEMMED_IN_NOTED] = true;
  else delete state.flags[HEMMED_IN_NOTED];
}

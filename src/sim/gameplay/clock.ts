/**
 * The passing of time: the game clock, dawn and dusk.
 *
 * Other systems may jump the clock forward (sleeping, forcing a door). Dawn and
 * dusk are therefore found by comparing the clock with where it was last seen.
 */
import type { SimContext } from '../context';
import { DAWN_MINUTE, DUSK_MINUTE, GAME_MINUTES_PER_SECOND, MINUTES_PER_DAY } from '../types';
import { lastSeenClock, rememberClock } from './scratchState';

/** Moves the clock on by real seconds of exploration. Returns the game minutes that passed. */
export function advanceClock(context: SimContext, seconds: number): number {
  const minutes = seconds * GAME_MINUTES_PER_SECOND;
  context.state.clockMinutes += minutes;
  return minutes;
}

/** Lets game minutes pass at once, for slow deliberate work. Dawn and dusk are announced on the next update. */
export function passGameTime(context: SimContext, minutes: number): void {
  context.state.clockMinutes += minutes;
}

/** Announces every dawn and dusk since the last look, in order, however far the clock has jumped. */
export function announceDawnsAndDusks(context: SimContext): void {
  const { state } = context;
  const previous = lastSeenClock(state);
  const now = state.clockMinutes;
  for (let day = Math.floor(previous / MINUTES_PER_DAY); day * MINUTES_PER_DAY <= now; day++) {
    const dawn = day * MINUTES_PER_DAY + DAWN_MINUTE;
    const dusk = day * MINUTES_PER_DAY + DUSK_MINUTE;
    if (previous < dawn && dawn <= now) announceDawn(context, day + 1);
    if (previous < dusk && dusk <= now) announceDusk(context, day + 1);
  }
  rememberClock(state);
}

function announceDawn(context: SimContext, day: number): void {
  pruneOldCorpses(context);
  context.events.emit('log', { text: `Day ${day}. The fog goes from black to grey, which is what passes for morning.`, tone: 'neutral' });
  context.events.emit('dayBegan', { day });
}

function announceDusk(context: SimContext, day: number): void {
  context.events.emit('log', { text: 'The light goes. Out past the reef, something else comes on.', tone: 'eerie' });
  context.events.emit('nightFell', { day });
}

/** A corpse lies through one dawn and is gone by the second. Its unused think timer counts the dawns. */
function pruneOldCorpses(context: SimContext): void {
  const { state } = context;
  state.monsters = state.monsters.filter((monster) => monster.mood !== 'dead' || monster.thinkTimer < 1);
  for (const monster of state.monsters) {
    if (monster.mood === 'dead') monster.thinkTimer += 1;
  }
}

/**
 * Omens for the rest of the game: rare, and answering to something. They come ahead of an
 * attack, on first finding a place, near the ring, and thicker as the mind gives way,
 * when some of them are not there at all.
 */
import { distance } from '../../core/grid';
import type { SimContext } from '../context';
import type { Omen } from '../events';
import { difficultyOf } from '../difficulty';
import { FLAGS, flagNumber } from '../story/flags';
import { kindsSoFar, note, recall, secondsSinceOmen, tilesSinceOmen } from './memory';
import { Repertoire, performOneOf, performUncle } from './perform';
import {
  AT_HOUSE_TILES, DIFFICULTY_WEIGHT, HERALD_MINUTES, LATER_LEAST_QUIET_SECONDS, LATER_QUIET_SECONDS, LATER_QUIET_TILES, LATER_SECONDS_BETWEEN_SHARP,
  LATER_SHARP_CHANCE, LOW_SANITY, LOW_SANITY_WAIT, NEAR_RITUAL_TILES, NEAR_RITUAL_WAIT, NEW_PLACE_SECONDS, UNREAL_CHANCE, UNREAL_SANITY,
} from './tuning';

const FAINT: Repertoire = [
  ['figure_in_fog', 4], ['birds_rise', 3], ['lamps_flicker', 3], ['shape_in_water', 4], ['footsteps_behind', 5], ['distant_cry', 2], ['bell_tolls', 1],
];
const SHARP: Repertoire = [['crossing', 4], ['door_slams', 3], ['watcher_at_window', 3]];
const BEFORE_AN_ATTACK: Repertoire = [['birds_rise', 3], ['lamps_flicker', 2], ['distant_cry', 3], ['bell_tolls', 2]];
const NEAR_THE_RING: Repertoire = [['whisper_close', 3], ['figure_in_fog', 4], ['distant_cry', 3], ['footsteps_behind', 4]];
const AS_THE_MIND_GOES: Repertoire = [['whisper_close', 5], ['footsteps_behind', 5], ['figure_in_fog', 4], ['lamps_flicker', 2], ['distant_cry', 1]];

/** Remembers that a place has just been found for the first time, so that it can be marked. */
export function watchForNewPlaces({ events, state }: SimContext): void {
  events.on('siteDiscovered', () => {
    if (state.base.established) note(state, 'newPlaceUntil', recall(state, 'seconds') + NEW_PLACE_SECONDS);
  });
}

export function directAfterwards(context: SimContext): void {
  const { state } = context;
  if (recall(state, 'quietSeconds') === 0) beginWaiting(context);
  if (secondsSinceOmen(state) < LATER_LEAST_QUIET_SECONDS) return;
  if (isAttackComing(context)) return heraldAttack(context);
  const isNewPlace = recall(state, 'seconds') < recall(state, 'newPlaceUntil');
  if (!isNewPlace && !isDue(context)) return;
  if (perform(context) === null) return;
  note(state, 'newPlaceUntil', 0);
  settleNextWait(context);
}

function perform(context: SimContext): Omen | null {
  const { rng, state } = context;
  if (sanityShare(context) < UNREAL_SANITY && rng.chance(UNREAL_CHANCE)) {
    const uncle = performUncle(context);
    if (uncle) return uncle;
  }
  const mayBeSharp = recall(state, 'seconds') - recall(state, 'lastSharpSeconds') >= LATER_SECONDS_BETWEEN_SHARP;
  const sharp = mayBeSharp && rng.chance(LATER_SHARP_CHANCE) ? performOneOf(context, SHARP, 'sharp') : null;
  return sharp ?? performOneOf(context, notTheSameAgain(context, faintRepertoire(context)), 'faint');
}

function faintRepertoire(context: SimContext): Repertoire {
  if (sanityShare(context) < LOW_SANITY) return AS_THE_MIND_GOES;
  return isNearRitual(context) ? NEAR_THE_RING : FAINT;
}

function notTheSameAgain({ state }: SimContext, repertoire: Repertoire): Repertoire {
  const last = kindsSoFar(state).at(-1);
  return repertoire.filter(([kind]) => kind !== last);
}

/** Whether the wait is over. What hastens it is judged now, not when the wait was set. */
function isDue(context: SimContext): boolean {
  const { state } = context;
  const haste = (sanityShare(context) < LOW_SANITY ? LOW_SANITY_WAIT : 1) * (isNearRitual(context) ? NEAR_RITUAL_WAIT : 1);
  return secondsSinceOmen(state) >= recall(state, 'quietSeconds') * haste && tilesSinceOmen(state) >= LATER_QUIET_TILES * haste;
}

/** The first wait is reckoned from now, also in a game saved before there were any omens. */
function beginWaiting(context: SimContext): void {
  note(context.state, 'lastSeconds', recall(context.state, 'seconds'));
  note(context.state, 'lastTiles', recall(context.state, 'tilesWalked'));
  settleNextWait(context);
}

/** Draws the next wait: a little shorter where the island presses harder. */
function settleNextWait({ rng, state }: SimContext): void {
  const pressure = 1 + (difficultyOf(state).threatPressure - 1) * DIFFICULTY_WEIGHT;
  note(state, 'quietSeconds', Math.round(rng.range(LATER_QUIET_SECONDS.min, LATER_QUIET_SECONDS.max) / pressure));
}

function sanityShare({ state: { player } }: SimContext): number {
  return player.sanity / player.maxSanity;
}

function isNearRitual({ island, state }: SimContext): boolean {
  return distance(state.player.tile, island.sites[island.landmarks.ritualSite]!.centre) <= NEAR_RITUAL_TILES;
}

/** Whether an attack on the house is minutes away, with the player there and nothing yet to warn him. */
function isAttackComing({ island, state }: SimContext): boolean {
  const due = flagNumber(state, FLAGS.attackAt);
  if (due === 0 || due === recall(state, 'heraldedAttack')) return false;
  const minutesLeft = due - state.clockMinutes;
  const isAtHouse = distance(state.player.tile, island.buildings[island.familyHomeBuildingId]!.door) <= AT_HOUSE_TILES;
  return isAtHouse && minutesLeft > 0 && minutesLeft <= HERALD_MINUTES;
}

function heraldAttack(context: SimContext): void {
  const { state } = context;
  if (performOneOf(context, BEFORE_AN_ATTACK, 'faint')) note(state, 'heraldedAttack', flagNumber(state, FLAGS.attackAt));
}

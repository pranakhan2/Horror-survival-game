/**
 * The walk from the ferry to the uncle's house, composed as a slow tightening: nothing;
 * then small things, easy to doubt; nothing again; then things harder to explain; and
 * then a silence that lasts to the door. At the house there are two beats more, and after
 * them the first fight.
 */
import type { SimContext } from '../context';
import type { Omen } from '../events';
import { distance } from '../../core/grid';
import { tilesLeft } from './journey';
import {
  hasPlayedBeat, kindsSoFar, note, notePlayedBeat, recall, secondsSinceOmen, tilesSinceOmen,
} from './memory';
import { Repertoire, performOneOf } from './perform';
import {
  AT_HOUSE_TILES, FIRST_STRETCH_TILES, HOUSE_PEACE_SECONDS, LEAST_QUIET_SECONDS, LEAST_QUIET_TILES, LEAST_SECONDS_BETWEEN_SHARP,
  LEAST_TILES_BETWEEN_SHARP, MOST_OF_ONE_FAINT_KIND, MOST_OMENS_BEFORE_FIRST_FIGHT, MOST_SHARP_OMENS_BEFORE_FIRST_FIGHT, QUIET_TILES,
  SECONDS_BETWEEN_HOUSE_BEATS, SILENT_TILES_BEFORE_HOUSE, WALK,
} from './tuning';

/** Small things, any of which might have been nothing. */
const DOUBTFUL: Repertoire = [
  ['figure_in_fog', 3], ['birds_rise', 4], ['lamps_flicker', 3], ['shape_in_water', 5], ['distant_cry', 1],
];
/** The same, once the player has begun to listen for them. */
const LISTENING: Repertoire = [
  ['footsteps_behind', 8], ['figure_in_fog', 5], ['lamps_flicker', 3], ['birds_rise', 2], ['shape_in_water', 3], ['distant_cry', 1],
];
/** Things that cannot have been nothing. */
const SHARP: Repertoire = [['crossing', 6], ['door_slams', 3], ['watcher_at_window', 3]];
/** The first of them, if the road allows: what the quiet has been keeping back. */
const CROSSING: Repertoire = [['crossing', 1]];

interface Beat {
  /** Share of the way at which it falls due. */
  from: number;
  /** Share of the way past which it is too late for it. */
  until: number;
  intensity: Omen['intensity'];
  repertoire: Repertoire;
}

const { doubtBegins, middleBegins, sharpBegins, silenceBegins } = WALK;
const doubt = (from: number): Beat => ({ from, until: middleBegins, intensity: 'faint', repertoire: DOUBTFUL });
const listening = (from: number): Beat => ({ from, until: silenceBegins, intensity: 'faint', repertoire: LISTENING });
const sharp = (from: number, repertoire = SHARP): Beat => ({ from, until: silenceBegins, intensity: 'sharp', repertoire });

/** Eight or nine at the most; someone who hurries passes some of them by. */
export const WALK_BEATS: readonly Beat[] = [
  doubt(doubtBegins), doubt(0.2), doubt(0.28), doubt(0.36),
  sharp(sharpBegins, CROSSING), listening(0.58), sharp(0.65), listening(0.7), sharp(0.74),
];

export const HOUSE_BEATS: readonly Repertoire[] = [[['bell_tolls', 1]], [['footsteps_behind', 1]]];

/** Whether the player is within the last stretch, where nothing at all happens. */
export function isInSilence({ island, state }: SimContext): boolean {
  const left = tilesLeft(island, state.player.tile);
  return left !== null && left <= SILENT_TILES_BEFORE_HOUSE;
}

/** Looks for the next beat of the walk, and plays it if its time has come and the place allows. */
export function directWalk(context: SimContext): void {
  const { state, rng } = context;
  const share = recall(state, 'furthestShare');
  if (recall(state, 'tilesWalked') < FIRST_STRETCH_TILES || isInSilence(context) || !isQuietEnough(context)) return;
  for (const [index, beat] of WALK_BEATS.entries()) {
    if (share < beat.from || share >= beat.until || hasPlayedBeat(state, index)) continue;
    if (beat.intensity === 'sharp' && !isSharpAllowed(context)) continue;
    const omen = performOneOf(context, withoutRepeats(context, beat), beat.intensity);
    if (!omen) continue;
    notePlayedBeat(state, index);
    countInOpening(context, omen);
    note(state, 'quietTiles', rng.int(QUIET_TILES.min, QUIET_TILES.max));
    return;
  }
}

function isQuietEnough({ state }: SimContext): boolean {
  return recall(state, 'openingCount') < MOST_OMENS_BEFORE_FIRST_FIGHT - HOUSE_BEATS.length
    && secondsSinceOmen(state) >= LEAST_QUIET_SECONDS
    && tilesSinceOmen(state) >= Math.max(LEAST_QUIET_TILES, recall(state, 'quietTiles'));
}

function isSharpAllowed({ state }: SimContext): boolean {
  return recall(state, 'openingSharpCount') < MOST_SHARP_OMENS_BEFORE_FIRST_FIGHT
    && recall(state, 'seconds') - recall(state, 'lastSharpSeconds') >= LEAST_SECONDS_BETWEEN_SHARP
    && recall(state, 'tilesWalked') - recall(state, 'lastSharpTiles') >= LEAST_TILES_BETWEEN_SHARP;
}

/** Each sharp thing happens once; a faint one may come back, though not at once. */
function withoutRepeats({ state }: SimContext, { intensity, repertoire }: Beat): Repertoire {
  const past = kindsSoFar(state);
  const most = intensity === 'sharp' ? 1 : MOST_OF_ONE_FAINT_KIND;
  return repertoire.filter(([kind]) => past.at(-1) !== kind && past.filter((each) => each === kind).length < most);
}

/** The house is his, and quiet. One stroke of a bell; and then he is not quite alone in the yard. */
export function directHouse(context: SimContext): void {
  const { island, state } = context;
  if (recall(state, 'houseSeconds') < 0) note(state, 'houseSeconds', recall(state, 'seconds'));
  const repertoire = HOUSE_BEATS[recall(state, 'houseBeats')];
  const isPeaceOver = recall(state, 'seconds') - recall(state, 'houseSeconds') >= HOUSE_PEACE_SECONDS;
  if (!repertoire || !isPeaceOver || secondsSinceOmen(state) < SECONDS_BETWEEN_HOUSE_BEATS) return;
  if (distance(state.player.tile, island.buildings[island.familyHomeBuildingId]!.door) > AT_HOUSE_TILES) return;
  const omen = performOneOf(context, repertoire, 'faint');
  if (!omen) return;
  note(state, 'houseBeats', recall(state, 'houseBeats') + 1);
  countInOpening(context, omen);
}

function countInOpening({ state }: SimContext, { intensity }: Omen): void {
  note(state, 'openingCount', recall(state, 'openingCount') + 1);
  if (intensity === 'sharp') note(state, 'openingSharpCount', recall(state, 'openingSharpCount') + 1);
}

/** How the walk should feel just now, for the music: `dread` rises along the way, and `hush` takes its place before the house. */
export function walkMood(context: SimContext): { dread: number; hush: boolean } {
  const { state } = context;
  if (state.base.established) return { dread: 0, hush: false };
  if (isInSilence(context)) return { dread: 0, hush: true };
  const share = recall(state, 'furthestShare');
  return { dread: Math.min(1, Math.max(0, (share - doubtBegins) / (silenceBegins - doubtBegins))), hush: false };
}

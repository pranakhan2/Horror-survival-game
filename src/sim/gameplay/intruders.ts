/**
 * Things inside the family home. The house may be shut again with one of them still in
 * it. It is then as dangerous as ever, and knows where in the house the player is; when
 * it has lost him, or never had him, it leaves by the door. Nothing stays there for good.
 */
import { GridPoint, NEIGHBOUR_STEPS, distance } from '../../core/grid';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { isWalkable, occupantOf } from '../queries';
import type { MonsterState } from '../types';
import { intrudersAtHome, isHomeShut, isHomeTile, isPlayerHome } from './homeBase';
import { findMonsterPath } from './monsterSenses';
import { vanishQuietly } from './monsters';
import { advanceAlongPath, haltMover } from './movers';
import { HOUSE_QUIET_LINE, INTRUDER_LINE, INTRUDER_REST_REFUSAL } from './narration';
import { isIntruderNoted, setIntruderNoted } from './scratchState';
import { DEN_DISTANCE_TILES, WITHDRAW_SECONDS } from './tuning';

const DEN_ATTEMPTS = 16;

/** Why the player cannot sleep at home while something is in there with him, in words for him; null when nothing is. */
export function homeIntruderRefusal(context: SimContext): string | null {
  return isPlayerHome(context) && intrudersAtHome(context).length > 0 ? INTRUDER_REST_REFUSAL : null;
}

/** Tells the player once when the house is shut with something inside, and once when it is gone. */
export function watchForIntruders(context: SimContext): void {
  const { state, events } = context;
  const isInside = intrudersAtHome(context).length > 0;
  if (isInside === isIntruderNoted(state)) return;
  if (isInside && !(isHomeShut(context) && isPlayerHome(context))) return;
  setIntruderNoted(state, isInside);
  if (isInside) events.emit('log', { text: INTRUDER_LINE, tone: 'bad' });
  else if (isPlayerHome(context)) events.emit('log', { text: HOUSE_QUIET_LINE, tone: 'good' });
}

/** Takes an intruder that has no business with the player towards the door, and away. */
export function leaveHouse(context: SimContext, monster: MonsterState, seconds: number): void {
  if (monster.progress === 0 && !isHeadedOut(context, monster)) {
    const wayOut = pathOutside(context, monster);
    if (!wayOut) return turnOut(context, monster);
    monster.path = wayOut;
  }
  advanceAlongPath(context, monster, seconds, MONSTERS[monster.kind].roamSpeed);
  if (!isHomeTile(context, monster.tile)) withdrawToDen(context, monster);
}

/** Puts every intruder out at once: when the player first finds the house, and when he wakes there after a collapse. */
export function clearHouse(context: SimContext): void {
  for (const monster of intrudersAtHome(context)) turnOut(context, monster);
}

function isHeadedOut(context: SimContext, monster: MonsterState): boolean {
  const destination = monster.path[monster.path.length - 1];
  return destination !== undefined && !isHomeTile(context, destination);
}

function pathOutside(context: SimContext, monster: MonsterState): GridPoint[] | null {
  for (const tile of doorsteps(context)) {
    const path = findMonsterPath(context, monster.tile, tile, 0);
    if (path) return path;
  }
  return null;
}

/** The free ground just outside the front door. */
function doorsteps(context: SimContext): GridPoint[] {
  const { door } = context.island.buildings[context.island.familyHomeBuildingId]!;
  return NEIGHBOUR_STEPS
    .map((step) => ({ x: door.x + step.x, y: door.y + step.y }))
    .filter((tile) => isWalkable(context, tile.x, tile.y) && !isHomeTile(context, tile));
}

/** Once outside, it goes far enough off to be no more trouble to a sleeper, and wanders there. */
function withdrawToDen(context: SimContext, monster: MonsterState): void {
  const den = findDen(context, monster.tile);
  monster.home = den ?? { ...monster.tile };
  monster.mood = 'fleeing';
  monster.thinkTimer = WITHDRAW_SECONDS;
  monster.path = den ? findMonsterPath(context, monster.tile, den, 0) ?? [] : [];
  monster.progress = 0;
}

/** For one that cannot walk out: it is simply no longer there. */
function turnOut(context: SimContext, monster: MonsterState): void {
  const [doorstep] = doorsteps(context);
  const den = doorstep && findDen(context, doorstep);
  if (!den) return vanishQuietly(context, monster);
  haltMover(monster);
  monster.tile = { ...den };
  monster.home = den;
  monster.mood = 'roaming';
  monster.thinkTimer = 0;
}

/** Somewhere well away from the house that can be walked to from beside it. */
function findDen(context: SimContext, from: GridPoint): GridPoint | null {
  const { rng, island, state } = context;
  const { door } = island.buildings[island.familyHomeBuildingId]!;
  for (let attempt = 0; attempt < DEN_ATTEMPTS; attempt++) {
    const angle = rng.range(0, Math.PI * 2);
    const tile = { x: Math.round(door.x + Math.cos(angle) * DEN_DISTANCE_TILES), y: Math.round(door.y + Math.sin(angle) * DEN_DISTANCE_TILES) };
    const isFree = isWalkable(context, tile.x, tile.y) && !isHomeTile(context, tile) && !occupantOf(state, tile);
    if (isFree && distance(tile, state.player.tile) >= DEN_DISTANCE_TILES / 2 && findMonsterPath(context, from, tile, 0)) return tile;
  }
  return null;
}

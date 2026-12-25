/**
 * What happens when health or sanity runs out. On most levels the player blacks
 * out and comes to somewhere safe, hours later; on the harshest, it is the end.
 */
import { GridPoint, distance, rectCentre } from '../../core/grid';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import { buildingAtTile, findSurvivor, isWalkable, livingMonsters, nearestFreeTile, occupantOf } from '../queries';
import { GAME_MINUTES_PER_SECOND } from '../types';
import { passGameTime } from './clock';
import { onPlayerSteppedFrom } from './discovery';
import { abandonBarricade } from './fortifications';
import { HOME_BREACHED_FLAG } from './homeBase';
import { findPlayerPath } from './innerDoors';
import { clearHouse } from './intruders';
import { vanishQuietly } from './monsters';
import { haltMover } from './movers';
import { COLLAPSE_LINES, FINAL_LINES } from './narration';
import { endGame } from './playerCondition';
import { forgetIntentions } from './playerMovement';
import { stopRunning } from './running';
import { setHeadStart } from './scratchState';
import {
  COLLAPSE_HOURS, COLLAPSE_MIN_SANITY, COLLAPSE_WAKING_HEALTH_SHARE, WAKING_GRACE_SECONDS,
} from './tuning';

const MINUTES_PER_HOUR = 60;

type CollapseCause = 'health' | 'sanity';

/**
 * Deals with a player who has nothing left, if that is how things stand. Any fight
 * must already have been finished. Returns whether the game is over.
 */
export function resolveCollapse(context: SimContext): boolean {
  const { player, ending } = context.state;
  if (ending) return true;
  const cause: CollapseCause | null = player.health <= 0 ? 'health' : player.sanity <= 0 ? 'sanity' : null;
  if (!cause) return false;
  if (difficultyOf(context.state).collapse === 'rescued') {
    wakeSomewhereSafe(context, cause);
    return false;
  }
  context.events.emit('log', { text: FINAL_LINES[cause], tone: cause === 'health' ? 'bad' : 'eerie' });
  endGame(context, cause === 'health' ? 'died' : 'lost_mind');
  return true;
}

function wakeSomewhereSafe(context: SimContext, cause: CollapseCause): void {
  const { state, events } = context;
  const { player } = state;
  const wakesAtHome = state.base.established;

  callOffTheHunt(context);
  stopRunning(context);
  player.health = Math.round(player.maxHealth * COLLAPSE_WAKING_HEALTH_SHARE);
  player.sanity = Math.max(player.sanity, COLLAPSE_MIN_SANITY);
  passGameTime(context, COLLAPSE_HOURS * MINUTES_PER_HOUR);
  setHeadStart(state, state.clockMinutes + WAKING_GRACE_SECONDS * GAME_MINUTES_PER_SECOND);

  const { playerStart } = context.island;
  relocatePlayer(context, wakesAtHome ? freeTileInHome(context) : nearestFreeTile(context, playerStart) ?? playerStart);
  events.emit('log', { text: COLLAPSE_LINES[cause][wakesAtHome ? 'home' : 'dock'], tone: 'eerie' });
  events.emit('playerCollapsed', { cause, wokeAt: { ...player.tile } });
}

/** Puts the player, and any follower, somewhere else at once, dropping whatever he was about to do. */
export function relocatePlayer(context: SimContext, tile: GridPoint): void {
  const { player } = context.state;
  const previous = player.tile;
  const leftBuilding = buildingAtTile(context.island, previous);
  forgetIntentions(context);
  haltMover(player);
  player.tile = { ...tile };
  // A barricade with nobody behind it could never be opened again.
  if (leftBuilding !== buildingAtTile(context.island, tile)) abandonBarricade(context, leftBuilding);
  bringFollower(context);
  onPlayerSteppedFrom(context, previous);
}

/** By the time the player wakes, whatever was after them has long since gone back where it came from. */
function callOffTheHunt(context: SimContext): void {
  for (const monster of livingMonsters(context.state)) {
    if (monster.isHallucination) {
      vanishQuietly(context, monster);
    } else if (monster.mood === 'stalking' || monster.mood === 'fleeing') {
      haltMover(monster);
      monster.tile = { ...monster.home };
      monster.mood = 'roaming';
      monster.thinkTimer = 0;
    }
  }
  clearHouse(context);
  delete context.state.flags[HOME_BREACHED_FLAG];
}

/** A clear patch of floor in the family home, as near the middle as the furniture allows. */
function freeTileInHome(context: SimContext): GridPoint {
  const { island, state } = context;
  const { id, footprint, door } = island.buildings[island.familyHomeBuildingId]!;
  // Whoever brought the player in got the door open; it must not trap them now.
  if (!state.unlockedBuildings.includes(id)) state.unlockedBuildings.push(id);
  const centre = rectCentre(footprint);
  const free: GridPoint[] = [];
  for (let y = footprint.y; y < footprint.y + footprint.h; y++) {
    for (let x = footprint.x; x < footprint.x + footprint.w; x++) {
      const tile = { x, y };
      if (!isWalkable(context, x, y) || occupantOf(state, tile)) continue;
      free.push(tile);
    }
  }
  free.sort((a, b) => distance(a, centre) - distance(b, centre));
  // Not in a room behind a door he has no way of opening.
  return free.find((tile) => findPlayerPath(context, tile, door, 1) !== null) ?? { ...island.playerStart };
}

function bringFollower(context: SimContext): void {
  const { state } = context;
  const follower = state.player.followerId === null ? undefined : findSurvivor(state, state.player.followerId);
  if (!follower || follower.status !== 'follower') return;
  haltMover(follower);
  follower.tile = nearestFreeTile(context, state.player.tile) ?? { ...state.player.tile };
}

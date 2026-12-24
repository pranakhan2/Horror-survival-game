/**
 * Tap-to-move: where the player is walking, what they mean to use when they get
 * there, and what happens when a locked door is in the way.
 */
import { GridPoint, NEIGHBOUR_STEPS, chebyshevDistance, distance, facingAngle, inBounds, sameTile, tileIndex } from '../../core/grid';
import type { SimContext } from '../context';
import { findWalkingPath, isWalkable } from '../queries';
import { PLAYER_WALK_SPEED } from '../types';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { useContainer } from './containers';
import { onPlayerSteppedFrom } from './discovery';
import { lockedBuildingAt, tryLockedDoor } from './doors';
import { isBarredInFrom } from './fortifications';
import { advanceAlongPath } from './movers';
import { goalBeyondDoor, setGoalBeyondDoor } from './scratchState';

const NO_WAY_THERE = 'You can see no way there.';
const BARRED_IN = 'The door is barred. Unbar it first.';

/**
 * Walks to a tile, or to the nearest reachable tile when it cannot be stood on.
 * Tapping a locked building walks to its door and tries it.
 */
export function setPlayerDestination(context: SimContext, tile: GridPoint): ActionResult {
  const refusal = refuseIfBusy(context);
  if (refusal) return refusal;
  if (!inBounds(context.island.size, tile.x, tile.y)) return refuse(NO_WAY_THERE);

  if (isBarredInFrom(context, tile)) return refuse(BARRED_IN);

  forgetIntentions(context);
  if (lockedBuildingAt(context, tile)) return walkToLockedDoor(context, tile);

  if (isWalkable(context, tile.x, tile.y) && walkTo(context, tile, 0)) return SUCCESS;
  const nearest = nearestReachableTile(context, tile);
  return nearest && walkTo(context, nearest, 0) ? SUCCESS : refuse(NO_WAY_THERE);
}

/** Walks to an interactable and uses it on arrival; at once when already beside it. */
export function interactWith(context: SimContext, interactableId: number): ActionResult {
  const refusal = refuseIfBusy(context);
  if (refusal) return refusal;
  const interactable = context.island.interactables[interactableId];
  if (!interactable) return refuse('There is nothing there.');
  if (isBarredInFrom(context, interactable.tile)) return refuse(BARRED_IN);

  forgetIntentions(context);
  const { player } = context.state;
  if (lockedBuildingAt(context, interactable.tile)) {
    player.pendingInteractableId = interactableId;
    return walkToLockedDoor(context, interactable.tile);
  }
  if (!walkTo(context, interactable.tile, 1)) return refuse(NO_WAY_THERE);
  player.pendingInteractableId = interactableId;
  if (player.path.length === 0) finishWalk(context);
  return SUCCESS;
}

/** Stops walking (finishing the current step, so nothing jumps) and forgets what the walk was for. */
export function stopPlayer(context: SimContext): void {
  const { player } = context.state;
  forgetIntentions(context);
  player.path = player.progress > 0 ? player.path.slice(0, 1) : [];
}

/** Carries the player along their path and acts on arrival. */
export function updatePlayerMovement(context: SimContext, seconds: number): void {
  const { player } = context.state;
  if (player.path.length === 0) return;
  advanceAlongPath(context, player, seconds, PLAYER_WALK_SPEED, (previous) => onPlayerSteppedFrom(context, previous));
  if (player.path.length === 0) finishWalk(context);
}

/** Drops any pending interaction or door, without touching the path. */
export function forgetIntentions(context: SimContext): void {
  context.state.player.pendingInteractableId = null;
  setGoalBeyondDoor(context.state, context.island.size, null);
}

function refuseIfBusy(context: SimContext): ActionResult | null {
  if (context.state.ending) return refuse('It is over.');
  if (context.state.combat) return refuse('Not while something is upon you.');
  return null;
}

/** Sets a path that ends within `stopWithin` steps of the goal. Mid-step, the current step is finished first. */
function walkTo(context: SimContext, goal: GridPoint, stopWithin: number): boolean {
  const { player } = context.state;
  const { size } = context.island;
  const currentStep = player.progress > 0 ? player.path[0] : undefined;
  const path = findWalkingPath(context, currentStep ?? player.tile, goal, { stopWithin, maxExpansions: size * size });
  if (!path) return false;
  player.path = currentStep ? [currentStep, ...path] : path;
  return true;
}

function walkToLockedDoor(context: SimContext, goal: GridPoint): ActionResult {
  const building = lockedBuildingAt(context, goal)!;
  if (!walkTo(context, building.door, 1)) {
    forgetIntentions(context);
    return refuse(NO_WAY_THERE);
  }
  setGoalBeyondDoor(context.state, context.island.size, goal);
  if (context.state.player.path.length === 0) finishWalk(context);
  return SUCCESS;
}

/** The player has reached the end of their path: try the door, or use what they came for. */
function finishWalk(context: SimContext): void {
  const goal = goalBeyondDoor(context.state, context.island.size);
  if (goal) arriveAtLockedDoor(context, goal);
  else usePendingInteractable(context);
}

function arriveAtLockedDoor(context: SimContext, goal: GridPoint): void {
  const { player } = context.state;
  const pendingInteractableId = player.pendingInteractableId;
  const building = lockedBuildingAt(context, goal);
  forgetIntentions(context);
  if (building) {
    player.facing = facingAngle(player.tile, building.door);
    if (!tryLockedDoor(context, building)) return;
  }
  if (pendingInteractableId !== null) interactWith(context, pendingInteractableId);
  else setPlayerDestination(context, goal);
}

function usePendingInteractable(context: SimContext): void {
  const { player } = context.state;
  const id = player.pendingInteractableId;
  if (id === null) return;
  player.pendingInteractableId = null;
  const interactable = context.island.interactables[id]!;
  if (chebyshevDistance(player.tile, interactable.tile) > 1) return;
  if (!sameTile(player.tile, interactable.tile)) player.facing = facingAngle(player.tile, interactable.tile);
  context.events.emit('interactableUsed', { interactableId: id });
  if (interactable.type === 'container') useContainer(context, interactable);
}

/** Of all the ground the player can walk to, the tile closest to `target`. */
function nearestReachableTile(context: SimContext, target: GridPoint): GridPoint | null {
  const { size } = context.island;
  const start = context.state.player.tile;
  const visited = new Uint8Array(size * size);
  visited[tileIndex(size, start.x, start.y)] = 1;
  const queue: GridPoint[] = [start];
  let best = start;
  // Orthogonal steps are enough: diagonals never reach anywhere they cannot.
  const orthogonalSteps = NEIGHBOUR_STEPS.slice(0, 4);
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head]!;
    if (distance(current, target) < distance(best, target)) best = current;
    for (const step of orthogonalSteps) {
      const x = current.x + step.x;
      const y = current.y + step.y;
      if (!isWalkable(context, x, y) || visited[tileIndex(size, x, y)]) continue;
      visited[tileIndex(size, x, y)] = 1;
      queue.push({ x, y });
    }
  }
  return best;
}

/**
 * Tap-to-move: where the player is walking, what they mean to use when they get
 * there, and what happens when a door is in the way.
 */
import { GridPoint, NEIGHBOUR_STEPS, chebyshevDistance, distance, facingAngle, inBounds, sameTile, tileIndex } from '../../core/grid';
import type { SimContext } from '../context';
import { closedInnerDoorAt } from '../queries';
import { PLAYER_RUN_SPEED, PLAYER_WALK_SPEED } from '../types';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { useContainer } from './containers';
import { onPlayerSteppedFrom } from './discovery';
import { lockedBuildingAt, tryLockedDoor } from './doors';
import { isBarredInFrom } from './fortifications';
import { findPlayerPath, innerDoorInTheWay, playerWalkCost, tryInnerDoor } from './innerDoors';
import { advanceAlongPath, haltMover } from './movers';
import { goalBeyondDoor, setGoalBeyondDoor } from './scratchState';

const NO_WAY_THERE = 'You can see no way there.';
const BARRED_IN = 'The door is barred. Unbar it first.';

/**
 * Walks to a tile, or to the nearest reachable tile when it cannot be stood on.
 * Tapping a locked building, or a room behind a door that will not open, walks to the
 * door and tries it. Inner doors the player can open are opened on the way.
 */
export function setPlayerDestination(context: SimContext, tile: GridPoint): ActionResult {
  const refusal = refuseIfBusy(context);
  if (refusal) return refusal;
  if (!inBounds(context.island.size, tile.x, tile.y)) return refuse(NO_WAY_THERE);

  if (isBarredInFrom(context, tile)) return refuse(BARRED_IN);

  forgetIntentions(context);
  if (lockedBuildingAt(context, tile)) return walkToLockedDoor(context, tile);

  if (canWalkOnto(context, tile.x, tile.y) && walkTo(context, tile, 0)) return SUCCESS;
  if (walkToShutInnerDoor(context, tile, 0)) return SUCCESS;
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
  player.pendingInteractableId = interactableId;
  if (!walkTo(context, interactable.tile, 1)) {
    if (walkToShutInnerDoor(context, interactable.tile, 1)) return SUCCESS;
    player.pendingInteractableId = null;
    return refuse(NO_WAY_THERE);
  }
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
  openDoorAhead(context);
  advanceAlongPath(context, player, seconds, playerPace(context), (previous) => {
    onPlayerSteppedFrom(context, previous);
    openDoorAhead(context);
  });
  if (player.path.length === 0) finishWalk(context);
}

/** Whether something real has noticed the player and is coming: the one time he runs. */
export function isPlayerRunning(context: SimContext): boolean {
  return context.state.monsters.some((monster) => monster.mood === 'stalking' && !monster.isHallucination);
}

/** He walks unless he has something to run from. */
function playerPace(context: SimContext): number {
  return isPlayerRunning(context) ? PLAYER_RUN_SPEED : PLAYER_WALK_SPEED;
}

/** Drops any pending interaction or door, without touching the path. */
export function forgetIntentions(context: SimContext): void {
  context.state.player.pendingInteractableId = null;
  setGoalBeyondDoor(context.state, context.island.size, null);
}

/** Opens the inner door the player is about to walk through, or stops him in front of it. */
function openDoorAhead(context: SimContext): void {
  const { player } = context.state;
  const next = player.path[0];
  const door = next && closedInnerDoorAt(context, next);
  if (!door) return;
  player.facing = facingAngle(player.tile, door.tile);
  if (tryInnerDoor(context, door)) return;
  forgetIntentions(context);
  haltMover(player);
}

/** Whether the player could stand on a tile, opening a door to do it if need be. */
function canWalkOnto(context: SimContext, x: number, y: number): boolean {
  return Number.isFinite(playerWalkCost(context, x, y));
}

function refuseIfBusy(context: SimContext): ActionResult | null {
  if (context.state.ending) return refuse('It is over.');
  if (context.state.combat) return refuse('Not while something is upon you.');
  return null;
}

/** Sets a path that ends within `stopWithin` steps of the goal. Mid-step, the current step is finished first. */
function walkTo(context: SimContext, goal: GridPoint, stopWithin: number): boolean {
  const { player } = context.state;
  const currentStep = stepInHand(context);
  const path = findPlayerPath(context, currentStep ?? player.tile, goal, stopWithin);
  if (!path) return false;
  player.path = currentStep ? [currentStep, ...path] : path;
  return true;
}

/** The tile the player is halfway onto, if any. */
function stepInHand({ state: { player } }: SimContext): GridPoint | undefined {
  return player.progress > 0 ? player.path[0] : undefined;
}

/** When a door he cannot open is all that keeps the player from a goal, sends him to try it. Returns whether that was so. */
function walkToShutInnerDoor(context: SimContext, goal: GridPoint, stopWithin: number): boolean {
  const { player } = context.state;
  const door = innerDoorInTheWay(context, stepInHand(context) ?? player.tile, goal, stopWithin);
  if (!door || !walkTo(context, door.tile, 1)) return false;
  setGoalBeyondDoor(context.state, context.island.size, goal);
  if (player.path.length === 0) finishWalk(context);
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
  if (goal) arriveAtShutDoor(context, goal);
  else usePendingInteractable(context);
}

/** Tries the door that was in the way, and carries on through it if it opens. */
function arriveAtShutDoor(context: SimContext, goal: GridPoint): void {
  const { player } = context.state;
  const pendingInteractableId = player.pendingInteractableId;
  const building = lockedBuildingAt(context, goal);
  forgetIntentions(context);
  if (building) {
    player.facing = facingAngle(player.tile, building.door);
    if (!tryLockedDoor(context, building)) return;
  } else if (!passInnerDoor(context, goal, pendingInteractableId === null ? 0 : 1)) return;
  if (pendingInteractableId !== null) interactWith(context, pendingInteractableId);
  else setPlayerDestination(context, goal);
}

/** Tries the inner door that keeps the player from his goal. False when it stays shut. */
function passInnerDoor(context: SimContext, goal: GridPoint, stopWithin: number): boolean {
  const { player } = context.state;
  const door = innerDoorInTheWay(context, player.tile, goal, stopWithin);
  if (!door) return true;
  if (chebyshevDistance(player.tile, door.tile) > 1) return false;
  player.facing = facingAngle(player.tile, door.tile);
  return tryInnerDoor(context, door);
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
      if (!inBounds(size, x, y) || visited[tileIndex(size, x, y)] || !canWalkOnto(context, x, y)) continue;
      visited[tileIndex(size, x, y)] = 1;
      queue.push({ x, y });
    }
  }
  return best;
}

/**
 * How islanders move about outside combat: followers keep a step behind the player,
 * residents potter round the yard, everyone else shifts their feet indoors.
 */
import { GridPoint, NEIGHBOUR_STEPS, distance, facingAngle, sameTile, tileIndex } from '../../core/grid';
import { TERRAIN_MOVE_COST } from '../../world/types';
import type { SimContext } from '../context';
import { isPlayerRunning } from '../gameplay';
import { findWalkingPath, isWalkable, nearestFreeTile, occupantOf } from '../queries';
import type { SurvivorState } from '../types';
import { distanceFromHome, familyHome } from './places';
import {
  FOLLOWER_CATCH_UP_DISTANCE, FOLLOWER_RUN_SPEED, FOLLOW_DISTANCE, IDLE_SHUFFLE_SECONDS, OUT_OF_SIGHT_DISTANCE, REPATH_SECONDS,
  SURVIVOR_IDLE_SPEED, SURVIVOR_WALK_SPEED, YARD_RADIUS,
} from './tuning';

/**
 * Seconds until each person next reconsiders where to go. Deliberately not part of
 * the saved game: after loading, everyone simply thinks again.
 */
const secondsToNextThought = new WeakMap<SurvivorState, number>();

/** Moves every living, present survivor for one frame. */
export function moveSurvivors(ctx: SimContext, seconds: number): void {
  for (const survivor of ctx.state.survivors) {
    if (survivor.status === 'dead' || survivor.status === 'missing') continue;
    if (survivor.status === 'follower') moveFollower(ctx, survivor, seconds);
    else if (survivor.status === 'resident') moveResident(ctx, survivor, seconds);
    else idle(ctx, survivor, seconds, staysIndoorsOrNear(ctx, survivor));
  }
}

function moveFollower(ctx: SimContext, survivor: SurvivorState, seconds: number): void {
  const { player } = ctx.state;
  const gap = distance(survivor.tile, player.tile);
  if (gap > FOLLOWER_CATCH_UP_DISTANCE) {
    const besidePlayer = nearestFreeTile(ctx, player.tile, FOLLOW_DISTANCE + 1);
    if (besidePlayer) placeAt(survivor, besidePlayer);
    return;
  }
  const goal = survivor.path[survivor.path.length - 1];
  const headingAstray = goal ? distance(goal, player.tile) > FOLLOW_DISTANCE : gap > FOLLOW_DISTANCE;
  if (headingAstray && isTimeToThink(survivor, seconds, REPATH_SECONDS)) {
    setPath(survivor, findWalkingPath(ctx, survivor.tile, player.tile, { stopWithin: 1 }));
  }
  if (survivor.path.length === 0) survivor.facing = facingAngle(survivor.tile, player.tile);
  walk(ctx, survivor, seconds, isPlayerRunning(ctx) ? FOLLOWER_RUN_SPEED : SURVIVOR_WALK_SPEED);
}

function moveResident(ctx: SimContext, survivor: SurvivorState, seconds: number): void {
  if (distanceFromHome(ctx, survivor.tile) <= YARD_RADIUS) {
    idle(ctx, survivor, seconds, (tile) => distanceFromHome(ctx, tile) <= YARD_RADIUS);
    return;
  }
  if (distance(survivor.tile, ctx.state.player.tile) > OUT_OF_SIGHT_DISTANCE) {
    const inTheYard = nearestFreeTile(ctx, doorstep(ctx), 8);
    if (inTheYard) placeAt(survivor, inTheYard);
    return;
  }
  if (survivor.path.length === 0 && isTimeToThink(survivor, seconds, REPATH_SECONDS * 10)) {
    setPath(survivor, findWalkingPath(ctx, survivor.tile, doorstep(ctx), { stopWithin: 3 }));
  }
  walk(ctx, survivor, seconds, SURVIVOR_WALK_SPEED);
}

/** The tile just outside the family home's front door. */
export function doorstep(ctx: SimContext): GridPoint {
  const home = familyHome(ctx);
  const outward = { north: { x: 0, y: -1 }, east: { x: 1, y: 0 }, south: { x: 0, y: 1 }, west: { x: -1, y: 0 } }[home.doorFacing];
  return { x: home.door.x + outward.x * 2, y: home.door.y + outward.y * 2 };
}

/** People who have not joined keep to the building, or the few yards, where they were found. */
function staysIndoorsOrNear(ctx: SimContext, survivor: SurvivorState): (tile: GridPoint) => boolean {
  const { island } = ctx;
  const buildingOf = (tile: GridPoint): number => island.buildingAt[tileIndex(island.size, tile.x, tile.y)]!;
  const own = buildingOf(survivor.tile);
  return (tile) => buildingOf(tile) === own && (own >= 0 || island.siteAt[tileIndex(island.size, tile.x, tile.y)] === survivor.homeSiteId);
}

/** Now and then takes a single step onto a permitted neighbouring tile. */
function idle(ctx: SimContext, survivor: SurvivorState, seconds: number, permitted: (tile: GridPoint) => boolean): void {
  if (survivor.path.length === 0) {
    if (isTimeToThink(survivor, seconds, 0)) {
      secondsToNextThought.set(survivor, ctx.rng.range(IDLE_SHUFFLE_SECONDS.min, IDLE_SHUFFLE_SECONDS.max));
      const step = ctx.rng.pick(NEIGHBOUR_STEPS.slice(0, 4));
      const tile = { x: survivor.tile.x + step.x, y: survivor.tile.y + step.y };
      const isDoorway = ctx.island.buildings.some((building) => sameTile(building.door, tile));
      if (isWalkable(ctx, tile.x, tile.y) && !isDoorway && permitted(tile) && !occupantOf(ctx.state, tile)) setPath(survivor, [tile]);
    }
  }
  walk(ctx, survivor, seconds, SURVIVOR_IDLE_SPEED);
}

function isTimeToThink(survivor: SurvivorState, seconds: number, nextPause: number): boolean {
  const left = (secondsToNextThought.get(survivor) ?? 0) - seconds;
  secondsToNextThought.set(survivor, left > 0 ? left : nextPause);
  return left <= 0;
}

/** Advances along the path; see `Mover` for what `tile`, `path` and `progress` mean. */
function walk(ctx: SimContext, survivor: SurvivorState, seconds: number, tilesPerSecond: number): void {
  let secondsLeft = seconds;
  while (secondsLeft > 0 && survivor.path.length > 0) {
    const next = survivor.path[0]!;
    const terrain = ctx.island.terrain[tileIndex(ctx.island.size, next.x, next.y)]!;
    const secondsForStep = (distance(survivor.tile, next) * TERRAIN_MOVE_COST[terrain]!) / tilesPerSecond;
    survivor.facing = facingAngle(survivor.tile, next);
    const secondsToArrive = (1 - survivor.progress) * secondsForStep;
    if (!Number.isFinite(secondsToArrive)) { survivor.path = []; survivor.progress = 0; return; }
    if (secondsLeft < secondsToArrive) {
      survivor.progress += secondsLeft / secondsForStep;
      return;
    }
    secondsLeft -= secondsToArrive;
    survivor.tile = next;
    survivor.path.shift();
    survivor.progress = 0;
  }
}

/** Replaces a path without a visible jump: a step already begun is finished first. */
function setPath(survivor: SurvivorState, path: GridPoint[] | null): void {
  if (!path) return;
  const stepUnderWay = survivor.progress > 0 ? survivor.path[0] : undefined;
  if (stepUnderWay && (path.length === 0 || !sameTile(path[0]!, stepUnderWay))) return finishStepThen(survivor, stepUnderWay);
  survivor.path = path;
}

/** Lets the current step complete; the next thought will plan from there. */
function finishStepThen(survivor: SurvivorState, step: GridPoint): void {
  survivor.path = [step];
}

export function placeAt(survivor: SurvivorState, tile: GridPoint): void {
  survivor.tile = { ...tile };
  survivor.path = [];
  survivor.progress = 0;
}

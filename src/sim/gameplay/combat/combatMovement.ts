/**
 * Moving on the grid during a fight, where every tile costs action points:
 * who can step where, and what is within reach this turn.
 */
import { GridPoint, NEIGHBOUR_STEPS, chebyshevDistance, facingAngle, sameTile, tileIndex } from '../../../core/grid';
import { Terrain } from '../../../world/types';
import type { SimContext } from '../../context';
import { findWalkingPath, isWalkable, livingMonsters, occupantOf, walkCost } from '../../queries';
import type { Mover } from '../../types';
import { MARSH_ACTION_COST } from '../tuning';
import { isBurning } from './conditions';

/** Search limit for a monster's or follower's route across a battlefield. */
const COMBAT_PATH_EXPANSIONS = 800;
/** Far enough to find the edge of any fire on the board. */
const FIRE_ESCAPE_ACTION_POINTS = 4;

/** Action points to step onto a tile. Marsh drags, except at things that live in it. */
export function actionCostToEnter(context: SimContext, tile: GridPoint, isAtHomeInMarsh = false): number {
  const terrain = context.island.terrain[tileIndex(context.island.size, tile.x, tile.y)];
  return terrain === Terrain.Marsh && !isAtHomeInMarsh ? MARSH_ACTION_COST : 1;
}

/**
 * Whether a creature may step between neighbouring tiles: free ground, and no cutting
 * blocked corners. The player and followers may also step where a survivor stands, and
 * change places with them.
 */
export function canStep(context: SimContext, from: GridPoint, to: GridPoint, swapsWithSurvivors = false): boolean {
  if (!isWalkable(context, to.x, to.y) || isInTheWay(context, to, swapsWithSurvivors)) return false;
  const isDiagonal = from.x !== to.x && from.y !== to.y;
  return !isDiagonal || (isWalkable(context, to.x, from.y) && isWalkable(context, from.x, to.y));
}

function isInTheWay(context: SimContext, tile: GridPoint, swapsWithSurvivors: boolean): boolean {
  const occupant = occupantOf(context.state, tile);
  if (!occupant) return false;
  return !(swapsWithSurvivors && occupant !== 'player' && 'profession' in occupant);
}

/** Puts a creature on a neighbouring tile, facing the way it went. */
export function stepOnto(mover: Mover, tile: GridPoint): void {
  mover.facing = facingAngle(mover.tile, tile);
  mover.tile = { ...tile };
}

/** A tile within reach, linked to the one before it on the way. */
export interface ReachedTile {
  tile: GridPoint;
  cost: number;
  previous: ReachedTile | null;
}

/**
 * Every tile that can be reached with the given action points, with the cheapest way there.
 * The way never leads through fire, unless it starts in it.
 */
export function tilesWithinReach(
  context: SimContext, start: GridPoint, actionPoints: number, swapsWithSurvivors = false,
): Map<number, ReachedTile> {
  const { size } = context.island;
  const startsInFire = isBurning(context.state, start);
  const origin: ReachedTile = { tile: start, cost: 0, previous: null };
  const reached = new Map<number, ReachedTile>([[tileIndex(size, start.x, start.y), origin]]);
  // Costs are tiny integers, so visiting tiles in rings of equal cost is a complete Dijkstra search.
  const rings: ReachedTile[][] = [[origin]];
  for (let cost = 0; cost <= actionPoints; cost++) {
    for (const current of rings[cost] ?? []) {
      if (reached.get(tileIndex(size, current.tile.x, current.tile.y)) !== current) continue;
      for (const step of NEIGHBOUR_STEPS) {
        const tile = { x: current.tile.x + step.x, y: current.tile.y + step.y };
        if (!canStep(context, current.tile, tile, swapsWithSurvivors) || (!startsInFire && isBurning(context.state, tile))) continue;
        const totalCost = cost + actionCostToEnter(context, tile);
        const index = tileIndex(size, tile.x, tile.y);
        if (totalCost > actionPoints || totalCost >= (reached.get(index)?.cost ?? Infinity)) continue;
        const next: ReachedTile = { tile, cost: totalCost, previous: current };
        reached.set(index, next);
        (rings[totalCost] ??= []).push(next);
      }
    }
  }
  return reached;
}

/** The steps leading to a reached tile, first step first. */
export function stepsTo(destination: ReachedTile): GridPoint[] {
  const steps: GridPoint[] = [];
  for (let at: ReachedTile | null = destination; at?.previous; at = at.previous) steps.push(at.tile);
  return steps.reverse();
}

/** The first step of the shortest way out of the fire a creature is standing in; null when there is none. */
export function nextStepOutOfFire(context: SimContext, from: GridPoint): GridPoint | null {
  const wayOut = [...tilesWithinReach(context, from, FIRE_ESCAPE_ACTION_POINTS).values()]
    .filter((reached) => !isBurning(context.state, reached.tile))
    .sort((a, b) => a.cost - b.cost)[0];
  return wayOut ? stepsTo(wayOut)[0] ?? null : null;
}

/** How a creature picks its way. */
export interface StepOptions {
  /** Stop this many steps short of the goal. */
  stopWithin?: number;
  /** Whether it will walk through burning ground rather than go round, or wait. */
  crossesFire?: boolean;
  /** Whether it may change places with survivors on the way. */
  swapsWithSurvivors?: boolean;
}

/** The next tile on the way to `goal`, going around others where possible; null when there is no useful step. */
export function nextStepTowards(
  context: SimContext, from: GridPoint, goal: GridPoint, { stopWithin = 1, crossesFire = false, swapsWithSurvivors = false }: StepOptions = {},
): GridPoint | null {
  const { size } = context.island;
  const indexOf = ({ x, y }: GridPoint): number => tileIndex(size, x, y);
  const taken = new Set([context.state.player, ...livingMonsters(context.state), ...context.state.survivors].map(({ tile }) => indexOf(tile)));
  const pathThrough = (canPassOthers: boolean): GridPoint[] | null => findWalkingPath(context, from, goal, {
    stopWithin,
    maxExpansions: COMBAT_PATH_EXPANSIONS,
    costOf: (x, y) => {
      if (!crossesFire && isBurning(context.state, { x, y })) return Infinity;
      const isGoal = x === goal.x && y === goal.y;
      // A cheap look-up first: this runs for every tile the search touches.
      if (!canPassOthers && !isGoal && taken.has(indexOf({ x, y })) && isInTheWay(context, { x, y }, swapsWithSurvivors)) return Infinity;
      return walkCost(context, x, y);
    },
  });
  const path = pathThrough(false) ?? pathThrough(true); // everyone is in the way: queue up behind them
  const next = path?.[0];
  return next && canStep(context, from, next, swapsWithSurvivors) ? next : null;
}

/** The neighbouring tile that gains the most distance from every threat; null when cornered. */
export function nextStepAwayFrom(
  context: SimContext, from: GridPoint, threats: readonly GridPoint[], crossesFire = false,
): GridPoint | null {
  const nearestThreat = (tile: GridPoint): number => Math.min(...threats.map((threat) => Math.hypot(threat.x - tile.x, threat.y - tile.y)));
  let best: GridPoint | null = null;
  let bestDistance = nearestThreat(from);
  for (const step of NEIGHBOUR_STEPS) {
    const tile = { x: from.x + step.x, y: from.y + step.y };
    if (nearestThreat(tile) <= bestDistance || !canStep(context, from, tile)) continue;
    if (!crossesFire && isBurning(context.state, tile)) continue;
    best = tile;
    bestDistance = nearestThreat(tile);
  }
  return best;
}

/** The tile on the far side of `target` from an attacker already beside it, if free: where a second ghoul wants to be. */
export function flankingTile(context: SimContext, target: GridPoint, packmates: readonly GridPoint[]): GridPoint | null {
  for (const packmate of packmates) {
    if (chebyshevDistance(packmate, target) !== 1) continue;
    const opposite = { x: target.x * 2 - packmate.x, y: target.y * 2 - packmate.y };
    if (!sameTile(opposite, packmate) && isWalkable(context, opposite.x, opposite.y) && !occupantOf(context.state, opposite)) {
      return opposite;
    }
  }
  return null;
}

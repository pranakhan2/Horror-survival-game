/**
 * Finds routes for roads and paths that look built rather than wandered: long straights
 * and few turns. Unlike the walking search in src/core, every turn has a price, and a
 * route may end wherever it first meets the existing network.
 */
import { DIRECTION_VECTORS, GridPoint } from '../core/grid';

/** North, east, south, west: the index is the heading. */
const HEADINGS: readonly GridPoint[] = [
  DIRECTION_VECTORS.north, DIRECTION_VECTORS.east, DIRECTION_VECTORS.south, DIRECTION_VECTORS.west,
];

export interface RouteRequest {
  /** Width of the square map. */
  size: number;
  start: GridPoint;
  /** Cost of the route's position moving onto a tile; Infinity where it cannot go. */
  costOf: (x: number, y: number) => number;
  /** Extra cost of each right-angle turn. */
  turnCost: number;
  isFinished: (x: number, y: number) => boolean;
  /** The known destination, if there is one; it only makes the search faster. */
  towards?: GridPoint;
  /** Least cost any new tile can have; lets the search aim at the destination. */
  minimumCost: number;
}

/** Binary min-heap of search states and their priorities. */
class StateHeap {
  private readonly states: number[] = [];
  private readonly priorities: number[] = [];

  get isEmpty(): boolean { return this.states.length === 0; }

  push(state: number, priority: number): void {
    let child = this.states.length;
    while (child > 0) {
      const parent = (child - 1) >> 1;
      if (this.priorities[parent]! <= priority) break;
      this.states[child] = this.states[parent]!;
      this.priorities[child] = this.priorities[parent]!;
      child = parent;
    }
    this.states[child] = state;
    this.priorities[child] = priority;
  }

  pop(): number {
    const top = this.states[0]!;
    const state = this.states.pop()!;
    const priority = this.priorities.pop()!;
    const count = this.states.length;
    let parent = 0;
    while (count > 0) {
      let child = parent * 2 + 1;
      if (child >= count) break;
      if (child + 1 < count && this.priorities[child + 1]! < this.priorities[child]!) child++;
      if (priority <= this.priorities[child]!) break;
      this.states[parent] = this.states[child]!;
      this.priorities[parent] = this.priorities[child]!;
      parent = child;
    }
    if (count > 0) {
      this.states[parent] = state;
      this.priorities[parent] = priority;
    }
    return top;
  }
}

/** Finds the cheapest orthogonal route, start and end included, or null when there is none. */
export function findStraightRoute(request: RouteRequest): GridPoint[] | null {
  const { size, start, costOf, turnCost, isFinished, towards, minimumCost } = request;
  const headingCount = HEADINGS.length;
  const costSoFar = new Float32Array(size * size * headingCount).fill(Infinity);
  const cameFrom = new Int32Array(size * size * headingCount).fill(-1);
  const settled = new Uint8Array(size * size * headingCount);
  const open = new StateHeap();
  const remaining = (x: number, y: number): number =>
    (towards ? (Math.abs(x - towards.x) + Math.abs(y - towards.y)) * minimumCost : 0);

  for (let heading = 0; heading < headingCount; heading++) {
    const state = (start.y * size + start.x) * headingCount + heading;
    costSoFar[state] = 0;
    open.push(state, remaining(start.x, start.y));
  }
  while (!open.isEmpty) {
    const state = open.pop();
    if (settled[state] === 1) continue;
    settled[state] = 1;
    const heading = state % headingCount;
    const tile = (state - heading) / headingCount;
    const x = tile % size;
    const y = (tile - x) / size;
    if (isFinished(x, y)) return traceBack(cameFrom, state, size, headingCount);

    for (let next = 0; next < headingCount; next++) {
      const isReversal = (next + 2) % headingCount === heading;
      if (isReversal) continue;
      const nextX = x + HEADINGS[next]!.x;
      const nextY = y + HEADINGS[next]!.y;
      if (nextX < 0 || nextY < 0 || nextX >= size || nextY >= size) continue;
      const cost = costSoFar[state]! + costOf(nextX, nextY) + (next === heading ? 0 : turnCost);
      const nextState = (nextY * size + nextX) * headingCount + next;
      if (!(cost < costSoFar[nextState]!)) continue;
      costSoFar[nextState] = cost;
      cameFrom[nextState] = state;
      open.push(nextState, cost + remaining(nextX, nextY));
    }
  }
  return null;
}

function traceBack(cameFrom: Int32Array, end: number, size: number, headingCount: number): GridPoint[] {
  const route: GridPoint[] = [];
  for (let state = end; state !== -1; state = cameFrom[state]!) {
    const tile = Math.floor(state / headingCount);
    route.push({ x: tile % size, y: Math.floor(tile / size) });
  }
  return route.reverse();
}

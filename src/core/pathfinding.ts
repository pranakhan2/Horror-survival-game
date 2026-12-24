/**
 * A* pathfinding over the tile grid, with 8-way movement.
 *
 * The caller supplies the cost of entering each tile, so the same search serves
 * road carving in world generation (cheap along flat ground), player movement
 * and monster pursuit.
 */
import { GridPoint, NEIGHBOUR_STEPS, inBounds, tileIndex } from './grid';

export interface PathOptions {
  /** Width and height of the square grid. */
  size: number;
  /** Cost of stepping onto a tile; return `Infinity` for impassable tiles. Must be >= 1 for passable tiles. */
  costOf: (x: number, y: number) => number;
  /** Give up after expanding this many tiles. Keeps a tap on an unreachable spot cheap. */
  maxExpansions?: number;
  /** When false, only orthogonal steps are used. Defaults to true. */
  allowDiagonals?: boolean;
  /** Accept any tile within this many king-moves of the goal (e.g. 1 to stop beside a blocked object). */
  stopWithin?: number;
}

/** Binary min-heap of tile indices ordered by a score array. */
class TileHeap {
  private readonly items: number[] = [];
  constructor(private readonly score: Float32Array) {}

  get isEmpty(): boolean { return this.items.length === 0; }

  push(tile: number): void {
    const items = this.items;
    let child = items.length;
    items.push(tile);
    while (child > 0) {
      const parent = (child - 1) >> 1;
      if (this.score[items[parent]!]! <= this.score[tile]!) break;
      items[child] = items[parent]!;
      child = parent;
    }
    items[child] = tile;
  }

  pop(): number {
    const items = this.items;
    const top = items[0]!;
    const last = items.pop()!;
    if (items.length > 0) {
      let parent = 0;
      for (;;) {
        let child = parent * 2 + 1;
        if (child >= items.length) break;
        if (child + 1 < items.length && this.score[items[child + 1]!]! < this.score[items[child]!]!) child++;
        if (this.score[last]! <= this.score[items[child]!]!) break;
        items[parent] = items[child]!;
        parent = child;
      }
      items[parent] = last;
    }
    return top;
  }
}

/**
 * Finds the cheapest path from `start` to `goal`.
 * Returns the tiles to walk through, excluding `start` and including the final tile,
 * or `null` when no path exists. A path of length 0 means the start already satisfies the goal.
 */
export function findPath(start: GridPoint, goal: GridPoint, options: PathOptions): GridPoint[] | null {
  const { size, costOf } = options;
  const maxExpansions = options.maxExpansions ?? size * size;
  const stepCount = options.allowDiagonals === false ? 4 : 8;
  const stopWithin = options.stopWithin ?? 0;

  const costSoFar = new Float32Array(size * size).fill(Infinity);
  const estimatedTotal = new Float32Array(size * size).fill(Infinity);
  const cameFrom = new Int32Array(size * size).fill(-1);
  const open = new TileHeap(estimatedTotal);

  const heuristic = (x: number, y: number): number => {
    const dx = Math.abs(x - goal.x);
    const dy = Math.abs(y - goal.y);
    return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy);
  };
  const reachedGoal = (x: number, y: number): boolean =>
    Math.max(Math.abs(x - goal.x), Math.abs(y - goal.y)) <= stopWithin;

  const startIndex = tileIndex(size, start.x, start.y);
  costSoFar[startIndex] = 0;
  estimatedTotal[startIndex] = heuristic(start.x, start.y);
  open.push(startIndex);

  // A tile can sit in the heap several times (once per improvement to its cost);
  // only its first, cheapest visit is expanded, and only that counts towards the limit.
  const expanded = new Uint8Array(size * size);
  let expansions = 0;
  while (!open.isEmpty && expansions < maxExpansions) {
    const current = open.pop();
    if (expanded[current]) continue;
    expanded[current] = 1;
    expansions++;
    const cx = current % size;
    const cy = (current - cx) / size;

    if (reachedGoal(cx, cy)) return rebuildPath(cameFrom, current, startIndex, size);

    for (let i = 0; i < stepCount; i++) {
      const step = NEIGHBOUR_STEPS[i]!;
      const nx = cx + step.x;
      const ny = cy + step.y;
      if (!inBounds(size, nx, ny)) continue;
      const enterCost = costOf(nx, ny);
      if (!Number.isFinite(enterCost)) continue;

      const isDiagonal = i >= 4;
      // Diagonal steps may not cut across the corner of a blocked tile.
      if (isDiagonal && (!Number.isFinite(costOf(nx, cy)) || !Number.isFinite(costOf(cx, ny)))) continue;

      const next = tileIndex(size, nx, ny);
      const newCost = costSoFar[current]! + enterCost * (isDiagonal ? 1.4142 : 1);
      if (newCost >= costSoFar[next]!) continue;
      costSoFar[next] = newCost;
      cameFrom[next] = current;
      estimatedTotal[next] = newCost + heuristic(nx, ny);
      open.push(next);
    }
  }
  return null;
}

function rebuildPath(cameFrom: Int32Array, end: number, start: number, size: number): GridPoint[] {
  const path: GridPoint[] = [];
  for (let tile = end; tile !== start; tile = cameFrom[tile]!) {
    path.push({ x: tile % size, y: Math.floor(tile / size) });
  }
  return path.reverse();
}

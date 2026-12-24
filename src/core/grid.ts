/**
 * Grid geometry shared by world generation, simulation and rendering.
 *
 * The island is a square grid of tiles. `x` grows east, `y` grows south.
 * In the 3D scene, tile (x, y) is centred at world position (x + 0.5, height, y + 0.5):
 * one tile is one world unit, and grid `y` maps to world `z`.
 */

export interface GridPoint {
  x: number;
  y: number;
}

/** Axis-aligned tile rectangle. Covers x..x+w-1 and y..y+h-1. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Direction = 'north' | 'east' | 'south' | 'west';

export const DIRECTION_VECTORS: Record<Direction, GridPoint> = {
  north: { x: 0, y: -1 },
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
};

/** The four orthogonal steps followed by the four diagonal steps. */
export const NEIGHBOUR_STEPS: readonly GridPoint[] = [
  { x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 },
  { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }, { x: -1, y: -1 },
];

export function tileIndex(size: number, x: number, y: number): number {
  return y * size + x;
}

export function inBounds(size: number, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < size && y < size;
}

export function sameTile(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

/** Straight-line distance in tiles. */
export function distance(a: GridPoint, b: GridPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Steps needed when diagonal moves are allowed (king moves). Used for combat ranges. */
export function chebyshevDistance(a: GridPoint, b: GridPoint): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

export function rectContains(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && y >= rect.y && x < rect.x + rect.w && y < rect.y + rect.h;
}

export function rectCentre(rect: Rect): GridPoint {
  return { x: Math.floor(rect.x + rect.w / 2), y: Math.floor(rect.y + rect.h / 2) };
}

/** Angle in radians for an entity at `from` to face `to`. 0 faces south (+y), turning counter-clockwise seen from above. */
export function facingAngle(from: GridPoint, to: GridPoint): number {
  return Math.atan2(to.x - from.x, to.y - from.y);
}

/** Every tile on the straight line from `a` to `b`, inclusive (Bresenham). Used for line of sight. */
export function tilesOnLine(a: GridPoint, b: GridPoint): GridPoint[] {
  const tiles: GridPoint[] = [];
  let x = a.x;
  let y = a.y;
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  const stepX = a.x < b.x ? 1 : -1;
  const stepY = a.y < b.y ? 1 : -1;
  let error = dx - dy;
  for (;;) {
    tiles.push({ x, y });
    if (x === b.x && y === b.y) return tiles;
    const doubled = error * 2;
    if (doubled > -dy) { error -= dy; x += stepX; }
    if (doubled < dx) { error += dx; y += stepY; }
  }
}

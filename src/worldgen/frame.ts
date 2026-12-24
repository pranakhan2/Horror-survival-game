/**
 * A local coordinate frame on the grid, so that a town or a dock can be described once
 * ("the third lot along, on the left") and laid down facing any way.
 */
import type { Direction, GridPoint, Rect } from '../core/grid';

/** Local axes: `along` runs down the main line, `across` runs off to its side. Both are unit steps. */
export class Frame {
  constructor(readonly origin: GridPoint, readonly along: GridPoint, readonly across: GridPoint) {}

  /** The map tile at local coordinates. */
  tile(along: number, across: number): GridPoint {
    return {
      x: this.origin.x + this.along.x * along + this.across.x * across,
      y: this.origin.y + this.along.y * along + this.across.y * across,
    };
  }

  /** The map rectangle covering local tiles from (along, across), `length` by `breadth`. */
  rect(along: number, across: number, length: number, breadth: number): Rect {
    const a = this.tile(along, across);
    const b = this.tile(along + length - 1, across + breadth - 1);
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x) + 1, h: Math.abs(a.y - b.y) + 1 };
  }

  /** The compass direction of a local unit step. */
  direction(along: number, across: number): Direction {
    const x = this.along.x * along + this.across.x * across;
    const y = this.along.y * along + this.across.y * across;
    if (x !== 0) return x > 0 ? 'east' : 'west';
    return y > 0 ? 'south' : 'north';
  }
}

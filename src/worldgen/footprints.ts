/**
 * How much ground each solid object really covers, so that what the player sees as solid
 * is exactly what cannot be walked through.
 *
 * Extents are measured from the models in src/render/models (rotation 0 faces +Z, south);
 * tests/worldgenFootprints.test.ts checks this table against their bounding boxes.
 */
import type { GridPoint } from '../core/grid';
import type { DeviceSpot, PropKind } from '../world/types';

/** Tiles covered, as edges measured from the object's origin at rotation 0. `x` is across, `z` is along its facing. */
export interface Footprint {
  minimumX: number;
  maximumX: number;
  minimumZ: number;
  maximumZ: number;
}

const ONE_TILE: Footprint = { minimumX: -0.5, maximumX: 0.5, minimumZ: -0.5, maximumZ: 0.5 };
const TWO_BY_TWO: Footprint = { minimumX: -1, maximumX: 1, minimumZ: -1, maximumZ: 1 };
/** Cars, trucks and rowboats: one tile wide, three long. */
export const VEHICLE_FOOTPRINT: Footprint = { minimumX: -0.5, maximumX: 0.5, minimumZ: -1.5, maximumZ: 1.5 };

/** The wreck is drawn larger than the model's natural five units, as befits the ship of a whole chapter. */
export const SHIP_HULL_SCALE = 1.4;
/** Boulders above this scale are placed on the corner of four tiles and fill them all. */
const LARGE_BOULDER_SCALE = 1.2;

const PROP_FOOTPRINTS: Partial<Record<PropKind, Footprint>> = {
  wrecked_car: VEHICLE_FOOTPRINT,
  abandoned_truck: VEHICLE_FOOTPRINT,
  rowboat: VEHICLE_FOOTPRINT,
  cart: { minimumX: -0.5, maximumX: 0.5, minimumZ: -0.5, maximumZ: 1.5 }, // the shafts reach forward
  tent: TWO_BY_TWO,
  bed: { minimumX: -0.5, maximumX: 0.5, minimumZ: -1, maximumZ: 1 },
  pew: { minimumX: -1, maximumX: 1, minimumZ: -0.5, maximumZ: 0.5 },
  ship_hull: { minimumX: -2.5, maximumX: 2.5, minimumZ: -4.5, maximumZ: 4.5 }, // at SHIP_HULL_SCALE
};

const DEVICE_FOOTPRINTS: Partial<Record<DeviceSpot['kind'], Footprint>> = {
  ritual_altar: { minimumX: -1.5, maximumX: 1.5, minimumZ: -0.5, maximumZ: 0.5 },
  ferry_ramp: { minimumX: -1.5, maximumX: 1.5, minimumZ: -0.5, maximumZ: 0.5 },
  grave: { minimumX: -0.5, maximumX: 0.5, minimumZ: -0.5, maximumZ: 1.5 }, // the mound lies south of the stone
};

/** Looks whose broken pieces spill outside the footprint are not used where they would block. */
const SOLID_VARIANTS: Partial<Record<PropKind, readonly number[]>> = {
  cart: [0, 1, 3],
  ritual_pillar: [0, 1, 3],
  fallen_log: [1, 3],
};
const ALL_VARIANTS: readonly number[] = [0, 1, 2, 3];

/** The ground a prop covers when it is solid. */
export function propFootprint(kind: PropKind, scale = 1): Footprint {
  if (kind === 'boulder' && scale > LARGE_BOULDER_SCALE) return TWO_BY_TWO;
  return PROP_FOOTPRINTS[kind] ?? ONE_TILE;
}

export function deviceFootprint(kind: DeviceSpot['kind']): Footprint {
  return DEVICE_FOOTPRINTS[kind] ?? ONE_TILE;
}

/** The variants of a prop that fit its footprint. */
export function solidVariants(kind: PropKind): readonly number[] {
  return SOLID_VARIANTS[kind] ?? ALL_VARIANTS;
}

/** True when the footprint is more than one tile, so the object must stand square to the grid. */
export function needsQuarterTurn(footprint: Footprint): boolean {
  return footprint !== ONE_TILE;
}

/** Where an object stands so that it covers whole tiles: mid-tile, or on a corner if it is two tiles each way. */
export function standingPoint(footprint: Footprint, tile: GridPoint): GridPoint {
  const offset = footprint === TWO_BY_TWO ? 1 : 0.5;
  return { x: tile.x + offset, y: tile.y + offset };
}

/** Tiles whose middles lie under a footprint placed at a point, turned to the nearest quarter turn. */
export function footprintTiles(footprint: Footprint, x: number, y: number, rotation: number): GridPoint[] {
  if (footprint === ONE_TILE) return [{ x: Math.floor(x), y: Math.floor(y) }];
  const quarterTurns = ((Math.round(rotation / (Math.PI / 2)) % 4) + 4) % 4;
  const { minimumX, maximumX, minimumZ, maximumZ } = turnFootprint(footprint, quarterTurns);
  const tiles: GridPoint[] = [];
  // Tile middles sit at .5; the small allowance absorbs rounding.
  const allowance = 0.01;
  for (let row = Math.ceil(y + minimumZ - 0.5 - allowance); row + 0.5 < y + maximumZ + allowance; row++) {
    for (let column = Math.ceil(x + minimumX - 0.5 - allowance); column + 0.5 < x + maximumX + allowance; column++) {
      tiles.push({ x: column, y: row });
    }
  }
  return tiles;
}

/** Turns a footprint counter-clockwise seen from above, as the renderer does: +Z swings towards +X. */
function turnFootprint(footprint: Footprint, quarterTurns: number): Footprint {
  let turned = footprint;
  for (let turn = 0; turn < quarterTurns; turn++) {
    turned = {
      minimumX: turned.minimumZ, maximumX: turned.maximumZ, minimumZ: -turned.maximumX, maximumZ: -turned.minimumX,
    };
  }
  return turned;
}

/**
 * The shape of the ground, shared by everything that has to touch it.
 *
 * Tile elevations are resampled onto a lattice with two cells per tile, so the
 * terrain mesh, props, creatures, highlights and picking all agree on how high the
 * ground is at any point. Building floors are kept perfectly flat, roads are
 * graded smooth, and wooden piers are treated as a deck standing above the real sea bed.
 */
import * as THREE from 'three';
import type { GridPoint } from '../../core/grid';
import { NEIGHBOUR_STEPS, inBounds, tileIndex } from '../../core/grid';
import { SEA_LEVEL, Terrain } from '../../world/types';
import type { Building, IslandData } from '../../world/types';
import { clamp, lerp } from './maths';

/** Lattice cells along each tile edge. */
export const LATTICE_CELLS_PER_TILE = 2;

/** How far the sea bed sits below a pier's planks when no neighbouring sea bed is known, in world units. */
const DEFAULT_PIER_CLEARANCE = 0.8;
/** The ground under a pier is always at least this far below the planks. */
const MINIMUM_PIER_CLEARANCE = 0.3;
/** How many times road heights are averaged with their neighbours along the road. */
const ROAD_GRADING_PASSES = 8;
/** Radius, in tiles, over which the ground is averaged to find the level at which mist settles. */
const MIST_FLOOR_BLUR_RADIUS = 5;
const MIST_FLOOR_BLUR_PASSES = 2;
/** Tiles this close to the open sea count as coast, so waves break there and not on inland pools. */
const COAST_WIDTH = 3;
/** Height step while marching a ray towards the ground, in world units. */
const RAY_MARCH_STEP = 0.3;

export class HeightField {
  readonly size: number;
  /** Lattice points along each edge. */
  readonly latticeSize: number;
  /** Ground height at each lattice point (the sea bed where there is a pier). */
  readonly latticeHeights: Float32Array;
  /** Red: ground height. Green: level at which mist settles. Blue: 1 near the open sea, 0 by inland pools. Covers the island once, linearly filtered. */
  readonly texture: THREE.DataTexture;

  private readonly tileGround: Float32Array;
  private readonly mistFloor: Float32Array;

  constructor(private readonly island: IslandData) {
    this.size = island.size;
    this.latticeSize = island.size * LATTICE_CELLS_PER_TILE + 1;
    this.tileGround = groundBeneathPiers(island);
    this.latticeHeights = this.buildLattice();
    this.gradeRoads();
    this.mistFloor = blurredGround(this.tileGround, island.size);
    this.texture = this.buildTexture();
  }

  /** Floor level of a building: the elevation at the middle of its footprint. */
  floorElevation(building: Building): number {
    const { x, y, w, h } = building.footprint;
    return this.tileGround[tileIndex(this.size, Math.floor(x + w / 2), Math.floor(y + h / 2))]!;
  }

  /** Height of the bare ground (ignoring pier decks) at any point in tile units. */
  groundAt(x: number, y: number): number {
    const latticeX = clamp(x * LATTICE_CELLS_PER_TILE, 0, this.latticeSize - 1.001);
    const latticeY = clamp(y * LATTICE_CELLS_PER_TILE, 0, this.latticeSize - 1.001);
    const column = Math.floor(latticeX);
    const row = Math.floor(latticeY);
    const index = row * this.latticeSize + column;
    const heights = this.latticeHeights;
    return lerp(
      lerp(heights[index]!, heights[index + 1]!, latticeX - column),
      lerp(heights[index + this.latticeSize]!, heights[index + this.latticeSize + 1]!, latticeX - column),
      latticeY - row,
    );
  }

  /** Height of the surface a person would stand on: the deck on piers, the ground elsewhere. */
  surfaceAt(x: number, y: number): number {
    const tileX = Math.floor(x);
    const tileY = Math.floor(y);
    if (inBounds(this.size, tileX, tileY)) {
      const index = tileIndex(this.size, tileX, tileY);
      if (this.island.terrain[index] === Terrain.Planks) return this.island.elevation[index]!;
    }
    return this.groundAt(x, y);
  }

  /** The level at which mist settles around a point: the ground averaged over several tiles. */
  mistLevelAt(x: number, y: number): number {
    const column = clamp(Math.floor(x), 0, this.size - 1);
    const row = clamp(Math.floor(y), 0, this.size - 1);
    return this.mistFloor[tileIndex(this.size, column, row)]!;
  }

  /** Where a ray first meets the ground or the sea, or null when it never does. */
  intersectRay(ray: THREE.Ray, maximumDistance: number): THREE.Vector3 | null {
    if (ray.direction.y >= -0.001) return null;
    const heightAbove = (point: THREE.Vector3): number =>
      point.y - Math.max(this.surfaceAt(point.x, point.z), SEA_LEVEL);
    const point = new THREE.Vector3();
    let clearDistance = 0;
    for (let travelled = 0; travelled < maximumDistance; travelled += RAY_MARCH_STEP) {
      if (heightAbove(ray.at(travelled, point)) > 0) {
        clearDistance = travelled;
        continue;
      }
      let blockedDistance = travelled;
      for (let refinement = 0; refinement < 6; refinement++) {
        const middle = (clearDistance + blockedDistance) / 2;
        if (heightAbove(ray.at(middle, point)) > 0) clearDistance = middle;
        else blockedDistance = middle;
      }
      return ray.at(blockedDistance, point);
    }
    return null;
  }

  dispose(): void {
    this.texture.dispose();
  }

  /** Averages the tiles touching each lattice point; building floors override their neighbours. */
  private buildLattice(): Float32Array {
    const { latticeSize, size, island } = this;
    const heights = new Float32Array(latticeSize * latticeSize);
    const floorHeights = island.buildings.map((building) => this.floorElevation(building));
    for (let row = 0; row < latticeSize; row++) {
      for (let column = 0; column < latticeSize; column++) {
        let sum = 0;
        let count = 0;
        let floor: number | null = null;
        for (const tile of tilesTouchingLatticePoint(column, row, size)) {
          const index = tileIndex(size, tile.x, tile.y);
          const building = island.buildingAt[index]!;
          if (building >= 0) floor = floorHeights[building]!;
          sum += this.tileGround[index]!;
          count++;
        }
        heights[row * latticeSize + column] = floor ?? sum / count;
      }
    }
    return heights;
  }

  /** Irons the bumps out of roads and pavements, without disturbing building floors or piers. */
  private gradeRoads(): void {
    const { latticeSize, size, island, latticeHeights } = this;
    const roadPoints: number[] = [];
    const isRoadPoint = new Uint8Array(latticeHeights.length);
    for (let row = 1; row < latticeSize - 1; row++) {
      for (let column = 1; column < latticeSize - 1; column++) {
        const tiles = tilesTouchingLatticePoint(column, row, size).map(({ x, y }) => tileIndex(size, x, y));
        const terrains = tiles.map((tile) => island.terrain[tile]);
        const isRoad = terrains.some((terrain) => terrain === Terrain.Road || terrain === Terrain.Pavement);
        const isFixed = terrains.includes(Terrain.Planks) || tiles.some((tile) => island.buildingAt[tile]! >= 0);
        if (!isRoad || isFixed) continue;
        const point = row * latticeSize + column;
        roadPoints.push(point);
        isRoadPoint[point] = 1;
      }
    }
    for (let pass = 0; pass < ROAD_GRADING_PASSES; pass++) {
      const graded = roadPoints.map((point) => {
        let sum = latticeHeights[point]!;
        let count = 1;
        for (const neighbour of [point - 1, point + 1, point - latticeSize, point + latticeSize]) {
          if (!isRoadPoint[neighbour]) continue;
          sum += latticeHeights[neighbour]!;
          count++;
        }
        return sum / count;
      });
      roadPoints.forEach((point, index) => { latticeHeights[point] = graded[index]!; });
    }
  }

  private buildTexture(): THREE.DataTexture {
    const { latticeSize, size } = this;
    const nearSea = tilesNearOpenSea(this.tileGround, size);
    const data = new Uint16Array(latticeSize * latticeSize * 4);
    for (let row = 0; row < latticeSize; row++) {
      for (let column = 0; column < latticeSize; column++) {
        const lattice = row * latticeSize + column;
        const tileX = Math.min(size - 1, column >> 1);
        const tileY = Math.min(size - 1, row >> 1);
        data[lattice * 4] = THREE.DataUtils.toHalfFloat(this.latticeHeights[lattice]!);
        data[lattice * 4 + 1] = THREE.DataUtils.toHalfFloat(this.mistFloor[tileIndex(size, tileX, tileY)]!);
        data[lattice * 4 + 2] = THREE.DataUtils.toHalfFloat(nearSea[tileIndex(size, tileX, tileY)]!);
      }
    }
    const texture = new THREE.DataTexture(data, latticeSize, latticeSize, THREE.RGBAFormat, THREE.HalfFloatType);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }
}

/** The one, two or four tiles that share a lattice point. */
function tilesTouchingLatticePoint(column: number, row: number, size: number): GridPoint[] {
  const tiles: GridPoint[] = [];
  const x = column / LATTICE_CELLS_PER_TILE;
  const y = row / LATTICE_CELLS_PER_TILE;
  for (const tileY of new Set([Math.floor(y - 0.25), Math.floor(y + 0.25)])) {
    for (const tileX of new Set([Math.floor(x - 0.25), Math.floor(x + 0.25)])) {
      if (inBounds(size, tileX, tileY)) tiles.push({ x: tileX, y: tileY });
    }
  }
  return tiles;
}

/** Tile elevations with every pier tile replaced by an estimate of the sea bed under it. */
function groundBeneathPiers(island: IslandData): Float32Array {
  const { size, terrain, elevation } = island;
  const ground = Float32Array.from(elevation);
  let unresolved: number[] = [];
  for (let index = 0; index < terrain.length; index++) {
    if (terrain[index] === Terrain.Planks) unresolved.push(index);
  }
  const isResolved = new Uint8Array(terrain.length).fill(1);
  for (const index of unresolved) isResolved[index] = 0;

  // Work inwards from the pier's edges, copying the average of neighbours already known.
  while (unresolved.length > 0) {
    const stillUnresolved: number[] = [];
    const resolvedThisPass: number[] = [];
    for (const index of unresolved) {
      const x = index % size;
      const y = Math.floor(index / size);
      let sum = 0;
      let count = 0;
      for (let stepY = -1; stepY <= 1; stepY++) {
        for (let stepX = -1; stepX <= 1; stepX++) {
          if (!inBounds(size, x + stepX, y + stepY)) continue;
          const neighbour = tileIndex(size, x + stepX, y + stepY);
          if (!isResolved[neighbour]) continue;
          sum += ground[neighbour]!;
          count++;
        }
      }
      if (count === 0) {
        stillUnresolved.push(index);
        continue;
      }
      ground[index] = Math.min(sum / count, elevation[index]! - MINIMUM_PIER_CLEARANCE);
      resolvedThisPass.push(index);
    }
    if (resolvedThisPass.length === 0) {
      for (const index of stillUnresolved) ground[index] = elevation[index]! - DEFAULT_PIER_CLEARANCE;
      break;
    }
    for (const index of resolvedThisPass) isResolved[index] = 1;
    unresolved = stillUnresolved;
  }
  return ground;
}

/** Box-blurred ground, never below the sea: mist lies above this, so it pools in hollows. */
function blurredGround(ground: Float32Array, size: number): Float32Array {
  let source = Float32Array.from(ground, (height) => Math.max(height, SEA_LEVEL));
  for (let pass = 0; pass < MIST_FLOOR_BLUR_PASSES * 2; pass++) {
    const isHorizontal = pass % 2 === 0;
    const blurred = new Float32Array(source.length);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let sum = 0;
        for (let offset = -MIST_FLOOR_BLUR_RADIUS; offset <= MIST_FLOOR_BLUR_RADIUS; offset++) {
          const sampleX = isHorizontal ? clamp(x + offset, 0, size - 1) : x;
          const sampleY = isHorizontal ? y : clamp(y + offset, 0, size - 1);
          sum += source[tileIndex(size, sampleX, sampleY)]!;
        }
        blurred[tileIndex(size, x, y)] = sum / (MIST_FLOOR_BLUR_RADIUS * 2 + 1);
      }
    }
    source = blurred;
  }
  return source;
}

/** Marks every tile under the open sea (connected to the map's edge) and the strip of coast around it with 1. */
function tilesNearOpenSea(ground: Float32Array, size: number): Uint8Array {
  const isNearSea = new Uint8Array(ground.length);
  const isWater = (x: number, y: number): boolean => inBounds(size, x, y) && ground[tileIndex(size, x, y)]! < SEA_LEVEL;
  let frontier: GridPoint[] = [{ x: 0, y: 0 }];
  isNearSea[0] = 1;
  const spread = (canEnter: (x: number, y: number) => boolean): void => {
    const next: GridPoint[] = [];
    for (const { x, y } of frontier) {
      for (const step of NEIGHBOUR_STEPS) {
        const neighbour = { x: x + step.x, y: y + step.y };
        if (!inBounds(size, neighbour.x, neighbour.y) || !canEnter(neighbour.x, neighbour.y)) continue;
        const index = tileIndex(size, neighbour.x, neighbour.y);
        if (isNearSea[index]) continue;
        isNearSea[index] = 1;
        next.push(neighbour);
      }
    }
    frontier = next;
  };
  while (frontier.length > 0) spread(isWater);
  for (let ring = 0; ring < COAST_WIDTH; ring++) {
    frontier = [];
    isNearSea.forEach((near, index) => { if (near) frontier.push({ x: index % size, y: Math.floor(index / size) }); });
    spread(() => true);
  }
  return isNearSea;
}

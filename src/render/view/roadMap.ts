/**
 * Where the roads, pavements and footpaths are, as smooth distances rather than
 * square tiles. Each tile mask is supersampled, rounded off and turned into a signed
 * distance to its edge, so the road shader can draw crisp kerbs, wheel ruts and
 * verges at any zoom, and grass knows to keep off.
 */
import * as THREE from 'three';
import { inBounds, tileIndex } from '../../core/grid';
import { Terrain } from '../../world/types';
import type { IslandData } from '../../world/types';
import { clamp } from './maths';

/** Distance samples along each tile edge. */
const SAMPLES_PER_TILE = 4;
/** Largest distance the texture can store, in tiles. */
export const ROAD_DISTANCE_RANGE = 1.6;
/** Rounding of corners: half-width of the box blur in samples (two passes), and the level taken as the edge. */
const ROAD_ROUNDING = { radius: 2, edge: 0.5 };
/** Footpaths are only a tile wide, so they are rounded less and their edge is taken further out. */
const TRAIL_ROUNDING = { radius: 1, edge: 0.4 };
/** Roads are asphalt inside these sites, and within `ASPHALT_REACH` tiles of any pavement. */
const PAVED_SITES: ReadonlySet<string> = new Set(['village', 'ferry_dock']);
const ASPHALT_REACH = 6;

/** Whether this kind of ground belongs to the road network and is drawn by `Roads`. */
export function isWay(terrain: Terrain): boolean {
  return terrain === Terrain.Road || terrain === Terrain.Pavement || terrain === Terrain.Path;
}

export class RoadMap {
  /**
   * Red: distance into the road. Green: into road or pavement. Blue: into any way, footpaths included.
   * All in tiles, negative outside, stored as `0.5 + distance / (2 * ROAD_DISTANCE_RANGE)`.
   * Alpha: 1 where roads are asphalt, 0 where they are gravel.
   */
  readonly texture: THREE.DataTexture;
  /** 1 for every tile that is a way or touches one. */
  readonly isNearWay: Uint8Array;

  private readonly samplesPerRow: number;
  private readonly pavedDistance: Float32Array;
  private readonly wayDistance: Float32Array;

  constructor(private readonly island: IslandData) {
    const { size, terrain } = island;
    this.samplesPerRow = size * SAMPLES_PER_TILE;
    // Piers carry the road on, so that it does not round itself off where the planks begin.
    const isRoad = (kind: Terrain): boolean => kind === Terrain.Road || kind === Terrain.Planks;
    const road = this.distanceInto(isRoad, ROAD_ROUNDING);
    this.pavedDistance = this.distanceInto((kind) => isRoad(kind) || kind === Terrain.Pavement, ROAD_ROUNDING);
    this.wayDistance = this.distanceInto((kind) => isRoad(kind) || isWay(kind), TRAIL_ROUNDING);
    this.isNearWay = spreadTiles(Uint8Array.from(terrain, (kind) => (isWay(kind) ? 1 : 0)), size, 1);
    this.texture = this.buildTexture(road, asphaltTiles(island));
  }

  /** How far a point is inside a road, pavement or path, in tiles; negative outside. */
  distanceIntoWay(x: number, y: number): number {
    const column = clamp(Math.floor(x * SAMPLES_PER_TILE), 0, this.samplesPerRow - 1);
    const row = clamp(Math.floor(y * SAMPLES_PER_TILE), 0, this.samplesPerRow - 1);
    const index = row * this.samplesPerRow + column;
    return Math.max(this.pavedDistance[index]!, this.wayDistance[index]!);
  }

  isWayTile(x: number, y: number): boolean {
    const { size, terrain } = this.island;
    return inBounds(size, x, y) && isWay(terrain[tileIndex(size, x, y)] as Terrain);
  }

  /** Whether the road through a tile is asphalt rather than gravel. */
  isAsphalt(x: number, y: number): boolean {
    const sample = ((y * SAMPLES_PER_TILE + 2) * this.samplesPerRow + x * SAMPLES_PER_TILE + 2) * 4 + 3;
    return (this.texture.image.data as Uint8Array)[sample]! > 127;
  }

  dispose(): void {
    this.texture.dispose();
  }

  private distanceInto(belongs: (terrain: Terrain) => boolean, rounding: { radius: number; edge: number }): Float32Array {
    const { island, samplesPerRow } = this;
    let mask = new Float32Array(samplesPerRow * samplesPerRow);
    for (let row = 0; row < samplesPerRow; row++) {
      const tileRow = Math.floor(row / SAMPLES_PER_TILE) * island.size;
      for (let column = 0; column < samplesPerRow; column++) {
        const terrain = island.terrain[tileRow + Math.floor(column / SAMPLES_PER_TILE)] as Terrain;
        if (belongs(terrain)) mask[row * samplesPerRow + column] = 1;
      }
    }
    for (let pass = 0; pass < 2; pass++) {
      mask = boxBlur(mask, samplesPerRow, rounding.radius, 1, samplesPerRow);
      mask = boxBlur(mask, samplesPerRow, rounding.radius, samplesPerRow, 1);
    }
    return signedDistance(mask, samplesPerRow, rounding.edge);
  }

  private buildTexture(road: Float32Array, asphalt: Uint8Array): THREE.DataTexture {
    const { samplesPerRow, island } = this;
    const data = new Uint8Array(samplesPerRow * samplesPerRow * 4);
    const encode = (distance: number): number =>
      Math.round(clamp(0.5 + distance / (2 * ROAD_DISTANCE_RANGE), 0, 1) * 255);
    for (let row = 0; row < samplesPerRow; row++) {
      for (let column = 0; column < samplesPerRow; column++) {
        const index = row * samplesPerRow + column;
        const tile = tileIndex(island.size, Math.floor(column / SAMPLES_PER_TILE), Math.floor(row / SAMPLES_PER_TILE));
        data[index * 4] = encode(road[index]!);
        data[index * 4 + 1] = encode(this.pavedDistance[index]!);
        data[index * 4 + 2] = encode(this.wayDistance[index]!);
        data[index * 4 + 3] = asphalt[tile]! * 255;
      }
    }
    const texture = new THREE.DataTexture(data, samplesPerRow, samplesPerRow, THREE.RGBAFormat, THREE.UnsignedByteType);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }
}

function asphaltTiles(island: IslandData): Uint8Array {
  const { size, terrain, sites } = island;
  const asphalt = spreadTiles(Uint8Array.from(terrain, (kind) => (kind === Terrain.Pavement ? 1 : 0)), size, ASPHALT_REACH);
  for (const site of sites) {
    if (!PAVED_SITES.has(site.kind)) continue;
    const reach = Math.ceil(site.radius);
    for (let y = site.centre.y - reach; y <= site.centre.y + reach; y++) {
      for (let x = site.centre.x - reach; x <= site.centre.x + reach; x++) {
        const isInside = Math.hypot(x - site.centre.x, y - site.centre.y) <= site.radius;
        if (isInside && inBounds(size, x, y)) asphalt[tileIndex(size, x, y)] = 1;
      }
    }
  }
  return asphalt;
}

/** Grows the marked tiles by `rings` tiles in every direction. */
function spreadTiles(marked: Uint8Array, size: number, rings: number): Uint8Array {
  const spread = new Uint8Array(marked.length);
  marked.forEach((isMarked, index) => {
    if (!isMarked) return;
    const x = index % size;
    const y = Math.floor(index / size);
    for (let toY = Math.max(0, y - rings); toY <= Math.min(size - 1, y + rings); toY++) {
      for (let toX = Math.max(0, x - rings); toX <= Math.min(size - 1, x + rings); toX++) spread[tileIndex(size, toX, toY)] = 1;
    }
  });
  return spread;
}

/** Running average along one axis: `step` moves along a line of samples, `lineStep` from one line to the next. */
function boxBlur(source: Float32Array, length: number, radius: number, step: number, lineStep: number): Float32Array<ArrayBuffer> {
  const blurred = new Float32Array(source.length);
  const width = radius * 2 + 1;
  for (let line = 0; line < length; line++) {
    const start = line * lineStep;
    const valueAt = (i: number): number => source[start + clamp(i, 0, length - 1) * step]!;
    let sum = 0;
    for (let i = -radius; i <= radius; i++) sum += valueAt(i);
    for (let i = 0; i < length; i++) {
      blurred[start + i * step] = sum / width;
      sum += valueAt(i + radius + 1) - valueAt(i - radius);
    }
  }
  return blurred;
}

/** Distance in tiles from each sample to where `values` crosses `edge`; positive on the higher side. */
function signedDistance(values: Float32Array, length: number, edge: number): Float32Array {
  const far = ROAD_DISTANCE_RANGE * SAMPLES_PER_TILE * 1.5;
  const distances = new Float32Array(values.length).fill(far);

  // Samples right beside the edge are placed exactly, by interpolating towards their neighbours.
  const crossing = (value: number, neighbour: number): number =>
    ((value >= edge) === (neighbour >= edge) ? Infinity : (value - edge) / (value - neighbour));
  for (let row = 1; row < length - 1; row++) {
    for (let column = 1; column < length - 1; column++) {
      const index = row * length + column;
      const value = values[index]!;
      const alongX = Math.min(crossing(value, values[index - 1]!), crossing(value, values[index + 1]!));
      const alongY = Math.min(crossing(value, values[index - length]!), crossing(value, values[index + length]!));
      if (alongX === Infinity && alongY === Infinity) continue;
      distances[index] = alongX === 0 || alongY === 0 ? 0 : 1 / Math.hypot(1 / alongX, 1 / alongY);
    }
  }
  // Two sweeps carry those distances outwards across the map.
  const relax = (index: number, neighbour: number, step: number): void => {
    const candidate = distances[neighbour]! + step;
    if (candidate < distances[index]!) distances[index] = candidate;
  };
  for (const direction of [1, -1]) {
    const first = direction === 1 ? length + 1 : length * length - length - 2;
    for (let i = 0; i < length * (length - 2) - 2; i++) {
      const index = first + i * direction;
      relax(index, index - direction, 1);
      relax(index, index - length * direction, 1);
      relax(index, index - (length + 1) * direction, Math.SQRT2);
      relax(index, index - (length - 1) * direction, Math.SQRT2);
    }
  }
  return distances.map((distance, index) => (values[index]! >= edge ? distance : -distance) / SAMPLES_PER_TILE);
}

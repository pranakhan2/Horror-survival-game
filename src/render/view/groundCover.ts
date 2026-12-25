/**
 * Fine detail that makes the ground feel alive up close: grass tufts, sedge and
 * loose stones, scattered by terrain type. Purely decorative and never blocking.
 */
import * as THREE from 'three';
import { tileIndex } from '../../core/grid';
import { Rng } from '../../core/rng';
import { Terrain } from '../../world/types';
import type { IslandData } from '../../world/types';
import { TERRAIN_COLOURS } from '../palette';
import type { BakedPart } from './bakeModel';
import type { InstancePlacement, VisibleCells } from './cellCulling';
import { CellInstances, cellOf } from './cellCulling';
import type { HeightField } from './heightField';
import type { RoadMap } from './roadMap';
import type { SurfaceMaterials } from './surfaceMaterials';
import type { GroundPainter } from './terrainMesh';

interface CoverRecipe {
  /** Average number per tile. */
  tufts: number;
  stones: number;
  /** Height multiplier for tufts. */
  height: number;
}

const COVER_BY_TERRAIN: Partial<Record<Terrain, CoverRecipe>> = {
  [Terrain.Grass]: { tufts: 3.2, stones: 0.08, height: 1 },
  [Terrain.Forest]: { tufts: 1.5, stones: 0.12, height: 0.85 },
  [Terrain.Marsh]: { tufts: 2.4, stones: 0, height: 1.5 },
  [Terrain.Beach]: { tufts: 0.12, stones: 0.7, height: 1.1 },
  [Terrain.Rock]: { tufts: 0.3, stones: 0.7, height: 0.7 },
  [Terrain.Farmland]: { tufts: 0.7, stones: 0.1, height: 0.8 },
};

/** Nothing grows closer than this to the edge of a road or path, in tiles. */
const ROAD_CLEARANCE = 0.3;
const BLADES_PER_TUFT = 6;
/** Tufts are brighter than the soil they grow from. */
const TUFT_BRIGHTNESS = 1.35;
/** Steeper ground than this (height change across a tile) grows nothing. */
const STEEPEST_GROWING_SLOPE = 0.9;

export class GroundCover {
  readonly group = new THREE.Group();
  private readonly batches: CellInstances[] = [];
  private shownRevision = -1;

  constructor(
    island: IslandData, ground: HeightField, painter: GroundPainter, roads: RoadMap, materials: SurfaceMaterials, density: number,
  ) {
    const rng = new Rng(island.seed).fork('ground cover');
    const tufts: InstancePlacement[] = [];
    const stones: InstancePlacement[] = [];

    for (let y = 1; y < island.size - 1; y++) {
      for (let x = 1; x < island.size - 1; x++) {
        const index = tileIndex(island.size, x, y);
        const terrain = island.terrain[index] as Terrain;
        const recipe = COVER_BY_TERRAIN[terrain];
        if (!recipe || island.buildingAt[index]! >= 0) continue;
        const slope = Math.abs(ground.groundAt(x + 1, y + 0.5) - ground.groundAt(x, y + 0.5))
          + Math.abs(ground.groundAt(x + 0.5, y + 1) - ground.groundAt(x + 0.5, y));
        if (slope > STEEPEST_GROWING_SLOPE) continue;

        const scatter = (list: InstancePlacement[], average: number, place: (x: number, y: number) => InstancePlacement): void => {
          const count = Math.floor(average * density + rng.next());
          for (let i = 0; i < count; i++) {
            const placeX = x + rng.next();
            const placeY = y + rng.next();
            if (roads.distanceIntoWay(placeX, placeY) < -ROAD_CLEARANCE) list.push(place(placeX, placeY));
          }
        };
        scatter(tufts, recipe.tufts, (placeX, placeY) => ({
          matrix: standingMatrix(placeX, ground.groundAt(placeX, placeY), placeY, rng, rng.range(0.7, 1.35), recipe.height * rng.range(0.6, 1.3)),
          cell: cellOf(placeX, placeY, island.size),
          colour: painter.blendedColour(placeX, placeY, new THREE.Color()).multiplyScalar(TUFT_BRIGHTNESS * rng.range(0.8, 1.2)),
        }));
        scatter(stones, recipe.stones, (placeX, placeY) => ({
          matrix: standingMatrix(placeX, ground.groundAt(placeX, placeY), placeY, rng, rng.range(0.5, 1.5), rng.range(0.4, 1.1)),
          cell: cellOf(placeX, placeY, island.size),
          colour: new THREE.Color(TERRAIN_COLOURS[Terrain.Rock]).multiplyScalar(rng.range(0.55, 1.15)),
        }));
      }
    }
    this.addBatch({ geometry: createTuftGeometry(), material: materials.softSurface({ sways: true, hasFineMesh: true }), castShadow: false }, tufts);
    this.addBatch({ geometry: createStoneGeometry(), material: materials.paintedSurface({ hasFineMesh: true }), castShadow: false }, stones);
  }

  update(cells: VisibleCells): void {
    if (cells.revision === this.shownRevision) return;
    this.shownRevision = cells.revision;
    for (const batch of this.batches) batch.showCells(cells.current);
  }

  dispose(): void {
    for (const batch of this.batches) batch.dispose();
  }

  private addBatch(part: BakedPart, placements: InstancePlacement[]): void {
    if (placements.length === 0) return;
    const batch = new CellInstances([part], placements, false);
    this.batches.push(batch);
    this.group.add(batch.group);
  }
}

function standingMatrix(x: number, height: number, y: number, rng: Rng, width: number, tallness: number): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, height - 0.01, y),
    new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, rng.range(0, Math.PI * 2)),
    new THREE.Vector3(width, tallness, width),
  );
}

/** A spray of single-triangle blades, visible from both sides and lit as if they were flat ground. */
function createTuftGeometry(): THREE.BufferGeometry {
  const rng = new Rng('grass tuft');
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  for (let blade = 0; blade < BLADES_PER_TUFT; blade++) {
    const angle = (blade / BLADES_PER_TUFT) * Math.PI * 2 + rng.range(-0.4, 0.4);
    const outward = { x: Math.cos(angle), z: Math.sin(angle) };
    const spread = rng.range(0.02, 0.1);
    const height = rng.range(0.16, 0.34);
    const lean = rng.range(0.04, 0.16);
    const halfWidth = 0.028;
    const base = { x: outward.x * spread, z: outward.z * spread };
    const left = [base.x - outward.z * halfWidth, 0, base.z + outward.x * halfWidth];
    const right = [base.x + outward.z * halfWidth, 0, base.z - outward.x * halfWidth];
    const tip = [base.x + outward.x * lean, height, base.z + outward.z * lean];
    positions.push(...left, ...right, ...tip, ...right, ...left, ...tip);
    for (const shade of [0.55, 0.55, 1.15, 0.55, 0.55, 1.15]) {
      normals.push(0, 1, 0);
      colours.push(shade, shade, shade);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
}

function createStoneGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.DodecahedronGeometry(0.085, 0);
  geometry.deleteAttribute('uv');
  geometry.scale(1.2, 0.75, 1);
  const count = geometry.getAttribute('position').count;
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  return geometry;
}

/**
 * The island's ground as a faceted low-poly mesh, plus the wooden decks of piers.
 *
 * Colours blend between neighbouring terrain types with a little seeded wander, so
 * shorelines and woods have natural edges, and every facet gets its own faint tint.
 * Roads and paths are not painted here: `Roads` lays them on top as their own surface.
 * The mesh is cut into chunks so the camera only draws what it sees.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { inBounds, tileIndex } from '../../core/grid';
import { hashString } from '../../core/rng';
import { Terrain } from '../../world/types';
import type { IslandData } from '../../world/types';
import { GROUND_TINTS, PALETTE, TERRAIN_COLOURS } from '../palette';
import type { HeightField } from './heightField';
import { LATTICE_CELLS_PER_TILE } from './heightField';
import { clamp, latticeHash, lerp, smoothstep, valueNoise } from './maths';
import type { RoadMap } from './roadMap';
import { isWay } from './roadMap';
import type { SurfaceMaterials } from './surfaceMaterials';

/** Edge length of one terrain mesh, in tiles. */
const CHUNK_TILES = 32;
/** How far lattice points wander sideways to break up the grid, in tiles. */
const VERTEX_WANDER = 0.13;
/** How far a colour sample may stray from its point, in tiles; larger gives raggeder borders. */
const COLOUR_WANDER = 0.42;
/** Strength of the per-facet brightness variation. */
const FACET_TINT = 0.09;
/** The rim of the map is pulled down to here so no edge shows through the water. */
const EDGE_SKIRT_HEIGHT = -6;

/** Full scale of a 16-bit colour channel. */
const MAXIMUM_CHANNEL = 65535;

const BOARDS_PER_TILE = 4;
const BOARD_THICKNESS = 0.09;
const PIER_POST_LENGTH = 2.2;

const colourOf = (hex: number): THREE.Color => new THREE.Color(hex);

/** Works out ground colours anywhere on the island. */
export class GroundPainter {
  private readonly seed: number;
  private readonly base = new Map<Terrain, THREE.Color>();
  private readonly tints = Object.fromEntries(
    Object.entries(GROUND_TINTS).map(([name, hex]) => [name, colourOf(hex)]),
  ) as Record<keyof typeof GROUND_TINTS, THREE.Color>;

  constructor(private readonly island: IslandData, private readonly roads: RoadMap) {
    this.seed = hashString(island.seed);
    for (const [terrain, hex] of Object.entries(TERRAIN_COLOURS)) this.base.set(Number(terrain) as Terrain, colourOf(hex));
  }

  terrainAt(x: number, y: number): Terrain {
    const size = this.island.size;
    const tileX = clamp(Math.floor(x), 0, size - 1);
    const tileY = clamp(Math.floor(y), 0, size - 1);
    return this.island.terrain[tileIndex(size, tileX, tileY)] as Terrain;
  }

  /** The colour of one kind of ground at a place, including slow variation across the landscape. */
  terrainColour(terrain: Terrain, x: number, y: number, target: THREE.Color): THREE.Color {
    target.copy(this.base.get(terrain)!);
    const broad = valueNoise(x * 0.09, y * 0.09, this.seed);
    const fine = valueNoise(x * 0.45, y * 0.45, this.seed + 7);
    switch (terrain) {
      case Terrain.Grass:
        target.lerp(this.tints.grassDry, smoothstep(0.5, 0.85, broad) * 0.7);
        return target.lerp(this.tints.grassDamp, smoothstep(0.5, 0.15, broad) * 0.7);
      case Terrain.Forest:
        return target.lerp(this.tints.forestNeedles, smoothstep(0.35, 0.8, fine) * 0.75);
      case Terrain.Marsh:
        return target.lerp(this.tints.marshPool, smoothstep(0.4, 0.7, fine) * 0.85);
      case Terrain.Rock:
        return target.lerp(this.tints.rockPale, smoothstep(0.45, 0.8, fine) * 0.6);
      case Terrain.Beach:
        return target.lerp(this.tints.shingle, smoothstep(0.4, 0.75, fine) * 0.8);
      case Terrain.Farmland:
        // Ploughed furrows run east to west, one per half tile.
        return Math.floor(y * LATTICE_CELLS_PER_TILE) % 2 === 0 ? target.lerp(this.tints.furrow, 0.65) : target;
      default:
        return target;
    }
  }

  /** The blended colour of the natural ground around a point; floors, piers and roads never bleed outwards. */
  blendedColour(x: number, y: number, target: THREE.Color): THREE.Color {
    const sample = new THREE.Color();
    let count = 0;
    target.setRGB(0, 0, 0);
    for (let corner = 0; corner < 4; corner++) {
      const wander = latticeHash(Math.round(x * 4), Math.round(y * 4), this.seed + corner) * 0.4 + 0.6;
      const sampleX = x + (corner % 2 === 0 ? -1 : 1) * COLOUR_WANDER * wander;
      const sampleY = y + (corner < 2 ? -1 : 1) * COLOUR_WANDER * wander;
      const terrain = this.terrainAt(sampleX, sampleY);
      if (terrain === Terrain.Floor || terrain === Terrain.Planks || isWay(terrain)) continue;
      target.add(this.terrainColour(terrain, sampleX, sampleY, sample));
      count++;
    }
    return count > 0 ? target.multiplyScalar(1 / count) : target.copy(this.base.get(Terrain.Grass)!);
  }

  /** Rock strata shown wherever the ground is too steep for soil. */
  cliffColour(x: number, y: number, height: number, target: THREE.Color): THREE.Color {
    const strata = valueNoise(height * 2.2 + valueNoise(x * 0.3, y * 0.3, this.seed + 3) * 2, 0.5, this.seed + 11);
    target.copy(this.base.get(Terrain.Cliff)!);
    return strata > 0.5
      ? target.lerp(this.tints.rockPale, (strata - 0.5) * 0.9)
      : target.lerp(this.tints.rockDark, (0.5 - strata) * 1.4);
  }

  private isNearWay(x: number, y: number): boolean {
    return this.roads.isNearWay[tileIndex(this.island.size, Math.floor(x), Math.floor(y))] === 1;
  }

  facetTint(column: number, row: number, triangle: number): number {
    return 1 + (latticeHash(column * 2 + triangle, row, this.seed + 23) - 0.5) * 2 * FACET_TINT;
  }

  /** Sideways offset of a lattice point, in tiles. Points beside floors, piers, roads and map edges stay put. */
  vertexWander(column: number, row: number, latticeSize: number): { x: number; y: number } {
    const x = column / LATTICE_CELLS_PER_TILE;
    const y = row / LATTICE_CELLS_PER_TILE;
    if (column === 0 || row === 0 || column === latticeSize - 1 || row === latticeSize - 1) return { x: 0, y: 0 };
    for (const [offsetX, offsetY] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as const) {
      const terrain = this.terrainAt(x + offsetX, y + offsetY);
      if (terrain === Terrain.Floor || terrain === Terrain.Planks || this.isNearWay(x + offsetX, y + offsetY)) return { x: 0, y: 0 };
    }
    return {
      x: (latticeHash(column, row, this.seed + 31) - 0.5) * 2 * VERTEX_WANDER,
      y: (latticeHash(column, row, this.seed + 37) - 0.5) * 2 * VERTEX_WANDER,
    };
  }
}

/** The ground is drawn after everything solid that stands on it, so covered ground is never shaded. */
const GROUND_RENDER_ORDER = 1;

/** Builds the ground and pier meshes. */
export function createTerrain(
  island: IslandData, ground: HeightField, painter: GroundPainter, materials: SurfaceMaterials,
): THREE.Group {
  const terrain = new THREE.Group();
  const material = materials.paintedSurface({ isGround: true, hasFineMesh: true });
  for (let chunkY = 0; chunkY < island.size; chunkY += CHUNK_TILES) {
    for (let chunkX = 0; chunkX < island.size; chunkX += CHUNK_TILES) {
      const mesh = new THREE.Mesh(createChunkGeometry(chunkX, chunkY, island, ground, painter), material);
      mesh.renderOrder = GROUND_RENDER_ORDER;
      mesh.receiveShadow = true; // but casts none: its own shading already shows every slope, and the extra pass is costly
      terrain.add(mesh);
    }
  }
  const pier = createPierDeck(island, painter, materials);
  if (pier) terrain.add(pier);
  return terrain;
}

function createChunkGeometry(
  chunkX: number, chunkY: number, island: IslandData, ground: HeightField, painter: GroundPainter,
): THREE.BufferGeometry {
  const cells = CHUNK_TILES * LATTICE_CELLS_PER_TILE;
  const firstColumn = chunkX * LATTICE_CELLS_PER_TILE;
  const firstRow = chunkY * LATTICE_CELLS_PER_TILE;
  const vertexCount = cells * cells * 6;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Int8Array(vertexCount * 4);
  const colours = new Uint16Array(vertexCount * 4); // 16 bits: these are dark linear colours that would band at 8

  // Shared lattice points for this chunk, displaced and coloured once.
  const pointsPerRow = cells + 1;
  const points: THREE.Vector3[] = [];
  const pointColours: THREE.Color[] = [];
  for (let row = firstRow; row <= firstRow + cells; row++) {
    for (let column = firstColumn; column <= firstColumn + cells; column++) {
      const wander = painter.vertexWander(column, row, ground.latticeSize);
      const x = column / LATTICE_CELLS_PER_TILE + wander.x;
      const y = row / LATTICE_CELLS_PER_TILE + wander.y;
      const isMapEdge = column === 0 || row === 0 || column === ground.latticeSize - 1 || row === ground.latticeSize - 1;
      points.push(new THREE.Vector3(x, isMapEdge ? EDGE_SKIRT_HEIGHT : ground.groundAt(x, y), y));
      pointColours.push(painter.blendedColour(x, y, new THREE.Color()));
    }
  }

  const edgeA = new THREE.Vector3();
  const edgeB = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const facetColour = new THREE.Color();
  const cliff = new THREE.Color();
  const vertexColour = new THREE.Color();
  let vertex = 0;
  for (let row = 0; row < cells; row++) {
    for (let column = 0; column < cells; column++) {
      const northWest = row * pointsPerRow + column;
      const northEast = northWest + 1;
      const southWest = northWest + pointsPerRow;
      const southEast = southWest + 1;
      // Alternate the diagonal so facets do not all lean the same way.
      const corners = (row + column) % 2 === 0
        ? [northWest, southWest, northEast, northEast, southWest, southEast]
        : [northWest, southWest, southEast, northWest, southEast, northEast];
      for (let triangle = 0; triangle < 2; triangle++) {
        const [a, b, c] = corners.slice(triangle * 3, triangle * 3 + 3) as [number, number, number];
        normal.crossVectors(edgeA.subVectors(points[b]!, points[a]!), edgeB.subVectors(points[c]!, points[a]!)).normalize();
        const centreX = (points[a]!.x + points[b]!.x + points[c]!.x) / 3;
        const centreY = (points[a]!.z + points[b]!.z + points[c]!.z) / 3;
        const centreHeight = (points[a]!.y + points[b]!.y + points[c]!.y) / 3;
        const kind = painter.terrainAt(centreX, centreY);
        const isBuilt = kind === Terrain.Floor;
        const rockiness = isBuilt ? 0 : smoothstep(0.86, 0.66, normal.y);
        const tint = painter.facetTint(firstColumn + column, firstRow + row, triangle) * lerp(1, 0.86, rockiness);
        if (isWay(kind)) painter.blendedColour(centreX, centreY, facetColour);
        else painter.terrainColour(kind === Terrain.Planks ? Terrain.Beach : kind, centreX, centreY, facetColour);
        painter.cliffColour(centreX, centreY, centreHeight, cliff);
        for (const point of [a, b, c]) {
          points[point]!.toArray(positions, vertex * 3);
          normals[vertex * 4] = Math.round(normal.x * 127);
          normals[vertex * 4 + 1] = Math.round(normal.y * 127);
          normals[vertex * 4 + 2] = Math.round(normal.z * 127);
          vertexColour.copy(pointColours[point]!).lerp(facetColour, isBuilt ? 1 : 0.4).lerp(cliff, rockiness).multiplyScalar(tint);
          colours[vertex * 4] = toChannel(vertexColour.r);
          colours[vertex * 4 + 1] = toChannel(vertexColour.g);
          colours[vertex * 4 + 2] = toChannel(vertexColour.b);
          colours[vertex * 4 + 3] = MAXIMUM_CHANNEL;
          vertex++;
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 4, true));
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 4, true));
  return geometry;
}

function toChannel(value: number): number {
  return Math.round(clamp(value, 0, 1) * MAXIMUM_CHANNEL);
}

/** Planks laid across the direction of travel, with posts running down into the water. */
function createPierDeck(island: IslandData, painter: GroundPainter, materials: SurfaceMaterials): THREE.Mesh | null {
  const { size, terrain, elevation } = island;
  const isPlank = (x: number, y: number): boolean =>
    inBounds(size, x, y) && terrain[tileIndex(size, x, y)] === Terrain.Planks;
  const runLength = (x: number, y: number, stepX: number, stepY: number): number => {
    let length = 1;
    for (const direction of [-1, 1]) {
      for (let i = 1; isPlank(x + stepX * i * direction, y + stepY * i * direction); i++) length++;
    }
    return length;
  };

  const pieces: THREE.BufferGeometry[] = [];
  const colour = new THREE.Color();
  const addBox = (width: number, height: number, depth: number, x: number, y: number, z: number, hex: number, tint: number): void => {
    const box = new THREE.BoxGeometry(width, height, depth).toNonIndexed();
    box.deleteAttribute('uv');
    box.translate(x, y, z);
    colour.setHex(hex).multiplyScalar(tint);
    const count = box.getAttribute('position').count;
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) colour.toArray(colours, i * 3);
    box.setAttribute('color', new THREE.BufferAttribute(colours, 3));
    pieces.push(box);
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!isPlank(x, y)) continue;
      const deck = elevation[tileIndex(size, x, y)]!;
      const runsEastWest = runLength(x, y, 1, 0) >= runLength(x, y, 0, 1);
      for (let board = 0; board < BOARDS_PER_TILE; board++) {
        const along = (board + 0.5) / BOARDS_PER_TILE;
        const tint = 1 + (painter.facetTint(x * 4 + board, y, 0) - 1) * 2.6;
        const sag = (painter.facetTint(x * 4 + board, y, 1) - 1) * 0.25;
        const boardWidth = 1 / BOARDS_PER_TILE - 0.03;
        addBox(
          runsEastWest ? boardWidth : 1.02, BOARD_THICKNESS, runsEastWest ? 1.02 : boardWidth,
          runsEastWest ? x + along : x + 0.5, deck - BOARD_THICKNESS / 2 + sag, runsEastWest ? y + 0.5 : y + along,
          PALETTE.woodWeathered, tint,
        );
      }
      const hasOpenSide = !isPlank(x - 1, y) || !isPlank(x + 1, y) || !isPlank(x, y - 1) || !isPlank(x, y + 1);
      if (hasOpenSide && (x + y) % 2 === 0) {
        addBox(0.16, PIER_POST_LENGTH, 0.16, x + 0.5, deck - BOARD_THICKNESS - PIER_POST_LENGTH / 2, y + 0.5, PALETTE.woodDark, 1);
      }
    }
  }
  if (pieces.length === 0) return null;
  const mesh = new THREE.Mesh(mergeGeometries(pieces), materials.paintedSurface({}));
  for (const piece of pieces) piece.dispose();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

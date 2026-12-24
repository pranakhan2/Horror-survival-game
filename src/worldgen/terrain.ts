/**
 * Sculpts the bare island: coastline, heights and biomes, before anyone lived there.
 *
 * The coast starts as a wobbly circle with one bay (for the ferry dock), a headland
 * (for the lighthouse) and a few coves, then noise roughens it. Heights grow with
 * distance from the sea, so shores are gentle except where cliffs are wanted.
 */
import { DIRECTION_VECTORS, Direction, GridPoint } from '../core/grid';
import type { Rng } from '../core/rng';
import { Terrain } from '../world/types';
import { IslandDraft, ORTHOGONAL_STEPS } from './draft';
import { NoiseField, bell, clamp, mix, smoothstep } from './noise';

/** Tiles of guaranteed deep water along every map edge. */
export const OCEAN_MARGIN = 7;

/** Typical distance from the island's middle to its coast, in tiles. */
const BASE_RADIUS = 62;
/** How much further the coast reaches towards the map's corners. */
const CORNER_STRETCH = 0.16;
/** How far (tiles) noise pushes the coastline in and out. */
const COAST_ROUGHNESS = 11;
/** Average extra distance (tiles) the coast keeps from the ocean margin, varying from none to twice this. */
const EDGE_WAVER = 2.5;
const BAY_DEPTH = 13;
const HEADLAND_REACH = 17;

const DEEPEST_SEA_FLOOR = -4;
const SHALLOWS_WIDTH = 2.5;
const BEACH_WIDTH = 3;
const MAXIMUM_ELEVATION = 10;
/** Height of a full sea cliff above the ground that would otherwise be there. */
const SEA_CLIFF_HEIGHT = 2.6;
/** A height step between neighbouring tiles larger than this is an impassable cliff. */
const CLIFF_STEP = 0.8;

const MARSH_SHARE_OF_LAND = 0.09;
const MARSH_ELEVATION = 0.18;
const MARSH_POOL_ELEVATION = -0.12;
/** Share of the ground fit for trees that becomes forest. */
const FOREST_SHARE_OF_FERTILE_LAND = 0.58;
/** Ground above this height is mostly bare rock. */
const BARE_ROCK_ELEVATION = 6;

/** Values in the marsh mask returned by `sinkMarshes`. */
const MARSH_GROUND = 1;
const MARSH_POOL = 2;

/** The large-scale decisions that later steps (dock, lighthouse) rely on. */
export interface TerrainPlan {
  /** Side of the map the ferry arrives from. */
  dockDirection: Direction;
  dockAngle: number;
  headlandAngle: number;
}

interface CoastFeature {
  angle: number;
  /** Angular width in radians. */
  width: number;
  /** Tiles added to (or cut from) the coast radius. */
  reach: number;
}

interface Hill {
  centre: GridPoint;
  height: number;
  width: number;
}

/** Fills in elevation, terrain, blocked water and cliffs, and the draft's coast measurements. */
export function sculptTerrain(draft: IslandDraft, rng: Rng): TerrainPlan {
  const plan = planTerrain(rng);
  carveCoastline(draft, plan, rng.fork('coast'));
  measureCoastDistance(draft);
  raiseHeights(draft, plan, rng.fork('heights'));
  const marsh = sinkMarshes(draft, rng.fork('marsh'));
  classifyTerrain(draft, marsh, rng.fork('biomes'));
  blockImpassableTerrain(draft);
  return plan;
}

function planTerrain(rng: Rng): TerrainPlan {
  const dockDirection = rng.pick<Direction>(['north', 'east', 'south', 'west']);
  const outward = DIRECTION_VECTORS[dockDirection];
  const dockAngle = Math.atan2(outward.y, outward.x) + rng.range(-0.12, 0.12);
  const side = rng.chance(0.5) ? 1 : -1;
  return { dockDirection, dockAngle, headlandAngle: dockAngle + side * rng.range(1.15, 2.3) };
}

/** Smallest signed difference between two angles. */
export function angleBetween(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

function carveCoastline(draft: IslandDraft, plan: TerrainPlan, rng: Rng): void {
  const roughness = new NoiseField(rng);
  const features = planCoastFeatures(plan, rng);
  const wobbles = [2, 3, 4, 5].map((waves) => ({
    waves, strength: rng.range(0.02, 0.17 / waves + 0.02), phase: rng.range(0, Math.PI * 2),
  }));
  const middle = draft.size / 2;

  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      const edgeDistance = Math.min(x, y, draft.size - 1 - x, draft.size - 1 - y);
      if (edgeDistance < OCEAN_MARGIN) continue;

      const angle = Math.atan2(y - middle, x - middle);
      let radius = BASE_RADIUS * (1 + CORNER_STRETCH * Math.sin(2 * angle) ** 2);
      for (const wobble of wobbles) radius *= 1 + wobble.strength * Math.cos(wobble.waves * angle + wobble.phase);
      for (const feature of features) radius += feature.reach * bell(angleBetween(angle, feature.angle), feature.width);

      const roughened = radius + roughness.layered(x / 21, y / 21, 4) * COAST_ROUGHNESS;
      // Where the island presses against the map's edge, waver the limit so the shore is never a ruled line.
      const edgeWaver = (1 + roughness.layered(x / 9 + 50, y / 9 + 50, 2)) * EDGE_WAVER;
      const roomToEdge = edgeDistance - OCEAN_MARGIN - edgeWaver;
      const inland = Math.min(roughened - Math.hypot(x - middle, y - middle), roomToEdge);
      if (inland > 0) draft.insideCoast[draft.index(x, y)] = 1;
    }
  }
  keepOnlyMainIsland(draft);
}

function planCoastFeatures(plan: TerrainPlan, rng: Rng): CoastFeature[] {
  const landmarkFeatures: CoastFeature[] = [
    { angle: plan.dockAngle, width: 0.26, reach: -BAY_DEPTH },
    { angle: plan.headlandAngle, width: 0.15, reach: HEADLAND_REACH },
  ];
  const coves = Array.from({ length: rng.int(3, 5) }, () => ({
    angle: rng.range(0, Math.PI * 2), width: rng.range(0.08, 0.2), reach: -rng.range(9, 20),
  }));
  const harmlessCoves = coves.filter((cove) =>
    landmarkFeatures.every((feature) => Math.abs(angleBetween(cove.angle, feature.angle)) > 0.55));
  return [...landmarkFeatures, ...harmlessCoves];
}

/** Drops stray islets and fills enclosed lakes, leaving one solid landmass. */
function keepOnlyMainIsland(draft: IslandDraft): void {
  const middle = Math.floor(draft.size / 2);
  const mainland = floodSameValue(draft, draft.index(middle, middle));
  const openSea = floodSameValue(draft, 0);
  for (let tile = 0; tile < draft.tileCount; tile++) {
    if (draft.insideCoast[tile] === 1) draft.insideCoast[tile] = mainland[tile]!;
    else draft.insideCoast[tile] = openSea[tile] ? 0 : 1;
  }
}

/** Marks every tile connected to `start` that shares its land-or-sea value. */
function floodSameValue(draft: IslandDraft, start: number): Uint8Array {
  const marked = new Uint8Array(draft.tileCount);
  const value = draft.insideCoast[start];
  const queue = [start];
  marked[start] = 1;
  while (queue.length > 0) {
    const tile = queue.pop()!;
    const x = tile % draft.size;
    const y = (tile - x) / draft.size;
    for (const step of ORTHOGONAL_STEPS) {
      if (!draft.contains(x + step.x, y + step.y)) continue;
      const next = draft.index(x + step.x, y + step.y);
      if (marked[next] || draft.insideCoast[next] !== value) continue;
      marked[next] = 1;
      queue.push(next);
    }
  }
  return marked;
}

/** Two-pass distance transform across the coastline, in both directions. */
function measureCoastDistance(draft: IslandDraft): void {
  const { size, coastDistance, insideCoast } = draft;
  coastDistance.fill(size);
  const relaxFrom = (x: number, y: number, stepX: number, stepY: number, stepLength: number): void => {
    if (!draft.contains(x + stepX, y + stepY)) return;
    const tile = draft.index(x, y);
    const neighbour = draft.index(x + stepX, y + stepY);
    const isSameSide = insideCoast[tile] === insideCoast[neighbour];
    const throughNeighbour = isSameSide ? coastDistance[neighbour]! + stepLength : stepLength;
    if (throughNeighbour < coastDistance[tile]!) coastDistance[tile] = throughNeighbour;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      relaxFrom(x, y, -1, 0, 1);
      relaxFrom(x, y, 0, -1, 1);
      relaxFrom(x, y, -1, -1, Math.SQRT2);
      relaxFrom(x, y, 1, -1, Math.SQRT2);
    }
  }
  for (let y = size - 1; y >= 0; y--) {
    for (let x = size - 1; x >= 0; x--) {
      relaxFrom(x, y, 1, 0, 1);
      relaxFrom(x, y, 0, 1, 1);
      relaxFrom(x, y, 1, 1, Math.SQRT2);
      relaxFrom(x, y, -1, 1, Math.SQRT2);
    }
  }
}

function raiseHeights(draft: IslandDraft, plan: TerrainPlan, rng: Rng): void {
  const rolling = new NoiseField(rng);
  const cliffs = new NoiseField(rng);
  const crags = new NoiseField(rng);
  const hills = planHills(plan, draft.size, rng);
  const middle = draft.size / 2;

  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      const tile = draft.index(x, y);
      const fromCoast = draft.coastDistance[tile]!;
      if (draft.insideCoast[tile] === 0) {
        draft.elevation[tile] = Math.max(DEEPEST_SEA_FLOOR, -0.15 - fromCoast * 0.24);
        continue;
      }
      const angle = Math.atan2(y - middle, x - middle);
      const shore = Math.min(fromCoast, 5) * 0.11;
      const inlandShare = smoothstep(3, 19, fromCoast);
      const rollingHeight = clamp(0.9 + rolling.layered(x / 26, y / 26, 3) * 2, 0, 4);
      let hillHeight = 0;
      for (const hill of hills) {
        hillHeight += hill.height * bell(Math.hypot(x - hill.centre.x, y - hill.centre.y), hill.width);
      }

      const nearBay = bell(angleBetween(angle, plan.dockAngle), 0.32);
      const nearHeadland = bell(angleBetween(angle, plan.headlandAngle), 0.2);
      const cliffPresence = clamp(
        smoothstep(0.02, 0.4, cliffs.sample(x / 25, y / 25)) + nearHeadland * 0.8 - nearBay * 1.5, 0, 1);
      const inlandFade = 1 - 0.6 * smoothstep(8, 26, fromCoast);
      const seaCliff = SEA_CLIFF_HEIGHT * cliffPresence * smoothstep(0, 2.5, fromCoast) * inlandFade;

      const inlandHeight = (rollingHeight + hillHeight) * inlandShare;
      const highland = smoothstep(2.6, 4.6, inlandHeight);
      const crag = 1.5 * highland * smoothstep(0, 0.1, crags.sample(x / 17, y / 17));

      draft.elevation[tile] = Math.min(MAXIMUM_ELEVATION, shore + inlandHeight + seaCliff + crag);
    }
  }
}

/** One rocky peak and a few lower hills, the peak kept away from the ferry's bay. */
function planHills(plan: TerrainPlan, size: number, rng: Rng): Hill[] {
  const middle = size / 2;
  const hillAt = (angle: number, fromMiddle: number, height: number, width: number): Hill => ({
    centre: { x: middle + Math.cos(angle) * fromMiddle, y: middle + Math.sin(angle) * fromMiddle }, height, width,
  });
  const peakAngle = plan.dockAngle + Math.PI + rng.range(-1.7, 1.7);
  const hills = [hillAt(peakAngle, rng.range(8, 34), rng.range(5.8, 7), rng.range(11, 13))];
  const lowerHillCount = rng.int(3, 5);
  for (let i = 0; i < lowerHillCount; i++) {
    hills.push(hillAt(rng.range(0, Math.PI * 2), rng.range(15, 50), rng.range(1.2, 3.2), rng.range(8, 13)));
  }
  return hills;
}

/** Presses the wettest lowlands flat and returns a mask of marsh ground and marsh pools. */
function sinkMarshes(draft: IslandDraft, rng: Rng): Uint8Array {
  const wetness = new NoiseField(rng);
  const poolNoise = new NoiseField(rng);
  const scores = new Float32Array(draft.tileCount).fill(-Infinity);
  for (let tile = 0; tile < draft.tileCount; tile++) {
    if (draft.insideCoast[tile] === 0 || draft.coastDistance[tile]! < 4) continue;
    const x = tile % draft.size;
    const y = Math.floor(tile / draft.size);
    scores[tile] = wetness.layered(x / 24, y / 24, 2) - draft.elevation[tile]! * 0.28;
  }
  const threshold = scoreThreshold(scores, MARSH_SHARE_OF_LAND);
  const marsh = new Uint8Array(draft.tileCount);
  for (let tile = 0; tile < draft.tileCount; tile++) {
    const score = scores[tile]!;
    if (score === -Infinity) continue;
    const marshiness = smoothstep(threshold - 0.32, threshold, score);
    draft.elevation[tile] = mix(draft.elevation[tile]!, MARSH_ELEVATION, marshiness);
    if (score < threshold) continue;
    const x = tile % draft.size;
    const y = Math.floor(tile / draft.size);
    const isPool = score > threshold + 0.06 && poolNoise.sample(x / 5, y / 5) > 0.28;
    marsh[tile] = isPool ? MARSH_POOL : MARSH_GROUND;
    if (isPool) draft.elevation[tile] = MARSH_POOL_ELEVATION;
  }
  return marsh;
}

/** The score above which about `share` of all scored tiles lie. */
function scoreThreshold(scores: Float32Array, share: number): number {
  const scored = scores.filter((score) => score !== -Infinity).sort();
  return scored[Math.floor(scored.length * (1 - share))] ?? Infinity;
}

function classifyTerrain(draft: IslandDraft, marsh: Uint8Array, rng: Rng): void {
  const woods = new NoiseField(rng);
  const stones = new NoiseField(rng);
  const forestScores = new Float32Array(draft.tileCount).fill(-Infinity);

  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      const tile = draft.index(x, y);
      const fromCoast = draft.coastDistance[tile]!;
      const height = draft.elevation[tile]!;
      const stoniness = stones.layered(x / 9, y / 9, 2);
      if (draft.insideCoast[tile] === 0) {
        draft.terrain[tile] = fromCoast <= SHALLOWS_WIDTH ? Terrain.ShallowWater : Terrain.DeepWater;
      } else if (marsh[tile] === MARSH_POOL) {
        draft.terrain[tile] = Terrain.ShallowWater;
      } else if (steepestStep(draft, x, y) > CLIFF_STEP) {
        draft.terrain[tile] = Terrain.Cliff;
      } else if (marsh[tile] === MARSH_GROUND) {
        draft.terrain[tile] = Terrain.Marsh;
      } else if (height < 0.9 && fromCoast < BEACH_WIDTH + stoniness * 1.6) {
        draft.terrain[tile] = Terrain.Beach;
      } else if (height + stoniness * 2 > BARE_ROCK_ELEVATION || (stoniness > 0.55 && height > 2)) {
        draft.terrain[tile] = Terrain.Rock;
      } else {
        draft.terrain[tile] = Terrain.Grass;
        const exposure = Math.max(0, 7 - fromCoast) * 0.12;
        forestScores[tile] = woods.layered(x / 22, y / 22, 3) - exposure;
      }
    }
  }
  const threshold = scoreThreshold(forestScores, FOREST_SHARE_OF_FERTILE_LAND);
  for (let tile = 0; tile < draft.tileCount; tile++) {
    if (forestScores[tile]! > threshold) draft.terrain[tile] = Terrain.Forest;
  }
}

/** Largest height difference to an orthogonal neighbour, counting water as level zero. */
function steepestStep(draft: IslandDraft, x: number, y: number): number {
  const height = draft.elevation[draft.index(x, y)]!;
  let steepest = 0;
  for (const step of ORTHOGONAL_STEPS) {
    const neighbourHeight = Math.max(0, draft.elevation[draft.index(x + step.x, y + step.y)]!);
    steepest = Math.max(steepest, Math.abs(height - neighbourHeight));
  }
  return steepest;
}

/** Water and cliffs cannot be walked, except the wadeable fringes of marsh pools. */
function blockImpassableTerrain(draft: IslandDraft): void {
  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      const tile = draft.index(x, y);
      const terrain = draft.terrain[tile];
      if (terrain === Terrain.DeepWater || terrain === Terrain.Cliff) {
        draft.blocked[tile] = 1;
      } else if (terrain === Terrain.ShallowWater) {
        const isMarshFringe = draft.insideCoast[tile] === 1
          && ORTHOGONAL_STEPS.some((step) => draft.terrainAt(x + step.x, y + step.y) === Terrain.Marsh);
        draft.blocked[tile] = isMarshFringe ? 0 : 1;
      }
    }
  }
}

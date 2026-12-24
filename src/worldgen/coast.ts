/**
 * Draws the outline of the island.
 *
 * The coast starts as a wobbly circle. Landmark features are then set round it (the ferry's
 * bay, two headlands, a long beach, a tidal islet) with smaller coves between them, and
 * noise roughens the result.
 */
import { DIRECTION_VECTORS, Direction, GridPoint } from '../core/grid';
import type { Rng } from '../core/rng';
import { IslandDraft, ORTHOGONAL_STEPS, forEachTileInCircle } from './draft';
import { NoiseField, bell } from './noise';

/** Tiles of guaranteed deep water along every map edge. */
export const OCEAN_MARGIN = 9;

/** Typical distance from the island's middle to its coast, as a share of half the map. */
const BASE_RADIUS_SHARE = 0.8;
/** How much further the coast reaches towards the map's corners. */
const CORNER_STRETCH = 0.15;
/** How far (tiles) noise pushes the coastline in and out. */
const COAST_ROUGHNESS = 15;
/** Size in tiles of the largest noise shapes along the coast. */
const COAST_NOISE_SCALE = 25;
/** Average extra distance (tiles) the coast keeps from the ocean margin, varying from none to twice this. */
const EDGE_WAVER = 2.5;

const BAY_DEPTH = 17;
const HEADLAND_REACH = 24;
const COVE_ATTEMPTS = 14;
/** Coves keep this many radians away from the landmark features. */
const COVE_CLEARANCE = 0.3;

const ISLET_RADIUS = 8;
const ISLET_BAY_DEPTH = 26;
const SANDBAR_HALF_WIDTH = 1.7;

/** The large-scale decisions that later steps (heights, dock, lighthouse) rely on. Angles are seen from the middle. */
export interface TerrainPlan {
  /** Side of the map the ferry arrives from. */
  dockDirection: Direction;
  dockAngle: number;
  /** The lighthouse stands on this one. */
  headlandAngle: number;
  secondHeadlandAngle: number;
  /** Middle of the long beach. */
  beachAngle: number;
  /** Direction of the tidal islet. */
  isletAngle: number;
}

interface CoastFeature {
  angle: number;
  /** Angular width in radians. */
  width: number;
  /** Tiles added to (or cut from) the coast radius. */
  reach: number;
}

/** Decides where round the coast each landmark feature goes. */
export function planTerrain(rng: Rng): TerrainPlan {
  const dockDirection = rng.pick<Direction>(['north', 'east', 'south', 'west']);
  const outward = DIRECTION_VECTORS[dockDirection];
  const dockAngle = Math.atan2(outward.y, outward.x) + rng.range(-0.1, 0.1);
  const side = rng.chance(0.5) ? 1 : -1;
  return {
    dockDirection,
    dockAngle,
    headlandAngle: dockAngle + side * rng.range(1.0, 1.5),
    isletAngle: dockAngle + side * rng.range(2.1, 2.7),
    beachAngle: dockAngle - side * rng.range(2.1, 2.6),
    secondHeadlandAngle: dockAngle - side * rng.range(0.95, 1.4),
  };
}

/** Smallest signed difference between two angles. */
export function angleBetween(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

/** Marks every tile inside the coast, then measures distances to it. */
export function carveCoastline(draft: IslandDraft, plan: TerrainPlan, rng: Rng): void {
  const roughness = new NoiseField(rng);
  const features = planCoastFeatures(plan, rng);
  const wobbles = [2, 3, 4, 5, 6].map((waves) => ({
    waves, strength: rng.range(0.01, 0.13 / waves + 0.015), phase: rng.range(0, Math.PI * 2),
  }));
  const middle = draft.size / 2;

  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      const edgeDistance = Math.min(x, y, draft.size - 1 - x, draft.size - 1 - y);
      if (edgeDistance < OCEAN_MARGIN) continue;

      const angle = Math.atan2(y - middle, x - middle);
      let radius = middle * BASE_RADIUS_SHARE * (1 + CORNER_STRETCH * Math.sin(2 * angle) ** 2);
      for (const wobble of wobbles) radius *= 1 + wobble.strength * Math.cos(wobble.waves * angle + wobble.phase);
      for (const feature of features) radius += feature.reach * bell(angleBetween(angle, feature.angle), feature.width);

      const roughened = radius
        + roughness.layered(x / COAST_NOISE_SCALE, y / COAST_NOISE_SCALE, 4) * COAST_ROUGHNESS;
      // Where the island presses against the map's edge, waver the limit so the shore is never a ruled line.
      const edgeWaver = (1 + roughness.layered(x / 9 + 50, y / 9 + 50, 2)) * EDGE_WAVER;
      const roomToEdge = edgeDistance - OCEAN_MARGIN - edgeWaver;
      const inland = Math.min(roughened - Math.hypot(x - middle, y - middle), roomToEdge);
      if (inland > 0) draft.insideCoast[draft.index(x, y)] = 1;
    }
  }
  keepOnlyMainIsland(draft);
  addTidalIslet(draft, plan, roughness);
  keepOnlyMainIsland(draft);
  measureCoastDistance(draft);
}

function planCoastFeatures(plan: TerrainPlan, rng: Rng): CoastFeature[] {
  const landmarkFeatures: CoastFeature[] = [
    { angle: plan.dockAngle, width: 0.2, reach: -BAY_DEPTH },
    { angle: plan.headlandAngle, width: 0.11, reach: HEADLAND_REACH },
    { angle: plan.secondHeadlandAngle, width: 0.13, reach: HEADLAND_REACH * 0.85 },
    { angle: plan.isletAngle, width: 0.2, reach: -ISLET_BAY_DEPTH },
  ];
  const landmarkAngles = [...landmarkFeatures.map((feature) => feature.angle), plan.beachAngle];
  const coves = Array.from({ length: COVE_ATTEMPTS }, () => ({
    angle: rng.range(0, Math.PI * 2), width: rng.range(0.05, 0.11), reach: -rng.range(10, 26),
  }));
  return [...landmarkFeatures, ...coves.filter((cove) =>
    landmarkAngles.every((angle) => Math.abs(angleBetween(cove.angle, angle)) > COVE_CLEARANCE))];
}

/** Raises a small islet offshore, joined to the island by a sandbar that can be walked. */
function addTidalIslet(draft: IslandDraft, plan: TerrainPlan, roughness: NoiseField): void {
  const middle = draft.size / 2;
  const outward = { x: Math.cos(plan.isletAngle), y: Math.sin(plan.isletAngle) };
  const pointAt = (fromMiddle: number): GridPoint => ({
    x: Math.round(middle + outward.x * fromMiddle), y: Math.round(middle + outward.y * fromMiddle),
  });
  let coastRadius = 0;
  for (let fromMiddle = 0; fromMiddle < draft.size; fromMiddle++) {
    const { x, y } = pointAt(fromMiddle);
    if (draft.isLand(x, y)) coastRadius = fromMiddle;
  }
  const openWaterGap = 13;
  const furthest = (middle - OCEAN_MARGIN - ISLET_RADIUS - 3) / Math.max(Math.abs(outward.x), Math.abs(outward.y));
  const isletDistance = Math.min(coastRadius + openWaterGap + ISLET_RADIUS, furthest);
  draft.isletCentre = pointAt(isletDistance);

  const { isletCentre } = draft;
  forEachTileInCircle(isletCentre, ISLET_RADIUS + 2, (x, y) => {
    const raggedRadius = ISLET_RADIUS + roughness.sample(x / 5, y / 5) * 2;
    if (Math.hypot(x - isletCentre.x, y - isletCentre.y) <= raggedRadius) draft.insideCoast[draft.index(x, y)] = 1;
  });
  for (let fromMiddle = coastRadius - 4; fromMiddle < isletDistance; fromMiddle += 0.5) {
    const sway = roughness.sample(fromMiddle / 8, 3.7) * 3;
    const centre = pointAt(fromMiddle);
    forEachTileInCircle(
      { x: Math.round(centre.x - outward.y * sway), y: Math.round(centre.y + outward.x * sway) }, SANDBAR_HALF_WIDTH,
      (x, y) => { draft.insideCoast[draft.index(x, y)] = 1; },
    );
  }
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
export function measureCoastDistance(draft: IslandDraft): void {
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

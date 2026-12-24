/**
 * Sculpts the bare island: heights, water and biomes, before anyone lived there.
 *
 * Heights grow with distance from the sea, so shores are gentle except where cliffs are
 * wanted. A rocky ridge, an inland lake, a great marsh and a deep wood give each region
 * its own character.
 */
import { GridPoint, distance } from '../core/grid';
import type { Rng } from '../core/rng';
import { Terrain } from '../world/types';
import { TerrainPlan, angleBetween, carveCoastline, measureCoastDistance, planTerrain } from './coast';
import { IslandDraft, ORTHOGONAL_STEPS, forEachTileInCircle } from './draft';
import { NoiseField, bell, clamp, mix, smoothstep } from './noise';

const DEEPEST_SEA_FLOOR = -4;
const SHALLOWS_WIDTH = 2.5;
const BEACH_WIDTH = 3;
/** Extra tiles of sand at the middle of the long beach, and its angular width in radians. */
const LONG_BEACH_EXTRA_WIDTH = 4.5;
const LONG_BEACH_SPREAD = 0.26;
const MAXIMUM_ELEVATION = 10;
/** Heights above this are compressed, so hills meeting hills never exceed the maximum. */
const HEIGHT_COMPRESSION_START = 6.5;
/** Height of a full sea cliff above the ground that would otherwise be there. */
const SEA_CLIFF_HEIGHT = 2.6;
/** A height step between neighbouring tiles larger than this is an impassable cliff. */
const CLIFF_STEP = 0.8;

const LAKE_MINIMUM_RADIUS = 8;
const LAKE_MAXIMUM_RADIUS = 11;
/** How much longer than round the lake is (and how much narrower). */
const LAKE_ELONGATION = 1.15;
/** Land climbs away from the lake no faster than this per tile. */
const LAKE_BANK_SLOPE = 0.32;
const LAKE_BED_SLOPE = 0.22;
const LAKE_SHORE_ELEVATION = 0.15;

const MARSH_SHARE_OF_LAND = 0.11;
/** Rough reach of the great marsh in tiles, and how strongly it outweighs other wet ground. */
const MARSH_HEART_REACH = 24;
const MARSH_HEART_WETNESS = 1.6;
const MARSH_ELEVATION = 0.18;
const MARSH_POOL_ELEVATION = -0.12;
/** Share of the ground fit for trees that becomes forest. */
const FOREST_SHARE_OF_FERTILE_LAND = 0.55;
/** Ground above this height is mostly bare rock. */
const BARE_ROCK_ELEVATION = 6;

/** Values in the marsh mask returned by `sinkMarshes`. */
const MARSH_GROUND = 1;
const MARSH_POOL = 2;

interface Hill {
  centre: GridPoint;
  height: number;
  width: number;
}

/** Fills in elevation, terrain, blocked water and cliffs, and the draft's coast measurements. */
export function sculptTerrain(draft: IslandDraft, rng: Rng): TerrainPlan {
  const plan = planTerrain(rng);
  carveCoastline(draft, plan, rng.fork('coast'));
  raiseHeights(draft, plan, rng.fork('heights'));
  digLake(draft, plan, rng.fork('lake'));
  const marsh = sinkMarshes(draft, plan, rng.fork('marsh'));
  classifyTerrain(draft, plan, marsh, rng.fork('biomes'));
  blockImpassableTerrain(draft);
  return plan;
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
      const inlandShare = smoothstep(3, 21, fromCoast);
      const rollingHeight = clamp(0.9 + rolling.layered(x / 28, y / 28, 3) * 2, 0, 4);
      let hillHeight = 0;
      for (const hill of hills) {
        hillHeight += hill.height * bell(Math.hypot(x - hill.centre.x, y - hill.centre.y), hill.width);
      }

      const nearBay = bell(angleBetween(angle, plan.dockAngle), 0.24);
      const nearHeadland = bell(angleBetween(angle, plan.headlandAngle), 0.14);
      const nearSecondHeadland = bell(angleBetween(angle, plan.secondHeadlandAngle), 0.14);
      const nearBeach = bell(angleBetween(angle, plan.beachAngle), LONG_BEACH_SPREAD);
      const nearIslet = bell(Math.hypot(x - draft.isletCentre.x, y - draft.isletCentre.y), 16);
      const cliffPresence = clamp(
        smoothstep(0.02, 0.4, cliffs.sample(x / 25, y / 25)) + (nearHeadland + nearSecondHeadland) * 0.8
          - (nearBay + nearBeach + nearIslet) * 1.5, 0, 1);
      const inlandFade = 1 - 0.6 * smoothstep(8, 26, fromCoast);
      const seaCliff = SEA_CLIFF_HEIGHT * cliffPresence * smoothstep(0, 2.5, fromCoast) * inlandFade;

      const inlandHeight = (rollingHeight + hillHeight) * inlandShare;
      const highland = smoothstep(2.6, 4.6, inlandHeight);
      const crag = 1.5 * highland * smoothstep(0, 0.1, crags.sample(x / 17, y / 17));

      draft.elevation[tile] = compressHeight(shore + inlandHeight + seaCliff + crag);
    }
  }
}

/** Leaves ordinary heights alone and squeezes the tallest under the maximum. */
function compressHeight(height: number): number {
  if (height <= HEIGHT_COMPRESSION_START) return height;
  const headroom = MAXIMUM_ELEVATION - HEIGHT_COMPRESSION_START;
  return HEIGHT_COMPRESSION_START + headroom * (1 - Math.exp(-(height - HEIGHT_COMPRESSION_START) / headroom));
}

/** A rocky ridge running across the interior from a high peak, and scattered lower hills. */
function planHills(plan: TerrainPlan, size: number, rng: Rng): Hill[] {
  const middle = size / 2;
  const hillAt = (angle: number, fromMiddle: number, height: number, width: number): Hill => ({
    centre: { x: middle + Math.cos(angle) * fromMiddle, y: middle + Math.sin(angle) * fromMiddle }, height, width,
  });
  // The ridge stays on the half of the island away from the ferry.
  const peak = hillAt(plan.dockAngle + Math.PI + rng.range(-1.3, 1.3), rng.range(0.15, 0.4) * middle, rng.range(5.5, 6.8), rng.range(11, 13));
  const hills = [peak];
  const ridgeAngle = rng.range(0, Math.PI * 2);
  const ridgeBend = rng.range(-0.25, 0.25);
  const ridgeSteps = rng.int(3, 5);
  const ridgeSpacing = 14;
  let summit = peak.centre;
  for (let step = 1; step <= ridgeSteps; step++) {
    const heading = ridgeAngle + ridgeBend * step;
    summit = { x: summit.x + Math.cos(heading) * ridgeSpacing, y: summit.y + Math.sin(heading) * ridgeSpacing };
    hills.push({ centre: summit, height: rng.range(2.6, 4), width: rng.range(8, 10) });
  }
  const lowerHillCount = rng.int(6, 9);
  for (let i = 0; i < lowerHillCount; i++) {
    hills.push(hillAt(rng.range(0, Math.PI * 2), rng.range(0.2, 0.8) * middle, rng.range(1.2, 3.4), rng.range(8, 14)));
  }
  return hills;
}

/** Digs one lake into low ground inland, with banks that slope gently down to it. */
function digLake(draft: IslandDraft, plan: TerrainPlan, rng: Rng): void {
  const outline = new NoiseField(rng);
  const radius = rng.range(LAKE_MINIMUM_RADIUS, LAKE_MAXIMUM_RADIUS);
  const centre = chooseLakeCentre(draft, plan, radius, rng);
  draft.lakeCentre = centre;
  const axis = rng.range(0, Math.PI);
  const bankReach = radius + MAXIMUM_ELEVATION / LAKE_BANK_SLOPE;
  forEachTileInCircle(centre, bankReach, (x, y) => {
    if (!draft.isLand(x, y)) return;
    const tile = draft.index(x, y);
    const lengthwise = (x - centre.x) * Math.cos(axis) + (y - centre.y) * Math.sin(axis);
    const crosswise = (y - centre.y) * Math.cos(axis) - (x - centre.x) * Math.sin(axis);
    const fromCentre = Math.hypot(lengthwise / LAKE_ELONGATION, crosswise * LAKE_ELONGATION);
    const fromShore = fromCentre - radius * (1 + outline.layered(x / 12, y / 12, 2) * 0.35);
    if (fromShore <= 0) {
      draft.lakeWater[tile] = 1;
      draft.elevation[tile] = Math.max(-2, -0.15 + fromShore * LAKE_BED_SLOPE);
    } else {
      draft.elevation[tile] = Math.min(draft.elevation[tile]!, LAKE_SHORE_ELEVATION + fromShore * LAKE_BANK_SLOPE);
    }
  });
  for (let tile = 0; tile < draft.tileCount; tile++) {
    if (draft.lakeWater[tile] === 1) draft.insideCoast[tile] = 0;
  }
  // From here on, "coast" includes the lake shore, so nothing is laid out in the water.
  measureCoastDistance(draft);
}

/** The lowest of several inland spots, well away from the sea and the ferry's road. */
function chooseLakeCentre(draft: IslandDraft, plan: TerrainPlan, radius: number, rng: Rng): GridPoint {
  const middle = draft.size / 2;
  const candidateCount = 40;
  let best: GridPoint = { x: Math.round(middle), y: Math.round(middle) };
  let lowest = Infinity;
  for (let candidate = 0; candidate < candidateCount; candidate++) {
    const angle = plan.dockAngle + rng.range(0.7, Math.PI * 2 - 0.7);
    const fromMiddle = rng.range(0.1, 0.62) * middle;
    const tile = { x: Math.round(middle + Math.cos(angle) * fromMiddle), y: Math.round(middle + Math.sin(angle) * fromMiddle) };
    const index = draft.index(tile.x, tile.y);
    if (!draft.isLand(tile.x, tile.y) || draft.coastDistance[index]! < radius * 1.5 + 8) continue;
    if (draft.elevation[index]! >= lowest) continue;
    lowest = draft.elevation[index]!;
    best = tile;
  }
  return best;
}

/** Presses the wettest lowlands flat and returns a mask of marsh ground and marsh pools. */
function sinkMarshes(draft: IslandDraft, plan: TerrainPlan, rng: Rng): Uint8Array {
  const wetness = new NoiseField(rng);
  const poolNoise = new NoiseField(rng);
  // One region is favoured strongly, so that there is always a true marsh and not only puddles.
  const heart = chooseMarshHeart(draft, plan, rng);
  draft.marshCentre = heart;
  const scores = new Float32Array(draft.tileCount).fill(-Infinity);
  for (let tile = 0; tile < draft.tileCount; tile++) {
    if (draft.insideCoast[tile] === 0 || draft.coastDistance[tile]! < 4) continue;
    const x = tile % draft.size;
    const y = Math.floor(tile / draft.size);
    scores[tile] = wetness.layered(x / 26, y / 26, 2) - draft.elevation[tile]! * 0.28
      + bell(Math.hypot(x - heart.x, y - heart.y), MARSH_HEART_REACH) * MARSH_HEART_WETNESS;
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

/** The lowest of several spots away from the ferry's side of the island, the lake and the sea. */
function chooseMarshHeart(draft: IslandDraft, plan: TerrainPlan, rng: Rng): GridPoint {
  const middle = draft.size / 2;
  const candidateCount = 80;
  const lakeClearance = 45;
  const dockSideAngle = 0.95;
  let best: GridPoint = { x: Math.round(middle), y: Math.round(middle) };
  let lowest = Infinity;
  for (let candidate = 0; candidate < candidateCount; candidate++) {
    const angle = plan.dockAngle + rng.range(dockSideAngle, Math.PI * 2 - dockSideAngle);
    const fromMiddle = rng.range(0.25, 0.62) * middle;
    const tile = { x: Math.round(middle + Math.cos(angle) * fromMiddle), y: Math.round(middle + Math.sin(angle) * fromMiddle) };
    if (!draft.isLand(tile.x, tile.y) || distance(tile, draft.lakeCentre) < lakeClearance) continue;
    if (draft.coastDistance[draft.index(tile.x, tile.y)]! < MARSH_HEART_REACH * 0.8) continue;
    const surroundingHeight = [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]]
      .reduce((total, [dx, dy]) => total + draft.elevation[draft.index(tile.x + dx!, tile.y + dy!)]!, 0);
    if (surroundingHeight >= lowest) continue;
    lowest = surroundingHeight;
    best = tile;
  }
  return best;
}

/** The score above which about `share` of all scored tiles lie. */
function scoreThreshold(scores: Float32Array, share: number): number {
  const scored = scores.filter((score) => score !== -Infinity).sort();
  return scored[Math.floor(scored.length * (1 - share))] ?? Infinity;
}

function classifyTerrain(draft: IslandDraft, plan: TerrainPlan, marsh: Uint8Array, rng: Rng): void {
  const woods = new NoiseField(rng);
  const stones = new NoiseField(rng);
  const middle = draft.size / 2;
  // The deep wood fills much of the interior; its heart lies off-centre.
  const woodsAngle = rng.range(0, Math.PI * 2);
  const woodsHeart = { x: middle + Math.cos(woodsAngle) * middle * 0.3, y: middle + Math.sin(woodsAngle) * middle * 0.3 };
  const woodsReach = 32;
  const forestScores = new Float32Array(draft.tileCount).fill(-Infinity);

  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      const tile = draft.index(x, y);
      const fromCoast = draft.coastDistance[tile]!;
      const height = draft.elevation[tile]!;
      const stoniness = stones.layered(x / 9, y / 9, 2);
      const nearLongBeach = bell(angleBetween(Math.atan2(y - middle, x - middle), plan.beachAngle), LONG_BEACH_SPREAD);
      const sandReach = BEACH_WIDTH + stoniness * 1.6 + nearLongBeach * LONG_BEACH_EXTRA_WIDTH;
      if (draft.insideCoast[tile] === 0) {
        draft.terrain[tile] = fromCoast <= SHALLOWS_WIDTH ? Terrain.ShallowWater : Terrain.DeepWater;
      } else if (marsh[tile] === MARSH_POOL) {
        draft.terrain[tile] = Terrain.ShallowWater;
      } else if (steepestStep(draft, x, y) > CLIFF_STEP) {
        draft.terrain[tile] = Terrain.Cliff;
      } else if (marsh[tile] === MARSH_GROUND) {
        draft.terrain[tile] = Terrain.Marsh;
      } else if (height < 0.9 + nearLongBeach * 0.4 && fromCoast < sandReach) {
        draft.terrain[tile] = Terrain.Beach;
      } else if (height + stoniness * 2 > BARE_ROCK_ELEVATION || (stoniness > 0.55 && height > 2)) {
        draft.terrain[tile] = Terrain.Rock;
      } else {
        draft.terrain[tile] = Terrain.Grass;
        const exposure = Math.max(0, 7 - fromCoast) * 0.12;
        forestScores[tile] = woods.layered(x / 24, y / 24, 3) - exposure
          + bell(Math.hypot(x - woodsHeart.x, y - woodsHeart.y), woodsReach) * 0.6;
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

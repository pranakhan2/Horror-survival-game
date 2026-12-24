/**
 * The town: a straight Main Street with sidewalks and lamps, cross streets forming a few
 * blocks, houses facing their street with fenced yards behind, and a small green.
 *
 * Everything is described in the town's own frame: `along` runs down Main Street from the
 * landing end (negative) to the church end (positive), `across` runs to its sides. The
 * road itself is at across 0 and 1.
 */
import { GridPoint, Rect, distance, facingAngle } from '../core/grid';
import type { Rng } from '../core/rng';
import { Building, Site, Terrain } from '../world/types';
import { BuildingRequest, doorstep, hasRoomFor, raiseBuilding } from './buildings';
import { IslandDraft, expandRect, forEachTile } from './draft';
import { Frame } from './frame';
import { parkVehicle } from './outdoorSpots';

/** Main Street runs from -MAIN_STREET_REACH to MAIN_STREET_REACH + 1 along. */
export const MAIN_STREET_REACH = 18;
/** How far cross streets reach to either side; always less than Main Street, which must stay the longest. */
export const CROSS_STREET_REACH = 14;
/** All streets are two tiles wide, at offsets 0 and 1, with a sidewalk at -1 and 2. */
const SIDEWALK_OFFSETS = [-1, 2] as const;
/** Where house fronts stand on either side of a street. */
const LEFT_FRONT = -2;
const RIGHT_FRONT = 3;

/** Fewest houses that still make a town; damp or broken ground may leave no room for all that were planned. */
export const FEWEST_VILLAGE_HOUSES = 8;
const MINIMUM_HOUSES = 9;
const MAXIMUM_HOUSES = 12;
const YARD_DEPTH = 4;
const YARD_CHANCE = 0.8;

const MAIN_STREET_LAMP_SPACING = 5;
const CROSS_STREET_LAMP_SPACING = 7;
const LIT_LAMP_CHANCE = 0.8;
const KERB_CAR_COUNT = 4;
/** Cars leave at least this much of the street empty between them, so traffic could weave past. */
const KERB_CAR_SPACING = 9;

/** Where cross streets meet Main Street; each town uses one of these plans. */
const CROSS_STREET_PLANS: readonly (readonly number[])[] = [[-13, 0, 12], [-12, 1, 13], [-9, 7], [-8, 8]];

/** Decisions about the town that later steps (roads, dressing) need again. */
export interface TownPlan {
  frame: Frame;
  crossStreets: readonly number[];
}

/** A fenced yard behind a house, with the tile left open as its gate. */
export interface Yard {
  outline: Rect;
  gate: GridPoint;
}

export interface TownLayout {
  yards: Yard[];
}

export function chooseTownPlan(frame: Frame, rng: Rng): TownPlan {
  return { frame, crossStreets: rng.pick(CROSS_STREET_PLANS) };
}

/** Paves the streets, then fills the frontage with buildings. */
export function layOutTown(draft: IslandDraft, site: Site, plan: TownPlan, rng: Rng): TownLayout {
  paveStreets(draft, plan);
  layOutGreen(draft, plan);
  const built = buildFrontage(draft, site, plan, rng);
  const yards = built.filter((building) => building.kind === 'house' && rng.chance(YARD_CHANCE))
    .map((building) => fenceYard(draft, building, rng))
    .filter((yard): yard is Yard => yard !== null);
  return { yards };
}

// ---------------------------------------------------------------------------
// Streets
// ---------------------------------------------------------------------------

function paveStreets(draft: IslandDraft, plan: TownPlan): void {
  const { frame, crossStreets } = plan;
  const mainStart = -MAIN_STREET_REACH;
  const mainEnd = MAIN_STREET_REACH + 1;
  const crossStart = -CROSS_STREET_REACH;
  const crossEnd = CROSS_STREET_REACH + 1;
  for (let along = mainStart; along <= mainEnd; along++) {
    for (const across of SIDEWALK_OFFSETS) pave(draft, frame.tile(along, across), Terrain.Pavement);
  }
  for (const crossing of crossStreets) {
    for (let across = crossStart; across <= crossEnd; across++) {
      for (const offset of SIDEWALK_OFFSETS) pave(draft, frame.tile(crossing + offset, across), Terrain.Pavement);
    }
  }
  // Roads go down last, so they run unbroken through every crossing.
  for (let along = mainStart; along <= mainEnd; along++) {
    for (const across of [0, 1]) pave(draft, frame.tile(along, across), Terrain.Road);
  }
  for (const crossing of crossStreets) {
    for (let across = crossStart; across <= crossEnd; across++) {
      for (const offset of [0, 1]) pave(draft, frame.tile(crossing + offset, across), Terrain.Road);
    }
  }
}

function pave(draft: IslandDraft, { x, y }: GridPoint, surface: Terrain): void {
  if (!draft.isLand(x, y) || draft.coastDistance[draft.index(x, y)]! < 2) return;
  draft.terrain[draft.index(x, y)] = surface;
  draft.unblock(x, y);
  draft.keepClear(x, y);
}

/** A patch of grass at the corner of Main Street and the middle crossing, with the town well. */
function layOutGreen(draft: IslandDraft, plan: TownPlan): void {
  const { frame, crossStreets } = plan;
  const crossing = crossStreets[Math.floor(crossStreets.length / 2)]!;
  const lot = frame.rect(crossing - 8, RIGHT_FRONT, 7, 6);
  draft.reserveRect(lot);
  const middle = frame.tile(crossing - 5, RIGHT_FRONT + 2);
  draft.addSolidProp('well', middle, false);
  const towardsStreet = facingAngle(frame.tile(0, 1), frame.tile(0, 0));
  for (const along of [crossing - 7, crossing - 3]) {
    draft.addSolidProp('bench', frame.tile(along, RIGHT_FRONT + 1), false, { rotation: towardsStreet, variant: 0 });
  }
  draft.addSolidProp('signpost', frame.tile(crossing - 2, RIGHT_FRONT), false, { rotation: towardsStreet, variant: 0 });
}

// ---------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------

/** One side of one street, along which fronts are lined up. */
interface Frontage {
  isMainStreet: boolean;
  /** Position of the cross street; unused for Main Street. */
  crossing: number;
  side: 'left' | 'right';
}

/** Fills Main Street from the green outwards with the shop, tavern and houses, then the cross streets. */
function buildFrontage(draft: IslandDraft, site: Site, plan: TownPlan, rng: Rng): Building[] {
  const houseCount = rng.int(MINIMUM_HOUSES, MAXIMUM_HOUSES);
  const newHouse = (): BuildingRequest => ({ kind: 'house', siteId: site.id, width: rng.int(5, 7), depth: rng.int(5, 6) });
  const waiting: BuildingRequest[] = [
    { kind: 'tavern', siteId: site.id, width: 7, depth: 6 },
    { kind: 'shop', siteId: site.id, width: 7, depth: 6 },
    ...Array.from({ length: houseCount }, newHouse),
  ];
  const sides = rng.shuffled(['left', 'right'] as const);
  const mainStreet = sides.map((side): Frontage => ({ isMainStreet: true, crossing: 0, side }));
  const crossStreets = plan.crossStreets.flatMap((crossing) =>
    rng.shuffled(['left', 'right'] as const).map((side): Frontage => ({ isMainStreet: false, crossing, side })));
  const built: Building[] = [];
  for (const frontage of [...mainStreet, ...rng.shuffled(crossStreets)]) {
    for (const position of frontagePositions(frontage)) {
      const request = waiting[0];
      if (!request) return built;
      const building = buildOnFrontage(draft, rng, plan.frame, frontage, position, request);
      if (!building) continue;
      built.push(building);
      waiting.shift();
    }
  }
  return built;
}

/** Positions to try along a frontage, from the middle outwards. */
function frontagePositions({ isMainStreet }: Frontage): number[] {
  const reach = isMainStreet ? MAIN_STREET_REACH : CROSS_STREET_REACH;
  const positions = Array.from({ length: reach * 2 + 1 }, (_, step) => step - reach);
  return positions.sort((a, b) => Math.abs(a) - Math.abs(b));
}

function buildOnFrontage(
  draft: IslandDraft, rng: Rng, frame: Frame, frontage: Frontage, position: number, request: BuildingRequest,
): Building | null {
  const { width, depth } = request;
  const isRight = frontage.side === 'right';
  const frontOffset = isRight ? RIGHT_FRONT : LEFT_FRONT - depth + 1;
  const footprint = frontage.isMainStreet
    ? frame.rect(position, frontOffset, width, depth)
    : frame.rect(frontage.crossing + frontOffset, position, depth, width);
  const reach = frontage.isMainStreet ? MAIN_STREET_REACH : CROSS_STREET_REACH;
  if (position + width - 1 > reach + 1 || !hasRoomFor(draft, footprint, 0)) return null;
  const towardsStreet = isRight ? -1 : 1;
  const facing = frontage.isMainStreet ? frame.direction(0, towardsStreet) : frame.direction(towardsStreet, 0);
  return raiseBuilding(draft, rng, request, footprint, facing);
}

/** Claims a strip behind a house for its yard, if nothing else is there. */
function fenceYard(draft: IslandDraft, house: Building, rng: Rng): Yard | null {
  const { footprint, doorFacing } = house;
  const outlines: Record<Building['doorFacing'], Rect> = {
    north: { x: footprint.x, y: footprint.y + footprint.h, w: footprint.w, h: YARD_DEPTH },
    south: { x: footprint.x, y: footprint.y - YARD_DEPTH, w: footprint.w, h: YARD_DEPTH },
    west: { x: footprint.x + footprint.w, y: footprint.y, w: YARD_DEPTH, h: footprint.h },
    east: { x: footprint.x - YARD_DEPTH, y: footprint.y, w: YARD_DEPTH, h: footprint.h },
  };
  const outline = outlines[doorFacing];
  let isFree = true;
  forEachTile(outline, (x, y) => {
    const isOwnMargin = draft.buildingAt[draft.index(x, y)] === -1 && isBeside(footprint, x, y);
    if (!draft.isUnclaimed(x, y) && !isOwnMargin) isFree = false;
  });
  if (!isFree) return null;
  draft.reserveRect(outline);
  // The gate is at one side, where the walk round the house comes in.
  const isDeepAlongY = doorFacing === 'north' || doorFacing === 'south';
  const usesFarSide = rng.chance(0.5);
  const gate = isDeepAlongY
    ? { x: usesFarSide ? outline.x + outline.w - 1 : outline.x, y: outline.y + 1 }
    : { x: outline.x + 1, y: usesFarSide ? outline.y + outline.h - 1 : outline.y };
  draft.keepClear(gate.x, gate.y);
  return { outline, gate };
}

function isBeside(footprint: Rect, x: number, y: number): boolean {
  const { x: left, y: top, w, h } = expandRect(footprint, 1);
  return x >= left && y >= top && x < left + w && y < top + h;
}

// ---------------------------------------------------------------------------
// Street furniture
// ---------------------------------------------------------------------------

/** Lamps, kerbside cars and signposts. Called once roads have joined the town. */
export function furnishStreets(draft: IslandDraft, plan: TownPlan, rng: Rng): void {
  lightMainStreet(draft, plan, rng);
  lightCrossStreets(draft, plan, rng);
  parkKerbCars(draft, plan, rng);
}

/** Lamps every few tiles on alternating sidewalks, shifting a little to keep doorways clear. */
function lightMainStreet(draft: IslandDraft, plan: TownPlan, rng: Rng): void {
  let side = 0;
  for (const crossing of plan.crossStreets) {
    // Two opposite corners of every junction.
    raiseSidewalkLamp(draft, plan.frame, [[crossing - 1, -1]], rng);
    raiseSidewalkLamp(draft, plan.frame, [[crossing + 2, 2]], rng);
  }
  for (let along = -MAIN_STREET_REACH; along <= MAIN_STREET_REACH + 1; along += MAIN_STREET_LAMP_SPACING) {
    const across = SIDEWALK_OFFSETS[side % 2]!;
    side++;
    raiseSidewalkLamp(draft, plan.frame, [0, 1, -1, 2, -2].map((shift) => [along + shift, across]), rng);
  }
}

function lightCrossStreets(draft: IslandDraft, plan: TownPlan, rng: Rng): void {
  for (const crossing of plan.crossStreets) {
    for (const direction of [-1, 1]) {
      for (let across = CROSS_STREET_LAMP_SPACING; across <= CROSS_STREET_REACH; across += CROSS_STREET_LAMP_SPACING) {
        const offset = SIDEWALK_OFFSETS[(across / CROSS_STREET_LAMP_SPACING + (direction > 0 ? 1 : 0)) % 2]!;
        raiseSidewalkLamp(draft, plan.frame, [0, 1, -1, 2].map((shift) => [crossing + offset, across * direction + shift]), rng);
      }
    }
  }
}

/** Raises one lamp on the first suitable of several sidewalk tiles, given in town coordinates. */
function raiseSidewalkLamp(draft: IslandDraft, frame: Frame, choices: readonly number[][], rng: Rng): void {
  const nearestAllowed = 3;
  for (const [along, across] of choices) {
    const tile = frame.tile(along!, across!);
    const isFree = draft.terrainAt(tile.x, tile.y) === Terrain.Pavement && draft.blocked[draft.index(tile.x, tile.y)] === 0;
    const isAtDoor = draft.buildings.some((building) => distance(doorstep(building), tile) < 1);
    const isCrowded = draft.props.some((prop) => prop.kind === 'lamppost'
      && distance({ x: Math.floor(prop.x), y: Math.floor(prop.y) }, tile) < nearestAllowed);
    if (!isFree || isAtDoor || isCrowded) continue;
    draft.addSolidProp('lamppost', tile, false, {
      rotation: rng.int(0, 3) * (Math.PI / 2), emitsLight: rng.chance(LIT_LAMP_CHANCE), variant: rng.int(0, 3),
    });
    return;
  }
}

/** Cars left at the kerb of Main Street. Each fills one lane; the other is always open beside it. */
function parkKerbCars(draft: IslandDraft, plan: TownPlan, rng: Rng): void {
  const carLength = 3;
  const clearOfCrossing = 3;
  const starts = Array.from({ length: MAIN_STREET_REACH * 2 - carLength }, (_, step) => step - MAIN_STREET_REACH + 1);
  const parked: number[] = [];
  for (const start of rng.shuffled(starts)) {
    if (parked.length >= KERB_CAR_COUNT) return;
    const end = start + carLength;
    const isNearCrossing = plan.crossStreets.some((crossing) =>
      end >= crossing - clearOfCrossing && start <= crossing + 1 + clearOfCrossing);
    // The middle of town stays open: it is where the town's own marker stands.
    const isOnTownCentre = start <= 0 && end >= 0;
    if (isNearCrossing || isOnTownCentre || parked.some((other) => Math.abs(other - start) < KERB_CAR_SPACING)) continue;
    const lane = rng.int(0, 1);
    // Cars point the way their side of the street would have driven.
    const steps = Array.from({ length: carLength + 1 }, (_, step) => (lane === 0 ? start + step : end - step));
    parkVehicle(draft, rng, steps.map((along) => plan.frame.tile(along, lane)), 'wrecked_car');
    parked.push(start);
  }
}

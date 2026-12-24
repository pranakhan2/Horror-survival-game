/**
 * Lays out each site's bones before any road is routed: cleared ground, streets,
 * buildings, build plots, fields, and the large fixed objects a place is known for.
 * Smaller objects follow in dressing.ts, once the roads are in.
 */
import { DIRECTION_VECTORS, Direction, GridPoint, Rect, distance, facingAngle, rectContains } from '../core/grid';
import type { Rng } from '../core/rng';
import { Building, MAP_SIZE, Site, Terrain } from '../world/types';
import {
  BuildingRequest, buildNear, directionTowards, doorstep, footprintAround, hasRoomFor, raiseBuilding, stepFrom,
} from './buildings';
import {
  DockPlan, IslandDraft, expandRect, forEachTile, forEachTileInCircle, rectAround, ringOfTiles,
} from './draft';
import { smoothstep } from './noise';
import { PIER_FIRST_COLUMN, PIER_LAST_COLUMN, PIER_LENGTH, dockTile } from './sites';

/** Height of the pier deck above the water. */
export const PIER_ELEVATION = 0.5;
/** Row of the pier (steps out from shore) where the player starts. */
const PLAYER_START_ROW = 8;
const FERRY_RAMP_ROW = 5;
/** Middle of the moored ferry: steps out from shore, and sideways from the pier's centre line. */
const FERRY_ROW = 10;
const FERRY_COLUMN = 5.4;

const STREET_HALF_LENGTH = 17;
const STREET_WIDTH = 2;
/** Gap between the street edge and the house fronts. */
const HOUSE_SETBACK = 2;
const MINIMUM_HOUSES = 6;
const MAXIMUM_HOUSES = 9;
const VILLAGE_SEARCH_RADIUS = 18;

export const BUILD_PLOT_COUNT = 8;
const BUILD_PLOT_SIZE = 2;
/** Plots stay at least this many tiles apart so the yard remains walkable when fully built. */
const BUILD_PLOT_GAP = 1;
/** Half the side of the family home's square yard, fence included. */
const HOME_YARD_REACH = 12;

const CEMETERY_WIDTH = 15;
const CEMETERY_HEIGHT = 13;

export const RUNE_STONE_COUNT = 5;
const RUNE_RING_RADIUS = 5;
const RITUAL_RING_RADIUS = 6;
const RITUAL_PILLAR_COUNT = 9;

/** Fixed places decided during layout that the finished island must report. */
export interface LayoutResult {
  playerStart: GridPoint;
  ferryBerth: { x: number; y: number; rotation: number };
  familyHomeBuildingId: number;
  /** Fenced or walled outlines to be drawn once roads exist, so that roads become gates. */
  enclosures: Enclosure[];
}

export interface Enclosure {
  siteId: number;
  outline: Rect;
  barrier: 'fence' | 'stone_wall';
}

/** Everything the layout of one site needs. */
interface LayoutContext {
  draft: IslandDraft;
  site: Site;
  rng: Rng;
  enclosures: Enclosure[];
}

/** Lays out every site, or returns null when a building the story needs would not fit. */
export function layOutSites(draft: IslandDraft, dock: DockPlan, rng: Rng): LayoutResult | null {
  const enclosures: Enclosure[] = [];
  let familyHome: Building | null = null;
  for (const site of draft.sites) {
    const context: LayoutContext = { draft, site, rng: rng.fork(`layout ${site.id}`), enclosures };
    levelGround(draft, site);
    switch (site.kind) {
      case 'ferry_dock': layOutDock(context, dock); break;
      case 'village': layOutVillage(context); break;
      case 'family_home': familyHome = layOutFamilyHome(context); break;
      case 'church': layOutChurch(context); break;
      case 'cemetery': layOutCemetery(context); break;
      case 'lighthouse': layOutLighthouse(context); break;
      case 'ritual_site': layOutRitualSite(context); break;
      case 'standing_stones': layOutStandingStones(context); break;
      case 'radio_tower': layOutRadioTower(context); break;
      case 'farm': layOutFarm(context); break;
      case 'cabin': layOutCabin(context); break;
      case 'quarry': layOutQuarry(context); break;
      case 'fishing_camp': layOutFishingCamp(context); break;
      case 'shipwreck': layOutShipwreck(context, dock); break;
      case 'campsite': layOutCampsite(context); break;
      case 'marsh_shrine': layOutMarshShrine(context); break;
    }
  }
  if (!familyHome) return null;
  return {
    playerStart: dockTile(dock, PLAYER_START_ROW, 0),
    ferryBerth: planFerryBerth(dock),
    familyHomeBuildingId: familyHome.id,
    enclosures,
  };
}

// ---------------------------------------------------------------------------
// Ground preparation
// ---------------------------------------------------------------------------

/** Eases a site's ground towards one height so buildings and paths sit well. */
function levelGround(draft: IslandDraft, site: Site): void {
  const fullStrength = 0.85;
  const isShoreProof = (tile: number): boolean => draft.coastDistance[tile]! >= 3;
  let heightSum = 0;
  let tileCount = 0;
  forEachTileInCircle(site.centre, site.radius, (x, y) => {
    if (!draft.isLand(x, y) || !isShoreProof(draft.index(x, y))) return;
    heightSum += draft.elevation[draft.index(x, y)]!;
    tileCount++;
  });
  if (tileCount === 0) return;
  const target = Math.max(0.35, heightSum / tileCount);
  forEachTileInCircle(site.centre, site.radius * 1.5, (x, y) => {
    if (!draft.isLand(x, y)) return;
    const tile = draft.index(x, y);
    if (!isShoreProof(tile)) return;
    const nearness = 1 - smoothstep(site.radius * 0.65, site.radius * 1.5, distance(site.centre, { x, y }));
    const awayFromSea = smoothstep(2, 6, draft.coastDistance[tile]!);
    draft.elevation[tile]! += (target - draft.elevation[tile]!) * nearness * awayFromSea * fullStrength;
  });
}

/** Turns wild terrain within a ragged circle into buildable meadow (or another ground type). */
function clearGround(
  draft: IslandDraft, rng: Rng, centre: GridPoint, radius: number,
  ground: Terrain = Terrain.Grass, keep: readonly Terrain[] = [Terrain.Beach],
): void {
  const raggedness = 1.5;
  forEachTileInCircle(centre, radius + raggedness, (x, y) => {
    if (!draft.isLand(x, y)) return;
    const isRaggedEdge = distance(centre, { x, y }) > radius - raggedness;
    if (isRaggedEdge && rng.chance(0.5)) return;
    const tile = draft.index(x, y);
    const terrain: Terrain = draft.terrain[tile]!;
    if (keep.includes(terrain) || terrain === Terrain.Road || terrain === Terrain.Path || terrain === Terrain.Planks) return;
    if (draft.buildingAt[tile] !== -1) return;
    draft.terrain[tile] = ground;
    const isBareCliffOrPool = terrain === Terrain.Cliff || terrain === Terrain.ShallowWater;
    if (isBareCliffOrPool) draft.unblock(x, y);
  });
}

/** Raises a low, broad rise under a site that ought to stand on high ground. */
function raiseKnoll(draft: IslandDraft, centre: GridPoint, flatRadius: number): void {
  const knollHeight = 3;
  const slope = 0.3;
  const reach = flatRadius + knollHeight / slope;
  forEachTileInCircle(centre, reach, (x, y) => {
    if (!draft.isLand(x, y)) return;
    const tile = draft.index(x, y);
    const downhill = Math.max(0, distance(centre, { x, y }) - flatRadius) * slope;
    const height = Math.min(knollHeight - downhill, draft.coastDistance[tile]! * slope);
    if (height <= draft.elevation[tile]! || draft.heightLocked[tile] === 1) return;
    draft.elevation[tile] = height;
    const wasWet = draft.terrain[tile] === Terrain.Marsh || draft.terrain[tile] === Terrain.ShallowWater;
    if (!wasWet || height < 0.6) return;
    draft.terrain[tile] = Terrain.Grass;
    draft.unblock(x, y);
  });
}

function setAnchor(draft: IslandDraft, site: Site, tile: GridPoint): void {
  draft.siteAnchors[site.id] = tile;
  draft.keepClear(tile.x, tile.y);
}

/** Paves one tile of street during layout. Returns false where the ground cannot take it. */
function paveStreetTile(draft: IslandDraft, x: number, y: number): boolean {
  if (!draft.isUnclaimed(x, y) && draft.terrainAt(x, y) !== Terrain.Road) return false;
  const tile = draft.index(x, y);
  if (draft.coastDistance[tile]! < 3) return false;
  draft.terrain[tile] = Terrain.Road;
  draft.unblock(x, y);
  draft.keepClear(x, y);
  return true;
}

/** Builds with a fallback to a smaller size, so essential buildings nearly always fit. */
function buildEssential(
  context: LayoutContext, request: BuildingRequest, faceTowards: GridPoint, preferredDistance: number,
): Building | null {
  const { draft, site, rng } = context;
  const search = { centre: site.centre, searchRadius: site.radius, faceTowards, preferredDistance };
  return buildNear(draft, rng, request, search)
    ?? buildNear(draft, rng, { ...request, width: 5, depth: 5 }, { ...search, searchRadius: site.radius + 4 });
}

// ---------------------------------------------------------------------------
// Landmarks
// ---------------------------------------------------------------------------

function planFerryBerth(dock: DockPlan): { x: number; y: number; rotation: number } {
  return {
    x: dock.shore.x + 0.5 + dock.outward.x * FERRY_ROW + dock.berthward.x * FERRY_COLUMN,
    y: dock.shore.y + 0.5 + dock.outward.y * FERRY_ROW + dock.berthward.y * FERRY_COLUMN,
    // Bow towards the shore, as it arrived.
    rotation: facingAngle(dock.outward, { x: 0, y: 0 }),
  };
}

function layOutDock(context: LayoutContext, dock: DockPlan): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, dockTile(dock, -6, 0), 8);
  for (let row = -1; row <= PIER_LENGTH; row++) {
    for (let column = PIER_FIRST_COLUMN; column <= PIER_LAST_COLUMN; column++) {
      const { x, y } = dockTile(dock, row, column);
      const tile = draft.index(x, y);
      draft.terrain[tile] = Terrain.Planks;
      draft.elevation[tile] = PIER_ELEVATION;
      draft.heightLocked[tile] = 1;
      draft.reserved[tile] = 1;
      draft.unblock(x, y);
      draft.keepClear(x, y);
    }
  }
  for (let row = -4; row <= -2; row++) {
    for (const column of [0, 1]) {
      const { x, y } = dockTile(dock, row, column);
      if (!draft.isLand(x, y)) continue;
      // Unlike a village street, the landing runs right down to the waterline.
      draft.terrain[draft.index(x, y)] = Terrain.Road;
      draft.unblock(x, y);
      draft.keepClear(x, y);
    }
  }
  setAnchor(draft, site, dockTile(dock, -4, 0));

  const rampTile = dockTile(dock, FERRY_RAMP_ROW, PIER_LAST_COLUMN);
  draft.addDevice({
    kind: 'ferry_ramp', tile: rampTile, siteId: site.id, buildingId: null,
    rotation: facingAngle({ x: 0, y: 0 }, dock.berthward),
  });
  dressPier(draft, dock);

  const office: BuildingRequest = { kind: 'ferry_office', siteId: site.id, width: 6, depth: 5 };
  buildEssential(context, office, dockTile(dock, -4, 0), 5);
}

/** Posts along both sides of the pier, standing in the water, and lamps near its ends. */
function dressPier(draft: IslandDraft, dock: DockPlan): void {
  for (let row = 1; row <= PIER_LENGTH; row += 3) {
    for (const column of [PIER_FIRST_COLUMN - 1, PIER_LAST_COLUMN + 1]) {
      draft.addPropOnTile('dock_post', dockTile(dock, row, column));
    }
  }
  const lampRotation = facingAngle({ x: 0, y: 0 }, dock.berthward);
  for (const row of [1, PIER_LENGTH]) {
    draft.addSolidProp('lamppost', dockTile(dock, row, PIER_FIRST_COLUMN), false, { emitsLight: true, rotation: lampRotation });
  }
}

/** Two crossing streets with house fronts along them, a green with a well, and overflow houses behind. */
function layOutVillage(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius);
  const neighbour = draft.landmark('ferry_dock').centre;
  const mainAxisIsHorizontal = Math.abs(neighbour.x - site.centre.x) > Math.abs(neighbour.y - site.centre.y);
  const mainStreet: Street = { centre: site.centre, isHorizontal: mainAxisIsHorizontal };
  const sideStreet: Street = { centre: site.centre, isHorizontal: !mainAxisIsHorizontal };
  paveStreet(draft, mainStreet);
  paveStreet(draft, sideStreet);
  setAnchor(draft, site, site.centre);
  const green: Rect = { x: site.centre.x + STREET_WIDTH, y: site.centre.y + STREET_WIDTH, w: 5, h: 5 };
  draft.reserveRect(green);
  draft.addSolidProp('well', { x: green.x + 2, y: green.y + 2 }, false);
  draft.addSolidProp('bench', { x: green.x + 2, y: green.y + 4 }, false);

  const houseCount = rng.int(MINIMUM_HOUSES, MAXIMUM_HOUSES);
  const waitingList: BuildingRequest[] = [
    { kind: 'shop', siteId: site.id, width: 7, depth: 6 },
    { kind: 'tavern', siteId: site.id, width: 8, depth: 6 },
    ...Array.from({ length: houseCount }, (): BuildingRequest => ({
      kind: 'house', siteId: site.id, width: rng.int(5, 7), depth: rng.int(5, 6),
    })),
  ];
  lineStreetWithBuildings(context, mainStreet, waitingList);
  lineStreetWithBuildings(context, sideStreet, waitingList);
  while (waitingList.length > 0) {
    const request = waitingList.shift()!;
    const search = {
      centre: site.centre, searchRadius: VILLAGE_SEARCH_RADIUS, faceTowards: site.centre, preferredDistance: 11,
    };
    if (!buildNear(draft, rng, request, search)) buildNear(draft, rng, { ...request, width: 5, depth: 5 }, search);
  }
}

interface Street {
  centre: GridPoint;
  isHorizontal: boolean;
}

/** Converts street coordinates (along the street, across it) into a map tile. */
function streetTile(street: Street, along: number, across: number): GridPoint {
  const { centre, isHorizontal } = street;
  return isHorizontal
    ? { x: centre.x + along, y: centre.y + across }
    : { x: centre.x + across, y: centre.y + along };
}

function paveStreet(draft: IslandDraft, street: Street): void {
  for (const direction of [1, -1]) {
    for (let along = 0; along <= STREET_HALF_LENGTH; along++) {
      let isPaved = true;
      for (let across = 0; across < STREET_WIDTH; across++) {
        const { x, y } = streetTile(street, along * direction, across);
        isPaved = paveStreetTile(draft, x, y) && isPaved;
      }
      if (!isPaved) break;
    }
  }
}

/** Fills both sides of a street from the centre outwards, taking requests off the front of the list. */
function lineStreetWithBuildings(context: LayoutContext, street: Street, waitingList: BuildingRequest[]): void {
  const { draft, rng } = context;
  for (let along = 3; along <= STREET_HALF_LENGTH - 3; along++) {
    for (const direction of rng.shuffled([1, -1])) {
      for (const side of rng.shuffled([1, -1])) {
        const request = waitingList[0];
        if (!request) return;
        const depthCentre = HOUSE_SETBACK + Math.floor(request.depth / 2);
        const across = side > 0 ? STREET_WIDTH - 1 + depthCentre : -depthCentre;
        const alongCentre = (along + Math.floor(request.width / 2)) * direction;
        const facing = houseFacing(street, side);
        const middle = streetTile(street, alongCentre, across);
        const footprint = footprintAround(request, facing, middle);
        if (alongCentre > STREET_HALF_LENGTH || !hasRoomFor(draft, footprint)) continue;
        raiseBuilding(draft, rng, request, footprint, facing);
        waitingList.shift();
      }
    }
  }
}

/** Houses look back at their street. */
function houseFacing(street: Street, side: number): Direction {
  if (street.isHorizontal) return side > 0 ? 'north' : 'south';
  return side > 0 ? 'west' : 'east';
}

/** The uncle's house in the middle of a square yard, ringed by build plots. */
function layOutFamilyHome(context: LayoutContext): Building | null {
  const { draft, site, rng, enclosures } = context;
  clearGround(draft, rng, site.centre, site.radius);
  const facing = directionTowards(site.centre, draft.landmark('village').centre);
  const request: BuildingRequest = {
    kind: 'family_home', siteId: site.id, width: 11, depth: 9, keyItem: 'family_home_key',
  };
  const footprint = footprintAround(request, facing, site.centre);
  if (!hasRoomFor(draft, footprint)) return null;
  const home = raiseBuilding(draft, rng, request, footprint, facing);
  setAnchor(draft, site, stepFrom(home.door, facing, 3));

  const yard = rectAround(site.centre, HOME_YARD_REACH * 2 + 1, HOME_YARD_REACH * 2 + 1);
  chooseBuildPlots(draft, rng, home, yard);
  const shed: BuildingRequest = { kind: 'shed', siteId: site.id, width: 5, depth: 5 };
  buildNear(draft, rng, shed, { centre: site.centre, searchRadius: HOME_YARD_REACH, faceTowards: site.centre, preferredDistance: 9 });
  draft.reserveRect(yard);
  enclosures.push({ siteId: site.id, outline: yard, barrier: 'fence' });
  return home;
}

function chooseBuildPlots(draft: IslandDraft, rng: Rng, home: Building, yard: Rect): void {
  const spacing = BUILD_PLOT_SIZE + BUILD_PLOT_GAP;
  const candidates: GridPoint[] = [];
  // Keep a one-tile walk just inside the fence.
  for (let y = yard.y + 2; y + BUILD_PLOT_SIZE < yard.y + yard.h - 1; y += spacing) {
    for (let x = yard.x + 2; x + BUILD_PLOT_SIZE < yard.x + yard.w - 1; x += spacing) candidates.push({ x, y });
  }
  const gateLane = laneFromDoor(home, HOME_YARD_REACH);
  const usable = candidates.filter((tile) => {
    const plot: Rect = { ...tile, w: BUILD_PLOT_SIZE, h: BUILD_PLOT_SIZE };
    let isUsable = true;
    forEachTile(plot, (x, y) => {
      const isDry = draft.isUnclaimed(x, y) && draft.blocked[draft.index(x, y)] === 0;
      if (!isDry || rectContains(gateLane, x, y) || draft.coastDistance[draft.index(x, y)]! < 3) isUsable = false;
    });
    return isUsable;
  });
  const front = doorstep(home);
  const nearestFirst = rng.shuffled(usable).sort((a, b) => distance(a, front) - distance(b, front));
  for (const tile of nearestFirst.slice(0, BUILD_PLOT_COUNT)) {
    draft.buildPlots.push({ id: draft.buildPlots.length, tile });
    const plot: Rect = { ...tile, w: BUILD_PLOT_SIZE, h: BUILD_PLOT_SIZE };
    forEachTile(plot, (x, y) => draft.keepClear(x, y));
    draft.reserveRect(expandRect(plot, BUILD_PLOT_GAP));
  }
}

/** A three-wide strip from a door outwards, kept free as the way in. */
function laneFromDoor(building: Building, length: number): Rect {
  const vector = DIRECTION_VECTORS[building.doorFacing];
  const end = stepFrom(building.door, building.doorFacing, length);
  const left = Math.min(building.door.x, end.x) - Math.abs(vector.y);
  const top = Math.min(building.door.y, end.y) - Math.abs(vector.x);
  return {
    x: left, y: top,
    w: Math.abs(end.x - building.door.x) + 1 + Math.abs(vector.y) * 2,
    h: Math.abs(end.y - building.door.y) + 1 + Math.abs(vector.x) * 2,
  };
}

function layOutChurch(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius);
  const towardsGraves = directionTowards(site.centre, draft.landmark('cemetery').centre);
  const towardsVillage = directionTowards(site.centre, draft.landmark('village').centre);
  const facing = towardsVillage === towardsGraves ? quarterTurn(towardsVillage) : towardsVillage;
  const request: BuildingRequest = { kind: 'church', siteId: site.id, width: 9, depth: 13, keyItem: 'church_key' };
  const church = raiseBuilding(draft, rng, request, footprintAround(request, facing, site.centre), facing);
  setAnchor(draft, site, stepFrom(church.door, facing, 3));
}

function quarterTurn(direction: Direction): Direction {
  const next: Record<Direction, Direction> = { north: 'east', east: 'south', south: 'west', west: 'north' };
  return next[direction];
}

function layOutCemetery(context: LayoutContext): void {
  const { draft, site, rng, enclosures } = context;
  clearGround(draft, rng, site.centre, site.radius + 1);
  const outline = rectAround(site.centre, CEMETERY_WIDTH, CEMETERY_HEIGHT);
  enclosures.push({ siteId: site.id, outline, barrier: 'stone_wall' });

  // The crypt stands in one corner, just inside the wall.
  const cryptSize = 5;
  const isWest = rng.chance(0.5);
  const isNorth = rng.chance(0.5);
  const footprint: Rect = {
    x: isWest ? outline.x + 1 : outline.x + outline.w - 1 - cryptSize,
    y: isNorth ? outline.y + 1 : outline.y + outline.h - 1 - cryptSize,
    w: cryptSize, h: cryptSize,
  };
  const crypt: BuildingRequest = { kind: 'crypt', siteId: site.id, width: cryptSize, depth: cryptSize, keyItem: 'cellar_key' };
  if (hasRoomFor(draft, footprint)) raiseBuilding(draft, rng, crypt, footprint, isWest ? 'east' : 'west');
  setAnchor(draft, site, site.centre);

  // The uncle's plot is dug opposite the crypt, near the middle.
  const graveTile = { x: site.centre.x + (isWest ? 3 : -3), y: site.centre.y + (isNorth ? 2 : -2) };
  draft.addDevice({ kind: 'grave', tile: graveTile, siteId: site.id, buildingId: null, rotation: 0 });
  draft.keepClear(graveTile.x, graveTile.y + 1);
  draft.reserveRect(outline);
}

function layOutLighthouse(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius);
  const inland = draft.landmark('village').centre;
  const tower: BuildingRequest = { kind: 'lighthouse', siteId: site.id, width: 5, depth: 5, keyItem: 'lighthouse_key' };
  const lighthouse = buildEssential(context, tower, inland, 0);
  const cottage: BuildingRequest = { kind: 'shed', siteId: site.id, width: 5, depth: 5 };
  buildEssential(context, cottage, lighthouse ? doorstep(lighthouse) : inland, 6);
  if (lighthouse) setAnchor(draft, site, stepFrom(lighthouse.door, lighthouse.doorFacing, 2));
}

/** The Order's gate circle: an altar ringed by pillars on bare stone. */
function layOutRitualSite(context: LayoutContext): void {
  const { draft, site, rng } = context;
  raiseKnoll(draft, site.centre, site.radius);
  clearGround(draft, rng, site.centre, site.radius - 1, Terrain.Rock, []);
  draft.addDevice({ kind: 'ritual_altar', tile: site.centre, siteId: site.id, buildingId: null, rotation: rng.range(0, Math.PI * 2) });
  for (const tile of ringOfTiles(site.centre, RITUAL_RING_RADIUS, RITUAL_PILLAR_COUNT, rng.range(0, 1))) {
    draft.addSolidProp('ritual_pillar', tile, true, {
      rotation: facingAngle(tile, site.centre), variant: rng.int(0, 3), scale: rng.range(0.9, 1.15),
    });
  }
  forEachTileInCircle(site.centre, RITUAL_RING_RADIUS - 2, (x, y) => draft.keepClear(x, y));
  draft.reserveRect(rectAround(site.centre, RITUAL_RING_RADIUS * 2 + 3, RITUAL_RING_RADIUS * 2 + 3));
  setAnchor(draft, site, { x: site.centre.x, y: site.centre.y + 2 });
}

/** The ring the settlers never touched: five carved stones among plain ones. */
function layOutStandingStones(context: LayoutContext): void {
  const { draft, site, rng } = context;
  raiseKnoll(draft, site.centre, site.radius);
  clearGround(draft, rng, site.centre, site.radius, Terrain.Grass, [Terrain.Rock]);
  const ring = ringOfTiles(site.centre, RUNE_RING_RADIUS, RUNE_STONE_COUNT * 2, rng.range(0, 1));
  const glyphs = rng.shuffled(Array.from({ length: RUNE_STONE_COUNT }, (_, glyph) => glyph));
  ring.forEach((tile, position) => {
    const rotation = facingAngle(tile, site.centre);
    if (position % 2 === 0) {
      const glyph = glyphs[position / 2]!;
      draft.addDevice({ kind: 'rune_stone', tile, siteId: site.id, buildingId: null, rotation, glyph });
      draft.opaque[draft.index(tile.x, tile.y)] = 1;
    } else {
      draft.addSolidProp('standing_stone', tile, true, { rotation, variant: rng.int(0, 3), scale: rng.range(0.85, 1.2) });
    }
  });
  forEachTileInCircle(site.centre, RUNE_RING_RADIUS - 1, (x, y) => draft.keepClear(x, y));
  draft.reserveRect(rectAround(site.centre, RUNE_RING_RADIUS * 2 + 3, RUNE_RING_RADIUS * 2 + 3));
  setAnchor(draft, site, site.centre);
}

function layOutRadioTower(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius);
  const mastTile = { x: site.centre.x, y: site.centre.y };
  draft.addSolidProp('antenna_mast', mastTile, false);
  draft.reserveRect(rectAround(mastTile, 3, 3));
  const station: BuildingRequest = { kind: 'radio_station', siteId: site.id, width: 7, depth: 5 };
  const built = buildEssential(context, station, draft.landmark('village').centre, 5);
  if (built) setAnchor(draft, site, stepFrom(built.door, built.doorFacing, 2));
}

// ---------------------------------------------------------------------------
// Optional sites
// ---------------------------------------------------------------------------

function layOutFarm(context: LayoutContext): void {
  const { draft, site, rng, enclosures } = context;
  clearGround(draft, rng, site.centre, site.radius);
  const farmyard = site.centre;
  setAnchor(draft, site, farmyard);
  const yardSize = 5;
  draft.reserveRect(rectAround(farmyard, yardSize, yardSize));
  const field = ploughField(context, farmyard);
  if (field) enclosures.push({ siteId: site.id, outline: expandRect(field, 1), barrier: 'stone_wall' });
  const requests: BuildingRequest[] = [
    { kind: 'house', siteId: site.id, width: 7, depth: 6 },
    { kind: 'barn', siteId: site.id, width: 7, depth: 9 },
    { kind: 'shed', siteId: site.id, width: 5, depth: 5 },
  ];
  for (const request of requests) buildEssential(context, request, farmyard, 7);
}

/** Ploughs the largest field that fits on one side of the farmyard. */
function ploughField(context: LayoutContext, farmyard: GridPoint): Rect | null {
  const { draft, rng } = context;
  const sizes: [width: number, height: number][] = [[13, 9], [9, 13], [9, 7], [7, 9]];
  for (const [width, height] of sizes) {
    for (const direction of rng.shuffled<Direction>(['north', 'east', 'south', 'west'])) {
      const reach = (direction === 'north' || direction === 'south' ? height : width) / 2 + 4;
      const field = rectAround(stepFrom(farmyard, direction, Math.ceil(reach)), width, height);
      if (!hasRoomFor(draft, expandRect(field, 1))) continue;
      forEachTile(field, (x, y) => {
        draft.terrain[draft.index(x, y)] = Terrain.Farmland;
        draft.unblock(x, y);
      });
      draft.reserveRect(expandRect(field, 1));
      return field;
    }
  }
  return null;
}

function layOutCabin(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius - 2);
  const request: BuildingRequest = { kind: 'cabin', siteId: site.id, width: rng.int(5, 6), depth: 5 };
  const cabin = buildEssential(context, request, draft.landmark('village').centre, 0);
  if (cabin) setAnchor(draft, site, stepFrom(cabin.door, cabin.doorFacing, 2));
}

function layOutQuarry(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius - 1, Terrain.Rock);
  setAnchor(draft, site, site.centre);
  draft.reserveRect(rectAround(site.centre, 5, 5));
  buildEssential(context, { kind: 'shed', siteId: site.id, width: 6, depth: 5 }, site.centre, 6);
  buildEssential(context, { kind: 'ruin', siteId: site.id, width: 6, depth: 5, ruined: true }, site.centre, 7);
}

function layOutFishingCamp(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius - 1);
  setAnchor(draft, site, site.centre);
  draft.reserveRect(rectAround(site.centre, 3, 3));
  buildEssential(context, { kind: 'boathouse', siteId: site.id, width: 6, depth: 7 }, site.centre, 5);
  buildEssential(context, { kind: 'cabin', siteId: site.id, width: 5, depth: 5 }, site.centre, 6);
}

function layOutShipwreck(context: LayoutContext, dock: DockPlan): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius - 1, Terrain.Beach);
  const hullIsVertical = rng.chance(0.5);
  const hull = rectAround(site.centre, hullIsVertical ? 4 : 10, hullIsVertical ? 10 : 4);
  const isOnPier = distance(site.centre, dock.shore) < site.radius * 2;
  if (!isOnPier) {
    draft.addProp('ship_hull', hull.x + hull.w / 2, hull.y + hull.h / 2, {
      rotation: (hullIsVertical ? 0 : Math.PI / 2) + rng.range(-0.08, 0.08), variant: rng.int(0, 3),
    });
    forEachTile(hull, (x, y) => {
      if (draft.contains(x, y)) draft.block(x, y, true);
    });
    draft.reserveRect(expandRect(hull, 1));
  }
  setAnchor(draft, site, nearestOpenTile(draft, site.centre));
}

/** Closest walkable, unblocked land tile to a point. */
function nearestOpenTile(draft: IslandDraft, centre: GridPoint): GridPoint {
  for (let reach = 0; reach < MAP_SIZE; reach++) {
    let found: GridPoint | null = null;
    let foundInland = -1;
    forEachTile(rectAround(centre, reach * 2 + 1, reach * 2 + 1), (x, y) => {
      if (!draft.isOpenGround(x, y)) return;
      const inland = draft.coastDistance[draft.index(x, y)]!;
      if (inland > foundInland) {
        found = { x, y };
        foundInland = inland;
      }
    });
    if (found) return found;
  }
  return centre;
}

function layOutCampsite(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius - 2);
  setAnchor(draft, site, { x: site.centre.x, y: site.centre.y + 1 });
  draft.addPropOnTile('dead_campfire', site.centre);
  draft.reserveRect(rectAround(site.centre, 3, 3));
  for (const tile of ringOfTiles(site.centre, 4, rng.int(3, 4), rng.range(0, Math.PI * 2))) {
    // Tents fill a 2x2 patch.
    const patch: Rect = { ...tile, w: 2, h: 2 };
    let isFree = true;
    forEachTile(patch, (x, y) => { if (!draft.isUnclaimed(x, y)) isFree = false; });
    if (!isFree) continue;
    draft.addProp('tent', tile.x + 1, tile.y + 1, { rotation: facingAngle(tile, site.centre), variant: rng.int(0, 3) });
    forEachTile(patch, (x, y) => draft.block(x, y));
    draft.reserveRect(patch);
  }
}

function layOutMarshShrine(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, 3, Terrain.Marsh);
  draft.addDevice({ kind: 'shrine', tile: site.centre, siteId: site.id, buildingId: null, rotation: rng.range(0, Math.PI * 2) });
  setAnchor(draft, site, { x: site.centre.x, y: site.centre.y + 1 });
  draft.reserveRect(rectAround(site.centre, 3, 3));
}

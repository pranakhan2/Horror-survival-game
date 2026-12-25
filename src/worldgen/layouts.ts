/**
 * Lays out each site's bones before any road is routed: cleared ground, streets,
 * buildings, build plots, fields, and the large fixed objects a place is known for.
 * Smaller objects follow in dressing.ts, once the roads are in.
 */
import { DIRECTION_VECTORS, Direction, GridPoint, Rect, distance, facingAngle, rectContains } from '../core/grid';
import type { Rng } from '../core/rng';
import { Building, Site, Terrain } from '../world/types';
import {
  BuildingRequest, buildNear, directionTowards, doorstep, footprintAround, hasRoomFor, plannedRequest, raiseBuilding, stepFrom,
} from './buildings';
import { layOutCemetery, layOutChurch, layOutLighthouse, layOutMarshShrine, layOutShipwreck } from './chapterSites';
import { DockPlan, IslandDraft, expandRect, forEachTile, forEachTileInCircle, rectAround, ringOfTiles } from './draft';
import {
  BATTERIES, CANNERIES, FAMILY_HOMES, ICE_HOUSES, RADIO_STATIONS, RADIO_STORES, ROBING_HOUSES, SCHOOLHOUSES,
} from './floorPlans';
import { VEHICLE_FOOTPRINT, footprintTiles } from './footprints';
import {
  Enclosure, LayoutContext, buildEssential, buildOnSite, clearGround, levelGround, raiseKnoll, setAnchor,
} from './groundwork';
import { blockCorner } from './roads';
import { PIER_FIRST_COLUMN, PIER_LAST_COLUMN, PIER_LENGTH, dockTile } from './sites';
import { FEWEST_VILLAGE_HOUSES, layOutTown } from './town';

/** Height of the pier deck above the water. */
export const PIER_ELEVATION = 0.5;
/** Row of the pier (steps out from shore) where the player starts. */
const PLAYER_START_ROW = 8;
const FERRY_RAMP_ROW = 5;
/** Middle of the moored ferry: steps out from shore, and sideways from the pier's centre line. */
const FERRY_ROW = 10;
const FERRY_COLUMN = 5.7;
/** The player's car stands beside the start, one column away from the ferry. */
const PLAYER_CAR_COLUMN = -1;
/** Road surface at the landing, in steps from the shore. */
const LANDING_FIRST_ROW = -5;
const LANDING_LAST_ROW = -2;

export const BUILD_PLOT_COUNT = 8;
const BUILD_PLOT_SIZE = 2;
/** Plots stay at least this many tiles apart so the yard remains walkable when fully built. */
const BUILD_PLOT_GAP = 1;
/** Half the side of the family home's square yard, fence included. */
const HOME_YARD_REACH = 12;

export const RUNE_STONE_COUNT = 5;
const RUNE_RING_RADIUS = 5;
const RITUAL_RING_RADIUS = 6;
const RITUAL_PILLAR_COUNT = 9;

/** Fixed places decided during layout that the finished island must report. */
export interface LayoutResult {
  playerCar: { x: number; y: number; rotation: number };
  playerStart: GridPoint;
  ferryBerth: { x: number; y: number; rotation: number };
  familyHomeBuildingId: number;
  /** Fenced or walled outlines to be drawn once roads exist, so that roads become gates. */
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
      case 'village':
        layOutVillage(context);
        if (countHouses(draft, site) < FEWEST_VILLAGE_HOUSES) return null;
        break;
      case 'family_home': familyHome = layOutFamilyHome(context); break;
      case 'church': if (!layOutChurch(context)) return null; break;
      case 'cemetery': if (!layOutCemetery(context)) return null; break;
      case 'lighthouse': if (!layOutLighthouse(context)) return null; break;
      case 'ritual_site': layOutRitualSite(context); break;
      case 'standing_stones': layOutStandingStones(context); break;
      case 'radio_tower': layOutRadioTower(context); break;
      case 'farm': layOutFarm(context); break;
      case 'cabin': layOutCabin(context); break;
      case 'quarry': layOutQuarry(context); break;
      case 'fishing_camp': layOutFishingCamp(context); break;
      case 'shipwreck': if (!layOutShipwreck(context)) return null; break;
      case 'campsite': layOutCampsite(context); break;
      case 'marsh_shrine': if (!layOutMarshShrine(context)) return null; break;
    }
  }
  if (!familyHome) return null;
  return {
    playerCar: parkPlayerCar(draft, dock),
    playerStart: dockTile(dock, PLAYER_START_ROW, 0),
    ferryBerth: planFerryBerth(dock),
    familyHomeBuildingId: familyHome.id,
    enclosures,
  };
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

/** Parks the player's car on the pier, nose to the land, and keeps it from being walked through. */
function parkPlayerCar(draft: IslandDraft, dock: DockPlan): { x: number; y: number; rotation: number } {
  const tile = dockTile(dock, PLAYER_START_ROW, PLAYER_CAR_COLUMN);
  const car = { x: tile.x + 0.5, y: tile.y + 0.5, rotation: facingAngle(dock.outward, { x: 0, y: 0 }) };
  for (const covered of footprintTiles(VEHICLE_FOOTPRINT, car.x, car.y, car.rotation)) draft.block(covered.x, covered.y);
  return car;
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
  for (let row = LANDING_FIRST_ROW; row <= LANDING_LAST_ROW; row++) {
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
  draft.pierRoadCorner = blockCorner(dockTile(dock, LANDING_FIRST_ROW, 0), dockTile(dock, LANDING_FIRST_ROW + 1, 1));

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
      draft.addSolidProp('dock_post', dockTile(dock, row, column), false);
    }
  }
  const lampRotation = facingAngle({ x: 0, y: 0 }, dock.berthward);
  for (const row of [1, PIER_LENGTH]) {
    draft.addSolidProp('lamppost', dockTile(dock, row, PIER_FIRST_COLUMN), false, { emitsLight: true, rotation: lampRotation });
  }
}

/** The town lies along its Main Street; see town.ts. */
function layOutVillage(context: LayoutContext): void {
  const { draft, site, rng, enclosures } = context;
  clearGround(draft, rng, site.centre, site.radius);
  setAnchor(draft, site, site.centre);
  const { yards } = layOutTown(draft, site, draft.town!, rng);
  for (const yard of yards) enclosures.push({ siteId: site.id, outline: yard.outline, barrier: 'fence' });
}

function countHouses(draft: IslandDraft, site: Site): number {
  return draft.buildings.filter((building) => building.kind === 'house' && building.siteId === site.id).length;
}

/** The uncle's house in the middle of a square yard, ringed by build plots. */
function layOutFamilyHome(context: LayoutContext): Building | null {
  const { draft, site, rng, enclosures } = context;
  clearGround(draft, rng, site.centre, site.radius);
  const facing = directionTowards(site.centre, draft.landmark('church').centre);
  const request = plannedRequest(rng, rng.pick(FAMILY_HOMES), { kind: 'family_home', siteId: site.id, keyItem: 'family_home_key' });
  const footprint = footprintAround(request, facing, site.centre);
  if (!hasRoomFor(draft, footprint)) return null;
  const home = raiseBuilding(draft, rng, request, footprint, facing);
  setAnchor(draft, site, stepFrom(home.door, facing, 3));
  layDriveway(draft, site, home);

  const yard = rectAround(site.centre, HOME_YARD_REACH * 2 + 1, HOME_YARD_REACH * 2 + 1);
  chooseBuildPlots(draft, rng, home, yard);
  const shed: BuildingRequest = { kind: 'shed', siteId: site.id, width: 5, depth: 5 };
  buildNear(draft, rng, shed, { centre: site.centre, searchRadius: HOME_YARD_REACH, faceTowards: site.centre, preferredDistance: 9 });
  draft.reserveRect(yard);
  enclosures.push({ siteId: site.id, outline: yard, barrier: 'fence' });
  return home;
}

/** A straight path from the door to the yard's gate, where the trunk road ends. */
function layDriveway(draft: IslandDraft, site: Site, home: Building): void {
  const { doorFacing } = home;
  const gate = stepFrom(site.centre, doorFacing, HOME_YARD_REACH);
  for (let tile = doorstep(home); tile.x !== gate.x || tile.y !== gate.y; tile = stepFrom(tile, doorFacing, 1)) {
    if (!draft.isLand(tile.x, tile.y)) break;
    draft.terrain[draft.index(tile.x, tile.y)] = Terrain.Path;
    draft.unblock(tile.x, tile.y);
    draft.keepClear(tile.x, tile.y);
  }
  const { x: aheadX, y: aheadY } = DIRECTION_VECTORS[doorFacing];
  draft.homeGateCorner = blockCorner(gate, { x: gate.x + aheadX + Math.abs(aheadY), y: gate.y + aheadY + Math.abs(aheadX) });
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

/** The Order's gate circle: an altar ringed by pillars on bare stone. */
function layOutRitualSite(context: LayoutContext): void {
  const { draft, site, rng } = context;
  raiseKnoll(draft, site.centre, site.radius);
  clearGround(draft, rng, site.centre, site.radius - 1, Terrain.Rock, []);
  draft.addDevice({ kind: 'ritual_altar', tile: site.centre, siteId: site.id, buildingId: null, rotation: rng.int(0, 1) * (Math.PI / 2) });
  for (const tile of ringOfTiles(site.centre, RITUAL_RING_RADIUS, RITUAL_PILLAR_COUNT, rng.range(0, 1))) {
    draft.addSolidProp('ritual_pillar', tile, true, {
      rotation: facingAngle(tile, site.centre), variant: rng.int(0, 3), scale: rng.range(0.9, 1.15),
    });
  }
  forEachTileInCircle(site.centre, RITUAL_RING_RADIUS - 2, (x, y) => draft.keepClear(x, y));
  draft.reserveRect(rectAround(site.centre, RITUAL_RING_RADIUS * 2 + 3, RITUAL_RING_RADIUS * 2 + 3));
  setAnchor(draft, site, { x: site.centre.x, y: site.centre.y + 2 });
  // Where the Order robed, and where it kept its books.
  const besideRing = RITUAL_RING_RADIUS + 5;
  buildOnSite(context, ROBING_HOUSES, { kind: 'cabin' }, site.centre, besideRing);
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
  const built = buildOnSite(context, RADIO_STATIONS, { kind: 'radio_station' }, draft.landmark('village').centre, 6);
  if (built) setAnchor(draft, site, stepFrom(built.door, built.doorFacing, 2));
  buildOnSite(context, RADIO_STORES, { kind: 'shed' }, built ? doorstep(built) : mastTile, 7);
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
  const towardsTown = draft.landmark('village').centre;
  const character = draft.siteCharacters.get(site.id);
  const cabin = character === 'schoolhouse' ? buildOnSite(context, SCHOOLHOUSES, { kind: 'house' }, towardsTown, 0)
    : character === 'ice_house' ? buildOnSite(context, ICE_HOUSES, { kind: 'shed' }, towardsTown, 0)
      : buildEssential(context, { kind: 'cabin', siteId: site.id, width: rng.int(6, 7), depth: 6 }, towardsTown, 0);
  if (cabin) setAnchor(draft, site, stepFrom(cabin.door, cabin.doorFacing, 2));
}

function layOutQuarry(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius - 1, Terrain.Rock);
  setAnchor(draft, site, site.centre);
  draft.reserveRect(rectAround(site.centre, 5, 5));
  if (draft.siteCharacters.get(site.id) === 'battery') {
    buildOnSite(context, BATTERIES, { kind: 'ruin', ruined: true }, site.centre, 7);
    return;
  }
  buildEssential(context, { kind: 'shed', siteId: site.id, width: 6, depth: 5 }, site.centre, 6);
  buildEssential(context, { kind: 'ruin', siteId: site.id, width: 6, depth: 5, ruined: true }, site.centre, 7);
}

function layOutFishingCamp(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius - 1);
  setAnchor(draft, site, site.centre);
  draft.reserveRect(rectAround(site.centre, 3, 3));
  const character = draft.siteCharacters.get(site.id);
  if (character === 'cannery' && buildOnSite(context, CANNERIES, { kind: 'barn' }, site.centre, 6)) return;
  buildEssential(context, { kind: 'boathouse', siteId: site.id, width: 6, depth: 7 }, site.centre, 5);
  const beside: BuildingRequest['kind'] = character === 'boat_yard' ? 'shed' : 'cabin';
  buildEssential(context, { kind: beside, siteId: site.id, width: 7, depth: 5 }, site.centre, 6);
}

function layOutCampsite(context: LayoutContext): void {
  const { draft, site, rng } = context;
  clearGround(draft, rng, site.centre, site.radius - 2);
  setAnchor(draft, site, { x: site.centre.x, y: site.centre.y + 1 });
  if (draft.siteCharacters.get(site.id) === 'hunting_blind') {
    draft.reserveRect(rectAround(site.centre, 3, 3));
    buildEssential(context, { kind: 'shed', siteId: site.id, width: 5, depth: 5 }, site.centre, 4);
    return;
  }
  draft.addPropOnTile('dead_campfire', site.centre);
  draft.reserveRect(rectAround(site.centre, 3, 3));
  for (const tile of ringOfTiles(site.centre, 4, rng.int(3, 4), rng.range(0, Math.PI * 2))) {
    // Tents fill a 2x2 patch.
    const patch: Rect = { ...tile, w: 2, h: 2 };
    let isFree = true;
    forEachTile(patch, (x, y) => { if (!draft.isUnclaimed(x, y)) isFree = false; });
    if (!isFree) continue;
    draft.addSolidPropAt('tent', tile.x + 1, tile.y + 1, false, { rotation: facingAngle(tile, site.centre), variant: rng.int(0, 3) });
    draft.reserveRect(patch);
  }
}

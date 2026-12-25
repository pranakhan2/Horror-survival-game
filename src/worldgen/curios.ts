/**
 * Scatters curios: things to examine or work whose meaning the story chooses anew in
 * each playthrough. Every room of a place gets one before any gets a second, and a place
 * avoids repeating itself while it still has something different to show.
 */
import { GridPoint, distance } from '../core/grid';
import type { Rng } from '../core/rng';
import { Building, CurioLook, DeviceSpot, Site, SiteKind, Terrain } from '../world/types';
import { innermostShrine } from './chapters';
import { IslandDraft } from './draft';
import { Room, openRooms } from './interiors';
import { findOutdoorSpot, keepSurroundingsClear, nearestSite } from './outdoorSpots';
import { ROOM_CONTENTS } from './roomContents';

/** Fewest curios at each of the four chapter locations, and everywhere else that has a name. */
export const CURIOS_AT_CHAPTER = 8;
export const CURIOS_AT_SITE = 2;
export const CURIOS_IN_SHELTER = 2;
/** Different headstones in the burying ground, each its own curio. */
export const CURIOUS_GRAVES = 9;
const CURIOS_AT_HOME = 4;
/** Cairns and tide pools far from anywhere. */
const WILD_CAIRNS = 2;
const WILD_TIDE_POOLS = 2;
/** An altar niche holds the same figure as an idol, so the two are kept this many tiles apart unless a wall divides them. */
export const TWIN_FIGURE_DISTANCE = 3;
const TWIN_FIGURES: Partial<Record<CurioLook, CurioLook>> = { idol: 'altar_niche', altar_niche: 'idol' };

/** What may stand outdoors at each kind of site. */
const OUTDOOR_CURIOS: Record<SiteKind, readonly CurioLook[]> = {
  ferry_dock: ['ship_bell', 'cairn'], village: ['well_head'], family_home: ['well_head'], church: ['gravestone', 'well_head'],
  cemetery: ['gravestone'], lighthouse: ['well_head', 'cairn'], ritual_site: ['idol', 'altar_niche', 'cairn'], farm: ['well_head'],
  cabin: ['well_head', 'cairn'], radio_tower: ['cairn', 'machine'], shipwreck: ['tide_pool', 'ship_wheel', 'ship_bell'],
  quarry: ['machine', 'cairn'], fishing_camp: ['tide_pool', 'ship_bell'], standing_stones: ['cairn', 'altar_niche', 'idol'],
  campsite: ['cairn', 'gravestone', 'strongbox'], marsh_shrine: ['idol', 'altar_niche', 'cairn'],
};

/** Gives every survivor's home something that says who they are. */
export function placeShelterCurios(draft: IslandDraft, rng: Rng): void {
  for (const shelter of draft.shelters) curiosInBuilding(draft, rng, shelter, CURIOS_IN_SHELTER);
}

/** Places every curio but the graves, which are dug with the rest of the burying ground. */
export function placeCurios(draft: IslandDraft, rng: Rng): void {
  for (const site of draft.sites) curiosAtSite(draft, rng.fork(`site ${site.id}`), site);
  placeInWilds(draft, rng, 'cairn', WILD_CAIRNS, [Terrain.Forest, Terrain.Rock, Terrain.Grass]);
  placeInWilds(draft, rng, 'tide_pool', WILD_TIDE_POOLS, [Terrain.Beach]);
}

function wantedAt(draft: IslandDraft, site: Site): number {
  switch (site.kind) {
    case 'church': case 'lighthouse': case 'shipwreck': return CURIOS_AT_CHAPTER;
    case 'marsh_shrine': return site === innermostShrine(draft) ? CURIOS_AT_CHAPTER : CURIOS_AT_SITE;
    case 'family_home': return CURIOS_AT_HOME;
    default: return CURIOS_AT_SITE;
  }
}

function curiosAtSite(draft: IslandDraft, rng: Rng, site: Site): void {
  const wanted = wantedAt(draft, site);
  const here = (): DeviceSpot[] => draft.curios().filter((curio) => curio.siteId === site.id);
  // Villages have more houses than curios: those with somebody or something in them come first.
  const buildings = draft.buildings.filter((building) => building.siteId === site.id
    && (site.kind !== 'village' || building.kind === 'tavern' || building.kind === 'shop'));
  const rooms = rng.shuffled(buildings.flatMap((building) => openRooms(draft, rng, building)));
  for (let round = 0; round < 3; round++) {
    for (const room of rooms.filter((candidate) => curiosIn(draft, candidate).length === round)) {
      if (here().length >= wanted) return;
      addFittingCurio(draft, rng, room, here());
    }
  }
  const looks = rng.shuffled(OUTDOOR_CURIOS[site.kind]);
  for (let position = 0; here().length < wanted && position < wanted * 2; position++) {
    const look = looks[position % looks.length]!;
    const tile = findOutdoorSpot(draft, rng, site.centre, site.radius, look === 'tide_pool' ? Terrain.Beach : undefined);
    if (tile) addOutdoorCurio(draft, rng, site, tile, look);
  }
}

/** Tops a building up to a number of curios, for a home that ought to say something about who lives there. */
function curiosInBuilding(draft: IslandDraft, rng: Rng, building: Building, wanted: number): void {
  const here = (): DeviceSpot[] => draft.curios().filter((curio) => curio.buildingId === building.id);
  const rooms = openRooms(draft, rng, building);
  for (let attempt = 0; here().length < wanted && attempt < wanted * 2; attempt++) {
    addFittingCurio(draft, rng, rooms[attempt % rooms.length]!, here());
  }
}

function curiosIn(draft: IslandDraft, room: Room): DeviceSpot[] {
  return draft.curios().filter((curio) => curio.buildingId === room.building.id
    && room.area.tiles.some((tile) => tile.x === curio.tile.x && tile.y === curio.tile.y));
}

/** Adds something that belongs in the room, preferably unlike anything already at the site. */
function addFittingCurio(draft: IslandDraft, rng: Rng, room: Room, others: readonly DeviceSpot[]): boolean {
  const looksHere = curiosIn(draft, room).map((curio) => curio.look);
  const looks = ROOM_CONTENTS[room.area.role].curios.filter((look) => !TWIN_FIGURES[look] || !looksHere.includes(TWIN_FIGURES[look]));
  if (looks.length === 0) return false;
  const timesUsed = (look: CurioLook): number => others.filter((curio) => curio.look === look).length;
  const fewest = Math.min(...looks.map(timesUsed));
  return room.addCurio(rng.pick(looks.filter((look) => timesUsed(look) === fewest))) !== null;
}

/** Stands a curio in the open, with the ground beside it kept free. A figure too near its twin becomes a cairn. */
export function addOutdoorCurio(draft: IslandDraft, rng: Rng, site: Site, tile: GridPoint, wantedLook: CurioLook): void {
  const isTwinNear = draft.curios().some((other) => other.buildingId === null
    && other.look === TWIN_FIGURES[wantedLook] && distance(other.tile, tile) < TWIN_FIGURE_DISTANCE);
  const look = isTwinNear ? 'cairn' : wantedLook;
  const rotation = look === 'gravestone' ? rng.range(-0.12, 0.12) : rng.int(0, 3) * (Math.PI / 2);
  draft.addDevice({ kind: 'curio', look, tile, siteId: site.id, buildingId: null, rotation });
  keepSurroundingsClear(draft, tile);
}

function placeInWilds(draft: IslandDraft, rng: Rng, look: CurioLook, count: number, ground: readonly Terrain[]): void {
  const attempts = 400;
  const apart = 30;
  const placed: GridPoint[] = [];
  for (let attempt = 0; attempt < attempts && placed.length < count; attempt++) {
    const tile = { x: rng.int(0, draft.size - 1), y: rng.int(0, draft.size - 1) };
    const isWild = draft.canPlaceObject(tile.x, tile.y) && draft.siteAt[draft.index(tile.x, tile.y)] === -1;
    if (!isWild || !ground.includes(draft.terrainAt(tile.x, tile.y)) || placed.some((other) => distance(other, tile) < apart)) continue;
    const spot = findOutdoorSpot(draft, rng, tile, 1);
    if (!spot) continue;
    addOutdoorCurio(draft, rng, nearestSite(draft, spot), spot, look);
    placed.push(spot);
  }
}

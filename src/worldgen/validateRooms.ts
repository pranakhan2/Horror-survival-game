/**
 * Checks the insides of buildings: that inner doors are hung as gameplay needs them, that
 * the chapter locations have rooms enough, that nobody and nothing wanted early is shut
 * in, and that there are curios everywhere there should be.
 */
import { GridPoint, distance, tileIndex } from '../core/grid';
import { DeviceSpot, IslandData, NoteSpot, SiteKind, Terrain } from '../world/types';
import { CURIOS_AT_CHAPTER, CURIOS_AT_SITE, CURIOS_IN_SHELTER, CURIOUS_GRAVES, TWIN_FIGURE_DISTANCE } from './curios';
import { ORTHOGONAL_STEPS } from './draft';
import { findReachableTiles, hasReachableNeighbour } from './repair';
import { NOTES_AT_CHAPTER, NOTES_IN_SHELTER } from './secrets';

const CURIO_RANGE = { minimum: 60, maximum: 115 };
/** Fewest rooms, over all its buildings, at each place the story spends a chapter in. */
const FEWEST_ROOMS: Partial<Record<SiteKind, number>> = { lighthouse: 6, shipwreck: 5, family_home: 5, radio_tower: 3 };
const FEWEST_ROOMS_AT_CHAPEL = 6;
const FEWEST_ROOMS_AT_INMOST_SHRINE = 3;
const FEWEST_GRAVES = CURIOUS_GRAVES - 1;

/** Everywhere that can be walked to while every door the story keeps is still shut. */
export function findTilesBeforeStory(island: IslandData): Uint8Array {
  return findReachableTiles(withDoorsShut(island, ({ storyLocked }) => storyLocked), island.size, island.playerStart);
}

function withDoorsShut(island: IslandData, isShut: (door: IslandData['innerDoors'][number]) => boolean): Uint8Array {
  const blocked = island.blocked.slice();
  for (const door of island.innerDoors) if (isShut(door)) blocked[tileIndex(island.size, door.tile.x, door.tile.y)] = 1;
  return blocked;
}

/** The rooms of a building: patches of its floor that no inner wall or door divides, as tile indices. */
export function findRoomsInside(island: IslandData, buildingId: number): number[][] {
  const { size, opaque, terrain } = island;
  const { x: left, y: top, w, h } = island.buildings[buildingId]!.footprint;
  const doors = new Set(island.innerDoors.map(({ tile }) => tileIndex(size, tile.x, tile.y)));
  const floor = new Set<number>();
  for (let y = top + 1; y < top + h - 1; y++) {
    for (let x = left + 1; x < left + w - 1; x++) {
      const tile = tileIndex(size, x, y);
      if (terrain[tile] === Terrain.Floor && opaque[tile] === 0 && !doors.has(tile)) floor.add(tile);
    }
  }
  const rooms: number[][] = [];
  for (const start of floor) {
    const room = [start];
    floor.delete(start);
    for (const tile of room) {
      for (const next of [tile - size, tile + size, tile - 1, tile + 1]) if (floor.delete(next)) room.push(next);
    }
    rooms.push(room);
  }
  return rooms;
}

export function checkRooms(island: IslandData): string[] {
  return [...checkInnerDoors(island), ...checkRoomCounts(island), ...checkHulls(island), ...checkShutIn(island)];
}

function checkInnerDoors(island: IslandData): string[] {
  const { size, innerDoors, blocked, opaque, buildingAt, terrain, interactables } = island;
  const problems: string[] = [];
  const occupied = new Set(interactables.map(({ tile }) => tileIndex(size, tile.x, tile.y)));
  innerDoors.forEach((door, position) => {
    const tile = tileIndex(size, door.tile.x, door.tile.y);
    const label = `inner door ${position}`;
    if (door.id !== position) problems.push(`${label} has the wrong id`);
    if (blocked[tile] === 1 || opaque[tile] === 1) problems.push(`${label} would stay shut for ever`);
    if (buildingAt[tile] !== door.buildingId || terrain[tile] !== Terrain.Floor) problems.push(`${label} is not inside its building`);
    if (occupied.has(tile)) problems.push(`${label} has something standing in it`);
    const wallCount = ([a, b]: readonly [number, number]): number => opaque[tile + a]! + opaque[tile + b]!;
    const [across, along] = [wallCount([1, -1]), wallCount([size, -size])];
    const isHung = (across === 2 && along === 0) || (across === 0 && along === 2);
    if (!isHung) problems.push(`${label} does not stand between two walls`);
    const isClearBeside = ORTHOGONAL_STEPS.every((step) => {
      const beside = tileIndex(size, door.tile.x + step.x, door.tile.y + step.y);
      return opaque[beside] === 1 || blocked[beside] === 0;
    });
    if (!isClearBeside) problems.push(`something stands against ${label}`);
  });
  return problems;
}

/** The wreck is one hull or two halves, and halves must be told apart by their style seeds to be drawn torn end to torn end. */
function checkHulls(island: IslandData): string[] {
  const hulls = island.buildings.filter((building) => building.kind === 'ship_hull');
  const isAllAtWreck = hulls.every((hull) => island.sites[hull.siteId]!.kind === 'shipwreck');
  const wreckBuildings = island.buildings.filter((building) => island.sites[building.siteId]!.kind === 'shipwreck');
  const problems: string[] = [];
  if (hulls.length < 1 || hulls.length > 2 || !isAllAtWreck || wreckBuildings.length !== hulls.length) problems.push('the wreck is not made of one or two hull sections');
  if (hulls.length === 2 && hulls[0]!.styleSeed % 2 === hulls[1]!.styleSeed % 2) problems.push('both halves of the hull are torn at the same end');
  return problems;
}

function checkRoomCounts(island: IslandData): string[] {
  const roomsAt = (siteId: number): number => island.buildings.filter((building) => building.siteId === siteId)
    .reduce((total, building) => total + findRoomsInside(island, building.id).length, 0);
  const problems = island.sites
    .filter((site) => roomsAt(site.id) < (FEWEST_ROOMS[site.kind] ?? 0))
    .map((site) => `the ${site.kind} has too few rooms`);
  if (roomsAt(island.landmarks.church) + roomsAt(island.landmarks.cemetery) < FEWEST_ROOMS_AT_CHAPEL) problems.push('the chapel has too few rooms');
  const mostInMarsh = Math.max(...island.sites.filter((site) => site.kind === 'marsh_shrine').map((site) => roomsAt(site.id)));
  if (mostInMarsh < FEWEST_ROOMS_AT_INMOST_SHRINE) problems.push('the inmost shrine has too few rooms');
  return problems;
}

/** Survivors cannot open doors, creatures start outdoors, and the story must be free to ask for things before it opens any. */
function checkShutIn(island: IslandData): string[] {
  const { size } = island;
  const problems: string[] = [];
  const withoutDoors = findReachableTiles(withDoorsShut(island, () => true), size, island.playerStart);
  for (const { tile } of island.survivorSpawns) {
    if (withoutDoors[tileIndex(size, tile.x, tile.y)] === 0) problems.push(`a survivor is shut in at ${tile.x},${tile.y}`);
  }
  for (const { kind, tile } of island.monsterSpawns) {
    if (island.buildingAt[tileIndex(size, tile.x, tile.y)] !== -1) problems.push(`a ${kind} starts indoors`);
  }
  const beforeStory = findTilesBeforeStory(island);
  const isShutIn = (spot: { tile: GridPoint }): boolean => !hasReachableNeighbour(beforeStory, size, spot.tile);
  for (const spot of island.interactables) {
    if (!isShutIn(spot)) continue;
    if (spot.type === 'note') problems.push(`note ${spot.id} is behind a door only the story opens`);
    if (spot.type === 'container' && spot.guaranteed.some(({ item }) => item !== 'ritual_fragment')) {
      problems.push(`container ${spot.id} holds something needed behind a door only the story opens`);
    }
  }
  return problems;
}

/** Curios, and enough to read, wherever the story may want to hang something. */
export function checkCurios(island: IslandData): string[] {
  const curios = island.interactables.flatMap((spot) => (spot.type === 'device' && spot.kind === 'curio' ? [spot] : []));
  const notes = island.interactables.filter((spot): spot is NoteSpot => spot.type === 'note');
  const at = (things: readonly { siteId: number }[], siteId: number): number => things.filter((thing) => thing.siteId === siteId).length;
  const problems: string[] = [];
  if (curios.length < CURIO_RANGE.minimum || curios.length > CURIO_RANGE.maximum) {
    problems.push(`curios: ${curios.length} is outside ${CURIO_RANGE.minimum}..${CURIO_RANGE.maximum}`);
  }
  if (curios.some((curio) => curio.look === undefined)) problems.push('a curio has no look');
  problems.push(...checkTwinFigures(island, curios));
  const { church, lighthouse, cemetery } = island.landmarks;
  const chapterSites = [church, lighthouse, ...island.sites.filter((site) => site.kind === 'shipwreck').map(({ id }) => id), inmostShrine(island)];
  for (const site of island.sites) {
    const isChapter = chapterSites.includes(site.id);
    if (at(curios, site.id) < (isChapter ? CURIOS_AT_CHAPTER : CURIOS_AT_SITE)) problems.push(`the ${site.kind} has too few curios`);
    if (isChapter && at(notes, site.id) < NOTES_AT_CHAPTER) problems.push(`the ${site.kind} has too few papers`);
  }
  const graves = curios.filter((curio) => curio.look === 'gravestone' && curio.siteId === cemetery);
  if (graves.length < FEWEST_GRAVES) problems.push('too few gravestones to read');
  for (const { buildingId } of island.survivorSpawns) {
    if (buildingId === null) continue;
    if (curios.filter((curio) => curio.buildingId === buildingId).length < CURIOS_IN_SHELTER) problems.push('a survivor\'s home has too few curios');
    if (notes.filter((note) => note.buildingId === buildingId).length < NOTES_IN_SHELTER) problems.push(`a survivor's home (${island.buildings[buildingId]!.kind}, ${island.buildings[buildingId]!.footprint.w} by ${island.buildings[buildingId]!.footprint.h}) has too few papers`);
  }
  return problems;
}

/** An idol beside an altar niche shows the same figure twice over. */
function checkTwinFigures(island: IslandData, curios: readonly DeviceSpot[]): string[] {
  const isTogether = (idol: DeviceSpot, niche: DeviceSpot): boolean => {
    if (idol.buildingId !== niche.buildingId || distance(idol.tile, niche.tile) >= TWIN_FIGURE_DISTANCE) return false;
    if (idol.buildingId === null) return true;
    const tiles = [idol, niche].map(({ tile }) => tileIndex(island.size, tile.x, tile.y));
    return findRoomsInside(island, idol.buildingId).some((room) => tiles.every((tile) => room.includes(tile)));
  };
  const niches = curios.filter((curio) => curio.look === 'altar_niche');
  return curios.filter((curio) => curio.look === 'idol' && niches.some((niche) => isTogether(curio, niche)))
    .map(({ tile }) => `the idol at ${tile.x},${tile.y} stands beside an altar niche`);
}

/** The marsh shrine that hides a piece of the seal. */
function inmostShrine(island: IslandData): number {
  const holder = island.interactables.find((spot) => spot.type === 'container'
    && island.sites[spot.siteId]!.kind === 'marsh_shrine' && spot.guaranteed.some(({ item }) => item === 'ritual_fragment'));
  return holder?.siteId ?? -1;
}

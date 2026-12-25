/**
 * Proves that floor plans are drawn soundly, that buildings really have the rooms and
 * doors those plans show, and that there is enough in them to explore on every island.
 */
import { describe, expect, it } from 'vitest';
import { distance, tileIndex } from '../src/core/grid';
import { DeviceSpot, IslandData, NoteSpot, Site, SiteKind, Terrain } from '../src/world/types';
import { generateIsland } from '../src/worldgen';
import * as floorPlans from '../src/worldgen/floorPlans';
import { findReachableTiles, hasReachableNeighbour } from '../src/worldgen/repair';
import { findIslandProblems } from '../src/worldgen/validate';
import { findRoomsInside, findTilesBeforeStory } from '../src/worldgen/validateRooms';

type FloorPlan = floorPlans.FloorPlan;

const ISLAND_COUNT = 30;
const islands = Array.from({ length: ISLAND_COUNT }, (_, index) => generateIsland(`rooms-${index}`));

const curiosOf = (island: IslandData): DeviceSpot[] =>
  island.interactables.filter((spot): spot is DeviceSpot => spot.type === 'device' && spot.kind === 'curio');
const notesOf = (island: IslandData): NoteSpot[] => island.interactables.filter((spot): spot is NoteSpot => spot.type === 'note');
const siteOf = (island: IslandData, kind: SiteKind): Site => island.sites.find((site) => site.kind === kind)!;
const roomCountAt = (island: IslandData, siteId: number): number => island.buildings
  .filter((building) => building.siteId === siteId)
  .reduce((total, building) => total + findRoomsInside(island, building.id).length, 0);

const allPlans: [string, FloorPlan][] = Object.entries(floorPlans)
  .filter((entry): entry is [string, FloorPlan[]] => Array.isArray(entry[1]) && typeof entry[1][0] === 'object')
  .flatMap(([name, plans]) => plans.map((plan, position): [string, FloorPlan] => [`${name} ${position}`, plan]));

describe.each(allPlans)('floor plan %s', (_, { rows, roles, keyItem }) => {
  const width = rows[0]!.length;
  const markAt = (row: number, column: number): string => rows[row]?.[column] ?? '#';
  const isDoor = (mark: string): boolean => (floorPlans.INNER_DOOR_MARKS as readonly string[]).includes(mark);
  const isFloor = (mark: string): boolean => mark !== '#' && mark !== 'D' && !isDoor(mark);

  it('is a walled rectangle with one way in, on its front', () => {
    expect(rows.every((row) => row.length === width)).toBe(true);
    expect(rows.join('').split('D')).toHaveLength(2);
    expect(rows[rows.length - 1]).toMatch(/^#+D#+$/);
    expect(rows[0]).toMatch(/^#+$/);
    for (const row of rows) expect(`${row[0]}${row[width - 1]}`).toBe('##');
    expect(isFloor(markAt(rows.length - 2, rows[rows.length - 1]!.indexOf('D')))).toBe(true);
    expect(width).toBeGreaterThanOrEqual(5);
    expect(rows.length).toBeGreaterThanOrEqual(5);
  });

  it('has a role for every room, one letter to a room, and doors that join two rooms', () => {
    const seen = new Set<string>();
    const lettersFrom = (startRow: number, startColumn: number): Set<string> => {
      const letters = new Set<string>();
      const queue = [[startRow, startColumn] as const];
      for (const [row, column] of queue) {
        const place = `${row},${column}`;
        if (seen.has(place) || !isFloor(markAt(row, column))) continue;
        seen.add(place);
        const mark = markAt(row, column);
        if (mark !== 'A' && mark !== 'P') letters.add(mark);
        queue.push([row - 1, column], [row + 1, column], [row, column - 1], [row, column + 1]);
      }
      return letters;
    };
    const roomLetters: string[] = [];
    rows.forEach((row, rowIndex) => [...row].forEach((mark, column) => {
      if (isFloor(mark) && !seen.has(`${rowIndex},${column}`)) {
        const letters = [...lettersFrom(rowIndex, column)];
        expect(letters).toHaveLength(1);
        roomLetters.push(letters[0]!);
      }
      if (!isDoor(mark)) return;
      const [across, along] = [[markAt(rowIndex, column - 1), markAt(rowIndex, column + 1)], [markAt(rowIndex - 1, column), markAt(rowIndex + 1, column)]];
      const [open, shut] = isFloor(across[0]!) ? [across, along] : [along, across];
      expect(shut).toEqual(['#', '#']);
      expect(open.every(isFloor)).toBe(true);
      expect(open[0]).not.toBe(open[1]);
      if (mark === 'k') expect(keyItem).toBeDefined();
    }));
    for (const letter of roomLetters) expect(roles[letter]).toBeDefined();
  });
});

describe('rooms on many islands', () => {
  it('break none of the generator\'s own rules', () => {
    for (const island of islands) expect(findIslandProblems(island), island.seed).toEqual([]);
  });

  it('have inner doors that gameplay can open', () => {
    for (const { seed, size, innerDoors, blocked, opaque, buildingAt, terrain } of islands) {
      expect(innerDoors.length, seed).toBeGreaterThan(15);
      innerDoors.forEach((door, position) => {
        const tile = tileIndex(size, door.tile.x, door.tile.y);
        expect(door.id).toBe(position);
        expect([blocked[tile], opaque[tile], buildingAt[tile], terrain[tile]]).toEqual([0, 0, door.buildingId, Terrain.Floor]);
      });
    }
  });

  it('can all be reached once the doors are open', () => {
    for (const island of islands) {
      const reachable = findReachableTiles(island.blocked, island.size, island.playerStart);
      for (const building of island.buildings) {
        for (const room of findRoomsInside(island, building.id)) {
          expect(room.some((tile) => reachable[tile] === 1), `${island.seed}: ${building.kind}`).toBe(true);
        }
      }
    }
  });

  it('make each chapter location a place to explore', () => {
    for (const island of islands) {
      const { church, cemetery, lighthouse, familyHome, radioTower, ritualSite } = island.landmarks;
      expect(roomCountAt(island, church) + roomCountAt(island, cemetery)).toBeGreaterThanOrEqual(6);
      expect(roomCountAt(island, lighthouse)).toBeGreaterThanOrEqual(6);
      expect(roomCountAt(island, siteOf(island, 'shipwreck').id)).toBeGreaterThanOrEqual(5);
      expect(roomCountAt(island, familyHome)).toBeGreaterThanOrEqual(5);
      expect(roomCountAt(island, radioTower)).toBeGreaterThanOrEqual(3);
      expect(roomCountAt(island, ritualSite), island.seed).toBeGreaterThanOrEqual(1);
    }
  });

  it('are laid out differently from one island to the next', () => {
    const shapeOf = (island: IslandData, siteId: number): string => island.buildings.filter((building) => building.siteId === siteId)
      .map(({ footprint: { w, h } }) => `${Math.min(w, h)}x${Math.max(w, h)}`).join();
    const countShapes = (kind: SiteKind): number => new Set(islands.map((island) => shapeOf(island, siteOf(island, kind).id))).size;
    for (const kind of ['church', 'lighthouse', 'shipwreck'] as const) expect(countShapes(kind), kind).toBeGreaterThanOrEqual(3);
  });

  it('make the wreck of hull sections, the north or west one even and the other odd when there are two', () => {
    const counts = new Set<number>();
    for (const island of islands) {
      const hulls = island.buildings.filter((building) => building.siteId === siteOf(island, 'shipwreck').id)
        .sort((a, b) => (a.footprint.x + a.footprint.y) - (b.footprint.x + b.footprint.y));
      expect(hulls.every((hull) => hull.kind === 'ship_hull'), island.seed).toBe(true);
      if (hulls.length === 2) expect(hulls.map((hull) => hull.styleSeed % 2), island.seed).toEqual([0, 1]);
      counts.add(hulls.length);
    }
    expect([...counts].sort()).toEqual([1, 2]);
  });

  it('keep the pieces of the seal behind the story\'s doors, and nothing anyone needs before', () => {
    for (const island of islands) {
      const beforeStory = findTilesBeforeStory(island);
      const isShutIn = (spot: { tile: { x: number; y: number } }): boolean => !hasReachableNeighbour(beforeStory, island.size, spot.tile);
      for (const spot of island.interactables) {
        if (spot.type === 'note') expect(isShutIn(spot), `${island.seed}: note ${spot.id}`).toBe(false);
        if (spot.type !== 'container') continue;
        for (const { item } of spot.guaranteed) {
          const isPieceToEarn = item === 'ritual_fragment' && island.sites[spot.siteId]!.kind !== 'lighthouse';
          expect(isShutIn(spot), `${island.seed}: ${item}`).toBe(isPieceToEarn);
        }
      }
    }
  });

  it('never shut a survivor in, nor start a creature indoors', () => {
    for (const island of islands) {
      const doorTiles = new Set(island.innerDoors.map(({ tile }) => tileIndex(island.size, tile.x, tile.y)));
      const shut = island.blocked.map((isBlocked, tile) => (doorTiles.has(tile) ? 1 : isBlocked));
      const reachable = findReachableTiles(shut, island.size, island.playerStart);
      for (const { tile } of island.survivorSpawns) expect(reachable[tileIndex(island.size, tile.x, tile.y)], island.seed).toBe(1);
      for (const { tile } of island.monsterSpawns) expect(island.buildingAt[tileIndex(island.size, tile.x, tile.y)], island.seed).toBe(-1);
    }
  });
});

describe('things to look at and read on many islands', () => {
  it('include curios at every named place, and more where a chapter happens', () => {
    for (const island of islands) {
      const curios = curiosOf(island);
      const countAt = (siteId: number): number => curios.filter((curio) => curio.siteId === siteId).length;
      expect(curios.length, island.seed).toBeGreaterThanOrEqual(60);
      expect(curios.every((curio) => curio.look !== undefined)).toBe(true);
      for (const site of island.sites) expect(countAt(site.id), `${island.seed}: ${site.name}`).toBeGreaterThanOrEqual(2);
      for (const kind of ['church', 'lighthouse', 'shipwreck'] as const) expect(countAt(siteOf(island, kind).id)).toBeGreaterThanOrEqual(8);
      expect(curios.filter((curio) => curio.look === 'gravestone' && curio.siteId === island.landmarks.cemetery).length).toBeGreaterThanOrEqual(8);
    }
  });

  it('never show an idol beside an altar niche', () => {
    for (const island of islands) {
      const niches = curiosOf(island).filter((curio) => curio.look === 'altar_niche');
      for (const idol of curiosOf(island).filter((curio) => curio.look === 'idol')) {
        const beside = niches.filter((niche) => niche.buildingId === idol.buildingId && distance(niche.tile, idol.tile) < 3);
        const rooms = idol.buildingId === null ? [] : findRoomsInside(island, idol.buildingId);
        const roomOf = ({ tile }: DeviceSpot): number => rooms.findIndex((room) => room.includes(tileIndex(island.size, tile.x, tile.y)));
        expect(beside.filter((niche) => roomOf(niche) === roomOf(idol)), island.seed).toEqual([]);
      }
    }
  });

  it('are spread through the rooms rather than heaped in one', () => {
    for (const island of islands) {
      for (const kind of ['church', 'lighthouse', 'shipwreck'] as const) {
        const siteId = siteOf(island, kind).id;
        const rooms = island.buildings.filter((building) => building.siteId === siteId).flatMap((building) => findRoomsInside(island, building.id));
        const curioTiles = curiosOf(island).map(({ tile }) => tileIndex(island.size, tile.x, tile.y));
        const furnished = rooms.filter((room) => curioTiles.some((tile) => room.includes(tile)));
        expect(furnished.length, `${island.seed}: ${kind}`).toBeGreaterThanOrEqual(Math.min(rooms.length, 4));
      }
    }
  });

  it('give every survivor belongings and papers', () => {
    for (const island of islands) {
      for (const { buildingId } of island.survivorSpawns) {
        if (buildingId === null) continue;
        expect(curiosOf(island).filter((curio) => curio.buildingId === buildingId).length, island.seed).toBeGreaterThanOrEqual(2);
        expect(notesOf(island).filter((note) => note.buildingId === buildingId).length, island.seed).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('come to a full island', () => {
    for (const island of islands) {
      expect(island.sites.length, island.seed).toBeGreaterThanOrEqual(24);
      expect(island.sites.length, island.seed).toBeLessThanOrEqual(30);
      expect(notesOf(island).length, island.seed).toBeGreaterThanOrEqual(80);
      expect(new Set(island.sites.map((site) => site.name)).size).toBe(island.sites.length);
    }
  });
});

/**
 * Proves that generated islands are deterministic, varied, and always playable.
 */
import { papersAtThePlace } from '../src/content/story/chapters/movements';
import { describe, expect, it } from 'vitest';
import { distance, tileIndex } from '../src/core/grid';
import { chapterLayouts } from '../src/sim/story/chapters/layout';
import { liesInItsSite } from '../src/world/siteBounds';
import { ContainerSpot, DeviceSpot, IslandData, Terrain } from '../src/world/types';
import { generateIsland } from '../src/worldgen';
import { findReachableTiles, hasReachableNeighbour } from '../src/worldgen/repair';
import { doorstep } from '../src/worldgen/buildings';
import { VEHICLE_FOOTPRINT, footprintTiles } from '../src/worldgen/footprints';
import { traceMainRoad } from '../src/worldgen/mainRoad';
import { findIslandProblems } from '../src/worldgen/validate';
import { MINIMUM_MAIN_STREET_LAMPS, MINIMUM_MAIN_STREET_LENGTH, countStreetLamps, findMainStreet } from '../src/worldgen/validateStreets';

const SEEDS = ['marrow', 'innsmouth', 'kingsport', 'devil-reef', 'arkham', '1928', '', 'fog', 'third-oath', 'dunwich'];
/** Generous, to allow for slow or busy test machines. */
const MAXIMUM_GENERATION_MILLISECONDS = 8000;

const containersOf = (island: IslandData): ContainerSpot[] =>
  island.interactables.filter((spot): spot is ContainerSpot => spot.type === 'container');
const devicesOf = (island: IslandData, kind: DeviceSpot['kind']): DeviceSpot[] =>
  island.interactables.filter((spot): spot is DeviceSpot => spot.type === 'device' && spot.kind === kind);

describe('generateIsland determinism', () => {
  it('gives the same island for the same seed', () => {
    expect(generateIsland('marrow')).toEqual(generateIsland('marrow'));
  });

  it('gives different islands for different seeds', () => {
    const first = generateIsland('marrow');
    const second = generateIsland('innsmouth');
    expect(first.terrain).not.toEqual(second.terrain);
    expect(first.sites).not.toEqual(second.sites);
    expect(first.props).not.toEqual(second.props);
  });
});

describe.each(SEEDS)('island for seed "%s"', (seed) => {
  const startedAt = performance.now();
  const island = generateIsland(seed);
  const elapsedMilliseconds = performance.now() - startedAt;
  const { size } = island;
  const reachable = findReachableTiles(island.blocked, size, island.playerStart);
  const tileOf = (point: { x: number; y: number }): number => tileIndex(size, Math.floor(point.x), Math.floor(point.y));

  it('breaks none of the generator\'s own rules', () => {
    expect(findIslandProblems(island)).toEqual([]);
  });

  it('is generated quickly', () => {
    expect(elapsedMilliseconds).toBeLessThan(MAXIMUM_GENERATION_MILLISECONDS);
  });

  it('has complete tile arrays with consistent ids', () => {
    const layers = [island.elevation, island.terrain, island.blocked, island.opaque, island.siteAt, island.buildingAt];
    for (const layer of layers) expect(layer.length).toBe(size * size);
    for (const list of [island.sites, island.buildings, island.interactables, island.buildPlots]) {
      list.forEach((entry, position) => expect(entry.id).toBe(position));
    }
  });

  it('is ringed by at least eight tiles of deep water', () => {
    for (let along = 0; along < size; along++) {
      for (let inward = 0; inward < 8; inward++) {
        const edgeTiles = [[along, inward], [along, size - 1 - inward], [inward, along], [size - 1 - inward, along]] as const;
        for (const [x, y] of edgeTiles) expect(island.terrain[tileIndex(size, x, y)]).toBe(Terrain.DeepWater);
      }
    }
  });

  it('lets the player reach every site, door, interactable, spawn and build plot', () => {
    for (const site of island.sites) {
      expect(island.siteAt.some((siteId, tile) => siteId === site.id && reachable[tile] === 1), site.kind).toBe(true);
    }
    for (const building of island.buildings) expect(reachable[tileOf(building.door)], building.kind).toBe(1);
    for (const spot of island.interactables) {
      expect(island.blocked[tileOf(spot.tile)]).toBe(1);
      expect(hasReachableNeighbour(reachable, size, spot.tile), `${spot.type} ${spot.id}`).toBe(true);
    }
    for (const spawn of [...island.monsterSpawns, ...island.survivorSpawns]) expect(reachable[tileOf(spawn.tile)]).toBe(1);
    expect(island.buildPlots).toHaveLength(8);
    for (const { tile } of island.buildPlots) {
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
        expect(reachable[tileIndex(size, tile.x + x, tile.y + y)]).toBe(1);
      }
    }
  });

  it('starts the player on the pier beside a floating ferry, with room for the car', () => {
    expect(island.terrain[tileOf(island.playerStart)]).toBe(Terrain.Planks);
    expect([Terrain.DeepWater, Terrain.ShallowWater]).toContain(island.terrain[tileOf(island.ferryBerth)]);
    const { x, y } = island.playerStart;
    const clearNeighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .filter(([dx, dy]) => island.blocked[tileIndex(size, x + dx!, y + dy!)] === 0);
    expect(clearNeighbours.length).toBeGreaterThanOrEqual(2);
  });

  it('parks a solid car beside the player, leaving the way to the shore open', () => {
    const { x, y, rotation } = island.playerCar;
    const covered = footprintTiles(VEHICLE_FOOTPRINT, x, y, rotation);
    expect(covered).toHaveLength(3);
    for (const tile of covered) {
      expect(island.blocked[tileOf(tile)]).toBe(1);
      expect(island.opaque[tileOf(tile)]).toBe(0);
      expect(island.terrain[tileOf(tile)]).toBe(Terrain.Planks);
      expect(tile).not.toEqual(island.playerStart);
    }
    expect(distance({ x: x - 0.5, y: y - 0.5 }, island.playerStart)).toBeLessThanOrEqual(2);
    expect(Math.abs(Math.sin(rotation * 2))).toBeLessThan(1e-9);
    expect(island.blocked[tileOf(island.playerStart)]).toBe(0);
  });

  it('leads by road from the dock through the town to a distant family home', () => {
    const village = island.sites[island.landmarks.village]!.centre;
    const home = doorstep(island.buildings[island.familyHomeBuildingId]!);
    const road = traceMainRoad(island, island.playerStart, village, home);
    expect(road).not.toBeNull();
    expect(road!.length).toBeGreaterThanOrEqual(100);
    expect(road!.length).toBeLessThanOrEqual(200);
  });

  it('has a proper Main Street with sidewalks and street lamps', () => {
    const street = findMainStreet(island)!;
    expect(street.to - street.from + 1).toBeGreaterThanOrEqual(MINIMUM_MAIN_STREET_LENGTH);
    expect(countStreetLamps(island, street)).toBeGreaterThanOrEqual(MINIMUM_MAIN_STREET_LAMPS);
  });

  it('hides one ritual fragment in each of the four chapter locations', () => {
    const places = containersOf(island)
      .filter((spot) => spot.guaranteed.some((entry) => entry.item === 'ritual_fragment'))
      .map((spot) => island.sites[spot.siteId]!.kind).map((kind) => (kind === 'cemetery' ? 'church' : kind));
    expect(places.sort()).toEqual(['church', 'lighthouse', 'marsh_shrine', 'shipwreck']);
    expect(island.sites.filter((site) => site.kind === 'marsh_shrine')).toHaveLength(3);
  });

  it('makes the ritual site the most dangerous place', () => {
    const ritualSite = island.sites[island.landmarks.ritualSite]!;
    for (const site of island.sites) if (site !== ritualSite) expect(site.danger).toBeLessThan(ritualSite.danger);
  });

  it('keeps paths and planks clear of scenery', () => {
    const allowedTiles = new Set(island.interactables.map((spot) => tileOf(spot.tile)));
    for (const lamp of island.props.filter((prop) => prop.kind === 'lamppost')) allowedTiles.add(tileOf(lamp));
    for (const tile of footprintTiles(VEHICLE_FOOTPRINT, island.playerCar.x, island.playerCar.y, island.playerCar.rotation)) {
      allowedTiles.add(tileOf(tile));
    }
    for (const ramp of devicesOf(island, 'ferry_ramp')) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        allowedTiles.add(tileIndex(size, ramp.tile.x + dx, ramp.tile.y + dy));
      }
    }
    for (let tile = 0; tile < size * size; tile++) {
      const isFootway = island.terrain[tile] === Terrain.Path || island.terrain[tile] === Terrain.Planks;
      if (isFootway && island.blocked[tile] === 1) expect(allowedTiles.has(tile)).toBe(true);
    }
  });

  it('keeps forests passable', () => {
    let forestTiles = 0;
    let blockedForestTiles = 0;
    island.terrain.forEach((terrain, tile) => {
      if (terrain !== Terrain.Forest) return;
      forestTiles++;
      blockedForestTiles += island.blocked[tile]!;
    });
    expect(forestTiles).toBeGreaterThan(1500);
    expect(blockedForestTiles / forestTiles).toBeLessThan(0.36);
  });

  it('rarely has tall steps between walkable tiles', () => {
    let steps = 0;
    let tallSteps = 0;
    for (let tile = 0; tile < size * (size - 1); tile++) {
      for (const neighbour of [tile + 1, tile + size]) {
        if (reachable[tile] === 0 || reachable[neighbour] === 0) continue;
        steps++;
        if (Math.abs(island.elevation[tile]! - island.elevation[neighbour]!) > 0.6) tallSteps++;
      }
    }
    expect(tallSteps / steps).toBeLessThan(0.01);
  });

  it('keeps every prop on the map and no interactable in a doorway or sharing a tile', () => {
    for (const prop of island.props) {
      expect(prop.x >= 0 && prop.y >= 0 && prop.x < size && prop.y < size).toBe(true);
    }
    const doorTiles = new Set([...island.buildings.map((building) => building.door), ...island.innerDoors.map((door) => door.tile)].map(tileOf));
    const spotTiles = island.interactables.map((spot) => tileOf(spot.tile));
    expect(spotTiles.some((tile) => doorTiles.has(tile))).toBe(false);
    expect(new Set(spotTiles).size).toBe(spotTiles.length);
  });

  it('puts the story\'s devices where the story expects them', () => {
    const { landmarks } = island;
    expect(devicesOf(island, 'generator').map((device) => device.siteId).sort())
      .toEqual([landmarks.lighthouse, landmarks.radioTower].sort());
    expect(devicesOf(island, 'uncle_desk')[0]!.buildingId).toBe(island.familyHomeBuildingId);
    expect(devicesOf(island, 'grave')[0]!.siteId).toBe(landmarks.cemetery);
    expect(devicesOf(island, 'ritual_altar')[0]!.siteId).toBe(landmarks.ritualSite);
    expect(devicesOf(island, 'rune_stone').map((stone) => stone.glyph).sort()).toEqual([0, 1, 2, 3, 4]);
    expect([...island.runeOrder].sort()).toEqual([0, 1, 2, 3, 4]);
  });

  it('never padlocks a container that holds a guaranteed item', () => {
    const holders = containersOf(island).filter((spot) => spot.guaranteed.length > 0);
    // Only the chapters' own code locks are allowed; their chains are checked by the validator.
    for (const holder of holders) expect(holder.lock?.type).not.toBe('key');
  });
});

describe('findIslandProblems', () => {
  it('notices a car that can be walked through and an invisible wall', () => {
    const island = generateIsland('marrow');
    island.blocked[tileIndex(island.size, Math.floor(island.playerCar.x), Math.floor(island.playerCar.y))] = 0;
    const grass = island.terrain.findIndex((terrain, tile) => terrain === Terrain.Grass && island.blocked[tile] === 0);
    island.blocked[grass] = 1;
    const problems = findIslandProblems(island);
    expect(problems.some((problem) => problem.includes('car can be walked through'))).toBe(true);
    expect(problems.some((problem) => problem.startsWith('something invisible blocks'))).toBe(true);
  });

  it('notices a gap in the main road', () => {
    const island = generateIsland('marrow');
    const { x, y } = island.sites[island.landmarks.village]!.centre;
    for (let row = y - 3; row <= y + 3; row++) {
      for (let column = x - 60; column <= x + 60; column++) {
        const tile = tileIndex(island.size, column, row);
        if (island.terrain[tile] === Terrain.Road) island.terrain[tile] = Terrain.Grass;
      }
    }
    expect(findIslandProblems(island)).not.toEqual([]);
  });

  it('notices when a key is locked behind itself', () => {
    const island = generateIsland('marrow');
    const church = island.buildings.find((building) => building.kind === 'church')!;
    const holder = containersOf(island).find((spot) => spot.guaranteed.some((entry) => entry.item === 'church_key'))!;
    holder.guaranteed = holder.guaranteed.filter((entry) => entry.item !== 'church_key');
    containersOf(island).find((spot) => spot.buildingId === church.id)!.guaranteed.push({ item: 'church_key', quantity: 1 });
    expect(findIslandProblems(island).some((problem) => problem.startsWith('church_key'))).toBe(true);
  });

  it('notices when a building is walled off', () => {
    const island = generateIsland('marrow');
    const { door } = island.buildings[0]!;
    island.blocked[tileIndex(island.size, door.x, door.y)] = 1;
    expect(findIslandProblems(island)).not.toEqual([]);
  });
});

describe('things the player is sent to find, over many islands', () => {
  const islands = Array.from({ length: 40 }, (_, index) => generateIsland(`play-${index + 1}`));

  it('lie where their site is marked, as do the papers of every chapter', () => {
    for (const island of islands) {
      for (const spot of containersOf(island).filter(({ guaranteed }) => guaranteed.length > 0)) {
        expect(liesInItsSite(island.sites, spot), `${island.seed}: ${spot.guaranteed.map(({ item }) => item).join()} in ${spot.id}`).toBe(true);
      }
      for (const { id, notes } of chapterLayouts(island)) {
        expect(notes.length, `${island.seed}: ${id}`).toBeGreaterThanOrEqual(papersAtThePlace(id));
        for (const note of notes) expect(liesInItsSite(island.sites, note), `${island.seed}: ${id} paper ${note.id}`).toBe(true);
      }
    }
  });

  it('include parts enough for a radio set, some at the station and some in the shop', () => {
    for (const island of islands) {
      for (const part of ['electronics', 'wire'] as const) {
        const holding = containersOf(island).filter(({ guaranteed }) => guaranteed.some(({ item }) => item === part));
        const count = (accept: (spot: ContainerSpot) => boolean): number => holding.filter(accept)
          .flatMap(({ guaranteed }) => guaranteed).filter(({ item }) => item === part).reduce((total, { quantity }) => total + quantity, 0);
        expect(count(() => true), `${island.seed} ${part}`).toBeGreaterThanOrEqual(8);
        expect(count((spot) => spot.siteId === island.landmarks.radioTower), `${island.seed} ${part}`).toBeGreaterThanOrEqual(3);
        expect(count((spot) => spot.buildingId !== null && island.buildings[spot.buildingId]!.kind === 'shop'), `${island.seed} ${part}`).toBeGreaterThanOrEqual(2);
        expect(holding.every((spot) => spot.lock === null), `${island.seed} ${part}`).toBe(true);
      }
    }
  });
});

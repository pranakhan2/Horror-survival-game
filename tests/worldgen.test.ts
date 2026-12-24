/**
 * Proves that generated islands are deterministic, varied, and always playable.
 */
import { describe, expect, it } from 'vitest';
import { distance, tileIndex } from '../src/core/grid';
import { ContainerSpot, DeviceSpot, IslandData, Terrain } from '../src/world/types';
import { generateIsland } from '../src/worldgen';
import { findReachableTiles, hasReachableNeighbour } from '../src/worldgen/repair';
import { findIslandProblems } from '../src/worldgen/validate';

const SEEDS = ['marrow', 'innsmouth', 'kingsport', 'devil-reef', 'arkham', '1928', '', 'fog', 'third-oath', 'dunwich'];
/** Generous, to allow for slow or busy test machines. */
const MAXIMUM_GENERATION_MILLISECONDS = 1500;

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

  it('is ringed by at least six tiles of deep water', () => {
    for (let along = 0; along < size; along++) {
      for (let inward = 0; inward < 6; inward++) {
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

  it('puts the family home on the far side of the island from the dock', () => {
    const dock = island.sites[island.landmarks.ferryDock]!.centre;
    const home = island.sites[island.landmarks.familyHome]!.centre;
    const village = island.sites[island.landmarks.village]!.centre;
    expect(distance(dock, home)).toBeGreaterThan(75);
    expect(distance(dock, home)).toBeGreaterThan(distance(dock, village));
  });

  it('makes the ritual site the most dangerous place', () => {
    const ritualSite = island.sites[island.landmarks.ritualSite]!;
    for (const site of island.sites) if (site !== ritualSite) expect(site.danger).toBeLessThan(ritualSite.danger);
  });

  it('keeps roads, paths and planks clear of scenery', () => {
    const interactableTiles = new Set(island.interactables.map((spot) => tileOf(spot.tile)));
    const lampTiles = new Set(island.props.filter((prop) => prop.kind === 'lamppost').map(tileOf));
    for (let tile = 0; tile < size * size; tile++) {
      const terrain = island.terrain[tile];
      const isRoute = terrain === Terrain.Road || terrain === Terrain.Path || terrain === Terrain.Planks;
      if (isRoute && island.blocked[tile] === 1) expect(interactableTiles.has(tile) || lampTiles.has(tile)).toBe(true);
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
    const doorTiles = new Set(island.buildings.map((building) => tileOf(building.door)));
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

  it('never puts a guaranteed item behind a lock', () => {
    const holders = containersOf(island).filter((spot) => spot.guaranteed.length > 0);
    for (const holder of holders) expect(holder.lock).toBeNull();
  });
});

describe('findIslandProblems', () => {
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

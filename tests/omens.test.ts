/** The walk to the uncle's house: how much is seen on it, how far apart, and that it makes sense where it is seen. */
import { beforeAll, describe, expect, it } from 'vitest';
import { GridPoint, distance } from '../src/core/grid';
import { findPath } from '../src/core/pathfinding';
import { Game } from '../src/game/game';
import type { Omen } from '../src/sim/events';
import { setPlayerDestination, stopPlayer } from '../src/sim/gameplay';
import { shareOfWay, tilesLeft } from '../src/sim/omens/journey';
import { lookAround, terrainAt } from '../src/sim/omens/staging/surroundings';
import { CROSSING_AHEAD_TILES, isCover } from '../src/sim/omens/staging/crossing';
import { FIGURE_TILES } from '../src/sim/omens/staging/figures';
import {
  FIRST_STRETCH_TILES, LEAST_QUIET_SECONDS, LEAST_QUIET_TILES, LEAST_SECONDS_BETWEEN_SHARP, LEAST_TILES_BETWEEN_SHARP,
  MOST_OMENS_BEFORE_FIRST_FIGHT, MOST_SHARP_OMENS_BEFORE_FIRST_FIGHT, SILENT_TILES_BEFORE_HOUSE,
} from '../src/sim/omens/tuning';
import { buildingAtTile, hasLineOfSight, isWalkable } from '../src/sim/queries';
import { Terrain } from '../src/world/types';

const SEEDS = ['walk-0', 'walk-1', 'walk-2', 'walk-3', 'walk-4', 'walk-5'];
const TICK_SECONDS = 0.1;
/** Each tap of the walking player asks for this many tiles of road. */
const TILES_PER_TAP = 15;

interface Sighting {
  omen: Omen;
  seconds: number;
  tilesWalked: number;
  /** Where the player was, and what was wrong with the place, if anything. */
  from: GridPoint;
  complaint: string | null;
}

/** Someone who follows the road from the ferry to the house, a tap at a time. */
class Walker {
  readonly sightings: Sighting[] = [];
  seconds = 0;
  tilesWalked = 0;

  constructor(public game: Game) {
    this.listen();
  }

  private listen(): void {
    const { events, island, state } = this.game;
    events.on('playerArrived', () => { this.tilesWalked++; });
    events.on('omen', (omen) => {
      expect(state.combat).toBeNull();
      this.sightings.push({
        omen, seconds: this.seconds, tilesWalked: this.tilesWalked, from: { ...state.player.tile }, complaint: complaintAbout(this.game, omen),
      });
      expect(tilesLeft(island, state.player.tile)).not.toBeNull();
    });
  }

  /** Puts the game away and takes it out again. */
  saveAndLoad(): void {
    this.game = Game.resume(this.game.save());
    this.listen();
  }

  wait(seconds: number): void {
    for (let elapsed = 0; elapsed < seconds; elapsed += TICK_SECONDS) {
      this.game.update(TICK_SECONDS);
      this.seconds += TICK_SECONDS;
    }
  }

  walkTo(goal: GridPoint): void {
    setPlayerDestination(this.game.context, goal);
    for (let tick = 0; tick < 400 && this.game.state.player.path.length > 0; tick++) this.wait(TICK_SECONDS);
  }

  walkRoad(options: { restSeconds?: number; until?: number } = {}): void {
    const road = roadToHouse(this.game);
    for (let next = TILES_PER_TAP; next < road.length + TILES_PER_TAP; next += TILES_PER_TAP) {
      if (shareOfWay(this.game.island, this.game.state.player.tile) >= (options.until ?? 1)) return;
      this.walkTo(road[Math.min(next, road.length) - 1]!);
      this.wait(options.restSeconds ?? 0);
    }
  }
}

function roadToHouse({ context, island, state }: Game): GridPoint[] {
  const ways: readonly Terrain[] = [Terrain.Road, Terrain.Planks, Terrain.Path, Terrain.Pavement];
  return findPath(state.player.tile, island.buildings[island.familyHomeBuildingId]!.door, {
    size: island.size, stopWithin: 1,
    costOf: (x, y) => (!isWalkable(context, x, y) ? Infinity : ways.includes(terrainAt(island, { x, y })) ? 1 : 3),
  })!;
}

/** What is wrong with where an omen was put, or null. */
function complaintAbout({ context, island, state }: Game, { kind, tile, towards }: Omen): string | null {
  const here = state.player.tile;
  const isWater = (at: GridPoint): boolean => [Terrain.DeepWater, Terrain.ShallowWater].includes(terrainAt(island, at));
  const away = tile ? distance(here, tile) : 0;
  const isSeen = tile !== null && hasLineOfSight(island, here, tile);
  if (kind !== 'whisper_close' && !tile) return 'has no place';
  switch (kind) {
    case 'figure_in_fog':
      if (!isSeen || away < FIGURE_TILES.min || away > FIGURE_TILES.max) return 'figure out of sight or within reach';
      return isWalkable(context, tile!.x, tile!.y) && buildingAtTile(island, tile!) < 0 && terrainAt(island, tile!) !== Terrain.Road ? null : 'figure badly placed';
    case 'crossing': {
      const scene = lookAround(context);
      if (!towards || !isCover(scene, tile!) || !isCover(scene, towards)) return 'crossing without cover';
      const steps = Math.max(Math.abs(towards.x - tile!.x), Math.abs(towards.y - tile!.y));
      const run = Array.from({ length: steps + 1 }, (_, step) => ({
        x: tile!.x + Math.round(((towards.x - tile!.x) * step) / steps), y: tile!.y + Math.round(((towards.y - tile!.y) * step) / steps),
      }));
      const ahead = run.some((at) => [Terrain.Road, Terrain.Path].includes(terrainAt(island, at)) && hasLineOfSight(island, here, at)
        && distance(here, at) >= CROSSING_AHEAD_TILES.min && distance(here, at) <= CROSSING_AHEAD_TILES.max);
      return ahead ? null : 'crossing not on the road ahead';
    }
    case 'watcher_at_window': {
      const building = island.buildings[buildingAtTile(island, tile!)];
      return building && building.id !== island.familyHomeBuildingId && !building.ruined && isSeen ? null : 'watcher in no fit house';
    }
    case 'shape_in_water': return isWater(tile!) && towards && isWater(towards) && isSeen ? null : 'shape on dry land';
    case 'birds_rise': {
      const fromTree = island.props.some((prop) => Math.floor(prop.x) === tile!.x && Math.floor(prop.y) === tile!.y);
      return fromTree || terrainAt(island, tile!) === Terrain.Beach ? null : 'birds from nowhere';
    }
    case 'lamps_flicker':
      return island.props.some((prop) => prop.kind === 'lamppost' && Math.floor(prop.x) === tile!.x && Math.floor(prop.y) === tile!.y) ? null : 'no lamp';
    case 'door_slams': return island.buildings.some(({ door }) => door.x === tile!.x && door.y === tile!.y) ? null : 'no door';
    case 'bell_tolls': return island.buildings[buildingAtTile(island, tile!)]?.kind === 'church' ? null : 'no church';
    case 'footsteps_behind': return state.player.path.length === 0 && isWalkable(context, tile!.x, tile!.y) ? null : 'steps under a walking player';
    case 'distant_cry': return away > 20 ? null : 'cry too near';
    case 'whisper_close': return null;
  }
}

describe.each([['without stopping', 0], ['with a look about at every turn', 8]])('the walk to the house, %s', (_, restSeconds) => {
  let walks: { seed: string; walker: Walker; whole: number }[];
  beforeAll(() => {
    walks = SEEDS.map((seed) => {
      const walker = new Walker(Game.startNew(seed));
      const whole = tilesLeft(walker.game.island, walker.game.island.playerStart)!;
      walker.walkRoad({ restSeconds });
      return { seed, walker, whole };
    });
  }, 120_000);

  it('shows something, but no more than is allowed', () => {
    for (const { seed, walker: { sightings } } of walks) {
      expect(sightings.length, seed).toBeGreaterThanOrEqual(3);
      expect(sightings.length, seed).toBeLessThanOrEqual(MOST_OMENS_BEFORE_FIRST_FIGHT);
      const sharp = sightings.filter(({ omen }) => omen.intensity === 'sharp').length;
      expect(sharp, seed).toBeGreaterThanOrEqual(1);
      expect(sharp, seed).toBeLessThanOrEqual(MOST_SHARP_OMENS_BEFORE_FIRST_FIGHT);
    }
  });

  it('leaves quiet between them, and more between the sharp ones', () => {
    for (const { seed, walker: { sightings } } of walks) {
      expectSpacing(seed, sightings, LEAST_QUIET_SECONDS, LEAST_QUIET_TILES);
      expectSpacing(seed, sightings.filter(({ omen }) => omen.intensity === 'sharp'), LEAST_SECONDS_BETWEEN_SHARP, LEAST_TILES_BETWEEN_SHARP);
    }
  });

  it('is silent at first, and again before the house', () => {
    for (const { seed, whole, walker: { game, sightings } } of walks) {
      for (const { tilesWalked, from } of sightings) {
        expect(tilesWalked, seed).toBeGreaterThanOrEqual(FIRST_STRETCH_TILES);
        const left = tilesLeft(game.island, from)!;
        expect(left, seed).toBeGreaterThan(SILENT_TILES_BEFORE_HOUSE);
        expect(left / whole, seed).toBeGreaterThan(0.19);
      }
    }
  });

  it('only turns sharp in its later part', () => {
    for (const { seed, whole, walker: { game, sightings } } of walks) {
      for (const { omen, from } of sightings) {
        if (omen.intensity === 'sharp') expect(tilesLeft(game.island, from)! / whole, seed).toBeLessThan(0.5);
      }
    }
  });

  it('puts everything where it could be', () => {
    for (const { seed, walker: { sightings } } of walks) {
      expect(sightings.map(({ complaint }) => complaint).filter(Boolean), seed).toEqual([]);
    }
  });
});

function expectSpacing(seed: string, sightings: readonly Sighting[], seconds: number, tiles: number): void {
  for (const [index, { seconds: at, tilesWalked }] of sightings.entries()) {
    const before = sightings[index - 1];
    if (!before) continue;
    expect(at - before.seconds, seed).toBeGreaterThanOrEqual(seconds - TICK_SECONDS * 2);
    expect(tilesWalked - before.tilesWalked, seed).toBeGreaterThanOrEqual(tiles);
  }
}

describe('across the islands', () => {
  it('something crosses the road on most of them', () => {
    const crossed = SEEDS.filter((seed) => {
      const walker = new Walker(Game.startNew(seed));
      walker.walkRoad();
      return walker.sightings.some(({ omen }) => omen.kind === 'crossing');
    });
    expect(crossed.length).toBeGreaterThanOrEqual(SEEDS.length / 2);
  }, 60_000);

  it('the same seed and the same steps bring the same omens', () => {
    const [one, other] = [1, 2].map(() => {
      const walker = new Walker(Game.startNew(SEEDS[0]!));
      walker.walkRoad({ restSeconds: 3 });
      return walker.sightings;
    });
    expect(one).toEqual(other);
  }, 60_000);

  it('a game saved half way goes on where it left off, and repeats nothing', () => {
    const through = new Walker(Game.startNew(SEEDS[1]!));
    through.walkRoad({ until: 0.5 });
    const before = through.sightings.length;
    expect(before).toBeGreaterThan(0);
    const flagsBefore = { ...through.game.state.flags };
    through.saveAndLoad();
    expect(through.game.state.flags).toEqual(flagsBefore);
    through.wait(20);
    expect(through.sightings).toHaveLength(before);
    through.walkRoad();
    expect(through.sightings.length).toBeGreaterThan(before);
    expectSpacing(SEEDS[1]!, through.sightings, LEAST_QUIET_SECONDS, LEAST_QUIET_TILES);
    expect(through.sightings.length).toBeLessThanOrEqual(MOST_OMENS_BEFORE_FIRST_FIGHT);
  }, 60_000);

  it('someone who only stands on the road is left in peace', () => {
    const walker = new Walker(Game.startNew(SEEDS[2]!));
    walker.walkRoad({ until: 0.25 });
    stopPlayer(walker.game.context);
    const before = walker.sightings.length;
    walker.wait(180);
    expect(walker.sightings.length - before).toBeLessThanOrEqual(1);
  }, 60_000);
});

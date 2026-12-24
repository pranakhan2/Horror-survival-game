/**
 * Connects a game to the audio director: creates the director for the game's
 * events and works out, each frame, what the player's surroundings should sound like.
 */
import { AudioConditions, AudioDirector, TerrainUnderfoot, createAudioDirector } from '../audio';
import { distance, tileIndex } from '../core/grid';
import { buildingAtTile, minuteOfDay } from '../sim/queries';
import { IslandData, Terrain } from '../world/types';
import type { Game } from './game';

/** Beyond this many tiles from open water the sea can no longer be heard. */
const SEA_HEARING_DISTANCE = 14;
/** Beyond this many tiles the ritual site's presence fades from the sound. */
const RITUAL_HEARING_DISTANCE = 22;

const SOUND_OF_TERRAIN: Record<Terrain, TerrainUnderfoot> = {
  [Terrain.DeepWater]: 'marsh',
  [Terrain.ShallowWater]: 'marsh',
  [Terrain.Beach]: 'sand',
  [Terrain.Grass]: 'grass',
  [Terrain.Forest]: 'wood',
  [Terrain.Marsh]: 'marsh',
  [Terrain.Rock]: 'stone',
  [Terrain.Cliff]: 'stone',
  [Terrain.Road]: 'road',
  [Terrain.Path]: 'road',
  [Terrain.Farmland]: 'grass',
  [Terrain.Planks]: 'floor',
  [Terrain.Floor]: 'floor',
};

/**
 * For every tile, how many tiles away the nearest sea is (capped at the hearing
 * distance). Computed once per island with a breadth-first sweep from the water.
 */
function measureDistanceToSea(island: IslandData): Uint8Array {
  const { size, terrain } = island;
  const distanceToSea = new Uint8Array(size * size).fill(SEA_HEARING_DISTANCE);
  let frontier: number[] = [];
  for (let index = 0; index < terrain.length; index++) {
    if (terrain[index] === Terrain.DeepWater || terrain[index] === Terrain.ShallowWater) {
      distanceToSea[index] = 0;
      frontier.push(index);
    }
  }
  for (let steps = 1; steps < SEA_HEARING_DISTANCE && frontier.length > 0; steps++) {
    const next: number[] = [];
    for (const index of frontier) {
      const x = index % size;
      const y = (index - x) / size;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const neighbour = tileIndex(size, nx, ny);
        if (distanceToSea[neighbour]! <= steps) continue;
        distanceToSea[neighbour] = steps;
        next.push(neighbour);
      }
    }
    frontier = next;
  }
  return distanceToSea;
}

export interface GameAudio {
  director: AudioDirector;
  /** Call once per frame, before the simulation advances, so footsteps use the ground the player is on. */
  update(deltaSeconds: number): void;
}

export function createGameAudio(game: Game): GameAudio {
  const { island } = game;
  const distanceToSea = measureDistanceToSea(island);
  const ritualCentre = island.sites[island.landmarks.ritualSite]!.centre;

  const director = createAudioDirector(game.events, {
    deviceKind: (interactableId) => {
      const interactable = island.interactables[interactableId];
      return interactable?.type === 'device' ? interactable.kind : null;
    },
  });

  const currentConditions = (): AudioConditions => {
    const { player, combat } = game.state;
    const here = tileIndex(island.size, player.tile.x, player.tile.y);
    return {
      hourOfDay: minuteOfDay(game.state) / 60,
      sanity: player.sanity / player.maxSanity,
      inCombat: combat !== null,
      indoors: buildingAtTile(island, player.tile) >= 0,
      nearSea: 1 - distanceToSea[here]! / SEA_HEARING_DISTANCE,
      nearRitualSite: Math.max(0, 1 - distance(player.tile, ritualCentre) / RITUAL_HEARING_DISTANCE),
      moving: player.path.length > 0,
      terrainUnderfoot: SOUND_OF_TERRAIN[island.terrain[here] as Terrain],
    };
  };

  return {
    director,
    update: (deltaSeconds) => director.update(currentConditions(), deltaSeconds),
  };
}

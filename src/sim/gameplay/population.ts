/**
 * Which of the island's monsters are really there. Gentler levels leave some
 * spawn points empty, beginning with those along the player's first walk.
 */
import { GridPoint, distance } from '../../core/grid';
import { Rng } from '../../core/rng';
import type { IslandData, MonsterSpawn } from '../../world/types';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import { POPULATION_JITTER_TILES } from './tuning';

/**
 * The spawns to populate, in their original order. Depends only on the seed, the
 * island and the difficulty. The Unravelled is always among them.
 */
export function chooseMonsterSpawns(context: SimContext): MonsterSpawn[] {
  const { island, state } = context;
  const rng = new Rng(state.seed).fork('monster population');
  const expendable = island.monsterSpawns
    .map((spawn) => ({
      spawn,
      // A little jitter keeps the thinning from drawing a clean line around the road.
      priority: distanceFromFirstWalk(island, spawn.tile) + rng.range(0, POPULATION_JITTER_TILES),
    }))
    .filter(({ spawn }) => spawn.kind !== 'unraveled')
    .sort((a, b) => a.priority - b.priority);
  const wantedTotal = Math.round(island.monsterSpawns.length * difficultyOf(state).monsterPopulation);
  const dropped = new Set(expendable.slice(0, island.monsterSpawns.length - wantedTotal).map(({ spawn }) => spawn));
  return island.monsterSpawns.filter((spawn) => !dropped.has(spawn));
}

/** Tiles from the way most players take first: dock to village to family home. */
function distanceFromFirstWalk(island: IslandData, tile: GridPoint): number {
  const { ferryDock, village, familyHome } = island.landmarks;
  const stops = [ferryDock, village, familyHome].map((siteId) => island.sites[siteId]!.centre);
  return Math.min(distanceToSegment(tile, stops[0]!, stops[1]!), distanceToSegment(tile, stops[1]!, stops[2]!));
}

function distanceToSegment(point: GridPoint, start: GridPoint, end: GridPoint): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const along = lengthSquared === 0 ? 0 : ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared;
  const clamped = Math.min(1, Math.max(0, along));
  return distance(point, { x: start.x + dx * clamped, y: start.y + dy * clamped });
}

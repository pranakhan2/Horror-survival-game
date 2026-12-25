/** Where the player is, which way he is going, and what can be seen from there: what every omen is placed by. */
import { GridPoint, distance, inBounds, tileIndex } from '../../../core/grid';
import { Building, IslandData, PropKind, Terrain } from '../../../world/types';
import type { SimContext } from '../../context';
import { buildingAtTile, hasLineOfSight, isWalkable, occupantOf } from '../../queries';

/** Beyond this many tiles a thing is lost in the fog. */
export const LIMIT_OF_SIGHT_TILES = 12;
/** Heading is judged by the way the next few steps lead, not by the next one alone. */
const HEADING_STEPS = 6;

export interface Surroundings {
  context: SimContext;
  island: IslandData;
  /** Where the player stands. */
  here: GridPoint;
  /** Unit vector the way he is going, or facing when he is standing. */
  heading: GridPoint;
  isIndoors: boolean;
}

export function lookAround(context: SimContext): Surroundings {
  const { island, state: { player } } = context;
  return { context, island, here: player.tile, heading: headingOf(context), isIndoors: buildingAtTile(island, player.tile) >= 0 };
}

function headingOf({ state: { player } }: SimContext): GridPoint {
  const goal = player.path[Math.min(HEADING_STEPS, player.path.length) - 1];
  if (goal && distance(goal, player.tile) > 0) return unitVector(player.tile, goal);
  return { x: Math.sin(player.facing), y: Math.cos(player.facing) };
}

export function unitVector(from: GridPoint, to: GridPoint): GridPoint {
  const length = distance(from, to) || 1;
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}

/** How nearly a tile lies along the player's way: 1 dead ahead, 0 square to the side, -1 behind. */
export function aheadness({ here, heading }: Surroundings, tile: GridPoint): number {
  const towards = unitVector(here, tile);
  return towards.x * heading.x + towards.y * heading.y;
}

export function terrainAt(island: IslandData, { x, y }: GridPoint): Terrain {
  return inBounds(island.size, x, y) ? island.terrain[tileIndex(island.size, x, y)]! : Terrain.DeepWater;
}

export function isOpaque(island: IslandData, { x, y }: GridPoint): boolean {
  return inBounds(island.size, x, y) && island.opaque[tileIndex(island.size, x, y)] === 1;
}

export function canSee({ island, here }: Surroundings, tile: GridPoint): boolean {
  return hasLineOfSight(island, here, tile);
}

/** Whether something could stand on a tile out of doors, with nobody there already. */
export function isFreeOutdoors({ context, island }: Surroundings, tile: GridPoint): boolean {
  return isWalkable(context, tile.x, tile.y) && buildingAtTile(island, tile) < 0 && occupantOf(context.state, tile) === null;
}

/** Every tile between two distances of the player that passes a test, in reading order. */
export function tilesAround({ island, here }: Surroundings, range: { min: number; max: number }, accept: (tile: GridPoint) => boolean): GridPoint[] {
  const found: GridPoint[] = [];
  const reach = Math.ceil(range.max);
  for (let y = here.y - reach; y <= here.y + reach; y++) {
    for (let x = here.x - reach; x <= here.x + reach; x++) {
      const tile = { x, y };
      const away = distance(here, tile);
      if (away >= range.min && away <= range.max && inBounds(island.size, x, y) && accept(tile)) found.push(tile);
    }
  }
  return found;
}

/** The tiles under props of certain kinds between two distances of the player. */
export function propTiles({ island, here }: Surroundings, kinds: readonly PropKind[], range: { min: number; max: number }): GridPoint[] {
  return island.props
    .filter(({ kind }) => kinds.includes(kind))
    .map(({ x, y }) => ({ x: Math.floor(x), y: Math.floor(y) }))
    .filter((tile) => distance(here, tile) >= range.min && distance(here, tile) <= range.max);
}

/** Whole houses with nobody in them, other than the uncle's. */
export function emptyBuildings({ context, island }: Surroundings): Building[] {
  const { fortifications, survivors } = context.state;
  const occupied = new Set(survivors.filter(({ status }) => status !== 'dead' && status !== 'missing').map(({ tile }) => buildingAtTile(island, tile)));
  return island.buildings.filter(({ id, kind, ruined }) =>
    !ruined && kind !== 'crypt' && kind !== 'ruin' && id !== island.familyHomeBuildingId && !occupied.has(id) && !fortifications[id]);
}

/** One of several, or null when there are none. The dice are thrown only when there is a choice to make. */
export function chooseOne<Choice>({ context }: Surroundings, choices: readonly Choice[]): Choice | null {
  if (choices.length === 0) return null;
  return choices.length === 1 ? choices[0]! : context.rng.pick(choices);
}

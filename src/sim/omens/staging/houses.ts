/** What empty houses do: a face at a window, a door shutting, the bell of the church. */
import { GridPoint, distance, rectCentre } from '../../../core/grid';
import { Building, BuildingKind, Terrain } from '../../../world/types';
import type { Placement } from './index';
import { Surroundings, canSee, chooseOne, emptyBuildings, terrainAt } from './surroundings';

export const WINDOW_TILES = { min: 3, max: 9 };
export const DOOR_TILES = { min: 3, max: 10 };
/** A window beside the road has some of it within this many tiles. */
const BESIDE_ROAD_TILES = 5;
const STREETS: readonly Terrain[] = [Terrain.Road, Terrain.Pavement];
const HOUSES_WITH_WINDOWS: readonly BuildingKind[] = ['house', 'shop', 'tavern', 'cabin', 'ferry_office'];

export function stageWatcher(scene: Surroundings): Placement | null {
  if (scene.isIndoors) return null;
  const windows = emptyBuildings(scene).filter(({ kind }) => HOUSES_WITH_WINDOWS.includes(kind)).flatMap((building) => windowsInView(scene, building));
  const tile = chooseOne(scene, windows);
  return tile && { tile, towards: null };
}

/** Stretches of outer wall, away from corners and the door, that the player can see and that look on to a street. */
function windowsInView(scene: Surroundings, { footprint, door }: Building): GridPoint[] {
  const { x, y, w, h } = footprint;
  const walls: { tile: GridPoint; outside: GridPoint }[] = [];
  for (let along = x + 1; along < x + w - 1; along++) {
    walls.push({ tile: { x: along, y }, outside: { x: along, y: y - 1 } }, { tile: { x: along, y: y + h - 1 }, outside: { x: along, y: y + h } });
  }
  for (let along = y + 1; along < y + h - 1; along++) {
    walls.push({ tile: { x, y: along }, outside: { x: x - 1, y: along } }, { tile: { x: x + w - 1, y: along }, outside: { x: x + w, y: along } });
  }
  return walls.filter(({ tile, outside }) => {
    const away = distance(tile, scene.here);
    const facesPlayer = distance(outside, scene.here) < away;
    return away >= WINDOW_TILES.min && away <= WINDOW_TILES.max && facesPlayer && distance(tile, door) > 1
      && canSee(scene, tile) && isBesideStreet(scene, tile);
  }).map(({ tile }) => tile);
}

function isBesideStreet({ island }: Surroundings, tile: GridPoint): boolean {
  for (let dy = -BESIDE_ROAD_TILES; dy <= BESIDE_ROAD_TILES; dy++) {
    for (let dx = -BESIDE_ROAD_TILES; dx <= BESIDE_ROAD_TILES; dx++) {
      if (STREETS.includes(terrainAt(island, { x: tile.x + dx, y: tile.y + dy }))) return true;
    }
  }
  return false;
}

/** A door in a house with nobody in it; one the player can see, for choice. */
export function stageDoor(scene: Surroundings): Placement | null {
  if (scene.isIndoors) return null;
  const doors = emptyBuildings(scene).map(({ door }) => door).filter((door) => {
    const away = distance(door, scene.here);
    return away >= DOOR_TILES.min && away <= DOOR_TILES.max;
  });
  const inView = doors.filter((door) => canSee(scene, door));
  const tile = chooseOne(scene, inView.length > 0 ? inView : doors);
  return tile && { tile, towards: null };
}

export function stageBell({ island }: Surroundings): Placement | null {
  const church = island.buildings.find(({ kind }) => kind === 'church');
  return church ? { tile: rectCentre(church.footprint), towards: null } : null;
}

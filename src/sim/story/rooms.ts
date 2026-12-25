/**
 * Rooms behind doors that only the story opens. Works out in what order the doors of a
 * building can be reached, so that nothing the player needs first is shut in behind one
 * that opens last.
 */
import { GridPoint, NEIGHBOUR_STEPS, inBounds, tileIndex } from '../../core/grid';
import type { InnerDoor, Interactable, IslandData } from '../../world/types';

/** How many story doors must be open to reach a tile; tiles inside no such building are 0. */
interface RoomPlan {
  /** Story-locked doors in the order they can be come to, building by building. */
  doors: readonly InnerDoor[];
  /** By tile: how many doors of its building's order must be open. Absent means it cannot be reached at all. */
  depth: ReadonlyMap<number, number>;
}

const remembered = new WeakMap<IslandData, Map<number, RoomPlan>>();

function planOf(island: IslandData, buildingId: number): RoomPlan {
  const plans = remembered.get(island) ?? new Map<number, RoomPlan>();
  remembered.set(island, plans);
  const known = plans.get(buildingId) ?? planRooms(island, buildingId);
  plans.set(buildingId, known);
  return known;
}

/** Floods the building from its door, then opens the first shut door it has come to and floods again. */
function planRooms(island: IslandData, buildingId: number): RoomPlan {
  const building = island.buildings[buildingId]!;
  const indexOf = ({ x, y }: GridPoint): number => tileIndex(island.size, x, y);
  const doorsHere = island.innerDoors.filter((door) => door.buildingId === buildingId);
  const shut = new Map(doorsHere.filter((door) => door.storyLocked).map((door) => [indexOf(door.tile), door]));
  // A room with a key of its own is no part of the story's plan: it is left out as if it were walled up.
  const keyed = new Set(doorsHere.filter((door) => door.keyItem !== null).map((door) => indexOf(door.tile)));
  const doors: InnerDoor[] = [];
  const depth = new Map<number, number>();
  for (let next: InnerDoor | undefined, isFirst = true; isFirst || next; isFirst = false) {
    if (next) {
      doors.push(next);
      shut.delete(indexOf(next.tile));
    }
    const seen = new Set<number>();
    const queue: GridPoint[] = [building.door];
    next = undefined;
    for (const tile of queue) {
      const index = indexOf(tile);
      if (seen.has(index)) continue;
      seen.add(index);
      if (!depth.has(index)) depth.set(index, doors.length);
      for (const step of NEIGHBOUR_STEPS.slice(0, 4)) {
        const beside = { x: tile.x + step.x, y: tile.y + step.y };
        if (!inBounds(island.size, beside.x, beside.y) || island.buildingAt[indexOf(beside)] !== buildingId || keyed.has(indexOf(beside))) continue;
        if (shut.has(indexOf(beside))) next ??= shut.get(indexOf(beside));
        else if (island.blocked[indexOf(beside)] !== 1) queue.push(beside);
      }
    }
  }
  return { doors, depth };
}

/** The story-locked doors of a site's buildings, in the order they can be come to. */
export function storyDoorsAt(island: IslandData, siteIds: readonly number[]): InnerDoor[] {
  return island.buildings.filter((building) => siteIds.includes(building.siteId)).flatMap((building) => planOf(island, building.id).doors);
}

/** The story-locked doors that must stand open before a thing can be reached; empty for most things. */
export function doorsBefore(island: IslandData, thing: Pick<Interactable, 'tile' | 'buildingId'>): readonly InnerDoor[] {
  if (thing.buildingId === null || !island.innerDoors.some((door) => door.storyLocked && door.buildingId === thing.buildingId)) return [];
  const { doors, depth } = planOf(island, thing.buildingId);
  const beside = NEIGHBOUR_STEPS.map((step) => depth.get(tileIndex(island.size, thing.tile.x + step.x, thing.tile.y + step.y)))
    .filter((found): found is number => found !== undefined);
  return beside.length === 0 ? doors : doors.slice(0, Math.min(...beside));
}

/** Whether a room door that wants a key of its own shuts a thing in, all the story's doors being open. */
function isBehindKeyedDoor(island: IslandData, thing: Pick<Interactable, 'tile' | 'buildingId'>): boolean {
  const { buildingId } = thing;
  if (buildingId === null || !island.innerDoors.some((door) => door.keyItem !== null && door.buildingId === buildingId)) return false;
  const { depth } = planOf(island, buildingId);
  return !NEIGHBOUR_STEPS.some((step) => depth.has(tileIndex(island.size, thing.tile.x + step.x, thing.tile.y + step.y)));
}

/** Whether a thing can be got at from the start: no story door, room key or locked house in the way. */
export function isStoryReachable(island: IslandData, thing: Pick<Interactable, 'tile' | 'buildingId'>): boolean {
  if (doorsBefore(island, thing).length > 0 || isBehindKeyedDoor(island, thing)) return false;
  if (thing.buildingId === null) return true;
  const { keyItem } = island.buildings[thing.buildingId]!;
  return keyItem === null || keyItem === 'family_home_key';
}

/** Whether a chapter can count on the player reaching a thing once he has the key to the building. */
export function isEverReachable(island: IslandData, thing: Pick<Interactable, 'tile' | 'buildingId'>): boolean {
  return !isBehindKeyedDoor(island, thing);
}

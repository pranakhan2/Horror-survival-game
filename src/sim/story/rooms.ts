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
  /** Tiles that can be reached without the key to any room, the story's doors all being open. */
  keyless: ReadonlySet<number>;
}

const remembered = new WeakMap<IslandData, Map<number, RoomPlan>>();

function planOf(island: IslandData, buildingId: number): RoomPlan {
  const plans = remembered.get(island) ?? new Map<number, RoomPlan>();
  remembered.set(island, plans);
  const known = plans.get(buildingId) ?? planRooms(island, buildingId);
  plans.set(buildingId, known);
  return known;
}

/** Floods the building from its door, then opens the first shut door it has come to and floods again. Whoever comes with a room's key is let through. */
function planRooms(island: IslandData, buildingId: number): RoomPlan {
  const indexOf = ({ x, y }: GridPoint): number => tileIndex(island.size, x, y);
  const doorsHere = island.innerDoors.filter((door) => door.buildingId === buildingId);
  const shut = new Map(doorsHere.filter((door) => door.storyLocked).map((door) => [indexOf(door.tile), door]));
  const keyed = new Set(doorsHere.filter((door) => door.keyItem !== null).map((door) => indexOf(door.tile)));
  const doors: InnerDoor[] = [];
  const depth = new Map<number, number>();
  for (;;) {
    const { reached, stoppedAt } = flood(island, buildingId, new Set(shut.keys()));
    for (const index of reached) if (!depth.has(index)) depth.set(index, doors.length);
    const next = stoppedAt === undefined ? undefined : shut.get(stoppedAt);
    if (!next) break;
    doors.push(next);
    shut.delete(stoppedAt!);
  }
  return { doors, depth, keyless: flood(island, buildingId, keyed).reached };
}

/** Every tile of a building that can be walked to from its front door, and the first of the closed tiles come upon. */
function flood(island: IslandData, buildingId: number, closed: ReadonlySet<number>): { reached: Set<number>; stoppedAt: number | undefined } {
  const reached = new Set<number>();
  let stoppedAt: number | undefined;
  const queue: GridPoint[] = [island.buildings[buildingId]!.door];
  for (const tile of queue) {
    const index = tileIndex(island.size, tile.x, tile.y);
    if (reached.has(index)) continue;
    reached.add(index);
    for (const step of NEIGHBOUR_STEPS.slice(0, 4)) {
      const beside = { x: tile.x + step.x, y: tile.y + step.y };
      if (!inBounds(island.size, beside.x, beside.y)) continue;
      const besideIndex = tileIndex(island.size, beside.x, beside.y);
      if (island.buildingAt[besideIndex] !== buildingId) continue;
      if (closed.has(besideIndex)) stoppedAt ??= besideIndex;
      else if (island.blocked[besideIndex] !== 1) queue.push(beside);
    }
  }
  return { reached, stoppedAt };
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
export function isBehindKeyedDoor(island: IslandData, thing: Pick<Interactable, 'tile' | 'buildingId'>): boolean {
  const { buildingId } = thing;
  if (buildingId === null || !island.innerDoors.some((door) => door.keyItem !== null && door.buildingId === buildingId)) return false;
  const { keyless } = planOf(island, buildingId);
  return !NEIGHBOUR_STEPS.some((step) => keyless.has(tileIndex(island.size, thing.tile.x + step.x, thing.tile.y + step.y)));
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

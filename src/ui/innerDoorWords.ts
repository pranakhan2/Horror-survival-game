/** What a door between two rooms is called, and what stands in the way of opening it, for whoever holds a finger on it. */
import { ITEMS } from '../content/items';
import type { GridPoint } from '../core/grid';
import { innerDoorRefusal } from '../sim/gameplay';
import { buildingAtTile, closedInnerDoorAt } from '../sim/queries';
import type { SimContext } from '../sim/context';
import type { InnerDoor } from '../world/types';

export interface NameAndDetail { name: string; detail?: string }

/** Names the shut door on a tile, if there is one in the building the player is in; from outside he cannot see it. */
export function shutDoorInWords(context: SimContext, tile: GridPoint): NameAndDetail | null {
  const door = closedInnerDoorAt(context, tile);
  if (!door || door.buildingId !== buildingAtTile(context.island, context.state.player.tile)) return null;
  const refusal = innerDoorRefusal(context, door.id);
  if (door.storyLocked) return { name: 'Sealed door', detail: refusal ?? 'It would open now.' };
  if (door.keyItem === null) return { name: 'Door', detail: refusal ?? 'Shut, but not locked.' };
  return { name: 'Locked door', detail: refusal === null ? 'You can open it with what you carry.' : `${refusal} It needs the ${ITEMS[door.keyItem].name.toLowerCase()}, or something to force it with.` };
}

/** Whether a line is what the player is told at a shut door of the building he is in. */
export function isDoorRefusal(context: SimContext, line: string): boolean {
  const buildingId = buildingAtTile(context.island, context.state.player.tile);
  return shutDoorsOf(context, buildingId).some((door) => innerDoorRefusal(context, door.id) === line);
}

/** The doors of a building that nobody has opened yet. Building -1 is the open air, and has none. */
export function shutDoorsOf(context: SimContext, buildingId: number): InnerDoor[] {
  return context.island.innerDoors.filter((door) => door.buildingId === buildingId && closedInnerDoorAt(context, door.tile) !== null);
}

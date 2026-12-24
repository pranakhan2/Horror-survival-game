/** Whether devices have done their work, and what stands in the way of the altar. */
import type { DeviceSpot } from '../../world/types';
import type { SimContext } from '../context';
import { countItem } from '../inventory';
import { livingMonsters } from '../queries';

export function isActivated(ctx: SimContext, device: DeviceSpot): boolean {
  return ctx.state.interactables[device.id]?.activated === true;
}

/** Marks a device as having done its work, and announces it the first time. */
export function activate(ctx: SimContext, device: DeviceSpot): void {
  if (isActivated(ctx, device)) return;
  (ctx.state.interactables[device.id] ??= {}).activated = true;
  ctx.events.emit('deviceActivated', { interactableId: device.id });
}

export function isHierophantAlive(ctx: SimContext): boolean {
  return livingMonsters(ctx.state).some((m) => m.kind === 'unraveled' && !m.isHallucination);
}

/** Whether the Unravelled stands between the player and the altar. A ward in the pack will hold him. */
export function hierophantBars(ctx: SimContext): boolean {
  return isHierophantAlive(ctx) && countItem(ctx.state.player.inventory, 'salt_ward') === 0;
}

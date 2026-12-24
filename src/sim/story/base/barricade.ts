/**
 * What the story makes of barred doors and boarded windows. Putting them up is the
 * player's doing (gameplay); here they add to the defence of the house, take the
 * first of a night attack, and are kept in repair by the household.
 */
import type { Building } from '../../../world/types';
import type { SimContext } from '../../context';
import { rectContains } from '../../../core/grid';
import { maxDoorStrength } from '../../gameplay/talents';
import { isDoorBarred } from '../../queries';
import { BARRED_DOOR_DEFENCE, BOARDED_WINDOWS_DEFENCE, FULL_DOOR_STRENGTH, HOME_DOOR_REPAIR } from '../tuning';

/** What the family home's own barricades add to its defence. */
export function fortificationDefence(ctx: SimContext): number {
  const home = ctx.state.fortifications[ctx.island.familyHomeBuildingId];
  if (!home) return 0;
  return (home.doorStrength / FULL_DOOR_STRENGTH) * BARRED_DOOR_DEFENCE + (home.windowsBoarded ? BOARDED_WINDOWS_DEFENCE : 0);
}

/** The building the player is shut up in, if its door is barred. */
export function barredShelter(ctx: SimContext): Building | null {
  const { tile } = ctx.state.player;
  const building = ctx.island.buildings.find(({ footprint }) => rectContains(footprint, tile.x, tile.y));
  return building && isDoorBarred(ctx.state, building.id) ? building : null;
}

/** Beats on a barred door. Returns whether it still stands; an unbarred door never does. */
export function batterDoor(ctx: SimContext, buildingId: number, damage: number): boolean {
  if (!isDoorBarred(ctx.state, buildingId)) return false;
  const fortification = ctx.state.fortifications[buildingId]!;
  fortification.doorStrength = Math.max(0, fortification.doorStrength - Math.round(damage));
  ctx.events.emit('barricadeBattered', { buildingId, strengthLeft: fortification.doorStrength });
  if (fortification.doorStrength > 0) return true;
  ctx.events.emit('barricadeBroken', { buildingId });
  return false;
}

/**
 * A resident sees to the bar on the front door. One that is not up is left alone:
 * whether the house is shut is for the player to say. Returns whether there was anything to do.
 */
export function mendHomeDoor(ctx: SimContext): boolean {
  const home = ctx.state.fortifications[ctx.island.familyHomeBuildingId];
  const sound = maxDoorStrength(ctx.state);
  if (!home || home.doorStrength <= 0 || home.doorStrength >= sound) return false;
  home.doorStrength = Math.min(sound, home.doorStrength + HOME_DOOR_REPAIR);
  return true;
}

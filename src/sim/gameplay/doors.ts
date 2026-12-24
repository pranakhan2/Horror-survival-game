/**
 * Locked building doors: a key opens them, lockpicks open them quietly, and a
 * crowbar opens them so that everyone knows.
 */
import type { GridPoint } from '../../core/grid';
import type { Building } from '../../world/types';
import type { SimContext } from '../context';
import { buildingAtTile } from '../queries';
import { passGameTime } from './clock';
import { makeNoise } from './noise';
import { playerHas } from './playerItems';
import { hasPerk } from './talents';
import { FORCE_LOCK_MINUTES, FORCE_LOCK_NOISE, PICK_LOCK_MINUTES } from './tuning';

/** The still-locked building whose door bars the way to `tile`, or null. */
export function lockedBuildingAt(context: SimContext, tile: GridPoint): Building | null {
  const buildingId = buildingAtTile(context.island, tile);
  if (buildingId < 0) return null;
  const building = context.island.buildings[buildingId]!;
  const isLocked = building.keyItem !== null && !context.state.unlockedBuildings.includes(buildingId);
  const playerIsInside = buildingAtTile(context.island, context.state.player.tile) === buildingId;
  return isLocked && !playerIsInside ? building : null;
}

/** Tries whatever the player is carrying on a locked door. Returns whether it is now open. */
export function tryLockedDoor(context: SimContext, building: Building): boolean {
  const method = chooseUnlockMethod(context, building);
  if (!method) {
    context.events.emit('log', { text: 'The door is locked.', tone: 'neutral' });
    return false;
  }
  context.state.unlockedBuildings.push(building.id);
  method.apply();
  context.events.emit('doorUnlocked', { buildingId: building.id });
  return true;
}

function chooseUnlockMethod(context: SimContext, building: Building): { apply: () => void } | null {
  const { events } = context;
  if (building.keyItem && playerHas(context, building.keyItem)) {
    return { apply: () => events.emit('log', { text: 'The key turns. The door has been waiting for it.', tone: 'good' }) };
  }
  if (hasPerk(context.state, 'locksmith') || playerHas(context, 'lockpick_set')) return { apply: () => pickLock(context) };
  if (playerHas(context, 'crowbar')) return { apply: () => forceLock(context) };
  return null;
}

/** Slow and quiet. Shared with pickable containers. */
export function pickLock(context: SimContext): void {
  passGameTime(context, PICK_LOCK_MINUTES);
  context.events.emit('log', { text: 'A few minutes' patience, and the lock gives without a sound.', tone: 'good' });
}

/** Quick to decide on, loud to do. Shared with pickable containers. */
export function forceLock(context: SimContext): void {
  passGameTime(context, FORCE_LOCK_MINUTES);
  context.events.emit('log', { text: 'The crowbar takes it, with a crack that carries a long way.', tone: 'bad' });
  makeNoise(context, context.state.player.tile, FORCE_LOCK_NOISE);
}

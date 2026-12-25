/**
 * Locked doors: a key opens them, lockpicks open them quietly, and a
 * crowbar opens them so that everyone knows.
 */
import type { GridPoint } from '../../core/grid';
import type { ItemId } from '../../content/ids';
import type { Building } from '../../world/types';
import type { SimContext } from '../context';
import { buildingAtTile } from '../queries';
import { passGameTime } from './clock';
import { DOOR_LOCKED_LINE } from './narration';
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
  const method = building.keyItem && chooseUnlockMethod(context, building.keyItem);
  if (!method) {
    context.events.emit('log', { text: DOOR_LOCKED_LINE, tone: 'neutral' });
    return false;
  }
  context.state.unlockedBuildings.push(building.id);
  applyUnlockMethod(context, method);
  context.events.emit('doorUnlocked', { buildingId: building.id });
  return true;
}

export type UnlockMethod = 'key' | 'picks' | 'crowbar';

/** The least trouble the player could go to over a lock that wants this key, or null when he can do nothing with it. */
export function chooseUnlockMethod(context: SimContext, keyItem: ItemId): UnlockMethod | null {
  if (playerHas(context, keyItem)) return 'key';
  if (hasPerk(context.state, 'locksmith') || playerHas(context, 'lockpick_set')) return 'picks';
  return playerHas(context, 'crowbar') ? 'crowbar' : null;
}

/** Spends the time, makes the noise and says what happened. */
export function applyUnlockMethod(context: SimContext, method: UnlockMethod): void {
  if (method === 'picks') pickLock(context);
  else if (method === 'crowbar') forceLock(context);
  else context.events.emit('log', { text: 'The key turns. The door has been waiting for it.', tone: 'good' });
}

/** Slow and quiet. Shared with pickable containers. */
export function pickLock(context: SimContext): void {
  passGameTime(context, PICK_LOCK_MINUTES);
  context.events.emit('log', { text: 'A few patient minutes, and the lock gives without a sound.', tone: 'good' });
}

/** Quick to decide on, loud to do. Shared with pickable containers. */
export function forceLock(context: SimContext): void {
  passGameTime(context, FORCE_LOCK_MINUTES);
  context.events.emit('log', { text: 'The crowbar takes it, with a crack that carries a long way.', tone: 'bad' });
  makeNoise(context, context.state.player.tile, FORCE_LOCK_NOISE);
}

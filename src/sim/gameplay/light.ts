/**
 * Carried lights: equipping, switching, and the slow burning of fuel.
 *
 * Batteries and oil are taken from the pack when loaded. A torch is its own fuel,
 * so it stays in the pack while it burns and is used up at the end.
 */
import type { LightStats } from '../../content/defs';
import type { ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import type { SimContext } from '../context';
import type { GameState } from '../types';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { playerHas, takePlayerItem } from './playerItems';
import { storeFuel, storedFuel } from './scratchState';

/** Tiles of darkness pushed back around the player right now; 0 with no light burning. */
export function playerLightRadius(state: GameState): number {
  const { equippedLight, lightOn } = state.player;
  if (!equippedLight || !lightOn) return 0;
  return ITEMS[equippedLight].light?.radius ?? 0;
}

/** Holds a light ready (without lighting it), or puts the current one away when given null. */
export function equipLight(context: SimContext, item: ItemId | null): ActionResult {
  const { state } = context;
  const { player } = state;
  if (item !== null) {
    if (!ITEMS[item].light) return refuse('That gives no light.');
    if (!playerHas(context, item)) return refuse('You are not carrying that.');
  }
  if (item === player.equippedLight) return SUCCESS;

  if (player.equippedLight) storeFuel(state, player.equippedLight, player.lightFuelMinutes);
  const wasOn = player.lightOn;
  player.equippedLight = item;
  player.lightFuelMinutes = item ? storedFuel(state, item) : 0;
  player.lightOn = false;
  // Swapping one burning light for another should not leave the player in the dark.
  if (wasOn && item) toggleLight(context);
  return SUCCESS;
}

/** Switches the equipped light on or off. Fails when there is nothing left to burn. */
export function toggleLight(context: SimContext): ActionResult {
  const { player } = context.state;
  const light = equippedLightStats(context);
  if (!player.equippedLight || !light) return refuse('You have no light to hand.');
  if (player.lightOn) {
    player.lightOn = false;
    return SUCCESS;
  }
  if (light.fuel && player.lightFuelMinutes <= 0 && !loadNextFuelUnit(context)) {
    return refuse(`The ${ITEMS[player.equippedLight].name.toLowerCase()} needs ${ITEMS[light.fuel.item].name.toLowerCase()}.`);
  }
  player.lightOn = true;
  return SUCCESS;
}

/** Burns fuel for the minutes that have passed, reloading from the pack until there is none. */
export function burnLight(context: SimContext, minutes: number): void {
  const { player } = context.state;
  const light = equippedLightStats(context);
  if (!player.lightOn || !light?.fuel) return;

  player.lightFuelMinutes -= minutes;
  while (player.lightFuelMinutes <= 0) {
    const overrun = player.lightFuelMinutes;
    if (!replaceSpentFuel(context)) {
      goDark(context);
      return;
    }
    player.lightFuelMinutes += overrun;
  }
}

function equippedLightStats(context: SimContext): LightStats | undefined {
  const { equippedLight } = context.state.player;
  return equippedLight ? ITEMS[equippedLight].light : undefined;
}

/** Discards what has just burned out and loads more of the same. */
function replaceSpentFuel(context: SimContext): boolean {
  const { player } = context.state;
  const light = player.equippedLight!;
  player.lightFuelMinutes = 0;
  if (burnsItself(light)) {
    takePlayerItem(context, light, 1);
    if (player.equippedLight !== light) return false; // that was the last one
  }
  return loadNextFuelUnit(context);
}

function loadNextFuelUnit(context: SimContext): boolean {
  const { player } = context.state;
  const fuel = equippedLightStats(context)?.fuel;
  if (!fuel || !playerHas(context, fuel.item)) return false;
  if (fuel.item !== player.equippedLight) takePlayerItem(context, fuel.item, 1);
  player.lightFuelMinutes = fuel.minutesPerUnit;
  return true;
}

function burnsItself(light: ItemId): boolean {
  return ITEMS[light].light?.fuel?.item === light;
}

function goDark(context: SimContext): void {
  const { player } = context.state;
  player.lightOn = false;
  player.lightFuelMinutes = 0;
  context.events.emit('log', { text: 'Your light gutters, and goes out. The fog comes up close.', tone: 'bad' });
}

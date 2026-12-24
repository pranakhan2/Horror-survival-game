/** Using, wielding and lighting things from the interface, each confirmed by a line on screen that says what came of it. */
import type { ItemId } from '../content/ids';
import { ITEMS } from '../content/items';
import { equipLight, equipWeapon, toggleLight, useItem } from '../sim/gameplay';
import { difficultyOf } from '../sim/difficulty';
import { scaledSanityChange } from '../sim/gameplay/playerCondition';
import { itemHealingMultiplier } from '../sim/gameplay/talents';
import { countItem } from '../sim/inventory';
import type { GameState, PlayerState } from '../sim/types';
import type { UiContext } from './uiContext';

type Hands = Pick<UiContext, 'game' | 'attempt' | 'notify'>;

/** Uses one of something, then says what it did: "You bind the wound. +18 health". */
export function useAndTell({ game, attempt, notify }: Hands, item: ItemId): boolean {
  const { player } = game.state;
  const { health, sanity } = player;
  if (!attempt(useItem(game.context, item))) return false;
  const gains = [gainInWords(player.health - health, 'health'), gainInWords(player.sanity - sanity, 'sanity')].filter((gain) => gain !== null);
  notify(`${ITEMS[item].use!.message} ${gains.join(', ')}`.trim());
  return true;
}

export function wieldAndTell({ game, attempt, notify }: Hands, item: ItemId | null): boolean {
  if (!attempt(equipWeapon(game.context, item))) return false;
  notify(item ? `In your hand: ${ITEMS[item].name}` : 'Your hands are empty');
  return true;
}

/** Takes up a light, or puts the present one away when given null. */
export function carryLightAndTell({ game, attempt, notify }: Hands, item: ItemId | null): boolean {
  if (!attempt(equipLight(game.context, item))) return false;
  notify(item ? `Your light: ${ITEMS[item].name}, ${lightStatus(game.state.player).toLowerCase()}` : 'You put the light away');
  return true;
}

export function switchLightAndTell({ game, attempt, notify }: Hands): boolean {
  const { player } = game.state;
  if (!attempt(toggleLight(game.context))) return false;
  notify(`${ITEMS[player.equippedLight!].name} ${player.lightOn ? 'on' : 'off'}`);
  return true;
}

/** "On, 62% left", "Off, spare ready", "Off, no batteries": the light in hand, in words. */
export function lightStatus({ equippedLight, lightOn, lightFuelMinutes, inventory }: Pick<PlayerState, 'equippedLight' | 'lightOn' | 'lightFuelMinutes' | 'inventory'>): string {
  const state = lightOn ? 'On' : 'Off';
  const fuel = equippedLight && ITEMS[equippedLight].light?.fuel;
  if (!fuel) return state;
  if (lightFuelMinutes > 0) return `${state}, ${Math.ceil(Math.min(1, lightFuelMinutes / fuel.minutesPerUnit) * 100)}% left`;
  return `${state}, ${countItem(inventory, fuel.item) > 0 ? 'spare ready' : `no ${ITEMS[fuel.item].name.toLowerCase()}`}`;
}

/** What one of these would really restore to this player, his talents and the difficulty included. */
export function restoredBy(state: GameState, item: ItemId): { heal: number; restoreSanity: number } {
  const { heal = 0, restoreSanity = 0 } = ITEMS[item].use ?? {};
  return {
    heal: Math.round(heal * itemHealingMultiplier(state) * difficultyOf(state).recovery),
    restoreSanity: Math.round(scaledSanityChange(state, restoreSanity)),
  };
}

/** "+18 health, +3 sanity": what an item can restore. Empty when it restores nothing. */
export function effectInWords(state: GameState, item: ItemId): string {
  const { heal, restoreSanity } = restoredBy(state, item);
  return [heal > 0 && `+${heal} health`, restoreSanity > 0 && `+${restoreSanity} sanity`].filter((part) => part !== false).join(', ');
}

/** "1 point", "3 points". */
export function pointsInWords(points: number): string {
  return `${points} ${points === 1 ? 'point' : 'points'}`;
}

function gainInWords(gain: number, of: string): string | null {
  return Math.round(gain) > 0 ? `+${Math.round(gain)} ${of}` : null;
}

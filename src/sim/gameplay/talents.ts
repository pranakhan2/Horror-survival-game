/**
 * What the player's background and perks are worth, as plain numbers for the
 * systems they touch. Every effect is read here at the moment it is needed, except
 * extra health, which is added once (see newGame.ts and progression.ts).
 */
import type { BackgroundId, PerkId } from '../../content/ids';
import { EXPLORE_RADIUS, GameState, PLAYER_INVENTORY_SLOTS } from '../types';
import {
  CARPENTER_STRENGTH_MULTIPLIER, CARPENTER_WOOD_MULTIPLIER, DOOR_BARRICADE_STRENGTH, DRIFTER_NOTICE_MULTIPLIER,
  FIELD_MEDICINE_MULTIPLIER, FLEET_FOOTED_BREATH_MULTIPLIER, KEEN_EYE_LOOT_MULTIPLIER, LIBRARIAN_READING_MULTIPLIER, LIBRARIAN_SANITY_LOSS_MULTIPLIER,
  LIGHT_SLEEPER_REST_MULTIPLIER, MECHANIC_EXTRA_YIELD_CHANCE, MECHANIC_WOOD_MULTIPLIER, MEDIC_HEALING_MULTIPLIER,
  PACK_MULE_EXTRA_SLOTS, QUIET_STEP_NOTICE_MULTIPLIER, REPORTER_EXTRA_SIGHT_TILES, REPORTER_LOOT_MULTIPLIER,
  SCHOLAR_READING_MULTIPLIER, STEADY_NERVES_MULTIPLIER, TINKERER_EXTRA_YIELD_CHANCE,
} from './tuning';

export function hasPerk(state: GameState, perk: PerkId): boolean {
  return state.player.perks.includes(perk);
}

function hasBackground(state: GameState, background: BackgroundId): boolean {
  return state.player.background === background;
}

/** The product of every multiplier whose condition holds. */
function combined(...factors: readonly [applies: boolean, multiplier: number][]): number {
  return factors.reduce((product, [applies, multiplier]) => (applies ? product * multiplier : product), 1);
}

/** Slots in the player's pack. Use this rather than `PLAYER_INVENTORY_SLOTS`. */
export function inventoryCapacity(state: GameState): number {
  return PLAYER_INVENTORY_SLOTS + (hasPerk(state, 'pack_mule') ? PACK_MULE_EXTRA_SLOTS : 0);
}

/** On what healing items restore. */
export function itemHealingMultiplier(state: GameState): number {
  return combined(
    [hasBackground(state, 'army_medic'), MEDIC_HEALING_MULTIPLIER], [hasPerk(state, 'field_medicine'), FIELD_MEDICINE_MULTIPLIER]);
}

/** On every loss of sanity. */
export function sanityLossMultiplier(state: GameState): number {
  return combined(
    [hasBackground(state, 'librarian'), LIBRARIAN_SANITY_LOSS_MULTIPLIER], [hasPerk(state, 'steady_nerves'), STEADY_NERVES_MULTIPLIER]);
}

/** On experience from things read. */
export function readingMultiplier(state: GameState): number {
  return combined(
    [hasBackground(state, 'librarian'), LIBRARIAN_READING_MULTIPLIER], [hasPerk(state, 'scholar'), SCHOLAR_READING_MULTIPLIER]);
}

/** On how much a search turns up. */
export function lootMultiplier(state: GameState): number {
  return combined(
    [hasBackground(state, 'reporter'), REPORTER_LOOT_MULTIPLIER], [hasPerk(state, 'keen_eye'), KEEN_EYE_LOOT_MULTIPLIER]);
}

/** On the distance at which monsters notice the player. */
export function noticeMultiplier(state: GameState): number {
  return combined(
    [hasBackground(state, 'drifter'), DRIFTER_NOTICE_MULTIPLIER], [hasPerk(state, 'quiet_step'), QUIET_STEP_NOTICE_MULTIPLIER]);
}

/** On how long the player can run before he is out of breath. */
export function breathMultiplier(state: GameState): number {
  return combined([hasPerk(state, 'fleet_footed'), FLEET_FOOTED_BREATH_MULTIPLIER]);
}

/** Tiles around the player that go onto the map. */
export function exploreRadius(state: GameState): number {
  return EXPLORE_RADIUS + (hasBackground(state, 'reporter') ? REPORTER_EXTRA_SIGHT_TILES : 0);
}

/** On the scrap wood that structures and barricades take. Round the result up. */
export function woodCostMultiplier(state: GameState): number {
  return combined(
    [hasBackground(state, 'mechanic'), MECHANIC_WOOD_MULTIPLIER], [hasPerk(state, 'carpenter'), CARPENTER_WOOD_MULTIPLIER]);
}

/** Strength of a door barricade fresh from the player's hands. */
export function maxDoorStrength(state: GameState): number {
  return DOOR_BARRICADE_STRENGTH * combined([hasPerk(state, 'carpenter'), CARPENTER_STRENGTH_MULTIPLIER]);
}

/** Chance (0..1) that crafting supplies yields one more than expected. */
export function extraYieldChance(state: GameState): number {
  return (hasBackground(state, 'mechanic') ? MECHANIC_EXTRA_YIELD_CHANCE : 0) + (hasPerk(state, 'tinkerer') ? TINKERER_EXTRA_YIELD_CHANCE : 0);
}

/** Multiplier on what an hour's rest restores, for whoever owns resting. */
export function restBonus(state: GameState): number {
  return combined([hasPerk(state, 'light_sleeper'), LIGHT_SLEEPER_REST_MULTIPLIER]);
}

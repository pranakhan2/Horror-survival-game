/**
 * How likely a blow is to land and how hard it would fall. Everything that shifts
 * the odds is itemised, so the interface can show exactly what will be rolled.
 */
import { GridPoint, chebyshevDistance, distance } from '../../../core/grid';
import type { MonsterAttack, WeaponStats } from '../../../content/defs';
import type { ItemId } from '../../../content/ids';
import { ITEMS } from '../../../content/items';
import type { SimContext } from '../../context';
import { isNight } from '../../queries';
import type { CombatantRef, MonsterState } from '../../types';
import { isPlayerHome } from '../homeBase';
import { playerLightRadius } from '../light';
import { hasOpenLine, hasWindowLine, isInCover } from '../sightLines';
import { hasPerk } from '../talents';
import {
  AIM_ACCURACY_BONUS, AIM_CRITICAL_BONUS, AIM_EXTRA_ACTION_COST, BRAWLER_DAMAGE_MULTIPLIER, COVER_ACCURACY_PENALTY, CRITICAL_CHANCE,
  DARKNESS_ACCURACY_PENALTY, ELDER_LORE_DAMAGE_MULTIPLIER, FIREARM_FALLOFF_PER_TILE, FIREARM_STEADY_RANGE_TILES,
  FLANKING_ACCURACY_BONUS, FLANKING_DAMAGE_MULTIPLIER, FOLLOWER_ACCURACY_MULTIPLIER, GUARD_ACCURACY_BONUS, MARKSMAN_ACCURACY_BONUS,
  MIN_HIT_CHANCE, UNARMED_WEAPON,
} from '../tuning';
import { enemiesInFight, moverOf, partyInFight, sameCombatant } from './combatants';

/** One thing that helps or hinders an attack, e.g. { label: 'Flanked', amount: 0.15 }. */
export interface OddsModifier {
  label: string;
  /** Added to the chance to hit: 0.15 is "+15%". */
  amount: number;
}

/** Everything about an attack that is known before the dice are thrown. */
export interface AttackOdds {
  /** 0..1, exactly what will be rolled against. */
  hitChance: number;
  criticalChance: number;
  damageMultiplier: number;
  flanked: boolean;
  inCover: boolean;
  modifiers: OddsModifier[];
}

/** How a weapon attack is being made. */
export interface AttackManner {
  /** Taking extra care, at extra cost. */
  aimed?: boolean;
  /** Struck from a guarding stance. */
  onGuard?: boolean;
}

/** A weapon as it is about to be used: its stats, and what to call it. */
export interface WieldedWeapon {
  item: ItemId | null;
  name: string;
  stats: WeaponStats;
}

/** What a hand holds: the given weapon, or a fist. */
export function wieldedWeapon(item: ItemId | null): WieldedWeapon {
  const stats = item ? ITEMS[item].weapon : undefined;
  return item && stats ? { item, name: ITEMS[item].name, stats } : { item: null, name: 'Bare hands', stats: UNARMED_WEAPON };
}

/**
 * Whether a weapon could strike from one tile to another. Reach counts diagonals as
 * one step up close, and true distance for anything thrown or fired. A gun can be
 * fired through an unboarded window.
 */
export function isInWeaponReach(context: SimContext, from: GridPoint, to: GridPoint, weapon: WeaponStats): boolean {
  const range = weapon.style === 'melee' ? chebyshevDistance(from, to) : distance(from, to);
  if (range > weapon.range) return false;
  return hasOpenLine(context, from, to) || (weapon.style === 'firearm' && hasWindowLine(context, from, to));
}

/** Whether a monster's attack could reach a tile. Only the Colour comes through windows. */
export function isInAttackReach(context: SimContext, monster: MonsterState, attack: MonsterAttack, target: GridPoint): boolean {
  if (chebyshevDistance(monster.tile, target) > attack.range) return false;
  return hasOpenLine(context, monster.tile, target) || (monster.kind === 'whisperer' && hasWindowLine(context, monster.tile, target));
}

/** Action points for a careful attack. Marksmen aim guns as fast as others fire them. */
export function aimedActionCost(context: SimContext, weapon: WieldedWeapon): number {
  const isPractised = weapon.stats.style === 'firearm' && hasPerk(context.state, 'marksman');
  return weapon.stats.actionCost + (isPractised ? 0 : AIM_EXTRA_ACTION_COST);
}

/** The odds of the player or follower hitting a monster. */
export function weaponOdds(
  context: SimContext, attacker: CombatantRef, target: MonsterState, weapon: WieldedWeapon, manner: AttackManner = {},
): AttackOdds {
  const { state } = context;
  const from = moverOf(state, attacker)!.tile;
  const isPlayer = attacker.type === 'player';
  const isFirearm = weapon.stats.style === 'firearm';
  const isMelee = weapon.stats.style === 'melee';
  const flanked = isMelee && isFlankedByParty(context, attacker, from, target.tile);
  const inCover = isFirearm && isInCover(context, from, target.tile);
  const isMarksman = isPlayer && isFirearm && hasPerk(state, 'marksman');
  const unsteadyTiles = isFirearm ? Math.max(0, distance(from, target.tile) - FIREARM_STEADY_RANGE_TILES) : 0;

  const modifiers = applicable([
    [unsteadyTiles > 0, 'Distance', -unsteadyTiles * FIREARM_FALLOFF_PER_TILE],
    [isPlayer && isInTheDark(context), 'In the dark', -DARKNESS_ACCURACY_PENALTY],
    [flanked, 'Flanked', FLANKING_ACCURACY_BONUS],
    [inCover, 'In cover', -COVER_ACCURACY_PENALTY],
    [isMarksman, 'Marksman', MARKSMAN_ACCURACY_BONUS],
    [manner.aimed ?? false, 'Aimed', AIM_ACCURACY_BONUS],
    [manner.onGuard ?? false, 'On guard', GUARD_ACCURACY_BONUS],
  ]);
  const skill = weapon.stats.accuracy * (isPlayer ? 1 : FOLLOWER_ACCURACY_MULTIPLIER);
  const brawls = isPlayer && isMelee && hasPerk(state, 'brawler');
  const knowsTheSign = isPlayer && weapon.item === 'salt_ward' && hasPerk(state, 'elder_lore');
  return {
    hitChance: withModifiers(skill, modifiers),
    criticalChance: CRITICAL_CHANCE + (manner.aimed ? AIM_CRITICAL_BONUS : 0),
    damageMultiplier: (flanked ? FLANKING_DAMAGE_MULTIPLIER : 1) * (brawls ? BRAWLER_DAMAGE_MULTIPLIER : 1)
      * (knowsTheSign ? ELDER_LORE_DAMAGE_MULTIPLIER : 1),
    flanked, inCover, modifiers,
  };
}

/** The odds of a monster hitting the player or follower. */
export function monsterOdds(context: SimContext, monster: MonsterState, attack: MonsterAttack, target: GridPoint): AttackOdds {
  const flanked = attack.range === 1 && enemiesInFight(context.state).some(
    (other) => other !== monster && !other.isHallucination && areOpposite(monster.tile, other.tile, target));
  const inCover = attack.range > 1 && isInCover(context, monster.tile, target);
  const modifiers = applicable([
    [flanked, 'Flanked', FLANKING_ACCURACY_BONUS],
    [inCover, 'In cover', -COVER_ACCURACY_PENALTY],
  ]);
  return {
    hitChance: withModifiers(attack.accuracy, modifiers),
    criticalChance: CRITICAL_CHANCE,
    damageMultiplier: flanked ? FLANKING_DAMAGE_MULTIPLIER : 1,
    flanked, inCover, modifiers,
  };
}

/** " (Flanked +15%, In cover -20%)", or nothing when nothing applied. */
export function describeModifiers(modifiers: readonly OddsModifier[]): string {
  if (modifiers.length === 0) return '';
  const parts = modifiers.map(({ label, amount }) => `${label} ${amount < 0 ? '\u2212' : '+'}${Math.round(Math.abs(amount) * 100)}%`);
  return ` (${parts.join(', ')})`;
}

function applicable(candidates: readonly [applies: boolean, label: string, amount: number][]): OddsModifier[] {
  return candidates.filter(([applies]) => applies).map(([, label, amount]) => ({ label, amount }));
}

function withModifiers(base: number, modifiers: readonly OddsModifier[]): number {
  const total = modifiers.reduce((chance, modifier) => chance + modifier.amount, base);
  return Math.min(1, Math.max(MIN_HIT_CHANCE, total));
}

function isInTheDark(context: SimContext): boolean {
  return isNight(context.state) && playerLightRadius(context.state) === 0 && !isPlayerHome(context);
}

/** Flanked by the party: attacker on one side, someone else of ours on the other. */
function isFlankedByParty(context: SimContext, attacker: CombatantRef, from: GridPoint, target: GridPoint): boolean {
  return partyInFight(context.state).some(({ ref, tile }) => !sameCombatant(ref, attacker) && areOpposite(from, tile, target));
}

/** Whether two attackers stand beside a target on opposite sides of it, give or take one tile. */
export function areOpposite(first: GridPoint, second: GridPoint, target: GridPoint): boolean {
  if (chebyshevDistance(first, target) !== 1 || chebyshevDistance(second, target) !== 1) return false;
  const dot = (first.x - target.x) * (second.x - target.x) + (first.y - target.y) * (second.y - target.y);
  const cosine = dot / (distance(first, target) * distance(second, target));
  return cosine < OPPOSITE_COSINE;
}

/** Just short of 135 degrees apart. */
const OPPOSITE_COSINE = -0.7;

/**
 * What the player can do on their turn, and the questions the interface asks to
 * show it: where can I step, whom can I hit, what are my chances of getting away.
 */
import { GridPoint, chebyshevDistance, distance, sameTile, tileIndex } from '../../../core/grid';
import type { ItemId } from '../../../content/ids';
import { ITEMS } from '../../../content/items';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { findMonster } from '../../queries';
import type { CombatantRef, MonsterState } from '../../types';
import { ActionResult, SUCCESS, refuse } from '../actionResult';
import { onPlayerSteppedFrom } from '../discovery';
import { useItem } from '../itemUse';
import { playerHas, takePlayerItem } from '../playerItems';
import { setHeadStart } from '../scratchState';
import {
  FLEE_ACTION_COST, FLEE_BASE_CHANCE, FLEE_HEAD_START_SECONDS, FLEE_MIN_CHANCE, FLEE_PENALTY_PER_EXTRA_ENEMY,
  FLEE_PENALTY_WHEN_ADJACENT, MIN_SPLASH_THROW_DISTANCE, SAFE_FLEE_DISTANCE_TILES, STALK_MEMORY_SECONDS,
} from '../tuning';
import { GAME_MINUTES_PER_SECOND } from '../../types';
import { WieldedWeapon, isInWeaponReach, isUncanny, playerHitChance, resolveWeaponAttack, wieldedWeapon } from './attacks';
import {
  advanceTurn, currentCombatant, finishCombat, isPlayerTurn, refuseUnlessAffordable, settleIfDecided, spendPlayerActionPoints,
} from './combatFlow';
import { PLAYER_REF, enemiesInFight, isInFight } from './combatants';
import { stepOnto, stepsTo, tilesWithinReach } from './combatMovement';

/** Someone the player could attack right now. */
export interface AttackOption {
  target: CombatantRef;
  tile: GridPoint;
  /** 0..1, exactly what will be rolled against. */
  hitChance: number;
}

/** Tiles the player can move to with the action points left this turn. Empty when it is not their turn. */
export function reachableTiles(context: SimContext): GridPoint[] {
  const { combat, player } = context.state;
  if (!combat || !isPlayerTurn(context)) return [];
  return [...tilesWithinReach(context, player.tile, combat.actionPointsLeft).values()]
    .map((reached) => reached.tile)
    .filter((tile) => !sameTile(tile, player.tile));
}

/** Everyone the player could attack this moment with the weapon in hand. */
export function attackableTargets(context: SimContext): AttackOption[] {
  if (!context.state.combat) return [];
  const weapon = wieldedWeapon(context.state.player.equippedWeapon);
  return enemiesInFight(context.state)
    .filter((monster) => refuseAttack(context, monster, weapon) === null)
    .map((monster) => ({
      target: { type: 'monster', id: monster.id },
      tile: { ...monster.tile },
      hitChance: playerHitChance(context, weapon.stats, monster.tile),
    }));
}

/** Moves the player across the battlefield, one action point a tile (two in marsh). */
export function combatMove(context: SimContext, tile: GridPoint): ActionResult {
  const { combat, player } = context.state;
  if (!combat) return refuse('There is no fight.');
  const refusal = refuseUnlessAffordable(context, 1);
  if (refusal) return refusal;
  if (sameTile(tile, player.tile)) return refuse('You are already there.');
  const destination = tilesWithinReach(context, player.tile, combat.actionPointsLeft).get(tileIndex(context.island.size, tile.x, tile.y));
  if (!destination || !sameTile(destination.tile, tile)) return refuse('You cannot get that far this turn.');

  for (const step of stepsTo(destination)) {
    const previous = player.tile;
    stepOnto(player, step);
    onPlayerSteppedFrom(context, previous);
  }
  spendPlayerActionPoints(context, destination.cost);
  return SUCCESS;
}

/** Attacks with the equipped weapon, or bare hands. */
export function combatAttack(context: SimContext, target: CombatantRef): ActionResult {
  if (!context.state.combat) return refuse('There is no fight.');
  const monster = target.type === 'monster' && isInFight(context.state, target) ? findMonster(context.state, target.id) : undefined;
  if (!monster) return refuse('That is not something to attack.');
  const weapon = wieldedWeapon(context.state.player.equippedWeapon);
  const refusal = refuseAttack(context, monster, weapon);
  if (refusal) return refusal;

  const hitChance = playerHitChance(context, weapon.stats, monster.tile);
  useUpAmmunition(context, weapon);
  resolveWeaponAttack(context, PLAYER_REF, monster, weapon, hitChance);
  if (!settleIfDecided(context)) spendPlayerActionPoints(context, weapon.stats.actionCost);
  return SUCCESS;
}

/** Uses a consumable on the player's turn, at its action cost. */
export function combatUseItem(context: SimContext, item: ItemId): ActionResult {
  return context.state.combat ? useItem(context, item) : refuse('There is no fight.');
}

/** Passes the rest of the player's turn. */
export function endTurn(context: SimContext): ActionResult {
  if (!isPlayerTurn(context)) return refuse('It is not your turn.');
  advanceTurn(context);
  return SUCCESS;
}

/** The chance (0..1) that running now would work. It is 1 with nothing within the safe distance. */
export function fleeChance(context: SimContext): number {
  const { player } = context.state;
  const pursuers = enemiesInFight(context.state).filter((monster) => distance(monster.tile, player.tile) <= SAFE_FLEE_DISTANCE_TILES);
  if (pursuers.length === 0) return 1;
  const isHeld = pursuers.some((monster) => chebyshevDistance(monster.tile, player.tile) === 1);
  const chance = FLEE_BASE_CHANCE
    - (pursuers.length - 1) * FLEE_PENALTY_PER_EXTRA_ENEMY
    - (isHeld ? FLEE_PENALTY_WHEN_ADJACENT : 0);
  return Math.min(1, Math.max(FLEE_MIN_CHANCE, chance + difficultyOf(context.state).fleeBonus));
}

/**
 * Tries to break away. Success ends the fight with a few seconds' head start;
 * failure costs the rest of the turn.
 */
export function attemptFlee(context: SimContext): ActionResult {
  if (!context.state.combat) return refuse('There is no fight.');
  const chance = fleeChance(context);
  const refusal = refuseUnlessAffordable(context, chance === 1 ? 0 : FLEE_ACTION_COST);
  if (refusal) return refusal;
  if (context.rng.chance(chance)) {
    breakAway(context);
    return SUCCESS;
  }
  context.events.emit('log', { text: 'You turn to run, and it is already there.', tone: 'bad' });
  advanceTurn(context);
  return refuse(`It cuts you off (you had a ${Math.round(chance * 100)}% chance). `
    + `With nothing within ${SAFE_FLEE_DISTANCE_TILES} tiles, running always works.`);
}

function breakAway(context: SimContext): void {
  const { state, events } = context;
  for (const monster of enemiesInFight(state)) {
    if (!monster.isHallucination && monster.mood === 'stalking') monster.thinkTimer = STALK_MEMORY_SECONDS;
  }
  setHeadStart(state, state.clockMinutes + FLEE_HEAD_START_SECONDS * GAME_MINUTES_PER_SECOND);
  events.emit('log', { text: 'You run. Behind you something takes its time.', tone: 'neutral' });
  finishCombat(context, 'fled');
}

function useUpAmmunition(context: SimContext, weapon: WieldedWeapon): void {
  if (weapon.stats.ammo) takePlayerItem(context, weapon.stats.ammo, 1);
  if (weapon.stats.consumedOnUse && weapon.item) takePlayerItem(context, weapon.item, 1);
}

/** Why this attack cannot be made, or null when it can. */
function refuseAttack(context: SimContext, monster: MonsterState, weapon: WieldedWeapon): ActionResult | null {
  const { player } = context.state;
  const { stats } = weapon;
  if (currentCombatant(context)?.type !== 'player') return refuse('It is not your turn.');
  if (stats.ammo && !playerHas(context, stats.ammo)) return refuse(`You have no ${ITEMS[stats.ammo].name.toLowerCase()} left.`);
  if (weapon.item === 'salt_ward' && !isUncanny(monster)) return refuse('The sign means nothing to it. It belongs to this world.');
  if (!isInWeaponReach(context, player.tile, monster.tile, stats)) return refuse('You cannot reach it from here.');
  if (weapon.item === 'molotov' && distance(player.tile, monster.tile) < MIN_SPLASH_THROW_DISTANCE) {
    return refuse('Too close. You would burn with it.');
  }
  return refuseUnlessAffordable(context, stats.actionCost);
}

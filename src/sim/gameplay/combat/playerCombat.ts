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
import { useItem } from '../itemUse';
import { playerHas, takePlayerItem } from '../playerItems';
import { runFor } from '../running';
import { setHeadStart } from '../scratchState';
import { hasPerk } from '../talents';
import {
  FLEET_FOOTED_FLEE_BONUS, FLEE_ACTION_COST, FLEE_BASE_CHANCE, FLEE_HEAD_START_SECONDS, FLEE_MIN_CHANCE, FLEE_PENALTY_PER_EXTRA_ENEMY,
  FLEE_PENALTY_WHEN_ADJACENT, MIN_SPLASH_THROW_DISTANCE, SAFE_FLEE_DISTANCE_TILES, STALK_MEMORY_SECONDS,
} from '../tuning';
import { GAME_MINUTES_PER_SECOND } from '../../types';
import { isUncanny, resolveWeaponAttack } from './attacks';
import {
  advanceTurn, currentCombatant, finishCombat, isPlayerTurn, refuseUnlessAffordable, settleIfDecided, spendPlayerActionPoints,
} from './combatFlow';
import { PLAYER_REF, enemiesInFight, isInFight, survivorAt } from './combatants';
import { ReachedTile, actionCostToEnter, stepsTo, tilesWithinReach } from './combatMovement';
import { OddsModifier, WieldedWeapon, aimedActionCost, isInWeaponReach, weaponOdds, wieldedWeapon } from './odds';
import { monstersProvokedBy, stepWithReactions } from './reactions';

/** Someone the player could attack right now. */
export interface AttackOption {
  target: CombatantRef;
  tile: GridPoint;
  /** 0..1, exactly what will be rolled against. */
  hitChance: number;
  /** The same for `combatAimedAttack`. */
  aimedHitChance: number;
  /** Whether there are action points enough to aim. */
  canAim: boolean;
  flanked: boolean;
  inCover: boolean;
  /** Everything counted in `hitChance` beyond the weapon itself, ready to show as "Flanked +15%". */
  modifiers: OddsModifier[];
}

/** A tile the player could walk to this turn. */
export interface MovementOption {
  tile: GridPoint;
  cost: number;
  /** Whether getting there gives an enemy a free attack. */
  provokes: boolean;
  /** Id of the survivor standing there, who will change places with the player, or null. */
  swapsWith: number | null;
}

/** Tiles the player can move to with the action points left this turn. Empty when it is not their turn. */
export function reachableTiles(context: SimContext): GridPoint[] {
  return tilesInReach(context).map((reached) => reached.tile);
}

/** The same tiles as `reachableTiles`, with what each costs and whether going there invites a blow. */
export function movementOptions(context: SimContext): MovementOption[] {
  return tilesInReach(context).map((reached) => ({
    tile: reached.tile,
    cost: reached.cost,
    swapsWith: survivorAt(context.state, reached.tile)?.id ?? null,
    provokes: stepsTo(reached).some((step, index, steps) =>
      monstersProvokedBy(context, PLAYER_REF, steps[index - 1] ?? context.state.player.tile, step).length > 0),
  }));
}

function tilesInReach(context: SimContext): ReachedTile[] {
  const { combat, player } = context.state;
  if (!combat || !isPlayerTurn(context)) return [];
  return [...tilesWithinReach(context, player.tile, combat.actionPointsLeft, true).values()]
    .filter((reached) => !sameTile(reached.tile, player.tile));
}

/** Everyone the player could attack this moment with the weapon in hand. */
export function attackableTargets(context: SimContext): AttackOption[] {
  const { combat, player } = context.state;
  if (!combat) return [];
  const weapon = wieldedWeapon(player.equippedWeapon);
  const canAim = combat.actionPointsLeft >= aimedActionCost(context, weapon);
  return enemiesInFight(context.state)
    .filter((monster) => refuseAttack(context, monster, weapon) === null)
    .map((monster) => {
      const { hitChance, flanked, inCover, modifiers } = weaponOdds(context, PLAYER_REF, monster, weapon);
      const aimedHitChance = weaponOdds(context, PLAYER_REF, monster, weapon, { aimed: true }).hitChance;
      return {
        target: { type: 'monster', id: monster.id }, tile: { ...monster.tile }, hitChance, aimedHitChance, canAim, flanked, inCover, modifiers,
      };
    });
}

/**
 * Moves the player across the battlefield, one action point a tile (two in marsh).
 * Friends in the way change places with him as he passes.
 */
export function combatMove(context: SimContext, tile: GridPoint): ActionResult {
  const { combat, player } = context.state;
  if (!combat) return refuse('There is no fight.');
  const refusal = refuseUnlessAffordable(context, 1);
  if (refusal) return refusal;
  if (sameTile(tile, player.tile)) return refuse('You are already there.');
  const destination = tilesWithinReach(context, player.tile, combat.actionPointsLeft, true).get(tileIndex(context.island.size, tile.x, tile.y));
  if (!destination || !sameTile(destination.tile, tile)) return refuse('You cannot get that far this turn.');

  let spent = 0;
  for (const step of stepsTo(destination)) {
    spent += actionCostToEnter(context, step);
    const isStanding = stepWithReactions(context, PLAYER_REF, step);
    if (!isStanding || !sameTile(player.tile, step)) break; // struck down, or knocked off course
  }
  if (!settleIfDecided(context)) spendPlayerActionPoints(context, spent);
  return SUCCESS;
}

/** Attacks with the equipped weapon, or bare hands. */
export function combatAttack(context: SimContext, target: CombatantRef): ActionResult {
  return attackWithWeapon(context, target, false);
}

/** Takes an extra action point over the same attack, for a much better chance to hit and to hit hard. */
export function combatAimedAttack(context: SimContext, target: CombatantRef): ActionResult {
  return attackWithWeapon(context, target, true);
}

function attackWithWeapon(context: SimContext, target: CombatantRef, aimed: boolean): ActionResult {
  if (!context.state.combat) return refuse('There is no fight.');
  const monster = enemyInFight(context, target);
  if (!monster) return refuse('That is not something to attack.');
  const weapon = wieldedWeapon(context.state.player.equippedWeapon);
  const actionCost = aimed ? aimedActionCost(context, weapon) : weapon.stats.actionCost;
  const refusal = refuseAttack(context, monster, weapon, actionCost);
  if (refusal) return refusal;

  useUpAmmunition(context, weapon);
  resolveWeaponAttack(context, PLAYER_REF, monster, weapon, { aimed });
  if (!settleIfDecided(context)) spendPlayerActionPoints(context, actionCost);
  return SUCCESS;
}

/** The monster behind a reference, if it is taking part in the fight. */
export function enemyInFight(context: SimContext, target: CombatantRef): MonsterState | undefined {
  return target.type === 'monster' && isInFight(context.state, target) ? findMonster(context.state, target.id) : undefined;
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
    - (isHeld ? FLEE_PENALTY_WHEN_ADJACENT : 0)
    + (hasPerk(context.state, 'fleet_footed') ? FLEET_FOOTED_FLEE_BONUS : 0);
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

/** The player gets clean away, with a few seconds' head start. */
export function breakAway(context: SimContext): void {
  const { state, events } = context;
  for (const monster of enemiesInFight(state)) {
    if (!monster.isHallucination && monster.mood === 'stalking') monster.thinkTimer = STALK_MEMORY_SECONDS;
  }
  setHeadStart(state, state.clockMinutes + FLEE_HEAD_START_SECONDS * GAME_MINUTES_PER_SECOND);
  events.emit('log', { text: 'You run. Behind you something takes its time.', tone: 'neutral' });
  finishCombat(context, 'fled');
  runFor(context, FLEE_HEAD_START_SECONDS);
}

/** Takes one round, or the thrown thing itself, from the pack. */
export function useUpAmmunition(context: SimContext, weapon: WieldedWeapon): void {
  if (weapon.stats.ammo) takePlayerItem(context, weapon.stats.ammo, 1);
  if (weapon.stats.consumedOnUse && weapon.item) takePlayerItem(context, weapon.item, 1);
}

/** Why this attack cannot be made, or null when it can. */
function refuseAttack(
  context: SimContext, monster: MonsterState, weapon: WieldedWeapon, actionCost = weapon.stats.actionCost,
): ActionResult | null {
  const { player } = context.state;
  const { stats } = weapon;
  if (currentCombatant(context)?.type !== 'player') return refuse('It is not your turn.');
  if (stats.ammo && !playerHas(context, stats.ammo)) return refuse(`You have no ${ITEMS[stats.ammo].name.toLowerCase()} left.`);
  if (weapon.item === 'salt_ward' && !isUncanny(monster)) return refuse('The sign means nothing to it. It belongs to this world.');
  if (!isInWeaponReach(context, player.tile, monster.tile, stats)) return refuse('You cannot reach it from here.');
  if (weapon.item === 'molotov' && distance(player.tile, monster.tile) < MIN_SPLASH_THROW_DISTANCE) {
    return refuse('Too close. You would burn with it.');
  }
  return refuseUnlessAffordable(context, actionCost);
}

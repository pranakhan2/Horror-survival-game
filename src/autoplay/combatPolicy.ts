/**
 * How the automated player fights: sensibly and without cunning. He binds his wounds
 * when they are bad, runs when he is losing, throws fire at what is worth it, hits
 * what he can hit best, and otherwise waits for it to come to him.
 */
import type { ItemId } from '../content/ids';
import { ITEMS } from '../content/items';
import { MONSTERS } from '../content/monsters';
import { GridPoint, chebyshevDistance, distance } from '../core/grid';
import {
  attackableTargets, attemptFlee, combatAimedAttack, combatAttack, combatBrace, combatGuard, combatMove, combatThrow, combatUseItem, endTurn, equipWeapon,
  fleeChance, isPlayerTurn, movementOptions, throwableTiles,
} from '../sim/gameplay';
import { difficultyOf } from '../sim/difficulty';
import { findMonster } from '../sim/queries';
import type { MonsterState } from '../sim/types';
import type { AutoPlayer } from './hands';

/** Shares of full health at which wounds are bound, and at which he would sooner be elsewhere. */
const HEAL_BELOW = 0.4;
const FLEE_BELOW = 0.3;
/** The same for someone who will not be carried home if he falls. */
const CAREFUL = { healBelow: 0.65, fleeBelow: 0.5 };
/** A fight that has gone on this many rounds is not being won. */
const WEARY_ROUNDS = 40;
/** Enemies with this much life left between them are worth a bottle of fire. */
const WORTH_BURNING = 45;
/** Rounds kept for a firearm to count as the best weapon. */
const FEWEST_ROUNDS = 3;
/** Turns spent waiting on guard for something that does not come, before going to it. */
const PATIENCE_TURNS = 2;
/** Actions in one turn after which something has gone wrong, and the turn is simply ended. */
const MOST_ACTIONS_PER_TURN = 12;

const HEALING: readonly ItemId[] = ['first_aid_kit', 'medicine', 'herbal_poultice', 'bandage', 'preserves', 'canned_food', 'painkillers'];

/** Fights until it is over, one way or another. */
export function fightOn(player: AutoPlayer): void {
  let turnsWaited = 0;
  while (player.state.combat) {
    if (!isPlayerTurn(player.ctx)) {
      player.advance();
      continue;
    }
    turnsWaited = takeTurn(player, turnsWaited) ? 0 : turnsWaited + 1;
    player.recorder.sample();
    player.stopIfDone();
  }
  player.advance();
}

/** Plays one turn. Returns whether anything was struck, thrown or approached. */
function takeTurn(player: AutoPlayer, turnsWaited: number): boolean {
  let hasActed = false;
  for (let action = 0; action < MOST_ACTIONS_PER_TURN && isPlayerTurn(player.ctx) && player.state.combat; action++) {
    player.recorder.charge('fighting', player.time.secondsPerCombatAction);
    const outcome = act(player, turnsWaited + (hasActed ? 0 : 1));
    if (outcome === 'turn_over') return hasActed;
    hasActed ||= outcome === 'acted';
  }
  if (isPlayerTurn(player.ctx)) endTurn(player.ctx);
  return hasActed;
}

type ActionOutcome = 'acted' | 'prepared' | 'turn_over';

/** Does the best single thing there is to do now. */
function act(player: AutoPlayer, turnsWaited: number): ActionOutcome {
  const { state, ctx } = player;
  const points = state.combat!.actionPointsLeft;
  const health = state.player.health / state.player.maxHealth;
  if (health < (isDeathFinal(player) ? CAREFUL.healBelow : HEAL_BELOW) && HEALING.some((item) => player.inPack(item) > 0 && combatUseItem(ctx, item).ok)) return 'prepared';
  if (wantsToRun(player, health) && points >= 2) {
    attemptFlee(ctx); // a failed attempt also answers "not ok", but it has cost the turn
    return 'turn_over';
  }
  const enemies = enemiesHere(player);
  if (throwSomething(player, enemies)) return 'acted';
  const weapon = bestWeapon(player);
  if (weapon !== state.player.equippedWeapon && points >= 4 && equipWeapon(ctx, weapon).ok) return 'prepared';
  if (strikeBest(player)) return 'acted';
  if (approach(player, enemies, turnsWaited)) return 'acted';
  if (points >= 2 && combatGuard(ctx).ok) return 'turn_over';
  if (points >= 1 && combatBrace(ctx).ok) return 'turn_over';
  endTurn(ctx);
  return 'turn_over';
}

function isDeathFinal(player: AutoPlayer): boolean {
  return difficultyOf(player.state).collapse === 'final';
}

/** Those in the fight, as he can count them himself. */
function enemiesHere(player: AutoPlayer): MonsterState[] {
  return player.state.combat!.order.flatMap((who) => {
    const monster = who.type === 'monster' ? findMonster(player.state, who.id) : undefined;
    return monster && monster.mood !== 'dead' ? [monster] : [];
  });
}

function wantsToRun(player: AutoPlayer, health: number): boolean {
  if (player.state.combat!.round > WEARY_ROUNDS) return true;
  const canHeal = HEALING.some((item) => player.inPack(item) > 0);
  if (health >= (isDeathFinal(player) ? CAREFUL.fleeBelow : FLEE_BELOW) || canHeal) return false;
  const left = enemiesHere(player).reduce((sum, monster) => sum + monster.health, 0);
  const ALMOST_OVER = 20;
  return left > ALMOST_OVER && fleeChance(player.ctx) > 0.2;
}

/** Fire for whatever is large or crowded; the Sign for what is not of this world. */
function throwSomething(player: AutoPlayer, enemies: readonly MonsterState[]): boolean {
  const { ctx } = player;
  const uncanny = enemies.filter((monster) => monster.kind === 'whisperer' || monster.kind === 'unraveled');
  // Three shrines and the altar ask for them; there is no fight worth being short there.
  const WARDS_KEPT = 4;
  if (uncanny.length > 0 && player.inPack('salt_ward') > WARDS_KEPT && throwNear(player, 'salt_ward', uncanny)) return true;
  const mortal = enemies.filter((monster) => !monster.isHallucination);
  const life = mortal.reduce((sum, monster) => sum + monster.health, 0);
  return life >= WORTH_BURNING && player.inPack('molotov') > 0 && !ctx.state.combat!.burningTiles.length && throwNear(player, 'molotov', mortal);
}

/** Throws at the tile, not under his own feet, that catches the most of them. */
function throwNear(player: AutoPlayer, item: ItemId, targets: readonly MonsterState[]): boolean {
  const { tile: own } = player.state.player;
  const caughtAt = (tile: GridPoint): number => targets.filter((monster) => chebyshevDistance(monster.tile, tile) <= 1).length;
  const best = throwableTiles(player.ctx, item)
    .filter((tile) => item !== 'molotov' || chebyshevDistance(tile, own) > 1)
    .sort((a, b) => caughtAt(b) - caughtAt(a) || distance(a, own) - distance(b, own))[0];
  return best !== undefined && caughtAt(best) > 0 && combatThrow(player.ctx, item, best).ok;
}

/** Hits whoever is likeliest to fall, aiming when there is a point to spare for it. */
function strikeBest(player: AutoPlayer): boolean {
  const target = attackableTargets(player.ctx)
    .map((option) => ({ option, health: findMonster(player.state, option.target.type === 'monster' ? option.target.id : -1)?.health ?? 0 }))
    .sort((a, b) => a.health / a.option.hitChance - b.health / b.option.hitChance)[0]?.option;
  if (!target) return false;
  const cost = ITEMS[player.state.player.equippedWeapon ?? 'tire_iron'].weapon!.actionCost;
  const canStrikeTwice = player.state.combat!.actionPointsLeft >= cost * 2;
  if (target.canAim && !canStrikeTwice && combatAimedAttack(player.ctx, target.target).ok) return true;
  return combatAttack(player.ctx, target.target).ok;
}

/** Steps into reach when there is strength left to strike from there, or when they will not come to him. */
function approach(player: AutoPlayer, enemies: readonly MonsterState[], turnsWaited: number): boolean {
  if (enemies.length === 0) return false;
  const weapon = player.state.player.equippedWeapon;
  const stats = weapon ? ITEMS[weapon].weapon : undefined;
  const reach = stats?.range ?? 1;
  const points = player.state.combat!.actionPointsLeft;
  const gapFrom = (tile: GridPoint): number => Math.min(...enemies.map((monster) => (reach > 2 ? distance(tile, monster.tile) : chebyshevDistance(tile, monster.tile))));
  const here = gapFrom(player.state.player.tile);
  const steps = movementOptions(player.ctx).filter((step) => !step.provokes);
  const strikeFrom = steps.filter((step) => gapFrom(step.tile) <= reach && step.cost + (stats?.actionCost ?? 3) <= points).sort((a, b) => a.cost - b.cost)[0];
  if (strikeFrom && here > reach) return combatMove(player.ctx, strikeFrom.tile).ok;
  const theyKeepAway = enemies.every((monster) => MONSTERS[monster.kind].attacks.every((attack) => attack.range > 1));
  if (!theyKeepAway && turnsWaited <= PATIENCE_TURNS) return false;
  const closer = steps.sort((a, b) => gapFrom(a.tile) - gapFrom(b.tile) || a.cost - b.cost)[0];
  return closer !== undefined && gapFrom(closer.tile) < here && combatMove(player.ctx, closer.tile).ok;
}

/** The weapon in the pack that does most for each action point, counting only firearms he has rounds for. */
export function bestWeapon(player: AutoPlayer): ItemId | null {
  const inHand = player.state.player.equippedWeapon;
  const worth = (item: ItemId): number => {
    const stats = ITEMS[item].weapon;
    if (!stats || stats.style === 'thrown' || item === 'flare_gun') return 0;
    // One already in use is fired until it is empty; another is not taken up for a round or two.
    if (stats.ammo && player.inPack(stats.ammo) < (item === inHand ? 1 : FEWEST_ROUNDS)) return 0;
    return ((stats.minDamage + stats.maxDamage) / 2) * stats.accuracy / stats.actionCost + (stats.range > 1 ? 0.3 : 0);
  };
  const candidates = [...new Set(player.state.player.inventory.map((stack) => stack.item))].filter((item) => worth(item) > 0);
  return candidates.sort((a, b) => worth(b) - worth(a))[0] ?? null;
}

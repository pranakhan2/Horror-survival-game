/**
 * The player's other choices in a fight: waiting on guard, bracing, shoving, and
 * throwing things at the ground. Plain attacks and movement are in playerCombat.ts.
 */
import { GridPoint, chebyshevDistance, distance } from '../../../core/grid';
import type { ItemId } from '../../../content/ids';
import { ITEMS } from '../../../content/items';
import type { SimContext } from '../../context';
import { isWalkable } from '../../queries';
import type { CombatantRef, MonsterState } from '../../types';
import { ActionResult, SUCCESS, refuse } from '../actionResult';
import { BRACE_LINE, GUARD_LINE, MONSTER_REFERENCE, SHOVE_BLOCKED_LINE, SHOVE_FAILED_LINE } from '../narration';
import { playerHas, takePlayerItem } from '../playerItems';
import { hasOpenLine } from '../sightLines';
import { hasPerk } from '../talents';
import {
  BRACE_MIN_ACTION_COST, BRAWLER_SHOVE_BONUS, GUARD_MIN_ACTION_COST, HAND_FLARE, MIN_SPLASH_THROW_DISTANCE, SHOVE_ACTION_COST,
  SHOVE_CHANCE, UNARMED_WEAPON,
} from '../tuning';
import { inflict, resolveGroundThrow, strikeFigment } from './attacks';
import { advanceTurn, refuseUnlessAffordable, settleIfDecided, spendPlayerActionPoints } from './combatFlow';
import { PLAYER_REF } from './combatants';
import { setStance } from './conditions';
import { WieldedWeapon, wieldedWeapon } from './odds';
import { enemyInFight } from './playerCombat';
import { pushAway } from './pushing';
import { weaponInHand } from './reactions';

/**
 * Spends the rest of the turn waiting. The first enemy to come within reach (or, with
 * a firearm, into clear view close by) is attacked at once, for nothing.
 */
export function combatGuard(context: SimContext): ActionResult {
  const refusal = refuseTactic(context, GUARD_MIN_ACTION_COST);
  if (refusal) return refusal;
  const { ammo } = weaponInHand(context, PLAYER_REF).stats;
  if (ammo && !playerHas(context, ammo)) return refuse(`You have no ${ITEMS[ammo].name.toLowerCase()} left.`);
  setStance(context.state, PLAYER_REF, 'guarding');
  context.events.emit('log', { text: GUARD_LINE, tone: 'neutral' });
  advanceTurn(context);
  return SUCCESS;
}

/** Spends the rest of the turn getting ready to be hit: half damage, and nothing knocks the player off balance. */
export function combatBrace(context: SimContext): ActionResult {
  const refusal = refuseTactic(context, BRACE_MIN_ACTION_COST);
  if (refusal) return refusal;
  setStance(context.state, PLAYER_REF, 'braced');
  context.events.emit('log', { text: BRACE_LINE, tone: 'neutral' });
  advanceTurn(context);
  return SUCCESS;
}

/** The chance (0..1) of pushing something back a tile, for showing beside the button. */
export function shoveChance(context: SimContext, target: CombatantRef): number {
  const monster = enemyInFight(context, target);
  if (!monster) return 0;
  const chance = SHOVE_CHANCE[monster.kind];
  return chance === 0 ? 0 : Math.min(1, chance + (hasPerk(context.state, 'brawler') ? BRAWLER_SHOVE_BONUS : 0));
}

/** Pushes an adjacent enemy one tile straight back, into fire if that is what is there. Against something solid, it staggers. */
export function combatShove(context: SimContext, target: CombatantRef): ActionResult {
  const { state, events, rng } = context;
  const monster = enemyInFight(context, target);
  if (!monster) return refuse('That is not something to push.');
  if (chebyshevDistance(monster.tile, state.player.tile) !== 1) return refuse('It is too far away to push.');
  const chance = shoveChance(context, target);
  if (chance === 0) return refuse('There is nothing there to put your hands against.');
  const refusal = refuseTactic(context, SHOVE_ACTION_COST);
  if (refusal) return refusal;

  if (monster.isHallucination) strikeFigment(context, PLAYER_REF, monster, { name: 'Shove' });
  else if (rng.chance(chance)) shoveBack(context, monster);
  else events.emit('log', { text: SHOVE_FAILED_LINE, tone: 'neutral' });
  if (!settleIfDecided(context)) spendPlayerActionPoints(context, SHOVE_ACTION_COST);
  return SUCCESS;
}

function shoveBack(context: SimContext, monster: MonsterState): void {
  const ref: CombatantRef = { type: 'monster', id: monster.id };
  if (pushAway(context, ref, context.state.player.tile)) {
    context.events.emit('log', { text: `You shove ${MONSTER_REFERENCE[monster.kind]} back.`, tone: 'good' });
  } else {
    context.events.emit('log', { text: SHOVE_BLOCKED_LINE, tone: 'good' });
    inflict(context, ref, 'staggered');
  }
}

/**
 * Throws something at a patch of ground, whether or not it is in hand: a molotov, an
 * Elder Sign, or a flare struck by hand. It always lands where it is meant to, though
 * nothing there takes the full force of it.
 */
export function combatThrow(context: SimContext, item: ItemId, tile: GridPoint): ActionResult {
  const weapon = asThrown(item);
  if (!weapon) return refuse('That is not for throwing.');
  const refusal = refuseThrow(context, item, weapon, tile) ?? refuseTactic(context, weapon.stats.actionCost);
  if (refusal) return refusal;
  takePlayerItem(context, item, 1);
  resolveGroundThrow(context, PLAYER_REF, weapon, tile);
  context.events.emit('itemUsed', { item });
  if (!settleIfDecided(context)) spendPlayerActionPoints(context, weapon.stats.actionCost);
  return SUCCESS;
}

/** The tiles an item could be thrown at right now. Empty when it cannot be thrown. */
export function throwableTiles(context: SimContext, item: ItemId): GridPoint[] {
  const weapon = asThrown(item);
  if (!weapon || refuseTactic(context, weapon.stats.actionCost)) return [];
  const { x, y } = context.state.player.tile;
  const reach = Math.ceil(weapon.stats.range);
  const tiles: GridPoint[] = [];
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const tile = { x: x + dx, y: y + dy };
      if (!refuseThrow(context, item, weapon, tile)) tiles.push(tile);
    }
  }
  return tiles;
}

/** How an item behaves when thrown, or null when it is not for throwing. */
function asThrown(item: ItemId): WieldedWeapon | null {
  if (item === 'flare') {
    return { item, name: ITEMS.flare.name, stats: { ...UNARMED_WEAPON, ...HAND_FLARE, style: 'thrown', minDamage: 0, maxDamage: 0 } };
  }
  const weapon = wieldedWeapon(item);
  return weapon.stats.style === 'thrown' ? weapon : null;
}

function refuseThrow(context: SimContext, item: ItemId, weapon: WieldedWeapon, tile: GridPoint): ActionResult | null {
  const { player } = context.state;
  if (!playerHas(context, item)) return refuse('You are not carrying that.');
  const range = distance(player.tile, tile);
  if (range > weapon.stats.range) return refuse('That is too far to throw.');
  if (!isWalkable(context, tile.x, tile.y)) return refuse('It would not land there.');
  if (!hasOpenLine(context, player.tile, tile)) return refuse('Something is in the way.');
  if (item === 'molotov' && range < MIN_SPLASH_THROW_DISTANCE) return refuse('Too close. You would burn with it.');
  return range === 0 ? refuse('Not at your own feet.') : null;
}

function refuseTactic(context: SimContext, actionCost: number): ActionResult | null {
  return context.state.combat ? refuseUnlessAffordable(context, actionCost) : refuse('There is no fight.');
}

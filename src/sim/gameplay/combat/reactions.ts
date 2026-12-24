/**
 * Moving under threat. Leaving an enemy's reach gives it a free attack, and
 * stepping into the reach of someone on guard invites theirs.
 */
import { GridPoint, chebyshevDistance, distance } from '../../../core/grid';
import type { MonsterAttack } from '../../../content/defs';
import { MONSTERS } from '../../../content/monsters';
import type { SimContext } from '../../context';
import { findMonster, findSurvivor } from '../../queries';
import type { CombatantRef, MonsterState, Mover, SurvivorState } from '../../types';
import { onPlayerSteppedFrom } from '../discovery';
import { haltMover } from '../movers';
import { playerHas, takePlayerItem } from '../playerItems';
import { hasPerk } from '../talents';
import { GUARD_FIREARM_RANGE_TILES } from '../tuning';
import { resolveMonsterAttack, resolveWeaponAttack } from './attacks';
import { enemiesInFight, isInFight, isStanding, moverOf, partyInFight, survivorAt } from './combatants';
import { stepOnto } from './combatMovement';
import { hasCondition, setStance, stanceOf } from './conditions';
import { catchFire } from './fire';
import { WieldedWeapon, isInAttackReach, isInWeaponReach, wieldedWeapon } from './odds';

/**
 * Takes one step, letting everyone entitled to react do so. Returns whether the
 * mover is still standing (though perhaps not where it meant to be). The caller settles the fight if it is decided.
 */
export function stepWithReactions(context: SimContext, who: CombatantRef, tile: GridPoint): boolean {
  const mover = moverOf(context.state, who)!;
  const previous = mover.tile;
  if (who.type === 'monster') sufferPartingBlows(context, who.id, mover, tile);
  else sufferClaws(context, who, mover, tile);
  if (!isStanding(context.state, who)) return false;
  if (mover.tile !== previous) return true; // knocked aside before the step could be taken

  const friend = who.type === 'monster' ? null : survivorAt(context.state, tile);
  stepOnto(mover, tile);
  if (friend) changePlaces(context, who, friend, previous);
  if (who.type === 'player') onPlayerSteppedFrom(context, previous);
  catchFire(context, who, tile);
  if (who.type === 'monster') springGuards(context, who.id, previous);
  return isStanding(context.state, who);
}

/** A friend in the way steps round to where the mover came from. Nobody gets a blow in at them for it. */
function changePlaces(context: SimContext, who: CombatantRef, friend: SurvivorState, vacated: GridPoint): void {
  haltMover(friend);
  friend.tile = { ...vacated };
  if (who.type === 'player') context.events.emit('log', { text: `You change places with ${friend.name}.`, tone: 'neutral' });
  const friendRef: CombatantRef = { type: 'survivor', id: friend.id };
  if (isInFight(context.state, friendRef)) catchFire(context, friendRef, vacated);
}

/** Monsters that would strike at someone in the party for stepping from one tile to another. */
export function monstersProvokedBy(context: SimContext, who: CombatantRef, from: GridPoint, to: GridPoint): MonsterState[] {
  if (who.type === 'player' && hasPerk(context.state, 'fleet_footed')) return [];
  return enemiesInFight(context.state).filter((monster) => {
    const isWilling = monster.mood !== 'fleeing' && !hasCondition(context.state, { type: 'monster', id: monster.id }, 'afraid');
    const claws = meleeAttackOf(monster);
    return isWilling && claws !== undefined && isInAttackReach(context, monster, claws, from) && chebyshevDistance(monster.tile, to) > 1;
  });
}

export function meleeAttackOf(monster: MonsterState): MonsterAttack | undefined {
  return MONSTERS[monster.kind].attacks.find((attack) => attack.range === 1);
}

function sufferClaws(context: SimContext, who: CombatantRef, mover: Mover, to: GridPoint): void {
  for (const monster of monstersProvokedBy(context, who, mover.tile, to)) {
    resolveMonsterAttack(context, monster, { ref: who, tile: mover.tile }, meleeAttackOf(monster)!, 'As you break away: ');
    if (!isStanding(context.state, who)) return;
  }
}

/** The player always strikes at what turns its back; a follower only when on guard. */
function sufferPartingBlows(context: SimContext, monsterId: number, mover: Mover, to: GridPoint): void {
  for (const { ref, tile } of partyInFight(context.state)) {
    const monster = findMonster(context.state, monsterId);
    if (!monster || !isStanding(context.state, { type: 'monster', id: monsterId })) return;
    if (ref.type === 'survivor' && stanceOf(context.state, ref) !== 'guarding') continue;
    const weapon = weaponInHand(context, ref);
    if (weapon.stats.style !== 'melee') continue;
    if (!isInWeaponReach(context, tile, mover.tile, weapon.stats) || isInWeaponReach(context, tile, to, weapon.stats)) continue;
    resolveWeaponAttack(context, ref, monster, weapon, {}, 'As it turns away: ');
  }
}

/** Anyone on guard strikes the first enemy to come within reach, and is then no longer on guard. */
function springGuards(context: SimContext, monsterId: number, previous: GridPoint): void {
  for (const { ref, tile } of partyInFight(context.state)) {
    const monster = findMonster(context.state, monsterId);
    if (!monster || !isStanding(context.state, { type: 'monster', id: monsterId })) return;
    if (stanceOf(context.state, ref) !== 'guarding') continue;
    const weapon = weaponInHand(context, ref);
    if (!isCoveredByGuard(context, tile, monster.tile, weapon) || isCoveredByGuard(context, tile, previous, weapon)) continue;
    if (!spendGuardAmmunition(context, ref, weapon)) continue;
    setStance(context.state, ref, null);
    resolveWeaponAttack(context, ref, monster, weapon, { onGuard: true }, 'On guard: ');
  }
}

function isCoveredByGuard(context: SimContext, from: GridPoint, to: GridPoint, weapon: WieldedWeapon): boolean {
  if (weapon.stats.style === 'firearm' && distance(from, to) > GUARD_FIREARM_RANGE_TILES) return false;
  return isInWeaponReach(context, from, to, weapon.stats);
}

/** Followers look after their own ammunition. */
function spendGuardAmmunition(context: SimContext, ref: CombatantRef, weapon: WieldedWeapon): boolean {
  const { ammo } = weapon.stats;
  if (!ammo || ref.type !== 'player') return true;
  if (!playerHas(context, ammo)) return false;
  takePlayerItem(context, ammo, 1);
  return true;
}

/** What someone in the party would strike with. Nobody throws things in a hurry. */
export function weaponInHand(context: SimContext, ref: CombatantRef): WieldedWeapon {
  const item = ref.type === 'player' ? context.state.player.equippedWeapon
    : ref.type === 'survivor' ? findSurvivor(context.state, ref.id)?.weapon ?? null : null;
  const weapon = wieldedWeapon(item);
  return weapon.stats.style === 'thrown' ? wieldedWeapon(null) : weapon;
}

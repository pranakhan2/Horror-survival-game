/**
 * Resolving blows: chances to hit, damage, special effects of the Elder Sign and
 * flares, deaths and what the dead leave behind.
 */
import { GridPoint, chebyshevDistance, distance, facingAngle, sameTile } from '../../../core/grid';
import type { MonsterAttack, WeaponStats } from '../../../content/defs';
import type { ItemId } from '../../../content/ids';
import { ITEMS } from '../../../content/items';
import { MONSTERS } from '../../../content/monsters';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { findSurvivor, hasLineOfSight, isNight } from '../../queries';
import type { CombatantRef, MonsterState, SurvivorState } from '../../types';
import { isPlayerHome } from '../homeBase';
import { playerLightRadius } from '../light';
import { dispelHallucination } from '../monsters';
import { ATTACK_HIT_LINES, ATTACK_MISS_LINES, DEATH_LINES, MONSTER_REFERENCE, capitalised } from '../narration';
import { makeNoise } from '../noise';
import { hurtPlayer, scaleAmount, scaledDamageTaken, shakePlayer } from '../playerCondition';
import { givePlayerItem } from '../playerItems';
import { setRecoiling } from '../scratchState';
import {
  DARKNESS_ACCURACY_PENALTY, FIREARM_FALLOFF_PER_TILE, FIREARM_STEADY_RANGE_TILES, FOLLOWER_ACCURACY_MULTIPLIER,
  MIN_HIT_CHANCE, PACK_ACCURACY_BONUS, UNARMED_WEAPON,
} from '../tuning';
import { enemiesInFight, moverOf, referenceTo, removeFromOrder } from './combatants';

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

/** Whether a creature belongs so little to this world that the Elder Sign drives it back. */
export function isUncanny(monster: MonsterState): boolean {
  return monster.isHallucination || monster.kind === 'whisperer' || monster.kind === 'unraveled';
}

/** Reach counts diagonals as one step up close, and true distance for anything thrown or fired. */
export function isInWeaponReach(context: SimContext, from: GridPoint, to: GridPoint, weapon: WeaponStats): boolean {
  const range = weapon.style === 'melee' ? chebyshevDistance(from, to) : distance(from, to);
  return range <= weapon.range && hasLineOfSight(context.island, from, to);
}

/** The player's chance (0..1) to hit a tile with a weapon, given distance and darkness. */
export function playerHitChance(context: SimContext, weapon: WeaponStats, target: GridPoint): number {
  const { state } = context;
  const isBlind = isNight(state) && playerLightRadius(state) === 0 && !isPlayerHome(context);
  return clampChance(accuracyAtDistance(weapon, state.player.tile, target) - (isBlind ? DARKNESS_ACCURACY_PENALTY : 0));
}

export function followerHitChance(follower: SurvivorState, weapon: WeaponStats, target: GridPoint): number {
  return clampChance(accuracyAtDistance(weapon, follower.tile, target) * FOLLOWER_ACCURACY_MULTIPLIER);
}

function accuracyAtDistance(weapon: WeaponStats, from: GridPoint, to: GridPoint): number {
  if (weapon.style !== 'firearm') return weapon.accuracy;
  const unsteadyTiles = Math.max(0, distance(from, to) - FIREARM_STEADY_RANGE_TILES);
  return weapon.accuracy - unsteadyTiles * FIREARM_FALLOFF_PER_TILE;
}

function clampChance(chance: number): number {
  return Math.min(1, Math.max(MIN_HIT_CHANCE, chance));
}

/** One attack by the player or their follower. Splash weapons catch every enemy near the target. */
export function resolveWeaponAttack(
  context: SimContext, attacker: CombatantRef, target: MonsterState, weapon: WieldedWeapon, hitChance: number,
): void {
  const attackerMover = moverOf(context.state, attacker)!;
  if (!sameTile(attackerMover.tile, target.tile)) attackerMover.facing = facingAngle(attackerMover.tile, target.tile);
  makeNoise(context, attackerMover.tile, weapon.stats.noise);

  if (target.isHallucination) return strikeFigment(context, attacker, target, weapon);
  if (!context.rng.chance(hitChance)) {
    announceWeaponAttack(context, attacker, target, weapon, false, 0);
    return;
  }
  for (const victim of monstersCaughtBy(context, target, weapon)) strikeMonster(context, attacker, victim, weapon);
}

function monstersCaughtBy(context: SimContext, target: MonsterState, weapon: WieldedWeapon): MonsterState[] {
  const radius = weapon.stats.splashRadius ?? 0;
  if (radius === 0) return [target];
  const nearby = enemiesInFight(context.state).filter((other) =>
    other !== target && chebyshevDistance(other.tile, target.tile) <= radius && (weapon.item !== 'salt_ward' || isUncanny(other)));
  return [target, ...nearby];
}

function strikeMonster(context: SimContext, attacker: CombatantRef, monster: MonsterState, weapon: WieldedWeapon): void {
  if (monster.isHallucination) return strikeFigment(context, attacker, monster, weapon);
  const rolledDamage = context.rng.int(weapon.stats.minDamage, weapon.stats.maxDamage);
  const damage = scaleAmount(rolledDamage, difficultyOf(context.state).damageDealt);
  monster.health = Math.max(0, monster.health - damage);
  announceWeaponAttack(context, attacker, monster, weapon, true, damage);
  if (monster.health === 0) killMonster(context, monster);
  else if (drivesBack(weapon, monster)) driveBack(context, monster);
}

/** Striking a figment always lands, and always lands on nothing. */
function strikeFigment(context: SimContext, attacker: CombatantRef, figment: MonsterState, weapon: WieldedWeapon): void {
  context.events.emit('attackResolved', {
    attacker, target: { type: 'monster', id: figment.id }, attackName: weapon.name,
    hit: true, damage: 0, sanityDamage: 0, killed: false,
  });
  removeFromOrder(context.state, { type: 'monster', id: figment.id });
  dispelHallucination(context, figment);
}

function announceWeaponAttack(
  context: SimContext, attacker: CombatantRef, target: MonsterState, weapon: WieldedWeapon, hit: boolean, damage: number,
): void {
  const killed = target.health === 0;
  context.events.emit('attackResolved', {
    attacker, target: { type: 'monster', id: target.id }, attackName: weapon.name, hit, damage, sanityDamage: 0, killed,
  });
  const victim = MONSTER_REFERENCE[target.kind];
  const wielder = attacker.type === 'player' ? 'You' : capitalised(referenceTo(context, attacker));
  const verbEnding = attacker.type === 'player' ? '' : 's';
  const text = hit
    ? `${wielder} hit${verbEnding} ${victim}. ${damage} damage.`
    : `${wielder} miss${verbEnding ? 'es' : ''} ${victim}.`;
  context.events.emit('log', { text, tone: hit ? 'good' : 'neutral' });
}

/** The Elder Sign drives back what does not belong; a flare drives back anything but the greatest. */
function drivesBack(weapon: WieldedWeapon, monster: MonsterState): boolean {
  if (weapon.item === 'salt_ward') return isUncanny(monster);
  return weapon.item === 'flare_gun' && monster.kind !== 'tide_horror' && monster.kind !== 'unraveled';
}

function driveBack(context: SimContext, monster: MonsterState): void {
  setRecoiling(context.state, monster.id, true);
  context.events.emit('log', { text: `${capitalised(MONSTER_REFERENCE[monster.kind])} recoils from it.`, tone: 'good' });
}

function killMonster(context: SimContext, monster: MonsterState): void {
  const { state, events } = context;
  monster.mood = 'dead';
  monster.thinkTimer = 0; // counts dawns from here; see clock.ts
  monster.path = [];
  monster.progress = 0;
  setRecoiling(state, monster.id, false);
  removeFromOrder(state, { type: 'monster', id: monster.id });
  events.emit('log', { text: DEATH_LINES[monster.kind], tone: 'neutral' });
  events.emit('monsterKilled', { monsterId: monster.id, kind: monster.kind, tile: { ...monster.tile }, siteId: monster.siteId });
  collectDrops(context, monster);
}

/** Whatever the dead were carrying goes straight into the pack, as far as it fits. */
function collectDrops(context: SimContext, monster: MonsterState): void {
  const found: string[] = [];
  for (const drop of MONSTERS[monster.kind].loot) {
    if (!context.rng.chance(drop.chance)) continue;
    if (givePlayerItem(context, drop.item, drop.quantity) < drop.quantity) found.push(ITEMS[drop.item].name.toLowerCase());
  }
  const text = found.length > 0 ? `It leaves something behind: ${found.join(', ')}.` : 'It leaves nothing.';
  context.events.emit('log', { text, tone: 'neutral' });
}

/** Chance (0..1) for a monster's attack to land. Ghouls do better with a packmate at the same victim. */
export function monsterHitChance(context: SimContext, monster: MonsterState, attack: MonsterAttack, target: GridPoint): number {
  const hasPackmateThere = monster.kind === 'gaunt_hound' && enemiesInFight(context.state).some(
    (other) => other !== monster && other.kind === monster.kind && chebyshevDistance(other.tile, target) === 1);
  return clampChance(attack.accuracy + (hasPackmateThere ? PACK_ACCURACY_BONUS : 0));
}

/** One attack by a monster on the player or their follower. A figment harms only the mind, then is gone. */
export function resolveMonsterAttack(
  context: SimContext, monster: MonsterState, target: { ref: CombatantRef; tile: GridPoint }, attack: MonsterAttack,
): void {
  const attacker: CombatantRef = { type: 'monster', id: monster.id };
  monster.facing = facingAngle(monster.tile, target.tile);
  const hit = context.rng.chance(monsterHitChance(context, monster, attack, target.tile));
  const rolledDamage = hit && !monster.isHallucination ? context.rng.int(attack.minDamage, attack.maxDamage) : 0;
  const { damage, sanityDamage, killed } = applyMonsterDamage(context, target.ref, rolledDamage, hit ? attack.sanityDamage : 0);

  context.events.emit('attackResolved', { attacker, target: target.ref, attackName: attack.name, hit, damage, sanityDamage, killed });
  context.events.emit('log', {
    text: describeMonsterAttack(context, monster, target.ref, attack, hit, damage, sanityDamage), tone: hit ? 'bad' : 'neutral',
  });
  if (killed && target.ref.type === 'survivor') buryFollower(context, target.ref.id);
  if (monster.isHallucination) {
    removeFromOrder(context.state, attacker);
    dispelHallucination(context, monster);
  }
}

/** Applies a blow, scaled for difficulty, and says what it really cost. Only the player's mind can be harmed. */
function applyMonsterDamage(
  context: SimContext, target: CombatantRef, rolledDamage: number, rolledSanityDamage: number,
): { damage: number; sanityDamage: number; killed: boolean } {
  const { state } = context;
  if (target.type === 'player') {
    const damage = hurtPlayer(context, rolledDamage);
    const sanityDamage = shakePlayer(context, rolledSanityDamage);
    return { damage, sanityDamage, killed: state.player.health === 0 };
  }
  const survivor = target.type === 'survivor' ? findSurvivor(state, target.id) : undefined;
  if (!survivor) return { damage: 0, sanityDamage: 0, killed: false };
  const damage = scaledDamageTaken(state, rolledDamage);
  survivor.health = Math.max(0, survivor.health - damage);
  return { damage, sanityDamage: 0, killed: survivor.health === 0 };
}

function describeMonsterAttack(
  context: SimContext, monster: MonsterState, target: CombatantRef, attack: MonsterAttack,
  hit: boolean, damage: number, sanityDamage: number,
): string {
  const toll = [
    ...(damage > 0 ? [`${damage} damage`] : []),
    ...(sanityDamage > 0 ? [`${sanityDamage} sanity`] : []),
  ].join(', ');
  const suffix = hit && toll ? ` ${toll}.` : '';
  const name = capitalised(MONSTER_REFERENCE[monster.kind]);
  if (target.type !== 'player') return `${name} ${hit ? 'reaches' : 'misses'} ${referenceTo(context, target)}.${suffix}`;
  const line = (hit ? ATTACK_HIT_LINES : ATTACK_MISS_LINES)[attack.name];
  return `${line ?? `${name} ${hit ? 'reaches you' : 'misses you'}.`}${suffix}`;
}

function buryFollower(context: SimContext, survivorId: number): void {
  const { state, events } = context;
  const survivor = findSurvivor(state, survivorId)!;
  survivor.status = 'dead';
  survivor.path = [];
  if (state.player.followerId === survivorId) state.player.followerId = null;
  removeFromOrder(state, { type: 'survivor', id: survivorId });
  events.emit('log', { text: `${survivor.name} says your name, quite calmly, and is dead.`, tone: 'bad' });
  events.emit('survivorDied', { survivorId });
}

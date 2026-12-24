/**
 * Resolving blows: whether they land, how well, what they do besides harm, and
 * what the dead leave behind. The odds themselves are worked out in odds.ts.
 */
import { GridPoint, chebyshevDistance, facingAngle, sameTile } from '../../../core/grid';
import type { MonsterAttack } from '../../../content/defs';
import { ITEMS } from '../../../content/items';
import { MONSTERS } from '../../../content/monsters';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { findMonster, findSurvivor } from '../../queries';
import type { CombatCondition, CombatantRef, MonsterState } from '../../types';
import { dispelHallucination } from '../monsters';
import { ATTACK_HIT_LINES, ATTACK_MISS_LINES, CONDITION_LINES, DEATH_LINES, MONSTER_REFERENCE, capitalised } from '../narration';
import { makeNoise } from '../noise';
import { hurtPlayer, scaleAmount, scaledDamageTaken, shakePlayer } from '../playerCondition';
import { givePlayerItem } from '../playerItems';
import {
  ATTACK_CONDITIONS, BRACED_DAMAGE_MULTIPLIER, CRITICAL_DAMAGE_MULTIPLIER, FLARE_FIRE_ROUNDS, GLANCING_CHANCE,
  GLANCING_DAMAGE_MULTIPLIER, GROUND_THROW_DAMAGE_SHARE, MOLOTOV_FIRE_ROUNDS, WEAPON_CONDITIONS,
} from '../tuning';
import { enemiesInFight, isInFight, moverOf, referenceTo, removeFromOrder } from './combatants';
import { addCondition, stanceOf } from './conditions';
import { setGroundAlight } from './fire';
import { AttackManner, AttackOdds, WieldedWeapon, describeModifiers, monsterOdds, weaponOdds } from './odds';
import { pushAway } from './pushing';

/** How well a blow landed. */
type Quality = 'solid' | 'critical' | 'glancing';

const QUALITY_MULTIPLIER: Record<Quality, number> = {
  solid: 1, critical: CRITICAL_DAMAGE_MULTIPLIER, glancing: GLANCING_DAMAGE_MULTIPLIER,
};
const QUALITY_NOTE: Record<Quality, string> = { solid: '', critical: ' A telling blow.', glancing: ' It only glances.' };

/** Whether a creature belongs so little to this world that the Elder Sign drives it back. */
export function isUncanny(monster: MonsterState): boolean {
  return monster.isHallucination || monster.kind === 'whisperer' || monster.kind === 'unraveled';
}

function monsterRef(monster: MonsterState): CombatantRef {
  return { type: 'monster', id: monster.id };
}

function rollQuality(context: SimContext, odds: AttackOdds): Quality {
  const roll = context.rng.next();
  if (roll < odds.criticalChance) return 'critical';
  return roll > 1 - GLANCING_CHANCE ? 'glancing' : 'solid';
}

// ---------------------------------------------------------------------------
// The player and their follower
// ---------------------------------------------------------------------------

/**
 * One attack by the player or their follower. Splash weapons catch every enemy near
 * the target. `lead` opens the log line, for blows struck out of turn.
 */
export function resolveWeaponAttack(
  context: SimContext, attacker: CombatantRef, target: MonsterState, weapon: WieldedWeapon,
  manner: AttackManner = {}, lead = '',
): void {
  const attackerMover = moverOf(context.state, attacker)!;
  if (!sameTile(attackerMover.tile, target.tile)) attackerMover.facing = facingAngle(attackerMover.tile, target.tile);
  makeNoise(context, attackerMover.tile, weapon.stats.noise);
  const targetTile = { ...target.tile };

  if (target.isHallucination) {
    strikeFigment(context, attacker, target, weapon);
  } else {
    const odds = weaponOdds(context, attacker, target, weapon, manner);
    if (context.rng.chance(odds.hitChance)) {
      for (const victim of monstersCaughtBy(context, target, weapon)) strikeMonster(context, attacker, victim, weapon, odds, lead);
    } else {
      announceWeaponAttack(context, attacker, target, weapon, { hit: false, damage: 0, quality: 'solid', odds, lead });
    }
  }
  spreadFire(context, weapon, targetTile);
}

/** Something thrown at the ground: it always lands, and everything nearby takes part of its force. */
export function resolveGroundThrow(context: SimContext, attacker: CombatantRef, weapon: WieldedWeapon, tile: GridPoint): void {
  const attackerMover = moverOf(context.state, attacker)!;
  attackerMover.facing = facingAngle(attackerMover.tile, tile);
  makeNoise(context, attackerMover.tile, weapon.stats.noise);
  const victims = weapon.stats.maxDamage > 0 ? enemiesNear(context, tile, weapon) : [];
  for (const victim of victims) {
    const odds = weaponOdds(context, attacker, victim, weapon);
    strikeMonster(context, attacker, victim, weapon, { ...odds, damageMultiplier: odds.damageMultiplier * GROUND_THROW_DAMAGE_SHARE }, '');
  }
  spreadFire(context, weapon, tile);
}

/** A molotov burns wherever it breaks; a flare burns where it lands. */
function spreadFire(context: SimContext, weapon: WieldedWeapon, tile: GridPoint): void {
  if (weapon.item === 'molotov') setGroundAlight(context, tile, weapon.stats.splashRadius ?? 0, MOLOTOV_FIRE_ROUNDS);
  if (weapon.item !== 'flare_gun' && weapon.item !== 'flare') return;
  setGroundAlight(context, tile, 0, FLARE_FIRE_ROUNDS);
  if (weapon.item === 'flare') frightenNear(context, tile);
}

/** A flare on the ground clears a space around itself. */
function frightenNear(context: SimContext, tile: GridPoint): void {
  for (const monster of enemiesInFight(context.state)) {
    if (chebyshevDistance(monster.tile, tile) <= 1 && isDrivenBackByFlares(monster)) inflict(context, monsterRef(monster), 'afraid');
  }
}

function isDrivenBackByFlares(monster: MonsterState): boolean {
  return monster.kind !== 'tide_horror' && monster.kind !== 'unraveled';
}

function monstersCaughtBy(context: SimContext, target: MonsterState, weapon: WieldedWeapon): MonsterState[] {
  if (!weapon.stats.splashRadius) return [target];
  return [target, ...enemiesNear(context, target.tile, weapon).filter((other) => other !== target)];
}

/** Everything a splash at this tile would catch. The Elder Sign touches only what is uncanny. */
function enemiesNear(context: SimContext, tile: GridPoint, weapon: WieldedWeapon): MonsterState[] {
  return enemiesInFight(context.state).filter((monster) =>
    chebyshevDistance(monster.tile, tile) <= (weapon.stats.splashRadius ?? 0) && (weapon.item !== 'salt_ward' || isUncanny(monster)));
}

function strikeMonster(
  context: SimContext, attacker: CombatantRef, monster: MonsterState, weapon: WieldedWeapon, odds: AttackOdds, lead: string,
): void {
  if (monster.isHallucination) return strikeFigment(context, attacker, monster, weapon);
  const quality = rollQuality(context, odds);
  const rolledDamage = context.rng.int(weapon.stats.minDamage, weapon.stats.maxDamage);
  const damage = damageToMonster(context, monster, rolledDamage * odds.damageMultiplier * QUALITY_MULTIPLIER[quality]);
  monster.health = Math.max(0, monster.health - damage);
  announceWeaponAttack(context, attacker, monster, weapon, { hit: true, damage, quality, odds, lead });
  if (monster.health === 0) killMonster(context, monster);
  else applyWeaponCondition(context, monster, weapon);
}

/** Damage after a braced stance and the difficulty have had their say. */
function damageToMonster(context: SimContext, monster: MonsterState, damage: number): number {
  const braced = stanceOf(context.state, monsterRef(monster)) === 'braced' ? BRACED_DAMAGE_MULTIPLIER : 1;
  return scaleAmount(damage * braced, difficultyOf(context.state).damageDealt);
}

/** Striking a figment always lands, and always lands on nothing. */
export function strikeFigment(context: SimContext, attacker: CombatantRef, figment: MonsterState, weapon: Pick<WieldedWeapon, 'name'>): void {
  context.events.emit('attackResolved', {
    attacker, target: monsterRef(figment), attackName: weapon.name, hit: true, damage: 0, sanityDamage: 0, killed: false,
  });
  removeFromOrder(context.state, monsterRef(figment));
  dispelHallucination(context, figment);
}

interface WeaponOutcome {
  hit: boolean;
  damage: number;
  quality: Quality;
  odds: AttackOdds;
  lead: string;
}

function announceWeaponAttack(
  context: SimContext, attacker: CombatantRef, target: MonsterState, weapon: WieldedWeapon,
  { hit, damage, quality, odds, lead }: WeaponOutcome,
): void {
  context.events.emit('attackResolved', {
    attacker, target: monsterRef(target), attackName: weapon.name, hit, damage, sanityDamage: 0, killed: target.health === 0,
  });
  const victim = MONSTER_REFERENCE[target.kind];
  const isPlayer = attacker.type === 'player';
  const wielder = isPlayer ? 'You' : capitalised(referenceTo(context, attacker));
  const deed = hit
    ? `${wielder} hit${isPlayer ? '' : 's'} ${victim}. ${damage} damage.${QUALITY_NOTE[quality]}`
    : `${wielder} miss${isPlayer ? '' : 'es'} ${victim}.`;
  context.events.emit('log', { text: `${lead}${deed}${describeModifiers(odds.modifiers)}`, tone: hit ? 'good' : 'neutral' });
}

/** What the weapon does besides harm: blood, balance, or nerve. */
function applyWeaponCondition(context: SimContext, monster: MonsterState, weapon: WieldedWeapon): void {
  if (drivesBack(weapon, monster)) {
    inflict(context, monsterRef(monster), 'afraid');
    return;
  }
  const effect = weapon.item ? WEAPON_CONDITIONS[weapon.item] : undefined;
  if (effect && context.rng.next() < effect.chance) inflict(context, monsterRef(monster), effect.condition);
}

/** The Elder Sign drives back what does not belong; a flare drives back anything but the greatest. */
function drivesBack(weapon: WieldedWeapon, monster: MonsterState): boolean {
  if (weapon.item === 'salt_ward') return isUncanny(monster);
  return weapon.item === 'flare_gun' && isDrivenBackByFlares(monster);
}

/** Puts a condition on someone and says so, unless they are proof against it. */
export function inflict(context: SimContext, who: CombatantRef, condition: CombatCondition): void {
  if (!addCondition(context.state, who, condition)) return;
  const [line, playerLine] = CONDITION_LINES[condition];
  const text = who.type === 'player' ? playerLine : `${capitalised(referenceTo(context, who))} ${line}`;
  context.events.emit('log', { text, tone: who.type === 'monster' ? 'good' : 'bad' });
}

// ---------------------------------------------------------------------------
// Monsters
// ---------------------------------------------------------------------------

/** One attack by a monster on the player or their follower. A figment harms only the mind, then is gone. */
export function resolveMonsterAttack(
  context: SimContext, monster: MonsterState, target: { ref: CombatantRef; tile: GridPoint }, attack: MonsterAttack, lead = '',
): void {
  const { rng, state, events } = context;
  const attacker = monsterRef(monster);
  monster.facing = facingAngle(monster.tile, target.tile);
  const odds = monsterOdds(context, monster, attack, target.tile);
  const hit = rng.chance(odds.hitChance);
  const quality = hit ? rollQuality(context, odds) : 'solid';
  const braced = stanceOf(state, target.ref) === 'braced' ? BRACED_DAMAGE_MULTIPLIER : 1;
  const rolledDamage = hit && !monster.isHallucination
    ? rng.int(attack.minDamage, attack.maxDamage) * odds.damageMultiplier * QUALITY_MULTIPLIER[quality] * braced : 0;
  const { damage, sanityDamage, killed } = applyMonsterDamage(context, target.ref, rolledDamage, hit ? attack.sanityDamage : 0);

  events.emit('attackResolved', { attacker, target: target.ref, attackName: attack.name, hit, damage, sanityDamage, killed });
  const qualityNote = damage > 0 ? QUALITY_NOTE[quality] : '';
  events.emit('log', {
    text: `${lead}${describeMonsterAttack(context, monster, target.ref, attack, { hit, damage, sanityDamage })}${qualityNote}${describeModifiers(odds.modifiers)}`,
    tone: hit ? 'bad' : 'neutral',
  });
  if (killed && target.ref.type === 'survivor') buryFollower(context, target.ref.id);
  else if (hit && !killed && !monster.isHallucination) applyAttackCondition(context, monster, target.ref, attack);
  if (monster.isHallucination) {
    removeFromOrder(state, attacker);
    dispelHallucination(context, monster);
  }
}

/** Being engulfed, bitten to the bone, or simply moved. */
function applyAttackCondition(context: SimContext, monster: MonsterState, victim: CombatantRef, attack: MonsterAttack): void {
  const effect = ATTACK_CONDITIONS[attack.name];
  if (!effect || context.rng.next() >= effect.chance) return;
  if (effect.condition !== 'shoved') {
    inflict(context, victim, effect.condition);
  } else if (stanceOf(context.state, victim) !== 'braced') {
    const moved = pushAway(context, victim, monster.tile);
    if (!moved) inflict(context, victim, 'staggered');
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
  { hit, damage, sanityDamage }: { hit: boolean; damage: number; sanityDamage: number },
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

// ---------------------------------------------------------------------------
// Harm without a hand behind it, and deaths
// ---------------------------------------------------------------------------

/** Damage from fire or bleeding, scaled for difficulty, with its log line and any death that follows. */
export function harm(context: SimContext, victim: CombatantRef, amount: number, cause: 'bleeding' | 'burning'): void {
  const { state, events } = context;
  const deed = cause === 'bleeding' ? 'bleed' : 'burn';
  if (victim.type === 'player') {
    const damage = hurtPlayer(context, amount);
    events.emit('log', { text: `You ${deed}. ${damage} damage.`, tone: 'bad' });
    return;
  }
  const monster = victim.type === 'monster' ? findMonster(state, victim.id) : undefined;
  const survivor = victim.type === 'survivor' ? findSurvivor(state, victim.id) : undefined;
  const body = monster ?? survivor;
  if (!body || monster?.isHallucination || !isInFight(state, victim)) return;
  const damage = monster ? scaleAmount(amount, difficultyOf(state).damageDealt) : scaledDamageTaken(state, amount);
  body.health = Math.max(0, body.health - damage);
  events.emit('log', { text: `${capitalised(referenceTo(context, victim))} ${deed}s. ${damage} damage.`, tone: monster ? 'good' : 'bad' });
  if (body.health > 0) return;
  if (monster) killMonster(context, monster);
  else if (survivor) buryFollower(context, survivor.id);
}

/** What follows when a monster has no health left: its place in the fight, the news, and whatever it carried. */
export function killMonster(context: SimContext, monster: MonsterState): void {
  const { state, events } = context;
  monster.mood = 'dead';
  monster.thinkTimer = 0; // counts dawns from here; see clock.ts
  monster.path = [];
  monster.progress = 0;
  removeFromOrder(state, monsterRef(monster));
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

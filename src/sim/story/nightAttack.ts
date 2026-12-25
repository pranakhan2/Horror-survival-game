/**
 * Night attacks on the family home. If the player is away it is settled on paper,
 * defence against strength; if the player is there, the attackers come over the wall.
 */
import type { MonsterKind } from '../../content/ids';
import { REASONED_ATTACKS } from '../../content/story/reasonedAttacks';
import { STRUCTURES } from '../../content/structures';
import type { Rng } from '../../core/rng';
import { rectCentre } from '../../core/grid';
import { ATTACK_AFTERMATH, NIGHT_ATTACK_TEXT } from '../../content/text/baseText';
import { DOOR_AFTERMATH } from '../../content/text/shelterText';
import type { StoryCard } from '../../content/text/storyText';
import type { SimContext } from '../context';
import { spawnMonster } from '../gameplay/monsters';
import { difficultyOf } from '../difficulty';
import { isDoorBarred, livingMonsters } from '../queries';
import { DUSK_MINUTE, MINUTES_PER_DAY } from '../types';
import { batterDoor } from './base/barricade';
import { baseDefence } from './base/building';
import { daysAtHouse } from './base/settled';
import { listStacks } from './base/jobs';
import { announce, changeHouseholdMorale, killSurvivor } from './effects';
import { FLAGS, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import { fill, listInProse, worldSlots } from './phrases';
import { familyHome, isPlayerAtBase, randomTileAround } from './places';
import { allHold } from './scenes/conditions';
import { carryOut } from './scenes/effects';
import { sceneSlots } from './scenes/sceneSlots';
import { raiseTension } from './tension';
import { household } from './survivors';
import {
  ATTACKERS, ATTACKER_SPAWN_DISTANCE, ATTACK_CHANCE, ATTACK_DELAY_MINUTES, ATTACK_STRENGTH, DOOR_DAMAGE_PER_POINT, MORALE, QUIET_DAYS, TENSION,
} from './tuning';

export type AttackOutcome = 'repelled' | 'damaged' | 'robbed' | 'terrible';

/** Margins of strength over defence at which things get worse. */
const DAMAGED_MARGIN = 0;
const ROBBED_MARGIN = 6;
const TERRIBLE_MARGIN = 14;
/** By this much, those who come while the player is at home can force the door itself. */
const BREACH_MARGIN = 10;

/** At nightfall: decides whether they will come, and when. Asking twice in one night changes nothing. */
export function planTheNight(ctx: SimContext, day: number): void {
  const { state, rng } = ctx;
  if (flagNumber(state, FLAGS.lastNightDay) >= day) return;
  state.flags[FLAGS.lastNightDay] = day;
  if (!state.base.established || daysAtHouse(ctx, day) < QUIET_DAYS || state.ending) return;
  if (!rng.chance(attackChance(ctx, day))) return;
  const nightfall = (day - 1) * MINUTES_PER_DAY + DUSK_MINUTE;
  state.flags[FLAGS.attackAt] = nightfall + rng.int(ATTACK_DELAY_MINUTES.min, ATTACK_DELAY_MINUTES.max);
}

function attackChance(ctx: SimContext, day: number): number {
  const { state } = ctx;
  const attackedLastNight = flagNumber(state, FLAGS.lastAttackDay) === day - 1;
  const lamp = state.base.structures.some((s) => s.kind === 'watch_lamp' && s.condition > 0);
  const chance = ATTACK_CHANCE.base + (daysAtHouse(ctx, day) - QUIET_DAYS) * ATTACK_CHANCE.perDay
    + (attackedLastNight ? ATTACK_CHANCE.afterAttack : 0) + (lamp ? ATTACK_CHANCE.watchLamp : 0)
    + (flagSet(state, FLAGS.lighthouseLit) ? ATTACK_CHANCE.lighthouse : 0);
  return Math.min(ATTACK_CHANCE.max, Math.max(0, chance * difficultyOf(state).threatPressure));
}

/** The minute at which tonight's attack is due, or null. */
export function attackDueAt(ctx: SimContext): number | null {
  const due = flagNumber(ctx.state, FLAGS.attackAt);
  return due > 0 ? due : null;
}

/** Brings tonight's attack forward to this moment, for the debug tools. */
export function triggerNightAttack(ctx: SimContext): boolean {
  ctx.state.flags[FLAGS.attackAt] = Math.floor(ctx.state.clockMinutes);
  runDueAttack(ctx);
  return true;
}

/** Carries out the attack once its hour has come. */
export function runDueAttack(ctx: SimContext): void {
  const due = attackDueAt(ctx);
  if (due === null || ctx.state.clockMinutes < due) return;
  delete ctx.state.flags[FLAGS.attackAt];
  const day = Math.floor(due / MINUTES_PER_DAY) + 1;
  // A night that runs past midnight still belongs to the evening it began.
  ctx.state.flags[FLAGS.lastAttackDay] = due % MINUTES_PER_DAY >= DUSK_MINUTE ? day : day - 1;
  raiseTension(ctx, TENSION.nightAttack);
  const strength = attackStrength(ctx.rng, daysAtHouse(ctx) + 1, flagSet(ctx.state, FLAGS.lighthouseLit), difficultyOf(ctx.state).threatPressure);
  if (isPlayerAtBase(ctx)) sendAttackers(ctx, strength);
  else settleOnPaper(ctx, strength);
}

/** Grows with the days; the lighthouse takes the heart out of it. */
export function attackStrength(rng: Rng, day: number, lighthouseLit: boolean, threatPressure = 1): number {
  const raw = ATTACK_STRENGTH.base + day * ATTACK_STRENGTH.perDay + rng.range(-ATTACK_STRENGTH.spread, ATTACK_STRENGTH.spread);
  return Math.max(1, raw * threatPressure * (lighthouseLit ? ATTACK_STRENGTH.lighthouseFactor : 1));
}

export function judgeAttack(strength: number, defence: number): AttackOutcome {
  const margin = strength - defence;
  if (margin <= DAMAGED_MARGIN) return 'repelled';
  if (margin <= ROBBED_MARGIN) return 'damaged';
  return margin <= TERRIBLE_MARGIN ? 'robbed' : 'terrible';
}

/** The player is away: works out what they will come home to. */
function settleOnPaper(ctx: SimContext, strength: number): void {
  const defence = baseDefence(ctx);
  const door = meetTheDoor(ctx, strength - defence);
  // While the bar holds, nothing behind it comes to harm.
  const outcome = door === 'held' ? 'repelled' : judgeAttack(strength, defence);
  const aftermath: string[] = door === 'unbarred' ? [] : [DOOR_AFTERMATH[door]];
  if (outcome !== 'repelled') aftermath.push(...damageStructures(ctx, outcome === 'damaged' ? 1 : 2));
  if (outcome === 'robbed' || outcome === 'terrible') aftermath.push(...robStash(ctx), ...woundResidents(ctx, outcome === 'terrible' ? 2 : 1));
  const card = ctx.rng.pick<StoryCard>(NIGHT_ATTACK_TEXT[outcome]);
  const text = [card.text, ...aftermath].join(' ');
  changeHouseholdMorale(ctx, outcome === 'repelled' ? MORALE.attackSurvived : MORALE.attackBad);
  ctx.state.storyteller.history.push(`night_attack:${outcome}`);
  writeJournal(ctx, 'event', card.title, text);
  announce(ctx, 'night_attack', card.title, text);
  // Last, so that the report comes before the notice of a death.
  if (outcome === 'terrible') maybeKillSomeone(ctx);
}

/** A barred front door takes the brunt of whatever outmatches the house. */
function meetTheDoor(ctx: SimContext, excess: number): 'held' | 'broken' | 'unbarred' {
  const home = ctx.island.familyHomeBuildingId;
  if (excess <= 0 || !isDoorBarred(ctx.state, home)) return 'unbarred';
  return batterDoor(ctx, home, excess * DOOR_DAMAGE_PER_POINT) ? 'held' : 'broken';
}

function damageStructures(ctx: SimContext, count: number): string[] {
  const { rng, state } = ctx;
  return rng.shuffled(state.base.structures).slice(0, count).map((structure) => {
    structure.condition = Math.max(0, structure.condition - rng.int(25, 55));
    ctx.events.emit('structureDamaged', { kind: structure.kind, plotId: structure.plotId });
    return fill(ATTACK_AFTERMATH.structure, { structure: STRUCTURES[structure.kind].name.toLowerCase() });
  });
}

/** Story objects are never taken: losing one could make the game unwinnable. */
const SAFE_FROM_THEFT = ['ritual_fragment', 'journal_page', 'fuse', 'radio_part', 'sealed_letter', 'keepsake', 'church_key', 'lighthouse_key', 'cellar_key', 'family_home_key'];

function robStash(ctx: SimContext): string[] {
  const { stash } = ctx.state.base;
  const taken = ctx.rng.shuffled(stash.filter((stack) => !SAFE_FROM_THEFT.includes(stack.item))).slice(0, 2)
    .map((stack) => ({ stack, quantity: Math.ceil(stack.quantity / 2) }));
  for (const { stack, quantity } of taken) {
    stack.quantity -= quantity;
    if (stack.quantity === 0) stash.splice(stash.indexOf(stack), 1);
  }
  return taken.length === 0 ? [] : [fill(ATTACK_AFTERMATH.stolen, { items: listStacks(taken.map(({ stack, quantity }) => ({ item: stack.item, quantity }))) })];
}

function woundResidents(ctx: SimContext, count: number): string[] {
  const hurt = ctx.rng.shuffled(household(ctx).filter((s) => s.status === 'resident')).slice(0, count);
  for (const resident of hurt) resident.health = Math.max(1, resident.health - ctx.rng.int(10, 25));
  return hurt.length === 0 ? [] : [fill(ATTACK_AFTERMATH.wounded, { names: listInProse(hurt.map((s) => s.name)) })];
}

/** On the gentlest level a bad night leaves people hurt, never dead. */
function maybeKillSomeone(ctx: SimContext): void {
  if (difficultyOf(ctx.state).threatPressure < 1) return;
  const DEATH_CHANCE = 0.5;
  const present = household(ctx).filter((s) => s.status === 'resident');
  if (present.length > 0 && ctx.rng.chance(DEATH_CHANCE)) killSurvivor(ctx, ctx.rng.pick(present));
}

/** The player is home: puts real attackers at the edge of the yard. */
function sendAttackers(ctx: SimContext, strength: number): void {
  const { rng, island, state } = ctx;
  const centre = rectCentre(familyHome(ctx).footprint);
  const wards = state.base.structures.some((s) => s.kind === 'ward_circle' && s.condition > 0);
  const excess = strength - baseDefence(ctx);
  const count = Math.max(1, Math.min(ATTACKERS.max, Math.round((ATTACKERS.min + excess / 5) * difficultyOf(state).threatPressure)));
  for (let i = 0; i < count; i++) {
    const tile = randomTileAround(ctx, rng, centre, ATTACKER_SPAWN_DISTANCE);
    if (tile) spawnMonster(ctx, chooseAttacker(rng, daysAtHouse(ctx) + 1, wards), tile, { mood: 'stalking', siteId: island.landmarks.familyHome });
  }
  const door = meetTheDoor(ctx, excess);
  if (excess > BREACH_MARGIN && door !== 'held') state.flags[FLAGS.homeBreached] = true;
  if (excess > ROBBED_MARGIN && door !== 'held') damageStructures(ctx, 1);
  const slots = worldSlots(ctx);
  const card = rng.pick(NIGHT_ATTACK_TEXT.playerHome);
  state.storyteller.history.push('night_attack:player_home');
  state.flags[UNEXPLAINED_FLAG] = true;
  writeJournal(ctx, 'event', card.title, fill(card.text, slots));
  announce(ctx, 'night_attack', card.title, fill(card.text, slots));
}

/** An attack met at home, of which nothing has been said since. */
const UNEXPLAINED_FLAG = 'story.nightUnexplained';
const reasonFlag = (id: string): string => `nightReason:${id}`;

/** In the morning, once in a while, there is something to show what they had come for. */
export function explainTheNight(ctx: SimContext): void {
  if (!flagSet(ctx.state, UNEXPLAINED_FLAG)) return;
  delete ctx.state.flags[UNEXPLAINED_FLAG];
  const open = REASONED_ATTACKS.filter(({ id, when }) => !flagSet(ctx.state, reasonFlag(id)) && allHold(ctx, when));
  if (open.length === 0) return;
  const { id, title, text, effects } = ctx.rng.pick(open);
  ctx.state.flags[reasonFlag(id)] = true;
  const told = fill(text, sceneSlots(ctx));
  writeJournal(ctx, 'event', title, told);
  announce(ctx, 'night_reason', title, told);
  carryOut(ctx, effects);
}

/** The door holds again once dawn comes or nobody who came against it is left. */
export function endBreach(ctx: SimContext, isDawn: boolean): void {
  if (!flagSet(ctx.state, FLAGS.homeBreached)) return;
  const besiegers = livingMonsters(ctx.state).some((m) => m.siteId === ctx.island.landmarks.familyHome && !m.isHallucination);
  if (isDawn || !besiegers) delete ctx.state.flags[FLAGS.homeBreached];
}

/** The Changed and the acolytes will step over salt; ghouls and stranger things will not. */
function chooseAttacker(rng: Rng, day: number, wards: boolean): MonsterKind {
  const kinds: [MonsterKind, number][] = [
    ['fogwalker', 6], ['gaunt_hound', wards ? 0 : 4], ['thrall', day >= 4 ? 4 : 1],
    ['whisperer', !wards && day >= 6 ? 2 : 0], ['tide_horror', !wards && day >= 8 ? 1 : 0],
  ];
  return rng.pickWeighted(kinds, ([, weight]) => weight)[0];
}

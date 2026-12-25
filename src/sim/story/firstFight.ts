/**
 * One easy fight at the house, early on, so that the player learns how fighting works
 * before it matters. A single weakened neighbour comes to the gate, alone. It happens
 * once, on every difficulty, after the desk has been read or at the first dusk.
 */
import { FIRST_FIGHT } from '../../content/text/storyText';
import { ISLAND_SURNAMES } from '../../content/text/names';
import { distance } from '../../core/grid';
import type { SimContext } from '../context';
import type { MonsterState } from '../types';
import { MONSTERS } from '../../content/monsters';
import { spawnMonster, vanishQuietly } from '../gameplay/monsters';
import { livingMonsters } from '../queries';
import { barredShelter } from './base/barricade';
import { showCard } from './cards';
import { FLAGS, flagNumber, flagSet, flagText } from './flags';
import { writeJournal } from './journal';
import { fill } from './phrases';
import { familyHome, isPlayerAtBase, randomTileAround } from './places';
import { FIRST_FIGHT_AFTER_DUSK_MINUTES, FIRST_FIGHT_CLEARANCE, FIRST_FIGHT_HEALTH_SHARE, FIRST_FIGHT_QUIET_MINUTES } from './tuning';

const GATE_DISTANCE = { min: 6, max: 9 };
const NEIGHBOUR = 'firstFightNeighbour';

/** Sets the hour, unless an earlier one has been set. */
function expectVisitor(ctx: SimContext, minutesFromNow: number): void {
  const { state } = ctx;
  if (!state.base.established || flagSet(state, FLAGS.firstFightOver)) return;
  const due = Math.floor(state.clockMinutes) + minutesFromNow;
  const already = flagNumber(state, FLAGS.firstFightDue, Infinity);
  state.flags[FLAGS.firstFightDue] = Math.min(already, due);
}

export function expectVisitorAfterStudy(ctx: SimContext): void {
  expectVisitor(ctx, FIRST_FIGHT_QUIET_MINUTES);
}

export function expectVisitorAfterDusk(ctx: SimContext): void {
  expectVisitor(ctx, FIRST_FIGHT_AFTER_DUSK_MINUTES);
}

/** Whether the lesson is still to come; other dangers hold off until it is past. */
export function isFirstFightPending(ctx: SimContext): boolean {
  return !flagSet(ctx.state, FLAGS.firstFightOver);
}

/** Brings the visitor when the hour has come and the player is at home with the door unbarred. */
export function runFirstFight(ctx: SimContext): void {
  const { state } = ctx;
  if (isFirstFightOn(ctx)) return checkVisitorIsGone(ctx);
  const isDue = isFirstFightPending(ctx) && state.clockMinutes >= flagNumber(state, FLAGS.firstFightDue, Infinity);
  if (isDue && !state.combat && isPlayerAtBase(ctx) && !barredShelter(ctx)) triggerFirstFight(ctx);
}

/** Brings him to the gate now. Returns false if there is nowhere for him to stand, or he is there already. */
export function triggerFirstFight(ctx: SimContext): boolean {
  const { state } = ctx;
  const tile = randomTileAround(ctx, ctx.rng, familyHome(ctx).door, GATE_DISTANCE);
  if (!tile || isFirstFightOn(ctx)) return false;
  sendOthersAway(ctx);
  state.flags[FLAGS.firstFight] = true;
  const visitor = spawnMonster(ctx, 'fogwalker', tile, { mood: 'stalking', siteId: ctx.island.landmarks.familyHome });
  visitor.health = Math.ceil(MONSTERS.fogwalker.maxHealth * FIRST_FIGHT_HEALTH_SHARE);
  state.flags[FLAGS.firstFightMonster] = visitor.id;
  keepVisitorComing(ctx, visitor);
  const neighbour = `Mr. ${ctx.rng.pick(unusedSurnames(ctx))}`;
  state.flags[NEIGHBOUR] = neighbour;
  showCard(ctx, 'first_fight', FIRST_FIGHT.arrives, { neighbour });
  return true;
}

function unusedSurnames(ctx: SimContext): readonly string[] {
  const free = ISLAND_SURNAMES.filter((surname) => !ctx.state.survivors.some((s) => s.name.endsWith(` ${surname}`)));
  return free.length > 0 ? free : ISLAND_SURNAMES;
}

function sendOthersAway(ctx: SimContext): void {
  for (const monster of livingMonsters(ctx.state)) {
    if (distance(monster.tile, ctx.state.player.tile) <= FIRST_FIGHT_CLEARANCE) vanishQuietly(ctx, monster);
  }
}

/** Whether the visitor is at the gate now. */
export function isFirstFightOn(ctx: SimContext): boolean {
  return flagSet(ctx.state, FLAGS.firstFight);
}

/** The lesson is over however it ended: won, run from, or lost. If he is still about, he goes. */
export function endFirstFight(ctx: SimContext): void {
  const { state } = ctx;
  if (!isFirstFightOn(ctx)) return;
  state.flags[FLAGS.firstFight] = false;
  state.flags[FLAGS.firstFightOver] = true;
  const visitor = visitorStillHere(ctx);
  if (visitor) vanishQuietly(ctx, visitor);
  const entry = visitor ? FIRST_FIGHT.escaped : FIRST_FIGHT.afterwards;
  const neighbour = flagText(state, NEIGHBOUR) ?? 'a neighbour';
  writeJournal(ctx, 'event', entry.title, fill(entry.text, { neighbour }));
}

function visitorStillHere(ctx: SimContext): MonsterState | undefined {
  const id = flagNumber(ctx.state, FLAGS.firstFightMonster, -1);
  return livingMonsters(ctx.state).find((monster) => monster.id === id);
}

function checkVisitorIsGone(ctx: SimContext): void {
  if (ctx.state.combat) return;
  const visitor = visitorStillHere(ctx);
  if (!visitor) return endFirstFight(ctx);
  keepVisitorComing(ctx, visitor);
}

/**
 * He has come for whoever is in the house, and the house does not keep him out: without this
 * he cannot sense a player indoors and only wanders the yard.
 */
function keepVisitorComing(ctx: SimContext, visitor: MonsterState): void {
  ctx.state.flags[FLAGS.homeBreached] = true;
  if (visitor.mood !== 'stalking') visitor.mood = 'stalking';
}

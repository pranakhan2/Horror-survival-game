/**
 * Sleep: time passes, body and mind mend, and sometimes the night has other plans.
 * The family home is best. Anywhere else will do if its door is barred.
 */
import { distance } from '../../../core/grid';
import { REST_LINES } from '../../../content/text/baseText';
import { DOOR_GIVES, DOOR_TRIED, SHELTER_REST_LINES } from '../../../content/text/shelterText';
import type { StoryCard } from '../../../content/text/storyText';
import type { StructureKind } from '../../../content/ids';
import type { Building } from '../../../world/types';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { homeIntruderRefusal } from '../../gameplay/intruders';
import { healPlayer } from '../../gameplay/playerCondition';
import { spawnMonster } from '../../gameplay/monsters';
import { hasPerk } from '../../gameplay/talents';
import { livingMonsters } from '../../queries';
import { DAWN_MINUTE, DUSK_MINUTE, MINUTES_PER_DAY } from '../../types';
import { announce, changeSanity } from '../effects';
import { writeJournal } from '../journal';
import { attackDueAt, planTheNight, runDueAttack } from '../nightAttack';
import { fill, siteName } from '../phrases';
import { isInsideHome, isPlayerAtBase, randomTileAround, siteById } from '../places';
import { restBonus } from '../progression';
import { household } from '../survivors';
import { raiseTension } from '../tension';
import {
  DOOR_TRIED_CHANCE, DOOR_TRIED_DAMAGE, MINUTES_PER_HOUR, REST_DANGER_RADIUS, REST_HEAL_PER_HOUR, REST_HOURS,
  REST_SANITY_PER_HOUR, SANITY, SHELTER_RECOVERY, TENSION, WE_VOICE_SANITY,
} from '../tuning';
import { barredShelter, batterDoor } from './barricade';

export type RestResult =
  | { ok: true; hoursRested: number; /** True when something cut it short. */ interrupted: boolean }
  | { ok: false; reason: string };

/**
 * Sleeps for some hours, in the family home or in any building whose door is barred.
 * An attack on the house wakes the player at the moment it begins; in a shelter,
 * something may try the door.
 */
export function rest(ctx: SimContext, hours: number): RestResult {
  const refusal = restRefusal(ctx);
  if (refusal) return { ok: false, reason: refusal };
  const wanted = Math.min(REST_HOURS.max, Math.max(REST_HOURS.min, Math.round(hours)));
  ctx.state.player.path = [];
  return isAtHome(ctx) ? sleepAtHome(ctx, wanted) : sleepInShelter(ctx, wanted, barredShelter(ctx)!);
}

/** The older name for `rest`. */
export const restAtBase = rest;

/** The house counts as home once it has been entered; until then it is only another building. */
function isAtHome(ctx: SimContext): boolean {
  return ctx.state.base.established && isInsideHome(ctx, ctx.state.player.tile);
}

function restRefusal(ctx: SimContext): string | null {
  const { state } = ctx;
  if (state.combat || state.ending) return 'Not now.';
  const intruder = homeIntruderRefusal(ctx);
  if (intruder) return intruder;
  const barred = barredShelter(ctx) !== null;
  if (!isAtHome(ctx) && !barred) return 'You will only sleep behind a barred door, or in your own house.';
  // Behind a bar, what merely wanders past can be slept through.
  const isTrouble = (mood: string): boolean => !barred || mood === 'stalking';
  const tooClose = livingMonsters(state).some((m) =>
    !m.isHallucination && isTrouble(m.mood) && distance(m.tile, state.player.tile) <= REST_DANGER_RADIUS);
  return tooClose ? 'There is something outside. You lie with your eyes open.' : null;
}

function sleepAtHome(ctx: SimContext, hours: number): RestResult {
  const { state } = ctx;
  const start = state.clockMinutes;
  const until = start + hours * MINUTES_PER_HOUR;
  planNightsBefore(ctx, start, until);
  const due = attackDueAt(ctx);
  const interrupted = due !== null && due < until;
  const minutesRested = (interrupted ? Math.max(start, due) : until) - start;
  passHours(ctx, minutesRested, 1);
  if (interrupted) {
    ctx.events.emit('log', { text: REST_LINES.broken, tone: 'eerie' });
    runDueAttack(ctx);
  } else {
    ctx.events.emit('log', { text: sleepLine(ctx), tone: 'good' });
  }
  return { ok: true, hoursRested: minutesRested / MINUTES_PER_HOUR, interrupted };
}

function sleepInShelter(ctx: SimContext, hours: number, shelter: Building): RestResult {
  const start = ctx.state.clockMinutes;
  const minutes = hours * MINUTES_PER_HOUR;
  const sleepsLightly = hasPerk(ctx.state, 'light_sleeper');
  if (sleepsLightly || !somethingComes(ctx, start, start + minutes, shelter)) {
    passHours(ctx, minutes, SHELTER_RECOVERY);
    ctx.events.emit('log', { text: SHELTER_REST_LINES.quiet, tone: 'good' });
    return { ok: true, hoursRested: hours, interrupted: false };
  }
  // It comes in the middle of the sleep. If the bar holds, the rest of the night can still be had.
  passHours(ctx, minutes / 2, SHELTER_RECOVERY);
  if (!doorIsTried(ctx, shelter)) return { ok: true, hoursRested: hours / 2, interrupted: true };
  passHours(ctx, minutes / 2, SHELTER_RECOVERY);
  ctx.events.emit('log', { text: SHELTER_REST_LINES.tried, tone: 'neutral' });
  return { ok: true, hoursRested: hours, interrupted: false };
}

/** Only sleep that takes in some of the night is disturbed, and less often where no light shows. */
function somethingComes(ctx: SimContext, start: number, until: number, shelter: Building): boolean {
  if (!includesNight(start, until)) return false;
  const boarded = ctx.state.fortifications[shelter.id]?.windowsBoarded ?? false;
  const chance = boarded ? DOOR_TRIED_CHANCE.boarded : DOOR_TRIED_CHANCE.showingLight;
  return ctx.rng.chance(Math.min(1, chance * difficultyOf(ctx.state).threatPressure));
}

function includesNight(start: number, until: number): boolean {
  const minuteOfDay = start % MINUTES_PER_DAY;
  const startsInNight = minuteOfDay < DAWN_MINUTE || minuteOfDay >= DUSK_MINUTE;
  return startsInNight || minuteOfDay + (until - start) > DUSK_MINUTE;
}

/** Something works at the door. Returns whether the bar held; on the gentlest level it always does. */
function doorIsTried(ctx: SimContext, shelter: Building): boolean {
  const { rng, state } = ctx;
  const { threatPressure } = difficultyOf(state);
  const rolled = rng.int(DOOR_TRIED_DAMAGE.min, DOOR_TRIED_DAMAGE.max) * threatPressure;
  const strength = state.fortifications[shelter.id]!.doorStrength;
  const held = batterDoor(ctx, shelter.id, threatPressure < 1 ? Math.min(rolled, strength - 1) : rolled);
  const card = rng.pick<StoryCard>(DOOR_TRIED);
  const text = fill(card.text, { place: siteName(siteById(ctx, shelter.siteId)) });
  const told = held ? text : `${text} ${DOOR_GIVES}`;
  if (!held) {
    const outside = randomTileAround(ctx, rng, shelter.door, { min: 3, max: 7 });
    if (outside) spawnMonster(ctx, 'fogwalker', outside, { mood: 'stalking' });
  }
  changeSanity(ctx, SANITY.doorTried);
  raiseTension(ctx, TENSION.frighteningIncident);
  state.storyteller.history.push(`door_tried:${held ? 'held' : 'broken'}`);
  writeJournal(ctx, 'event', card.title, told);
  announce(ctx, 'door_tried', card.title, told);
  return held;
}

/** A sleep that crosses dusk must find out now whether anything is coming. */
function planNightsBefore(ctx: SimContext, start: number, until: number): void {
  for (let day = Math.floor(start / MINUTES_PER_DAY); day * MINUTES_PER_DAY + DUSK_MINUTE <= until; day++) {
    if (day * MINUTES_PER_DAY + DUSK_MINUTE > start) planTheNight(ctx, day + 1);
  }
}

/** Moves the clock on and mends the sleeper. Dawn and dusk are announced by the gameplay clock on its next update. */
function passHours(ctx: SimContext, minutes: number, quality: number): void {
  ctx.state.clockMinutes += minutes;
  recover(ctx, (minutes / MINUTES_PER_HOUR) * quality * restBonus(ctx.state));
}

function recover(ctx: SimContext, hours: number): void {
  // The comforts of the house are only to be had there.
  const atHome = isPlayerAtBase(ctx);
  const has = (kind: StructureKind): boolean => atHome && ctx.state.base.structures.some((s) => s.kind === kind && s.condition > 0);
  const nursed = atHome && household(ctx).some((s) => s.status === 'resident' && s.job === 'nurse');
  healPlayer(ctx, hours * (REST_HEAL_PER_HOUR.base + (has('infirmary') ? REST_HEAL_PER_HOUR.infirmary : 0) + (nursed ? REST_HEAL_PER_HOUR.nurse : 0)));
  changeSanity(ctx, hours * (REST_SANITY_PER_HOUR.base + (has('campfire') ? REST_SANITY_PER_HOUR.campfire : 0)
    + (has('infirmary') ? REST_SANITY_PER_HOUR.infirmary : 0) + (has('watch_lamp') ? REST_SANITY_PER_HOUR.watchLamp : 0)));
}

function sleepLine(ctx: SimContext): string {
  if (ctx.state.player.sanity <= WE_VOICE_SANITY) return REST_LINES.sleptBadly;
  return ctx.state.base.structures.some((s) => s.kind === 'campfire') ? REST_LINES.sleptWell : REST_LINES.slept;
}

/** Sleeping at the house: time passes, body and mind mend, and sometimes the night has other plans. */
import { distance } from '../../../core/grid';
import { REST_LINES } from '../../../content/text/baseText';
import type { StructureKind } from '../../../content/ids';
import type { SimContext } from '../../context';
import { livingMonsters } from '../../queries';
import { DUSK_MINUTE, MINUTES_PER_DAY } from '../../types';
import { healPlayer } from '../../gameplay/playerCondition';
import { changeSanity } from '../effects';
import { attackDueAt, planTheNight, runDueAttack } from '../nightAttack';
import { isInsideHome } from '../places';
import { household } from '../survivors';
import {
  MINUTES_PER_HOUR, REST_DANGER_RADIUS, REST_HEAL_PER_HOUR, REST_HOURS, REST_SANITY_PER_HOUR, WE_VOICE_SANITY,
} from '../tuning';

export type RestResult =
  | { ok: true; hoursRested: number; /** True when an attack cut it short. */ interrupted: boolean }
  | { ok: false; reason: string };

/** Sleeps for some hours in the family home. A night attack wakes the player at the moment it begins. */
export function restAtBase(ctx: SimContext, hours: number): RestResult {
  const refusal = restRefusal(ctx);
  if (refusal) return { ok: false, reason: refusal };
  const { state } = ctx;
  const wanted = Math.min(REST_HOURS.max, Math.max(REST_HOURS.min, Math.round(hours)));
  const start = state.clockMinutes;
  const until = start + wanted * MINUTES_PER_HOUR;
  planNightsBefore(ctx, start, until);
  const due = attackDueAt(ctx);
  const interrupted = due !== null && due < until;
  const minutesRested = (interrupted ? Math.max(start, due) : until) - start;
  const hoursRested = minutesRested / MINUTES_PER_HOUR;
  // Dawn and dusk within these hours are announced by the gameplay clock on its next update.
  state.clockMinutes = start + minutesRested;
  recover(ctx, hoursRested);
  state.player.path = [];
  if (interrupted) {
    ctx.events.emit('log', { text: REST_LINES.broken, tone: 'eerie' });
    runDueAttack(ctx);
  } else {
    ctx.events.emit('log', { text: sleepLine(ctx), tone: 'neutral' });
  }
  return { ok: true, hoursRested, interrupted };
}

function restRefusal(ctx: SimContext): string | null {
  const { state } = ctx;
  if (state.combat || state.ending) return 'Not now.';
  if (!state.base.established || !isInsideHome(ctx, state.player.tile)) return 'You will only sleep behind a door you know.';
  const tooClose = livingMonsters(state).some((m) => !m.isHallucination && distance(m.tile, state.player.tile) <= REST_DANGER_RADIUS);
  return tooClose ? 'There is something outside. You lie with your eyes open.' : null;
}

/** A sleep that crosses dusk must find out now whether anything is coming. */
function planNightsBefore(ctx: SimContext, start: number, until: number): void {
  for (let day = Math.floor(start / MINUTES_PER_DAY); day * MINUTES_PER_DAY + DUSK_MINUTE <= until; day++) {
    if (day * MINUTES_PER_DAY + DUSK_MINUTE > start) planTheNight(ctx, day + 1);
  }
}

function recover(ctx: SimContext, hours: number): void {
  const has = (kind: StructureKind): boolean => ctx.state.base.structures.some((s) => s.kind === kind && s.condition > 0);
  const nursed = household(ctx).some((s) => s.status === 'resident' && s.job === 'nurse');
  healPlayer(ctx, hours * (REST_HEAL_PER_HOUR.base + (has('infirmary') ? REST_HEAL_PER_HOUR.infirmary : 0) + (nursed ? REST_HEAL_PER_HOUR.nurse : 0)));
  changeSanity(ctx, hours * (REST_SANITY_PER_HOUR.base + (has('campfire') ? REST_SANITY_PER_HOUR.campfire : 0)
    + (has('infirmary') ? REST_SANITY_PER_HOUR.infirmary : 0) + (has('watch_lamp') ? REST_SANITY_PER_HOUR.watchLamp : 0)));
}

function sleepLine(ctx: SimContext): string {
  if (ctx.state.player.sanity <= WE_VOICE_SANITY) return REST_LINES.sleptBadly;
  return ctx.state.base.structures.some((s) => s.kind === 'campfire') ? REST_LINES.sleptWell : REST_LINES.slept;
}

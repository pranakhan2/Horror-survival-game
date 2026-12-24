/** Incidents with teeth: things loosed on the island, and the fog itself. */
import { GridPoint, distance } from '../../../core/grid';
import type { MonsterKind } from '../../../content/ids';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { spawnMonster } from '../../gameplay/monsters';
import { isNight, livingMonsters } from '../../queries';
import { daysAtHouse } from '../base/settled';
import { isFirstFightPending } from '../firstFight';
import { FLAGS, flagFor, flagNumber, flagSet } from '../flags';
import { distanceFromHome, randomTileAround } from '../places';
import { raiseTension } from '../tension';
import {
  FOG_SURGE_MINUTES, LARGER_PARTIES_FROM_DAY, MAX_WANDERERS, SHRINE_PROTECTION_RADIUS, TENSION, WANDERER_BASE_CLEARANCE,
  WANDERER_DISTANCE,
} from '../tuning';
import { Incident, tell } from './types';

/** While the one easy fight is still to come, nothing worse is loosed for this many days at the house. */
const DAYS_KEPT_FOR_FIRST_FIGHT = 2;
/** Kinds that travel together, the day at the house on which they start to be seen abroad, and how many come. */
const PARTIES: readonly { kind: MonsterKind; fromDay: number; min: number; max: number; weight: number }[] = [
  { kind: 'fogwalker', fromDay: 1, min: 1, max: 3, weight: 6 },
  { kind: 'gaunt_hound', fromDay: 2, min: 2, max: 3, weight: 4 },
  { kind: 'thrall', fromDay: 2, min: 1, max: 2, weight: 4 },
  { kind: 'whisperer', fromDay: 4, min: 1, max: 1, weight: 2 },
];

/** Monsters abroad with no place of their own, beyond those the island began with. */
function wanderersLoosed(ctx: SimContext): number {
  const homeless = livingMonsters(ctx.state).filter((m) => m.siteId === null && !m.isHallucination).length;
  return homeless - ctx.island.monsterSpawns.filter((spawn) => spawn.siteId === null).length;
}

/** Ground near a cleansed shrine is left alone, as is the house. */
function isUnprotected(ctx: SimContext, tile: GridPoint): boolean {
  if (distanceFromHome(ctx, tile) < WANDERER_BASE_CLEARANCE) return false;
  return !ctx.island.sites.some((site) =>
    flagSet(ctx.state, flagFor.shrineCleansed(site.id)) && distance(site.centre, tile) <= SHRINE_PROTECTION_RADIUS);
}

/** The island before the house is reached, and the first day there, are left to dread rather than danger. */
function isTooSoon(ctx: SimContext): boolean {
  const days = daysAtHouse(ctx);
  return days < 1 || (days < DAYS_KEPT_FOR_FIRST_FIGHT && isFirstFightPending(ctx));
}

/** How many set out together: more as the days go by, fewer on gentler difficulties, always at least one. */
export function partySize(rolled: number, day: number, threatPressure: number): number {
  const grown = rolled + (day >= LARGER_PARTIES_FROM_DAY ? 1 : 0);
  return Math.max(1, Math.round(grown * threatPressure));
}

export const PRESSURE_INCIDENTS: readonly Incident[] = [
  {
    id: 'wanderers', mood: 'pressure',
    weight(ctx) {
      const { threatPressure } = difficultyOf(ctx.state);
      if (isTooSoon(ctx) || wanderersLoosed(ctx) >= MAX_WANDERERS * threatPressure) return 0;
      const base = (isNight(ctx.state) ? 8 : 5) * threatPressure;
      return flagSet(ctx.state, FLAGS.lighthouseLit) ? base / 2 : base;
    },
    run(ctx) {
      const { rng, state } = ctx;
      const day = daysAtHouse(ctx) + 1;
      const party = rng.pickWeighted(PARTIES.filter((p) => p.fromDay <= day), (p) => p.weight);
      const meetingPoint = randomTileAround(ctx, rng, state.player.tile, WANDERER_DISTANCE, (tile) => isUnprotected(ctx, tile));
      if (!meetingPoint) return false;
      const count = partySize(rng.int(party.min, party.max), day, difficultyOf(state).threatPressure);
      spawnMonster(ctx, party.kind, meetingPoint, { mood: 'roaming' });
      for (let i = 1; i < count; i++) {
        const beside = randomTileAround(ctx, rng, meetingPoint, { min: 1, max: 3 });
        if (beside) spawnMonster(ctx, party.kind, beside, { mood: 'roaming' });
      }
      raiseTension(ctx, TENSION.frighteningIncident);
      tell(ctx, 'wanderers');
      return true;
    },
  },
  {
    id: 'fog_surge', mood: 'pressure',
    weight(ctx) {
      if (isTooSoon(ctx) || flagNumber(ctx.state, FLAGS.fogSurgeUntil) > ctx.state.clockMinutes) return 0;
      return flagSet(ctx.state, FLAGS.lighthouseLit) ? 1.5 : 4;
    },
    run(ctx) {
      ctx.state.flags[FLAGS.fogSurgeUntil] = Math.floor(ctx.state.clockMinutes) + ctx.rng.int(FOG_SURGE_MINUTES.min, FOG_SURGE_MINUTES.max);
      raiseTension(ctx, TENSION.frighteningIncident / 2);
      tell(ctx, 'fog_surge', {}, 'event');
      return true;
    },
  },
];

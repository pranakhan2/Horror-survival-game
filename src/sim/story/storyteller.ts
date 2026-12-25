/**
 * The game's director. It watches how tense things have been, waits a decent
 * interval, and then lets one thing happen, or pointedly lets nothing happen.
 */
import { isStoryBusy } from './pending';
import { FOG_LIFTS_LINE } from '../../content/text/incidentText';
import { COLLAPSE_ENTRIES } from '../../content/text/storyText';
import type { SimContext } from '../context';
import { dayNumber } from '../queries';
import { EERIE_INCIDENTS } from './incidents/eerie';
import { PEOPLE_INCIDENTS } from './incidents/people';
import { PRESSURE_INCIDENTS } from './incidents/pressure';
import { Incident, timesTold } from './incidents/types';
import { FLAGS, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import { fill, worldSlots } from './phrases';
import { easeTension, raiseTension } from './tension';
import {
  FIRST_INCIDENT_MINUTES, HIGH_TENSION, HIGH_TENSION_GAP_FACTOR, INCIDENT_GAP_MINUTES, LIGHTHOUSE_GAP_FACTOR, LOW_TENSION,
  MINIMUM_INCIDENT_GAP, QUIET_AFTER_COLLAPSE_MINUTES, REPEAT_PENALTY, STILLNESS_WEIGHT, TENSION,
} from './tuning';

/** Everything the storyteller has to choose from. */
export const INCIDENTS: readonly Incident[] = [...EERIE_INCIDENTS, ...PRESSURE_INCIDENTS, ...PEOPLE_INCIDENTS];

/** A deliberate silence, weighed against the incidents. */
const STILLNESS = 'stillness';

/** Advances the director by some game minutes. Not called during combat or once the game is over. */
export function directStory(ctx: SimContext, minutes: number): void {
  easeTension(ctx, minutes);
  noticeLostSanity(ctx);
  liftFogSurge(ctx);
  const { state } = ctx;
  const due = flagNumber(state, FLAGS.nextIncidentAt);
  if (due === 0) {
    state.flags[FLAGS.nextIncidentAt] = Math.floor(state.clockMinutes) + FIRST_INCIDENT_MINUTES;
    return;
  }
  if (state.clockMinutes < due || isStoryBusy(state)) return;
  letSomethingHappen(ctx);
  state.storyteller.lastIncidentMinute = Math.floor(state.clockMinutes);
  state.flags[FLAGS.nextIncidentAt] = Math.floor(state.clockMinutes) + nextGap(ctx);
}

/** How long to leave the player alone after an incident. */
function nextGap(ctx: SimContext): number {
  const { state, rng } = ctx;
  let gap = rng.range(INCIDENT_GAP_MINUTES.min, INCIDENT_GAP_MINUTES.max);
  if (state.storyteller.tension >= HIGH_TENSION) gap *= HIGH_TENSION_GAP_FACTOR;
  if (flagSet(state, FLAGS.lighthouseLit)) gap *= LIGHTHOUSE_GAP_FACTOR;
  return Math.max(MINIMUM_INCIDENT_GAP, Math.round(gap));
}

function letSomethingHappen(ctx: SimContext): void {
  const weights = new Map<Incident | typeof STILLNESS, number>([[STILLNESS, STILLNESS_WEIGHT * stillnessFactor(ctx)]]);
  for (const incident of INCIDENTS) {
    const weight = weightNow(ctx, incident);
    if (weight > 0) weights.set(incident, weight);
  }
  // An incident may find at the last moment that it has no room to happen; then another is tried.
  while (weights.size > 0) {
    const chosen = ctx.rng.pickWeighted([...weights.keys()], (candidate) => weights.get(candidate)!);
    if (chosen === STILLNESS || chosen.run(ctx)) return;
    weights.delete(chosen);
  }
}

/** After a fright, quiet is likelier; after a long calm, less so. */
function stillnessFactor(ctx: SimContext): number {
  const { tension } = ctx.state.storyteller;
  if (tension >= HIGH_TENSION) return 2.5;
  return tension <= LOW_TENSION ? 0.6 : 1;
}

/** An incident's weight, bent by mood and worn down by repetition. The same thing never happens twice running. */
function weightNow(ctx: SimContext, incident: Incident): number {
  // One-off beats and night attacks share the history, but only incidents carry the number of their telling.
  if (!ctx.state.base.established && !incident.mayPrecedeHouse) return 0;
  const lastTold = ctx.state.storyteller.history.filter((entry) => entry.includes('#')).at(-1);
  if (lastTold?.startsWith(`${incident.id}#`)) return 0;
  return incident.weight(ctx) * moodFactor(ctx, incident.mood) * REPEAT_PENALTY ** timesTold(ctx, incident.id);
}

function moodFactor(ctx: SimContext, mood: Incident['mood']): number {
  const { tension } = ctx.state.storyteller;
  if (mood === 'pressure') {
    if (tension >= HIGH_TENSION) return 0;
    return (tension <= LOW_TENSION ? 1.6 : 1) * (dayNumber(ctx.state) === 1 ? 0.4 : 1);
  }
  if (mood === 'eerie') return tension >= HIGH_TENSION ? 0.4 : 1;
  return tension >= HIGH_TENSION ? 1.8 : 1;
}

/** Sanity lost to anything at all since the last look counts as a fright. */
function noticeLostSanity(ctx: SimContext): void {
  const { state } = ctx;
  const lost = flagNumber(state, FLAGS.lastSanity, state.player.sanity) - state.player.sanity;
  if (lost > 0) raiseTension(ctx, lost * TENSION.perPointOfSanityLost);
  state.flags[FLAGS.lastSanity] = state.player.sanity;
}

function liftFogSurge(ctx: SimContext): void {
  const until = flagNumber(ctx.state, FLAGS.fogSurgeUntil);
  if (until === 0 || ctx.state.clockMinutes < until) return;
  ctx.state.flags[FLAGS.fogSurgeUntil] = 0;
  ctx.events.emit('log', { text: FOG_LIFTS_LINE, tone: 'good' });
}

/** The player blacked out and has woken somewhere safe. Everything holds off for a while. */
export function onPlayerCollapsed(ctx: SimContext, cause: 'health' | 'sanity'): void {
  const { state } = ctx;
  state.storyteller.tension = 0;
  state.storyteller.history.push(`collapse:${cause}`);
  state.flags[FLAGS.nextIncidentAt] = Math.floor(state.clockMinutes) + QUIET_AFTER_COLLAPSE_MINUTES;
  state.flags[FLAGS.lastSanity] = state.player.sanity;
  // Nothing may be waiting at the bedside: a planned attack is called off, and the door holds.
  delete state.flags[FLAGS.attackAt];
  delete state.flags[FLAGS.homeBreached];
  const slots = worldSlots(ctx);
  const wokeAt = state.base.established ? slots.house! : slots.dock!;
  writeJournal(ctx, 'event', COLLAPSE_ENTRIES[cause].title, fill(COLLAPSE_ENTRIES[cause].text, { ...slots, wokeAt }));
}

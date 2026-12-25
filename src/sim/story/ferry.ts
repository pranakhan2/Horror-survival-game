/**
 * The way off the island: power at the mast, a radio set at the house to speak
 * through it, a voice from the mainland, and the ferry, in her own time.
 */
import { RADIO_SET_CARD } from '../../content/text/baseText';
import {
  DEVICE_LINES, DOCK_WATCH_BEGINS, FERRY_ARRIVES, FERRY_QUEST, FERRY_STANDS_OFF, RADIO_CONTACT, StoryCard,
} from '../../content/text/storyText';
import type { SimContext } from '../context';
import { DAWN_MINUTE, DUSK_MINUTE, MINUTES_PER_DAY } from '../types';
import { showCard } from './cards';
import { claimedCurios } from './chapters/curioClaims';
import { beginOnGround } from './chapters/index';
import { radioGround } from './chapters/layout';
import { changeSanity } from './effects';
import { FLAGS, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import { fill, worldSlots } from './phrases';
import { devicesOfKind, isAtSite } from './places';
import { findQuest, objective, setStepProgress, startQuest } from './quests/engine';
import { storyQuest } from './quests/storyQuest';
import { piecesFound } from './scenes/conditions';
import { bringOut } from './scenes/effects';
import { DOCK_ATTACKERS, DOCK_WATCH_MINUTES, FERRY_WAIT_MINUTES, LONGEST_TICK_AT_THE_DOCK, MINUTES_PER_HOUR, PIECES_BEFORE_THE_MAST, SANITY } from './tuning';

const STANDS_OFF_FLAG = 'story.ferryStandsOff';
/** Minutes for which the dock has been kept. */
const DOCK_WATCH_FLAG = 'story.dockWatch';

export function hasRadioSet(ctx: SimContext): boolean {
  return ctx.state.base.structures.some((structure) => structure.kind === 'radio_set');
}

/** Whether a voice could get through at all: the gate has to have lost some of its hold on the air first. */
export function isAirClearing(ctx: SimContext): boolean {
  return piecesFound(ctx) >= PIECES_BEFORE_THE_MAST;
}

/** Opens the journey to the mast, once it could lead anywhere. */
export function startRadioQuest(ctx: SimContext): void {
  const [radio] = devicesOfKind(ctx, 'radio_transmitter');
  if (!radio || !ctx.state.base.established || !isAirClearing(ctx) || findQuest(ctx, 'main:radio') || flagSet(ctx.state, FLAGS.ferryRecalled)) return;
  beginOnGround(ctx, radioGround(ctx.island));
}

/** The set at the house is built. What it brings in depends on how much of the seal has been found. */
export function onRadioSetBuilt(ctx: SimContext): void {
  if (isAirClearing(ctx)) showCard(ctx, 'radio_set', RADIO_SET_CARD);
  else ctx.events.emit('log', { text: DEVICE_LINES.radioOnlyMusic, tone: 'eerie' });
  startRadioQuest(ctx);
}

/** Somebody on the mainland has answered, and the ferry is sent for. Follows on the quest of the mast. */
export function callMainland(ctx: SimContext): void {
  const { state, island } = ctx;
  if (flagSet(state, FLAGS.ferryRecalled)) return;
  state.flags[FLAGS.ferryRecalled] = true;
  state.flags[FLAGS.ferryArrivesAt] = inDaylight(Math.floor(state.clockMinutes) + FERRY_WAIT_MINUTES);
  changeSanity(ctx, SANITY.radio);
  // Where there was no dial to turn, the voice has not been heard yet.
  if (![...claimedCurios(ctx).values()].some((claim) => claim.ground === 'radio')) showCard(ctx, 'radio_contact', RADIO_CONTACT);
  const ramp = devicesOfKind(ctx, 'ferry_ramp')[0];
  if (!ramp) return;
  const slots = worldSlots(ctx);
  startQuest(ctx, storyQuest('main:ferry', {
    title: FERRY_QUEST.title, description: fill(FERRY_QUEST.description, slots), done: FERRY_QUEST.done,
    steps: [
      { id: 'wait', siteId: null, objective: objective('survive_until', FERRY_QUEST.objectives[0], { targetId: ferryArrivalMinute(ctx) }) },
      { id: 'hold', siteId: island.landmarks.ferryDock, objective: objective('use_device', fill(FERRY_QUEST.objectives[1], slots), { count: DOCK_WATCH_MINUTES }) },
      { id: 'ramp', siteId: island.landmarks.ferryDock, objective: objective('use_device', fill(FERRY_QUEST.objectives[2], slots), { targetId: ramp.id }) },
    ],
  }));
}

function ferryArrivalMinute(ctx: SimContext): number {
  return flagNumber(ctx.state, FLAGS.ferryArrivesAt);
}

/** Moves a time that falls in the dark on to the next morning; no master would bring her in by night. */
function inDaylight(minute: number): number {
  const MORNING_TIDE = DAWN_MINUTE + 2 * MINUTES_PER_HOUR;
  const dayStart = Math.floor(minute / MINUTES_PER_DAY) * MINUTES_PER_DAY;
  const minuteOfDay = minute - dayStart;
  if (minuteOfDay < MORNING_TIDE) return dayStart + MORNING_TIDE;
  return minuteOfDay >= DUSK_MINUTE - MINUTES_PER_HOUR ? dayStart + MINUTES_PER_DAY + MORNING_TIDE : minute;
}

/** Has the boat stand off when she is due, and brings her in when the dock has been kept for long enough. */
export function tendFerry(ctx: SimContext, minutes: number): void {
  const { state } = ctx;
  if (!flagSet(state, FLAGS.ferryRecalled) || flagSet(state, FLAGS.ferryArrived) || state.clockMinutes < ferryArrivalMinute(ctx)) return;
  if (!flagSet(state, STANDS_OFF_FLAG)) {
    state.flags[STANDS_OFF_FLAG] = true;
    tell(ctx, 'ferry_stands_off', FERRY_STANDS_OFF);
  }
  if (isAtSite(ctx, ctx.island.landmarks.ferryDock)) keepTheDock(ctx, minutes);
}

/** Only time spent at the dock counts. They come for it twice: at the beginning, and when it is half over. */
function keepTheDock(ctx: SimContext, minutes: number): void {
  const { flags } = ctx.state;
  const before = flagNumber(ctx.state, DOCK_WATCH_FLAG);
  // Whoever arrives and at once lets hours go by has not been keeping watch.
  const after = Math.min(DOCK_WATCH_MINUTES, before + Math.min(minutes, LONGEST_TICK_AT_THE_DOCK));
  flags[DOCK_WATCH_FLAG] = after;
  if (before === 0) tell(ctx, 'dock_watch', DOCK_WATCH_BEGINS);
  const halfway = DOCK_WATCH_MINUTES / 2;
  if (before === 0 || (before < halfway && after >= halfway)) bringOut(ctx, 'fogwalker', DOCK_ATTACKERS);
  const quest = findQuest(ctx, 'main:ferry');
  if (quest) setStepProgress(ctx, quest, 'hold', after);
  if (after >= DOCK_WATCH_MINUTES) bringHerIn(ctx);
}

function bringHerIn(ctx: SimContext): void {
  ctx.state.flags[FLAGS.ferryArrived] = true;
  tell(ctx, 'ferry_arrives', FERRY_ARRIVES);
}

function tell(ctx: SimContext, id: string, card: StoryCard): void {
  writeJournal(ctx, 'event', fill(card.title, worldSlots(ctx)), fill(card.text, worldSlots(ctx)));
  showCard(ctx, id, card);
}

/** For the debug tools: the hour on the dock, over in a moment. */
export function finishDockWatch(ctx: SimContext): void {
  if (flagSet(ctx.state, FLAGS.ferryArrived)) return;
  Object.assign(ctx.state.flags, { [STANDS_OFF_FLAG]: true, [DOCK_WATCH_FLAG]: DOCK_WATCH_MINUTES });
  const quest = findQuest(ctx, 'main:ferry');
  if (quest) setStepProgress(ctx, quest, 'hold', DOCK_WATCH_MINUTES);
  bringHerIn(ctx);
}

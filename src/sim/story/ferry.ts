/**
 * The way off the island: power at the mast, a radio set at the house to speak
 * through it, a voice from the mainland, and the ferry, in her own time.
 */
import { RADIO_SET_CARD } from '../../content/text/baseText';
import { FERRY_ARRIVES, FERRY_QUEST, KEY_HINT, RADIO_CONTACT, RADIO_QUEST } from '../../content/text/storyText';
import { STRUCTURES } from '../../content/structures';
import type { SimContext } from '../context';
import { DAWN_MINUTE, DUSK_MINUTE, MINUTES_PER_DAY } from '../types';
import { showCard } from './cards';
import { siteHolding } from './chapters/steps';
import { changeSanity, countOwned } from './effects';
import { FLAGS, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import { fill, numberWord, siteName, worldSlots } from './phrases';
import { devicesOfKind, siteById } from './places';
import { adjustedCost } from './progression';
import { findQuest, objective, startQuest } from './quests/engine';
import { StoryStep, storyQuest } from './quests/storyQuest';
import { FERRY_WAIT_MINUTES, MINUTES_PER_HOUR, SANITY } from './tuning';

export function hasRadioSet(ctx: SimContext): boolean {
  return ctx.state.base.structures.some((structure) => structure.kind === 'radio_set');
}

function isMastWorking(ctx: SimContext): boolean {
  return devicesOfKind(ctx, 'radio_transmitter').some((radio) => ctx.state.interactables[radio.id]?.activated);
}

/** Opens the journey to the mast, if it is still to be made. */
export function startRadioQuest(ctx: SimContext): void {
  const siteId = ctx.island.landmarks.radioTower;
  const generator = devicesOfKind(ctx, 'generator').find((device) => device.siteId === siteId);
  const radio = devicesOfKind(ctx, 'radio_transmitter')[0];
  if (!radio || findQuest(ctx, 'main:radio') || flagSet(ctx.state, FLAGS.ferryRecalled)) return;
  const slots = { ...worldSlots(ctx), keyHint: keyHint(ctx, siteId), electronicsNeeded: numberWord(electronicsForRadioSet(ctx)) };
  const [power, repair, set] = RADIO_QUEST.objectives.map((line) => fill(line, slots)) as [string, string, string];
  const steps: (StoryStep | null)[] = [
    generator ? { id: 'power', siteId, objective: objective('use_device', power, { targetId: generator.id }) } : null,
    { id: 'repair', siteId, objective: objective('use_device', repair, { targetId: radio.id }) },
    { id: 'set', siteId: ctx.island.landmarks.familyHome, objective: objective('build_structure', set, { structure: 'radio_set' }) },
  ];
  startQuest(ctx, storyQuest('main:radio', {
    title: RADIO_QUEST.title, description: fill(RADIO_QUEST.description, slots), done: RADIO_QUEST.done,
    steps: steps.filter((step): step is StoryStep => step !== null),
  }));
}

function electronicsForRadioSet(ctx: SimContext): number {
  return adjustedCost(ctx.state, STRUCTURES.radio_set.cost).find((need) => need.item === 'electronics')?.quantity ?? 0;
}

/** Where the key to the station is, as a sentence, or nothing when it is not needed. */
function keyHint(ctx: SimContext, siteId: number): string {
  const locked = ctx.island.buildings.find((b) =>
    b.siteId === siteId && b.kind === 'radio_station' && b.keyItem !== null && !ctx.state.unlockedBuildings.includes(b.id));
  if (!locked?.keyItem || countOwned(ctx, locked.keyItem) > 0) return '';
  const holder = siteHolding(ctx, locked.keyItem);
  return holder === null ? '' : fill(KEY_HINT, { keySite: siteName(siteById(ctx, holder)) });
}

/** The set at the house is built: if the mast already works, it reaches the mainland at once. */
export function onRadioSetBuilt(ctx: SimContext): void {
  if (isMastWorking(ctx)) return callMainland(ctx);
  showCard(ctx, 'radio_set', RADIO_SET_CARD);
  startRadioQuest(ctx);
}

/** With mast and set both working, somebody answers, and the ferry is sent for. */
export function callMainland(ctx: SimContext): void {
  const { state, island } = ctx;
  if (flagSet(state, FLAGS.ferryRecalled)) return;
  state.flags[FLAGS.ferryRecalled] = true;
  state.flags[FLAGS.ferryArrivesAt] = inDaylight(Math.floor(state.clockMinutes) + FERRY_WAIT_MINUTES);
  changeSanity(ctx, SANITY.radio);
  writeJournal(ctx, 'event', RADIO_CONTACT.title, RADIO_CONTACT.text);
  showCard(ctx, 'radio_contact', RADIO_CONTACT);
  const ramp = devicesOfKind(ctx, 'ferry_ramp')[0];
  if (!ramp) return;
  const slots = worldSlots(ctx);
  startQuest(ctx, storyQuest('main:ferry', {
    title: FERRY_QUEST.title, description: fill(FERRY_QUEST.description, slots), done: FERRY_QUEST.done,
    steps: [
      { id: 'wait', siteId: null, objective: objective('survive_until', FERRY_QUEST.objectives[0], { targetId: ferryArrivalMinute(ctx) }) },
      { id: 'ramp', siteId: island.landmarks.ferryDock, objective: objective('use_device', fill(FERRY_QUEST.objectives[1], slots), { targetId: ramp.id }) },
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

/** Brings the boat in when it is due. */
export function checkFerry(ctx: SimContext): void {
  const { state } = ctx;
  if (!flagSet(state, FLAGS.ferryRecalled) || flagSet(state, FLAGS.ferryArrived) || state.clockMinutes < ferryArrivalMinute(ctx)) return;
  state.flags[FLAGS.ferryArrived] = true;
  writeJournal(ctx, 'event', FERRY_ARRIVES.title, fill(FERRY_ARRIVES.text, worldSlots(ctx)));
  showCard(ctx, 'ferry_arrives', FERRY_ARRIVES);
}

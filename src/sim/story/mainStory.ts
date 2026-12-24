/**
 * The spine of the game: the road to the house, the uncle's desk, the four pieces,
 * the side journeys (lamp, radio, stones, grave), and the point at which the player
 * must choose. The endings themselves are in endings.ts.
 */
import {
  ARRIVAL_QUEST, CHOICE_QUEST, FERRY_ARRIVES, FERRY_QUEST, FRAGMENT_FOUND_LINES, GRAVE_QUEST, HOMECOMING, HOMECOMING_JOURNAL,
  KEY_HINT, LIGHTHOUSE_QUEST, OPENING, OPENING_JOURNAL, RADIO_QUEST, StoryCard, STUDY_JOURNALS, STUDY_QUEST, THE_CHOICE, THE_STUDY,
} from '../../content/text/storyText';
import type { ItemId } from '../../content/ids';
import { RADIO_SET_CARD } from '../../content/text/baseText';
import type { DeviceSpot } from '../../world/types';
import type { SimContext } from '../context';
import { DAWN_MINUTE, DUSK_MINUTE, MINUTES_PER_DAY, QuestState } from '../types';
import { announce, changeSanity, countOwned, stowInContainer } from './effects';
import { FLAGS, flagNumber, flagSet } from './flags';
import { beginGathering, hasAllFragments, storyQuest } from './fragments';
import { writeJournal } from './journal';
import { Slots, capitalise, fill, siteName, worldSlots } from './phrases';
import { allContainers, devicesOfKind, freeContainers, siteById, whereabouts } from './places';
import { activeQuests, findQuest, objective, startQuest } from './quests/engine';
import { FERRY_WAIT_MINUTES, RADIO_SET_FERRY_HASTE_MINUTES, SANITY } from './tuning';
import { Rng } from '../../core/rng';

/** Shows a written card with its slots filled. */
export function showCard(ctx: SimContext, id: string, card: StoryCard, extra: Slots = {}): void {
  const slots = { ...worldSlots(ctx), ...extra };
  announce(ctx, id, capitalise(fill(card.title, slots)), fill(card.text, slots));
}

/** Things the side journeys cannot be finished without, and how many the island must hold. */
const ESSENTIAL_PARTS: readonly { item: ItemId; perDevice: DeviceSpot['kind'] }[] = [
  { item: 'fuse', perDevice: 'generator' }, { item: 'fuel_can', perDevice: 'generator' }, { item: 'radio_part', perDevice: 'radio_transmitter' },
];

/** New game: the first page of the journal, the road to the house, and a check that the island can be finished. */
export function beginStory(ctx: SimContext): void {
  const { island } = ctx;
  const slots = worldSlots(ctx);
  hideMissingEssentials(ctx);
  writeJournal(ctx, 'event', OPENING_JOURNAL.title, fill(OPENING_JOURNAL.text, slots));
  const home = siteById(ctx, island.landmarks.familyHome);
  startQuest(ctx, storyQuest('main:arrival', {
    title: ARRIVAL_QUEST.title,
    description: fill(ARRIVAL_QUEST.description, { ...slots, houseWhere: whereabouts(ctx.state.player.tile, home.centre) }),
    done: fill(ARRIVAL_QUEST.done, slots), markerSiteId: home.id,
    objectives: [objective('reach_site', fill(ARRIVAL_QUEST.objective, slots), { targetId: home.id })],
  }));
}

/** World generation should place these; if it has not, they are hidden in containers that can be reached. */
function hideMissingEssentials(ctx: SimContext): void {
  const rng = new Rng(`${ctx.island.seed}:essentials`);
  for (const { item, perDevice } of ESSENTIAL_PARTS) {
    const needed = devicesOfKind(ctx, perDevice).length;
    const placed = allContainers(ctx).flatMap((c) => c.guaranteed).filter((s) => s.item === item).reduce((sum, s) => sum + s.quantity, 0);
    for (let missing = needed - placed; missing > 0; missing--) {
      const places = freeContainers(ctx);
      if (places.length > 0) stowInContainer(ctx, rng.pick(places).id, [{ item, quantity: 1 }]);
    }
  }
}

/** The first thing the player sees; waits for the first update so that the interface is there to show it. */
export function showOpening(ctx: SimContext): void {
  if (flagSet(ctx.state, FLAGS.openingShown)) return;
  ctx.state.flags[FLAGS.openingShown] = true;
  showCard(ctx, 'opening', OPENING);
}

/** First time over the threshold: the house becomes the base. */
export function enterFamilyHome(ctx: SimContext): void {
  const { state } = ctx;
  if (state.base.established) return;
  state.base.established = true;
  if (state.storyteller.mainStoryStage === 'arrival') state.storyteller.mainStoryStage = 'homecoming';
  const slots = worldSlots(ctx);
  changeSanity(ctx, SANITY.homecoming);
  writeJournal(ctx, 'event', HOMECOMING_JOURNAL.title, fill(HOMECOMING_JOURNAL.text, slots));
  showCard(ctx, 'homecoming', HOMECOMING);
  ctx.events.emit('baseEstablished', {});
  const desk = devicesOfKind(ctx, 'uncle_desk')[0];
  if (desk && state.storyteller.mainStoryStage === 'homecoming') {
    startQuest(ctx, storyQuest('main:study', {
      title: STUDY_QUEST.title, description: fill(STUDY_QUEST.description, slots), done: STUDY_QUEST.done,
      markerSiteId: ctx.island.landmarks.familyHome,
      objectives: [objective('use_device', STUDY_QUEST.objective, { targetId: desk.id })],
    }));
  }
}

/** The desk explains everything, which does not help. */
export function readUnclesDesk(ctx: SimContext): void {
  const { storyteller } = ctx.state;
  if (storyteller.mainStoryStage !== 'arrival' && storyteller.mainStoryStage !== 'homecoming') return;
  storyteller.mainStoryStage = 'the_study';
  const slots = worldSlots(ctx);
  showCard(ctx, 'the_study', THE_STUDY);
  for (const entry of STUDY_JOURNALS) writeJournal(ctx, 'lore', entry.title, fill(entry.text, slots));
  changeSanity(ctx, SANITY.study);
  beginGathering(ctx);
  startGraveQuest(ctx);
  checkFragments(ctx);
}

/** Going out of doors with that knowledge is when the search begins, and the island's other journeys open. */
export function setOutFromHouse(ctx: SimContext): void {
  const { storyteller } = ctx.state;
  if (storyteller.mainStoryStage !== 'the_study') return;
  storyteller.mainStoryStage = 'gathering';
  startLighthouseQuest(ctx);
  startRadioQuest(ctx);
  checkFragments(ctx);
}

/** Notices when all four pieces are in hand. */
export function checkFragments(ctx: SimContext): void {
  const { storyteller } = ctx.state;
  if (!['the_study', 'gathering'].includes(storyteller.mainStoryStage) || !hasAllFragments(ctx)) return;
  if (storyteller.mainStoryStage === 'the_study') setOutQuietly(ctx);
  storyteller.mainStoryStage = 'the_choice';
  const slots = worldSlots(ctx);
  showCard(ctx, 'the_choice', THE_CHOICE);
  const altar = devicesOfKind(ctx, 'ritual_altar')[0];
  if (!altar) return;
  startQuest(ctx, storyQuest('main:choice', {
    title: CHOICE_QUEST.title, description: fill(CHOICE_QUEST.description, slots), done: CHOICE_QUEST.done,
    markerSiteId: altar.siteId,
    objectives: [objective('use_device', fill(CHOICE_QUEST.objective, slots), { targetId: altar.id })],
  }));
}

/** Someone who had already gathered every piece still gets the other journeys. */
function setOutQuietly(ctx: SimContext): void {
  startLighthouseQuest(ctx);
  startRadioQuest(ctx);
}

/** A line for each piece as it comes to hand. */
export function onFragmentAcquired(ctx: SimContext): void {
  const count = Math.min(countOwned(ctx, 'ritual_fragment'), FRAGMENT_FOUND_LINES.length);
  const line = FRAGMENT_FOUND_LINES[count - 1];
  if (line) ctx.events.emit('log', { text: line, tone: 'story' });
  checkFragments(ctx);
}

// ---------------------------------------------------------------------------
// The other journeys
// ---------------------------------------------------------------------------

/** Where the key to a site's locked building can be found, as a sentence, or nothing when it is not needed. */
function keyHint(ctx: SimContext, siteId: number, buildingKinds: readonly string[]): string {
  const locked = ctx.island.buildings.find((b) =>
    b.siteId === siteId && buildingKinds.includes(b.kind) && b.keyItem !== null && !ctx.state.unlockedBuildings.includes(b.id));
  if (!locked?.keyItem || countOwned(ctx, locked.keyItem) > 0) return '';
  const holder = allContainers(ctx).find((c) => c.guaranteed.some((stack) => stack.item === locked.keyItem));
  return holder ? fill(KEY_HINT, { keySite: siteName(siteById(ctx, holder.siteId)) }) : '';
}

function startPoweredDeviceQuest(
  ctx: SimContext, templateId: string, siteId: number, deviceKind: DeviceSpot['kind'], buildingKinds: readonly string[],
  text: { title: string; description: string; objectives: readonly [string, string]; done: string },
): void {
  const generator = devicesOfKind(ctx, 'generator').find((d) => d.siteId === siteId);
  const device = devicesOfKind(ctx, deviceKind).find((d) => d.siteId === siteId);
  if (!device || findQuest(ctx, templateId) || ctx.state.interactables[device.id]?.activated) return;
  const slots = { ...worldSlots(ctx), keyHint: keyHint(ctx, siteId, buildingKinds) };
  const steps = [objective('use_device', fill(text.objectives[1], slots), { targetId: device.id, hidden: generator !== undefined })];
  if (generator) steps.unshift(objective('use_device', fill(text.objectives[0], slots), { targetId: generator.id }));
  startQuest(ctx, storyQuest(templateId, {
    title: capitalise(fill(text.title, slots)), description: fill(text.description, slots), done: fill(text.done, slots),
    markerSiteId: siteId, objectives: steps,
  }));
}

function startLighthouseQuest(ctx: SimContext): void {
  startPoweredDeviceQuest(ctx, 'main:lighthouse', ctx.island.landmarks.lighthouse, 'lighthouse_lamp', ['lighthouse'], LIGHTHOUSE_QUEST);
}

function startRadioQuest(ctx: SimContext): void {
  startPoweredDeviceQuest(ctx, 'main:radio', ctx.island.landmarks.radioTower, 'radio_transmitter', ['radio_station'], RADIO_QUEST);
}

function startGraveQuest(ctx: SimContext): void {
  const grave = devicesOfKind(ctx, 'grave')[0];
  if (!grave || ctx.state.interactables[grave.id]?.activated || findQuest(ctx, 'main:grave')) return;
  const slots = worldSlots(ctx);
  startQuest(ctx, storyQuest('main:grave', {
    title: GRAVE_QUEST.title, description: fill(GRAVE_QUEST.description, slots), done: GRAVE_QUEST.done, markerSiteId: grave.siteId,
    objectives: [objective('use_device', GRAVE_QUEST.objective, { targetId: grave.id })],
  }));
}

// ---------------------------------------------------------------------------
// The ferry
// ---------------------------------------------------------------------------

/** The mainland has been reached: the boat will come in about two days, by daylight. */
export function recallFerry(ctx: SimContext): void {
  const { state, island } = ctx;
  if (flagSet(state, FLAGS.ferryRecalled)) return;
  state.flags[FLAGS.ferryRecalled] = true;
  const haste = state.base.structures.some((s) => s.kind === 'radio_set') ? RADIO_SET_FERRY_HASTE_MINUTES : 0;
  state.flags[FLAGS.ferryArrivesAt] = inDaylight(Math.floor(state.clockMinutes) + FERRY_WAIT_MINUTES - haste);
  const ramp = devicesOfKind(ctx, 'ferry_ramp')[0];
  if (!ramp) return;
  const slots = worldSlots(ctx);
  startQuest(ctx, storyQuest('main:ferry', {
    title: FERRY_QUEST.title, description: FERRY_QUEST.description, done: FERRY_QUEST.done, markerSiteId: island.landmarks.ferryDock,
    objectives: [
      objective('survive_until', FERRY_QUEST.objectives[0], { targetId: ferryArrivalMinute(ctx) }),
      objective('use_device', fill(FERRY_QUEST.objectives[1], slots), { targetId: ramp.id, hidden: true }),
    ],
  }));
}

function ferryArrivalMinute(ctx: SimContext): number {
  return flagNumber(ctx.state, FLAGS.ferryArrivesAt);
}

/** Moves a time that falls in the dark on to the next morning; no master would bring her in by night. */
function inDaylight(minute: number): number {
  const MORNING_TIDE = DAWN_MINUTE + 120;
  const dayStart = Math.floor(minute / MINUTES_PER_DAY) * MINUTES_PER_DAY;
  const minuteOfDay = minute - dayStart;
  if (minuteOfDay < MORNING_TIDE) return dayStart + MORNING_TIDE;
  return minuteOfDay >= DUSK_MINUTE - 60 ? dayStart + MINUTES_PER_DAY + MORNING_TIDE : minute;
}

/** Brings the boat in when it is due. */
export function checkFerry(ctx: SimContext): void {
  const { state } = ctx;
  if (!flagSet(state, FLAGS.ferryRecalled) || flagSet(state, FLAGS.ferryArrived) || state.clockMinutes < ferryArrivalMinute(ctx)) return;
  state.flags[FLAGS.ferryArrived] = true;
  const slots = worldSlots(ctx);
  writeJournal(ctx, 'event', FERRY_ARRIVES.title, fill(FERRY_ARRIVES.text, slots));
  showCard(ctx, 'ferry_arrives', FERRY_ARRIVES);
}

/** The set at the house: hears the mainland, points to the mast, and hurries a boat already on its way. */
export function onRadioSetBuilt(ctx: SimContext): void {
  const { state } = ctx;
  showCard(ctx, 'radio_set', RADIO_SET_CARD);
  if (!flagSet(state, FLAGS.ferryRecalled)) return startRadioQuest(ctx);
  if (flagSet(state, FLAGS.ferryArrived)) return;
  const sooner = Math.max(Math.floor(state.clockMinutes) + 60, ferryArrivalMinute(ctx) - RADIO_SET_FERRY_HASTE_MINUTES);
  state.flags[FLAGS.ferryArrivesAt] = sooner;
  const waiting: QuestState | undefined = activeQuests(ctx).find((quest) => quest.templateId === 'main:ferry');
  const wait = waiting?.objectives.find((step) => step.kind === 'survive_until');
  if (wait) wait.targetId = sooner;
}

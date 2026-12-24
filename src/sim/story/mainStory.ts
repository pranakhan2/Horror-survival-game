/**
 * The spine of the game: the road to the house, the first evening there, the uncle's
 * desk, and the setting out. After that the four chapters (chapters/), the threads
 * between them (runes.ts, trueLine.ts, ferry.ts) and the last act (seal.ts) take over.
 */
import {
  ARRIVAL_QUEST, FIRST_FAVOUR_QUEST, FRAGMENT_FOUND_LINES, GRAVE_QUEST, HOMECOMING, HOMECOMING_JOURNAL, OPENING, OPENING_JOURNAL,
  PIECE_SITES_SENTENCE, SETTLE_QUEST, STUDY_JOURNALS, STUDY_QUEST, THE_STUDY,
} from '../../content/text/storyText';
import type { ItemId } from '../../content/ids';
import type { DeviceSpot } from '../../world/types';
import { distance } from '../../core/grid';
import { Rng } from '../../core/rng';
import type { SimContext } from '../context';
import { dayNumber } from '../queries';
import type { SurvivorState } from '../types';
import { showCard } from './cards';
import { startChapter, suggestNextChapter } from './chapters/index';
import { chapterLayouts } from './chapters/layout';
import { siteOfPerson } from './chapters/steps';
import { changeSanity, countOwned, stowInContainer } from './effects';
import { expectVisitorAfterStudy } from './firstFight';
import { FLAGS, flagFor, flagSet } from './flags';
import { writeJournal } from './journal';
import { fill, listInProse, personSlots, siteName, worldSlots } from './phrases';
import { allContainers, devicesOfKind, freeContainers, siteById, whereabouts } from './places';
import { findQuest, objective, settleQuest, startQuest } from './quests/engine';
import { storyQuest } from './quests/storyQuest';
import { learnRuneClue, startStonesQuest } from './runes';
import { checkFragments } from './seal';
import { startLineQuest } from './trueLine';
import { PAGES_NEEDED, SANITY } from './tuning';

/** Things the story cannot be finished without, and how many the island must hold. */
const ESSENTIAL_PARTS: readonly { item: ItemId; needed: (ctx: SimContext) => number }[] = [
  { item: 'fuse', needed: countDevices('generator') }, { item: 'fuel_can', needed: countDevices('generator') },
  { item: 'radio_part', needed: countDevices('radio_transmitter') }, { item: 'journal_page', needed: () => PAGES_NEEDED },
];

function countDevices(kind: DeviceSpot['kind']): (ctx: SimContext) => number {
  return (ctx) => devicesOfKind(ctx, kind).length;
}

/** New game: the first page of the journal, the road to the house, and a check that the island can be finished. */
export function beginStory(ctx: SimContext): void {
  const { island, state } = ctx;
  const slots = worldSlots(ctx);
  hideMissingEssentials(ctx);
  writeJournal(ctx, 'event', OPENING_JOURNAL.title, fill(OPENING_JOURNAL.text, slots));
  const home = siteById(ctx, island.landmarks.familyHome);
  // He was sent the address: the house is on his map from the first. Set quietly, since nothing has been discovered yet.
  if (!state.discoveredSites.includes(home.id)) state.discoveredSites.push(home.id);
  startQuest(ctx, {
    ...storyQuest('main:arrival', {
      title: ARRIVAL_QUEST.title,
      description: fill(ARRIVAL_QUEST.description, { ...slots, houseWhere: whereabouts(state.player.tile, home.centre) }),
      done: fill(ARRIVAL_QUEST.done, slots),
      steps: [
        { id: 'reach', siteId: home.id, objective: objective('reach_site', fill(ARRIVAL_QUEST.objective, slots), { targetId: home.id }) },
        // Done in `enterFamilyHome`.
        { id: 'enter', siteId: home.id, objective: objective('use_device', ARRIVAL_QUEST.enter) },
      ],
    }),
    isMainStory: true,
  });
}

/** World generation should place these; if it has not, they are hidden in containers that can be reached. */
function hideMissingEssentials(ctx: SimContext): void {
  const rng = new Rng(`${ctx.island.seed}:essentials`);
  for (const { item, needed } of ESSENTIAL_PARTS) {
    const placed = allContainers(ctx).flatMap((c) => c.guaranteed).filter((s) => s.item === item).reduce((sum, s) => sum + s.quantity, 0);
    for (let missing = needed(ctx) - placed; missing > 0; missing--) {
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

/** First time over the threshold: the house becomes the base, and wants making safe. */
export function enterFamilyHome(ctx: SimContext): void {
  const { state, island } = ctx;
  if (state.base.established) return;
  state.base.established = true;
  state.flags[FLAGS.houseReachedDay] = dayNumber(state);
  if (state.storyteller.mainStoryStage === 'arrival') state.storyteller.mainStoryStage = 'homecoming';
  changeSanity(ctx, SANITY.homecoming);
  writeJournal(ctx, 'event', HOMECOMING_JOURNAL.title, fill(HOMECOMING_JOURNAL.text, worldSlots(ctx)));
  showCard(ctx, 'homecoming', HOMECOMING);
  ctx.events.emit('baseEstablished', {});
  const arrival = findQuest(ctx, 'main:arrival');
  if (arrival) settleQuest(ctx, arrival);
  const home = island.landmarks.familyHome;
  startQuest(ctx, storyQuest('main:settle', {
    title: SETTLE_QUEST.title, description: SETTLE_QUEST.description, done: SETTLE_QUEST.done,
    steps: [
      { id: 'fire', siteId: home, objective: objective('build_structure', SETTLE_QUEST.objectives[0], { structure: 'campfire' }) },
      { id: 'door', siteId: home, objective: objective('build_structure', SETTLE_QUEST.objectives[1], { targetId: island.familyHomeBuildingId }) },
    ],
  }));
}

/** Once the house is safe there is time to sit down at the desk. */
export function startStudyQuest(ctx: SimContext): void {
  const [desk] = devicesOfKind(ctx, 'uncle_desk');
  if (!desk || ctx.state.storyteller.mainStoryStage !== 'homecoming' || findQuest(ctx, 'main:study')) return;
  startQuest(ctx, storyQuest('main:study', {
    title: STUDY_QUEST.title, description: fill(STUDY_QUEST.description, worldSlots(ctx)), done: STUDY_QUEST.done,
    steps: [{ id: 'desk', siteId: desk.siteId, objective: objective('use_device', STUDY_QUEST.objective, { targetId: desk.id }) }],
  }));
}

/** The desk explains everything, which does not help. */
export function readUnclesDesk(ctx: SimContext): void {
  const { storyteller } = ctx.state;
  if (storyteller.mainStoryStage !== 'arrival' && storyteller.mainStoryStage !== 'homecoming') return;
  storyteller.mainStoryStage = 'the_study';
  const slots = { ...worldSlots(ctx), pieceSites: pieceSites(ctx) };
  showCard(ctx, 'the_study', THE_STUDY);
  for (const entry of STUDY_JOURNALS) writeJournal(ctx, 'lore', entry.title, fill(entry.text, slots));
  changeSanity(ctx, SANITY.study);
  learnRuneClue(ctx, 0);
  startStonesQuest(ctx);
  startLineQuest(ctx);
  startGraveQuest(ctx);
  meetTheNeighbours(ctx);
  expectVisitorAfterStudy(ctx);
}

/** The places the uncle named, on this island. */
function pieceSites(ctx: SimContext): string {
  const names = [...new Set(chapterLayouts(ctx.island).map((layout) => siteName(layout.pieceSite)))];
  return names.length > 0 ? fill(PIECE_SITES_SENTENCE, { sites: listInProse(names) }) : '';
}

/** Sends the player to the nearest islander who can be found. */
function meetTheNeighbours(ctx: SimContext): void {
  const { survivors, player } = ctx.state;
  const nearest: SurvivorState | undefined = survivors.filter((s) => s.status !== 'dead' && s.status !== 'missing')
    .sort((a, b) => distance(a.tile, player.tile) - distance(b.tile, player.tile))[0];
  if (!nearest) return;
  const siteId = siteOfPerson(ctx, nearest);
  const slots = { ...worldSlots(ctx), ...personSlots(nearest), site: siteName(siteById(ctx, siteId)) };
  startQuest(ctx, storyQuest('main:first_favour', {
    title: FIRST_FAVOUR_QUEST.title, description: fill(FIRST_FAVOUR_QUEST.description, slots), done: fill(FIRST_FAVOUR_QUEST.done, slots),
    steps: [{ id: 'talk', siteId, objective: objective('talk_to', fill(FIRST_FAVOUR_QUEST.objective, slots), { targetId: nearest.id }) }],
  }));
}

/** Going out of doors with that knowledge is when the search begins, and the chapters open. */
export function setOutFromHouse(ctx: SimContext): void {
  const { state } = ctx;
  if (state.storyteller.mainStoryStage !== 'the_study') return;
  state.storyteller.mainStoryStage = 'gathering';
  suggestNextChapter(ctx);
  for (const layout of chapterLayouts(ctx.island)) {
    const isKnown = flagSet(state, flagFor.fragmentKnown(layout.piece.id));
    if (isKnown || state.discoveredSites.includes(layout.place.id)) startChapter(ctx, layout.id);
  }
  checkFragments(ctx);
}

/** A line for each piece as it comes to hand. */
export function onFragmentAcquired(ctx: SimContext): void {
  const count = Math.min(countOwned(ctx, 'ritual_fragment'), FRAGMENT_FOUND_LINES.length);
  const line = FRAGMENT_FOUND_LINES[count - 1];
  if (line) ctx.events.emit('log', { text: line, tone: 'story' });
  checkFragments(ctx);
}

function startGraveQuest(ctx: SimContext): void {
  const [grave] = devicesOfKind(ctx, 'grave');
  if (!grave || ctx.state.interactables[grave.id]?.activated || findQuest(ctx, 'main:grave')) return;
  const slots = worldSlots(ctx);
  startQuest(ctx, storyQuest('main:grave', {
    title: GRAVE_QUEST.title, description: fill(GRAVE_QUEST.description, slots), done: GRAVE_QUEST.done,
    steps: [{ id: 'grave', siteId: grave.siteId, objective: objective('use_device', fill(GRAVE_QUEST.objective, slots), { targetId: grave.id }) }],
  }));
}

/**
 * Act III: joining the four pieces at the uncle's desk, and carrying the seal to the
 * gate. The endings themselves are in endings.ts.
 */
import { ALL_PIECES, CHOICE_REFUSALS, SEAL_ASSEMBLED, SEAL_QUEST, THE_APPROACH } from '../../content/text/storyText';
import { HILL_COMPANY, RITES, Rite } from '../../content/story/actThree';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import { spawnMonster } from '../gameplay/monsters';
import { showCard } from './cards';
import { isAftermathUnderWay } from './chapters/progress';
import { dealOf } from './deal';
import { announce, changeSanity, countOwned, takeFromPackAndStash } from './effects';
import { FLAGS, flagNumber, flagSet } from './flags';
import { hasAllFragments } from './fragments';
import { writeJournal } from './journal';
import { Slots, fill, listInProse, worldSlots } from './phrases';
import { devicesOfKind, isAtSite, randomTileAround } from './places';
import { findQuest, objective, setStepProgress, startQuest } from './quests/engine';
import { StoryStep, storyQuest } from './quests/storyQuest';
import { startStonesQuest } from './runes';
import { hasMark, setMark } from './scenes/marks';
import { holderOf, isAbout, sceneSlots } from './scenes/sceneSlots';
import { isBelieved } from './truth/beliefs';
import { learnNext } from './truth/evidence';
import { isLineKnown, startLineQuest } from './trueLine';
import { APPROACH_GUARDS, FRAGMENTS_NEEDED, GUARDIAN_DISTANCE, PAGES_NEEDED, SANITY, WARDS_FOR_THE_GATE } from './tuning';

/** Notices when all four pieces are in hand, and the last chapter is over, and opens the last act. */
export function checkFragments(ctx: SimContext): void {
  const { storyteller } = ctx.state;
  if (storyteller.mainStoryStage !== 'gathering' || !hasAllFragments(ctx) || isAftermathUnderWay(ctx)) return;
  storyteller.mainStoryStage = 'the_choice';
  writeJournal(ctx, 'event', ALL_PIECES.title, fill(ALL_PIECES.text, worldSlots(ctx)));
  showCard(ctx, 'all_pieces', ALL_PIECES);
  startLineQuest(ctx);
  startStonesQuest(ctx);
  startSealQuest(ctx);
}

function startSealQuest(ctx: SimContext): void {
  const { landmarks } = ctx.island;
  const altar = devicesOfKind(ctx, 'ritual_altar')[0];
  const stone = devicesOfKind(ctx, 'rune_stone')[0];
  if (!altar || findQuest(ctx, 'main:seal')) return;
  const slots = worldSlots(ctx);
  const [pages, ring, need, prepare, join, wards, approach, lay] = SEAL_QUEST.objectives;
  // The search for the pages has a quest of its own, which may already say where the next one is.
  const search = findQuest(ctx, 'main:line');
  const pagesLine = search?.status === 'active' && search.markerSiteId !== null ? search.objectives[0]!.description : pages;
  const say = (line: string, extra: Slots = {}): string => fill(line, { ...slots, ...extra });
  const steps: (StoryStep | null)[] = [
    { id: 'pages', siteId: search?.markerSiteId ?? null, objective: objective('search_container', pagesLine, { count: PAGES_NEEDED }) },
    stone ? { id: 'ring', siteId: landmarks.standingStones, objective: objective('use_device', say(ring), { targetId: stone.id }) } : null,
    ...riteOf(ctx).needs.map(({ item, quantity, words }): StoryStep => (
      { id: `need_${item}`, siteId: null, objective: objective('acquire_item', say(need, { need: words }), { item, count: quantity }) })),
    { id: 'rite', siteId: landmarks.familyHome, objective: objective('use_device', prepare) },
    { id: 'join', siteId: landmarks.familyHome, objective: objective('use_device', join) },
    { id: 'wards', siteId: null, objective: objective('acquire_item', say(wards), { item: 'salt_ward', count: WARDS_FOR_THE_GATE }) },
    { id: 'approach', siteId: landmarks.ritualSite, objective: objective('reach_site', say(approach), { targetId: landmarks.ritualSite }) },
    { id: 'lay', siteId: landmarks.ritualSite, objective: objective('use_device', say(lay), { targetId: altar.id }) },
  ];
  const quest = startQuest(ctx, storyQuest('main:seal', {
    title: SEAL_QUEST.title, description: fill(SEAL_QUEST.description, slots), done: SEAL_QUEST.done,
    steps: steps.filter((step): step is StoryStep => step !== null),
  }));
  setStepProgress(ctx, quest, 'pages', flagNumber(ctx.state, FLAGS.pagesFound));
  if (flagSet(ctx.state, FLAGS.sealAssembled)) setStepProgress(ctx, quest, 'join', 1);
}

// ---------------------------------------------------------------------------
// Undoing what the uncle did
// ---------------------------------------------------------------------------

const RITE_READY = 'rite_ready';

function riteOf(ctx: SimContext): Rite {
  return RITES[dealOf(ctx).truth.spoiling];
}

/** Why the rite cannot be made ready yet, or null when it can. */
export function riteRefusal(ctx: SimContext): string | null {
  if (flagSet(ctx.state, FLAGS.sealAssembled) || hasMark(ctx, RITE_READY)) return CHOICE_REFUSALS.alreadyDone;
  if (!hasAllFragments(ctx)) return CHOICE_REFUSALS.fragments;
  return riteOf(ctx).needs.every(({ item, quantity }) => countOwned(ctx, item) >= quantity) ? null : riteNeedsLine(ctx);
}

function riteNeedsLine(ctx: SimContext): string {
  return fill(CHOICE_REFUSALS.rite, { riteNeeds: listInProse(riteOf(ctx).needs.map(({ words }) => words)) });
}

/** Puts right at the desk what the uncle put wrong. One who had not worked out what that was learns it now. The caller has checked `riteRefusal`. */
export function prepareRite(ctx: SimContext): void {
  const { needs, foreseen, discovered } = riteOf(ctx);
  takeFromPackAndStash(ctx, needs.map(({ item, quantity }) => ({ item, quantity })));
  setMark(ctx, RITE_READY);
  const isForeseen = isBelieved(ctx, 'spoiling');
  const card = isForeseen ? foreseen : discovered;
  showCard(ctx, 'rite', card);
  writeJournal(ctx, 'event', card.title, card.text);
  if (isForeseen) changeSanity(ctx, SANITY.riteForeseen);
  else learnNext(ctx, 'spoiling');
  const quest = findQuest(ctx, 'main:seal');
  if (!quest) return;
  // What it needed has been used up, and must not be asked for again.
  for (const { item, quantity } of needs) setStepProgress(ctx, quest, `need_${item}`, quantity);
  setStepProgress(ctx, quest, 'rite', 1);
}

/** Keeps the last quest's count of pages in step with what has been found. */
export function countPagesForSeal(ctx: SimContext): void {
  const quest = findQuest(ctx, 'main:seal');
  if (quest) setStepProgress(ctx, quest, 'pages', flagNumber(ctx.state, FLAGS.pagesFound));
}

/** Why the pieces cannot be joined yet, or null when they can. */
export function assemblyRefusal(ctx: SimContext): string | null {
  if (flagSet(ctx.state, FLAGS.sealAssembled)) return CHOICE_REFUSALS.alreadyDone;
  if (!hasAllFragments(ctx)) return CHOICE_REFUSALS.fragments;
  if (!isLineKnown(ctx)) return CHOICE_REFUSALS.line;
  const ringExists = devicesOfKind(ctx, 'rune_stone').length > 0;
  if (ringExists && !flagSet(ctx.state, FLAGS.stonesBoon)) return CHOICE_REFUSALS.boon;
  return hasMark(ctx, RITE_READY) ? null : riteNeedsLine(ctx);
}

/** Joins the four pieces, for good. The caller has checked `assemblyRefusal`. */
export function assembleSeal(ctx: SimContext): void {
  ctx.state.flags[FLAGS.sealAssembled] = true;
  takeFromPackAndStash(ctx, [{ item: 'ritual_fragment', quantity: FRAGMENTS_NEEDED }]);
  const slots = worldSlots(ctx);
  writeJournal(ctx, 'event', SEAL_ASSEMBLED.title, fill(SEAL_ASSEMBLED.text, slots));
  showCard(ctx, 'seal_assembled', SEAL_ASSEMBLED);
  const quest = findQuest(ctx, 'main:seal');
  if (quest) setStepProgress(ctx, quest, 'join', 1);
}

/** The first time the whole seal is brought near the gate, what is left of the congregation comes out to meet it. */
export function meetTheApproach(ctx: SimContext): void {
  const { state, island } = ctx;
  if (!flagSet(state, FLAGS.sealAssembled) || flagSet(state, FLAGS.approachMade) || state.combat) return;
  if (!isAtSite(ctx, island.landmarks.ritualSite)) return;
  state.flags[FLAGS.approachMade] = true;
  const company = hillCompany(ctx);
  const count = Math.max(1, Math.round(APPROACH_GUARDS * difficultyOf(state).threatPressure) - company.length);
  for (let i = 0; i < count; i++) {
    const tile = randomTileAround(ctx, ctx.rng, state.player.tile, GUARDIAN_DISTANCE);
    if (tile) spawnMonster(ctx, 'thrall', tile, { mood: 'stalking', siteId: island.landmarks.ritualSite });
  }
  const text = fill([THE_APPROACH.text, ...company].join('\n\n'), sceneSlots(ctx));
  writeJournal(ctx, 'event', THE_APPROACH.title, text);
  announce(ctx, 'the_approach', THE_APPROACH.title, text);
}

/** What is said of each who promised to be there and is still able to keep it. */
function hillCompany(ctx: SimContext): string[] {
  return HILL_COMPANY.filter(({ role, mark }) => hasMark(ctx, mark) && isAbout(holderOf(ctx, role))).map(({ text }) => text);
}

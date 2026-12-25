/**
 * Shortcuts for testing the story of a long game, behind the debug panel. Whatever a
 * jump skips is done in earnest, in order, through the same doors as ordinary play, so
 * the game goes on from there as it would have. The first use marks the save for good.
 */
import { STRUCTURE_KINDS, ItemId, StructureKind } from '../../content/ids';
import { CHAPTER_IDS, ChapterId } from '../../content/text/chapterText';
import { QUEST_TEMPLATE_IDS, QuestTemplateId } from '../../content/text/questText';
import { distance } from '../../core/grid';
import type { DeviceSpot } from '../../world/types';
import type { SimContext } from '../context';
import { markDebugUsed } from '../gameplay/debugOptions';
import { debugAdvanceTime, debugTeleport } from '../gameplay/debugTools';
import { killMonster } from '../gameplay/combat/attacks';
import { maxDoorStrength } from '../gameplay/talents';
import { dayNumber, findSurvivor, livingMonsters } from '../queries';
import type { GameState, QuestObjective, QuestState, SurvivorState } from '../types';
import { STRUCTURES } from '../../content/structures';
import { adjustedCost } from './progression';
import { activate, isActivated } from './deviceState';
import { useDevice } from './devices';
import { openLockedRoom } from './cellar';
import { openClaim, settleClaim } from './chapters/examine';
import { chapterLayouts } from './chapters/layout';
import { ChapterStatus, chapterQuest, chapterStatus, startChapter } from './chapters/index';
import { IntentResult, OK, addToStash, changeMorale, countOwned, giveItems, refuse } from './effects';
import { finishDockWatch, isAirClearing, startRadioQuest, tendFerry } from './ferry';
import { triggerFirstFight } from './firstFight';
import { FLAGS, flagFor, flagNumber, flagSet } from './flags';
import { enterFamilyHome, setOutFromHouse } from './mainStory';
import { FACING_FLAG } from './pending';
import { readNote } from './notes';
import { triggerNightAttack } from './nightAttack';
import { devicesOfKind, siteById } from './places';
import { activeQuests, currentObjective, currentStepId, deliver, findQuest, noteTalk, refreshAllQuests, refreshQuest } from './quests/engine';
import { hasStandingOffer, makeOffer } from './quests/offers';
import { learnRuneClue, runeCluesKnown } from './runes';
import { lookThroughDesk } from './scenes/roleScenes';
import { assembleSeal, assemblyRefusal, prepareRite, riteRefusal } from './seal';
import { INCIDENTS } from './storyteller';
import { household, joinHousehold, livesAtHouse, meetSurvivor } from './survivors';
import { putPagesAway, takeUpPages } from './trueLine';
import { FRAGMENTS_NEEDED, PAGES_NEEDED } from './tuning';

// ---------------------------------------------------------------------------
// Where the story stands
// ---------------------------------------------------------------------------

export interface DebugStoryStatus {
  act: 'I' | 'II' | 'III' | 'over';
  stage: GameState['storyteller']['mainStoryStage'];
  day: number;
  mainObjective: string | null;
  chapters: { id: ChapterId; status: ChapterStatus; place: string; pieceTaken: boolean; step: string | null }[];
  threads: {
    pieces: number; piecesNeeded: number; runeClues: number; runeCluesNeeded: number; circleAwake: boolean; diaryPages: number; diaryPagesNeeded: number;
    sealAssembled: boolean; lampLit: boolean; ferryCalled: boolean; ferryArrived: boolean; firstFight: 'to come' | 'under way' | 'over';
    personalStories: { name: string; favoursDone: number }[];
  };
  tension: number;
  /** Game minutes until the storyteller next acts, or null before it has started. */
  minutesToNextIncident: number | null;
  /** The story's flags, leaving out the prepared text of quests. */
  flags: Record<string, string | number | boolean>;
}

/** Everything the debug panel might show about the story. Plain data; reading it changes nothing. */
export function debugStoryStatus(ctx: SimContext): DebugStoryStatus {
  const { state, island } = ctx;
  const { mainStoryStage: stage, tension } = state.storyteller;
  const leader = activeQuests(ctx).find((quest) => quest.isMainStory);
  const nextIncident = flagNumber(state, FLAGS.nextIncidentAt);
  return {
    act: stage === 'ended' ? 'over' : stage === 'the_choice' ? 'III' : stage === 'gathering' ? 'II' : 'I',
    stage, day: dayNumber(state), mainObjective: (leader && currentObjective(leader)?.description) ?? null,
    chapters: chapterLayouts(island).map((layout) => {
      const quest = chapterQuest(ctx, layout.id);
      return {
        id: layout.id, status: chapterStatus(ctx, layout), place: layout.place.name,
        pieceTaken: state.interactables[layout.piece.id]?.opened === true, step: quest ? currentStepId(ctx, quest) : null,
      };
    }),
    threads: {
      pieces: flagSet(state, FLAGS.sealAssembled) ? FRAGMENTS_NEEDED : countOwned(ctx, 'ritual_fragment'), piecesNeeded: FRAGMENTS_NEEDED,
      runeClues: runeCluesKnown(ctx), runeCluesNeeded: island.runeOrder.length, circleAwake: flagSet(state, FLAGS.stonesBoon),
      diaryPages: flagNumber(state, FLAGS.pagesFound), diaryPagesNeeded: PAGES_NEEDED,
      sealAssembled: flagSet(state, FLAGS.sealAssembled), lampLit: flagSet(state, FLAGS.lighthouseLit),
      ferryCalled: flagSet(state, FLAGS.ferryRecalled), ferryArrived: flagSet(state, FLAGS.ferryArrived),
      firstFight: flagSet(state, FLAGS.firstFight) ? 'under way' : flagSet(state, FLAGS.firstFightOver) ? 'over' : 'to come',
      personalStories: state.survivors.filter((s) => s.status !== 'dead')
        .map((s) => ({ name: s.name, favoursDone: flagNumber(state, flagFor.personalStage(s.id)) })),
    },
    tension: Math.round(tension),
    minutesToNextIncident: nextIncident > 0 ? Math.max(0, Math.round(nextIncident - state.clockMinutes)) : null,
    flags: Object.fromEntries(Object.entries(state.flags).filter(([name]) => !/^(quest(Lines|Track):|story\.deal$)/.test(name))),
  };
}

// ---------------------------------------------------------------------------
// Jumping ahead
// ---------------------------------------------------------------------------

export type DebugCheckpoint =
  | 'house_reached' | 'study_read' | `${ChapterId}_started` | `${ChapterId}_completed` | 'ring_solved' | 'radio_done' | 'all_pieces' | 'seal_assembled';

const CHAPTER_NAMES: Record<ChapterId, string> = { light: 'The Light', chapel: 'The Chapel', wreck: 'The Wreck', marsh: 'The Marsh' };

const CHECKPOINTS: readonly { id: DebugCheckpoint; label: string; reach: (ctx: SimContext) => void }[] = [
  { id: 'house_reached', label: 'House reached', reach: reachHouse },
  { id: 'study_read', label: 'Study read', reach: readStudy },
  ...CHAPTER_IDS.flatMap((id) => [
    { id: `${id}_started` as const, label: `${CHAPTER_NAMES[id]}: started`, reach: (ctx: SimContext) => beginChapter(ctx, id) },
    { id: `${id}_completed` as const, label: `${CHAPTER_NAMES[id]}: completed`, reach: (ctx: SimContext) => finishChapter(ctx, id) },
  ]),
  { id: 'ring_solved', label: 'Stone circle awake', reach: wakeRing },
  { id: 'radio_done', label: 'Ferry called', reach: callFerry },
  { id: 'all_pieces', label: 'All four pieces', reach: takeAllPieces },
  { id: 'seal_assembled', label: 'Seal joined', reach: joinSeal },
];

export function debugListCheckpoints(): readonly { id: DebugCheckpoint; label: string }[] {
  return CHECKPOINTS.map(({ id, label }) => ({ id, label }));
}

/** Plays the story forward to a checkpoint and puts the player at the house. Chapters before the one named are finished on the way. */
export function debugJumpTo(ctx: SimContext, checkpoint: string): IntentResult {
  const found = CHECKPOINTS.find(({ id }) => id === checkpoint);
  if (!found) return refuse('There is no such checkpoint.');
  if (ctx.state.ending) return refuse('The game is over.');
  if (ctx.state.combat) return refuse('Not during a fight.');
  return withoutCards(ctx, () => {
    found.reach(ctx);
    goHome(ctx);
    refreshAllQuests(ctx);
    if (checkpoint === 'seal_assembled' && !flagSet(ctx.state, FLAGS.sealAssembled)) return refuse(`The seal could not be joined. ${assemblyRefusal(ctx) ?? ''}`.trim());
    return OK;
  });
}

/** Does something without a pile of story cards to tap through afterwards. The journal still has it all. */
function withoutCards<Result>(ctx: SimContext, act: () => Result): Result {
  markDebugUsed(ctx.state);
  ctx.state.flags[FLAGS.cardsHeld] = true;
  try {
    return act();
  } finally {
    delete ctx.state.flags[FLAGS.cardsHeld];
  }
}

function goHome(ctx: SimContext): void {
  debugTeleport(ctx, ctx.island.buildings[ctx.island.familyHomeBuildingId]!.door);
}

function goToDevice(ctx: SimContext, device: DeviceSpot): void {
  debugTeleport(ctx, device.tile);
}

function reachHouse(ctx: SimContext): void {
  ctx.state.flags[FLAGS.openingShown] = true;
  goHome(ctx);
  enterFamilyHome(ctx);
}

function readStudy(ctx: SimContext): void {
  reachHouse(ctx);
  putUp(ctx, 'campfire');
  barHomeDoor(ctx);
  for (const desk of devicesOfKind(ctx, 'uncle_desk')) if (!isActivated(ctx, desk)) operate(ctx, desk);
}

function setOut(ctx: SimContext): void {
  readStudy(ctx);
  if (!flagSet(ctx.state, FLAGS.firstFightOver) && !flagSet(ctx.state, FLAGS.firstFight)) ctx.state.flags[FLAGS.firstFightOver] = true;
  setOutFromHouse(ctx);
}

function chaptersBefore(ctx: SimContext, id: ChapterId): void {
  for (const earlier of CHAPTER_IDS.slice(0, CHAPTER_IDS.indexOf(id))) finishChapter(ctx, earlier);
}

function beginChapter(ctx: SimContext, id: ChapterId): void {
  setOut(ctx);
  chaptersBefore(ctx, id);
  startChapter(ctx, id);
}

function finishChapter(ctx: SimContext, id: ChapterId): void {
  beginChapter(ctx, id);
  const quest = chapterQuest(ctx, id);
  if (quest) finishQuest(ctx, quest);
}

function wakeRing(ctx: SimContext): void {
  setOut(ctx);
  ctx.island.runeOrder.forEach((_, position) => learnRuneClue(ctx, position));
  if (flagSet(ctx.state, FLAGS.stonesBoon)) return;
  const stones = devicesOfKind(ctx, 'rune_stone');
  ctx.state.runeSequence = [];
  for (const glyph of ctx.island.runeOrder) {
    const stone = stones.find((candidate) => candidate.glyph === glyph);
    if (stone) operate(ctx, stone);
  }
}

function callFerry(ctx: SimContext): void {
  setOut(ctx);
  // Nothing gets through until the gate has lost two of its pieces.
  for (const { id } of chapterLayouts(ctx.island)) if (!isAirClearing(ctx)) finishChapter(ctx, id);
  startRadioQuest(ctx);
  const quest = findQuest(ctx, 'main:radio');
  if (quest) finishQuest(ctx, quest);
}

function takeAllPieces(ctx: SimContext): void {
  setOut(ctx);
  for (const { id } of chapterLayouts(ctx.island)) finishChapter(ctx, id);
}

function joinSeal(ctx: SimContext): void {
  takeAllPieces(ctx);
  findPages(ctx);
  wakeRing(ctx);
  prepareTheRite(ctx);
  if (assemblyRefusal(ctx) === null) assembleSeal(ctx);
}

function prepareTheRite(ctx: SimContext): void {
  const quest = findQuest(ctx, 'main:seal');
  for (const step of quest?.objectives ?? []) if (step.kind === 'acquire_item' && step.item !== 'salt_ward') provide(ctx, step.item!, step.count);
  if (riteRefusal(ctx) === null) prepareRite(ctx);
}

// ---------------------------------------------------------------------------
// Doing what a step asks
// ---------------------------------------------------------------------------

/** No quest is this long; a step that will not finish must not hang the game. */
const MOST_STEPS = 80;

/** Does whatever the quest's current step asks. */
export function debugCompleteObjective(ctx: SimContext, questId: number): IntentResult {
  const quest = activeQuests(ctx).find(({ id }) => id === questId);
  if (!quest) return refuse('That quest is not under way.');
  if (ctx.state.combat) return refuse('Not during a fight.');
  return withoutCards(ctx, () => {
    doStep(ctx, quest);
    return OK;
  });
}

/** Does everything a quest still asks. */
export function debugCompleteQuest(ctx: SimContext, questId: number): IntentResult {
  const quest = activeQuests(ctx).find(({ id }) => id === questId);
  if (!quest) return refuse('That quest is not under way.');
  if (ctx.state.combat) return refuse('Not during a fight.');
  return withoutCards(ctx, () => {
    finishQuest(ctx, quest);
    return quest.status === 'active' ? refuse('Some of it could not be done from here.') : OK;
  });
}

function finishQuest(ctx: SimContext, quest: QuestState): void {
  for (let turn = 0; turn < MOST_STEPS && quest.status === 'active' && !ctx.state.ending; turn++) doStep(ctx, quest);
}

function doStep(ctx: SimContext, quest: QuestState): void {
  const step = currentObjective(quest);
  if (!step) return;
  actOut(ctx, quest, step);
  refreshAllQuests(ctx);
  if (step.done || quest.status !== 'active' || ctx.state.ending) return;
  // Whatever could not be acted out is taken as done, so that nothing is ever stuck.
  Object.assign(step, { done: true, progress: step.count });
  delete ctx.state.flags[flagFor.guardianAwaited(quest.id)];
  refreshQuest(ctx, quest);
}

function actOut(ctx: SimContext, quest: QuestState, step: QuestObjective): void {
  const target = step.targetId ?? -1;
  switch (step.kind) {
    case 'talk_to': return speakTo(ctx, target);
    case 'reach_site': return arriveAt(ctx, target, step.item);
    case 'acquire_item': return provide(ctx, step.item!, step.count);
    case 'deliver_item':
      provide(ctx, step.item!, step.count);
      deliver(ctx, quest, target);
      return;
    case 'use_device': return target < 0 ? finishUncountedStep(ctx, quest) : operateById(ctx, target);
    case 'search_container': return target < 0 ? finishUncountedStep(ctx, quest) : search(ctx, target);
    case 'build_structure': return step.structure ? putUp(ctx, step.structure) : barHomeDoor(ctx);
    case 'recruit':
      while (household(ctx).length < step.count && recruitNearest(ctx)) { /* one more each time */ }
      return;
    case 'kill_monsters': return clearAway(ctx, quest, step);
    case 'survive_until': return waitUntil(ctx, target);
  }
}

/** Steps the story counts for itself. */
function finishUncountedStep(ctx: SimContext, quest: QuestState): void {
  switch (currentStepId(ctx, quest)) {
    case 'enter': return reachHouse(ctx);
    case 'clues': return ctx.island.runeOrder.forEach((_, position) => learnRuneClue(ctx, position));
    case 'pages': return findPages(ctx);
    case 'rite': return prepareTheRite(ctx);
    case 'hold': return finishDockWatch(ctx);
    case 'open': return openLockedRoom(ctx);
    case 'desk_papers': lookThroughDesk(ctx); return;
    case 'join': if (assemblyRefusal(ctx) === null) assembleSeal(ctx);
  }
}

function findPages(ctx: SimContext): void {
  const missing = PAGES_NEEDED - flagNumber(ctx.state, FLAGS.pagesFound);
  if (missing <= 0) return;
  giveItems(ctx, [{ item: 'journal_page', quantity: missing }]);
  // Any that would not go into the pack were sent up to the house unread.
  const unread = PAGES_NEEDED - flagNumber(ctx.state, FLAGS.pagesFound);
  if (unread <= 0) return;
  takeUpPages(ctx, unread, undefined);
  putPagesAway(ctx, unread, 'stash');
}

function provide(ctx: SimContext, item: ItemId, count: number): void {
  const short = count - countOwned(ctx, item);
  if (short > 0) giveItems(ctx, [{ item, quantity: short }]);
}

function speakTo(ctx: SimContext, survivorId: number): void {
  const survivor = findSurvivor(ctx.state, survivorId);
  if (survivor?.status === 'missing') survivor.status = 'stranger';
  if (survivor) makeAcquainted(ctx, survivor);
  noteTalk(ctx, survivorId);
}

function makeAcquainted(ctx: SimContext, survivor: SurvivorState): void {
  meetSurvivor(ctx, survivor);
  if (!survivor.toldTopics.includes('greeted')) survivor.toldTopics.push('greeted');
}

function arriveAt(ctx: SimContext, siteId: number, carrying: ItemId | undefined): void {
  if (carrying) provide(ctx, carrying, 1);
  debugTeleport(ctx, siteById(ctx, siteId).centre);
}

function waitUntil(ctx: SimContext, minute: number): void {
  debugAdvanceTime(ctx, Math.max(0, minute - ctx.state.clockMinutes + 1));
  tendFerry(ctx, 1);
}

function operateById(ctx: SimContext, interactableId: number): void {
  const spot = ctx.island.interactables[interactableId];
  if (spot?.type !== 'device') return;
  // One stone stands for the whole circle.
  if (spot.kind === 'rune_stone') return wakeRing(ctx);
  operate(ctx, spot);
}

/** Uses a device with everything it needs to hand. */
function operate(ctx: SimContext, device: DeviceSpot): void {
  if (isActivated(ctx, device)) return;
  if (device.kind === 'lighthouse_lamp' || device.kind === 'radio_transmitter') powerSite(ctx, device.siteId);
  if (device.kind === 'generator') giveItems(ctx, [{ item: 'fuel_can', quantity: 1 }, { item: 'fuse', quantity: 1 }]);
  if (device.kind === 'radio_transmitter') giveItems(ctx, [{ item: 'radio_part', quantity: 1 }]);
  goToDevice(ctx, device);
  if (device.kind === 'shrine') {
    ctx.state.flags[flagFor.shrineCleansed(device.siteId)] = true;
    return activate(ctx, device);
  }
  const claim = device.kind === 'curio' ? openClaim(ctx, device) : null;
  if (claim) return settleClaim(ctx, claim);
  // An altar does its work only at the end of the game, which is the player's to choose.
  useDevice(ctx, device);
}

function powerSite(ctx: SimContext, siteId: number): void {
  for (const generator of devicesOfKind(ctx, 'generator')) if (generator.siteId === siteId) operate(ctx, generator);
}

/** Reads a paper, or opens a container and takes what the story put there. */
function search(ctx: SimContext, interactableId: number): void {
  const spot = ctx.island.interactables[interactableId];
  if (spot?.type === 'note') return readNote(ctx, spot);
  if (spot?.type !== 'container' || ctx.state.interactables[spot.id]?.opened) return;
  Object.assign((ctx.state.interactables[spot.id] ??= {}), { opened: true, unlocked: true, contents: [] });
  ctx.events.emit('containerOpened', { interactableId: spot.id });
  const { contents = [] } = ctx.state.interactables[spot.id]!;
  ctx.state.interactables[spot.id]!.contents = [];
  giveItems(ctx, [...spot.guaranteed, ...contents]);
}

function clearAway(ctx: SimContext, quest: QuestState, step: QuestObjective): void {
  delete ctx.state.flags[flagFor.guardianAwaited(quest.id)];
  delete ctx.state.flags[FACING_FLAG];
  const quarry = livingMonsters(ctx.state).filter((m) => !m.isHallucination
    && (step.targetId === undefined || m.siteId === step.targetId) && (step.monsterKind === undefined || m.kind === step.monsterKind));
  for (const monster of quarry.slice(0, step.targetId === undefined || step.monsterKind ? step.count - step.progress : quarry.length)) {
    monster.health = 0;
    killMonster(ctx, monster);
  }
}

// ---------------------------------------------------------------------------
// Incidents, people and the house
// ---------------------------------------------------------------------------

/** Things that are not the storyteller's to choose, but worth being able to call up. */
const SET_PIECES: Record<string, { label: string; run: (ctx: SimContext) => boolean }> = {
  first_fight: { label: 'first fight', run: triggerFirstFight },
  night_attack: { label: 'night attack', run: triggerNightAttack },
};

export function debugListIncidents(): readonly { id: string; label: string }[] {
  const ids = [...INCIDENTS.map(({ id }) => ({ id: id as string, label: id.replace(/_/g, ' ') })), ...Object.entries(SET_PIECES).map(([id, { label }]) => ({ id, label }))];
  return ids.sort((a, b) => a.label.localeCompare(b.label));
}

/** Makes an incident happen now, whatever the storyteller thinks of it. */
export function debugTriggerIncident(ctx: SimContext, id: string): IntentResult {
  const run = INCIDENTS.find((incident) => incident.id === id)?.run ?? SET_PIECES[id]?.run;
  if (!run) return refuse('There is no such incident.');
  if (ctx.state.combat || ctx.state.ending) return refuse('Not just now.');
  if (!ctx.state.base.established) return refuse('Reach the house first.');
  markDebugUsed(ctx.state);
  return run(ctx) ? OK : refuse('It has no way to happen just now: the people, place or things it needs are missing.');
}

export function debugListQuestTemplates(): readonly { id: QuestTemplateId; label: string }[] {
  return QUEST_TEMPLATE_IDS.map((id) => ({ id, label: id.replace(/_/g, ' ') }));
}

/** Has someone ask for a favour, of a given kind or (with no kind) whatever they would ask next. The offer waits in conversation. */
export function debugOfferQuest(ctx: SimContext, templateId?: string, survivorId?: number): IntentResult {
  const template = QUEST_TEMPLATE_IDS.find((id) => id === templateId);
  if (templateId !== undefined && !template) return refuse('There is no such quest.');
  if (!ctx.state.base.established) return refuse('Reach the house first.');
  const present = ctx.state.survivors.filter((s) => s.status !== 'dead' && s.status !== 'missing' && (survivorId === undefined || s.id === survivorId));
  markDebugUsed(ctx.state);
  for (const survivor of present) {
    if (survivorId === undefined && hasStandingOffer(ctx, survivor)) continue;
    delete ctx.state.flags[flagFor.offerCooldown(survivor.id)];
    if (!makeOffer(ctx, survivor, template)) continue;
    ctx.events.emit('log', { text: `Debug: ${survivor.name} has something to ask you.`, tone: 'neutral' });
    return OK;
  }
  return refuse('Nobody can ask for that just now.');
}

/** Gives someone a bed at the house, trust and beds or no. */
export function debugRecruit(ctx: SimContext, survivorId: number): IntentResult {
  const survivor = findSurvivor(ctx.state, survivorId);
  if (!survivor || survivor.status === 'dead') return refuse('There is nobody to recruit.');
  if (!ctx.state.base.established) return refuse('Reach the house first.');
  if (livesAtHouse(survivor)) return refuse('Already living at the house.');
  markDebugUsed(ctx.state);
  takeIn(ctx, survivor);
  return OK;
}

function takeIn(ctx: SimContext, survivor: SurvivorState): void {
  makeAcquainted(ctx, survivor);
  const RECRUITED_TRUST = 60;
  survivor.trust = Math.max(survivor.trust, RECRUITED_TRUST);
  joinHousehold(ctx, survivor);
}

function recruitNearest(ctx: SimContext): boolean {
  const { tile } = ctx.state.player;
  const nearest = ctx.state.survivors.filter((s) => s.status !== 'dead' && s.status !== 'missing' && !livesAtHouse(s))
    .sort((a, b) => distance(a.tile, tile) - distance(b.tile, tile))[0];
  if (nearest) takeIn(ctx, nearest);
  return nearest !== undefined;
}

export function debugSetTrust(ctx: SimContext, survivorId: number, value: number): IntentResult {
  const survivor = findSurvivor(ctx.state, survivorId);
  if (!survivor) return refuse('There is nobody by that number.');
  markDebugUsed(ctx.state);
  survivor.trust = Math.min(100, Math.max(0, value));
  return OK;
}

export function debugSetTension(ctx: SimContext, value: number): IntentResult {
  markDebugUsed(ctx.state);
  ctx.state.storyteller.tension = Math.min(100, Math.max(0, value));
  return OK;
}

/** Puts up every structure, on whatever plots are free. */
export function debugBuildAll(ctx: SimContext): IntentResult {
  if (!ctx.state.base.established) return refuse('Reach the house first.');
  withoutCards(ctx, () => { for (const kind of STRUCTURE_KINDS) putUp(ctx, kind); });
  return OK;
}

/** A structure for nothing. Nothing happens if it stands already or there is no plot. */
function putUp(ctx: SimContext, kind: StructureKind): void {
  const { structures } = ctx.state.base;
  const plot = ctx.island.buildPlots.find(({ id }) => !structures.some((s) => s.plotId === id));
  if (!plot || structures.some((s) => s.kind === kind)) return;
  structures.push({ kind, plotId: plot.id, condition: 100 });
  ctx.events.emit('structureBuilt', { kind, plotId: plot.id });
}

function barHomeDoor(ctx: SimContext): void {
  const buildingId = ctx.island.familyHomeBuildingId;
  const home = (ctx.state.fortifications[buildingId] ??= { doorStrength: 0, windowsBoarded: false });
  if (home.doorStrength > 0) return;
  home.doorStrength = maxDoorStrength(ctx.state);
  ctx.events.emit('barricadeBuilt', { buildingId, part: 'door' });
}

/** Enough food for a household, and the materials for everything not yet built. The stash may end up over its usual size. */
export function debugFillStash(ctx: SimContext): IntentResult {
  if (!ctx.state.base.established) return refuse('Reach the house first.');
  markDebugUsed(ctx.state);
  const PROVISIONS = [{ item: 'canned_food', quantity: 30 }, { item: 'medicine', quantity: 3 }, { item: 'bandage', quantity: 10 }, { item: 'lamp_oil', quantity: 6 }] as const;
  addToStash(ctx, PROVISIONS);
  const built = ctx.state.base.structures.map((s) => s.kind);
  for (const kind of STRUCTURE_KINDS.filter((k) => !built.includes(k))) addToStash(ctx, adjustedCost(ctx.state, STRUCTURES[kind].cost));
  for (const resident of household(ctx)) changeMorale(resident, 20);
  refreshAllQuests(ctx);
  return OK;
}

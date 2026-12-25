/**
 * The quest engine: starting quests, noticing progress, revealing the next step,
 * paying rewards and calling time. It knows nothing about particular quests; the
 * generated ones are in templates.ts and the main story in ../mainStory.ts.
 */
import type { ItemStack } from '../../../content/defs';
import type { MonsterKind } from '../../../content/ids';
import type { SimContext } from '../../context';
import { findSurvivor, livingMonsters } from '../../queries';
import type { ObjectiveKind, QuestObjective, QuestState, SurvivorState } from '../../types';
import { changeHouseholdMorale, changeSanity, changeTrust, countOwned, giveItems, takeFromPack } from '../effects';
import { countItem } from '../../inventory';
import { isDoorBarred } from '../../queries';
import { flagFor, flagNumber, flagSet, flagText } from '../flags';
import { writeJournal } from '../journal';
import { isAtSite } from '../places';
import { household } from '../survivors';
import { COMPLETED_QUEST_MORALE, FAILED_QUEST_MORALE, FAILED_QUEST_TRUST } from '../tuning';

/** The lines a quest will need after it has started, already written out. */
export interface QuestLines {
  remind: string;
  thanks: string;
  done: string;
  failed: string;
}

/** Everything needed to start a quest. Drafting one never changes the game. */
export interface QuestDraft {
  templateId: string;
  title: string;
  description: string;
  objectives: QuestObjective[];
  reward: QuestState['reward'];
  deadlineMinute: number | null;
  markerSiteId: number | null;
  isMainStory: boolean;
  giverSurvivorId: number | null;
  lines: QuestLines;
  /** For story quests: names each objective, and says where it is done, so the map marker can keep up. */
  track?: StepTrack[];
  /** Sets the stage when the quest begins: places people, hides things. May finish filling in objectives. */
  begin?: (ctx: SimContext, quest: QuestState) => void;
}

/** What the story remembers about one objective beyond the contract. */
export interface StepTrack {
  id: string;
  siteId: number | null;
  /** The steps that have to be done before this one comes into view. Left out where steps are simply taken one after another. */
  needs?: readonly string[];
}

/** Builds an objective; steps after the first usually start hidden. */
export function objective(
  kind: ObjectiveKind, description: string, details: Partial<QuestObjective> = {},
): QuestObjective {
  return { kind, description, count: 1, progress: 0, done: false, hidden: false, ...details };
}

/** Begins a quest and records it. Steps that are already satisfied complete at once. */
export function startQuest(ctx: SimContext, draft: QuestDraft): QuestState {
  const { begin, lines, track, ...fields } = draft;
  const quest: QuestState = { ...fields, id: ctx.state.storyteller.nextQuestId++, status: 'active' };
  ctx.state.quests.push(quest);
  ctx.state.flags[flagFor.questLines(quest.id)] = JSON.stringify(lines);
  if (track) ctx.state.flags[flagFor.questTrack(quest.id)] = JSON.stringify(track);
  begin?.(ctx, quest);
  writeJournal(ctx, 'quest', quest.title, quest.description);
  ctx.events.emit('questStarted', { questId: quest.id });
  refreshQuest(ctx, quest);
  return quest;
}

export function questLines(ctx: SimContext, quest: QuestState): QuestLines {
  const stored = flagText(ctx.state, flagFor.questLines(quest.id));
  return stored ? (JSON.parse(stored) as QuestLines) : { remind: '', thanks: '', done: '', failed: '' };
}

/** Rewrites some of a quest's prepared lines, when events have overtaken them. */
export function changeQuestLines(ctx: SimContext, quest: QuestState, changes: Partial<QuestLines>): void {
  ctx.state.flags[flagFor.questLines(quest.id)] = JSON.stringify({ ...questLines(ctx, quest), ...changes });
}

export function questTrack(ctx: SimContext, quest: QuestState): StepTrack[] {
  const stored = flagText(ctx.state, flagFor.questTrack(quest.id));
  return stored ? (JSON.parse(stored) as StepTrack[]) : [];
}

/** The name of the step a story quest is on, or null. */
export function currentStepId(ctx: SimContext, quest: QuestState): string | null {
  const step = currentObjective(quest);
  return step ? questTrack(ctx, quest)[quest.objectives.indexOf(step)]?.id ?? null : null;
}

/** A step of a story quest by its name, if it is in view and still to be done. Several may be open at once. */
export function openStep(ctx: SimContext, quest: QuestState, stepId: string): QuestObjective | undefined {
  return openSteps(ctx, quest).find(({ id }) => id === stepId)?.step;
}

/** Every step of a story quest that the player could be getting on with. */
export function openSteps(ctx: SimContext, quest: QuestState): { id: string; step: QuestObjective }[] {
  if (quest.status !== 'active') return [];
  return questTrack(ctx, quest).flatMap(({ id }, index) => {
    const step = quest.objectives[index];
    return step && !step.hidden && !step.done ? [{ id, step }] : [];
  });
}

/** Quests that belong to the story itself: nobody gave them, and nobody's death can fail them. */
export function isStoryQuest(quest: QuestState): boolean {
  return quest.templateId.startsWith('main:') || quest.templateId.startsWith('chapter:');
}

export function activeQuests(ctx: SimContext): QuestState[] {
  return ctx.state.quests.filter((quest) => quest.status === 'active');
}

export function findQuest(ctx: SimContext, templateId: string): QuestState | undefined {
  return ctx.state.quests.find((quest) => quest.templateId === templateId);
}

/** The step the player is on: the first that is in view and unfinished. */
export function currentObjective(quest: QuestState): QuestObjective | undefined {
  return quest.objectives.find((o) => !o.hidden && !o.done);
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

/** Re-examines every active quest against the state of the world. */
export function refreshAllQuests(ctx: SimContext): void {
  for (const quest of activeQuests(ctx)) refreshQuest(ctx, quest);
}

export function refreshQuest(ctx: SimContext, quest: QuestState): void {
  let changed = false;
  // Finishing one step can reveal another that is already satisfied, hence the loop.
  for (let settled = false; !settled && quest.status === 'active';) {
    settled = true;
    for (const step of quest.objectives) {
      if (step.hidden || step.done) continue;
      const measured = measureProgress(ctx, quest, step);
      if (measured !== null && measured !== step.progress) { step.progress = measured; changed = true; }
      if (step.progress >= step.count) { step.done = true; changed = true; settled = false; }
    }
    if (revealNextSteps(ctx, quest)) { changed = true; settled = false; }
  }
  moveMarker(ctx, quest);
  if (quest.objectives.every((step) => step.done)) completeQuest(ctx, quest);
  else if (changed) ctx.events.emit('questAdvanced', { questId: quest.id });
}

/** Keeps a story quest's mark on the map at the place where its current step is done. */
function moveMarker(ctx: SimContext, quest: QuestState): void {
  const step = currentObjective(quest);
  const siteId = step && questTrack(ctx, quest)[quest.objectives.indexOf(step)]?.siteId;
  if (siteId !== undefined && siteId !== null) quest.markerSiteId = siteId;
}

/** Sends the player somewhere else for a step that is still to be done: the mark on the map and the words both change. */
export function redirectStep(ctx: SimContext, quest: QuestState, stepId: string, siteId: number, description: string): void {
  const track = questTrack(ctx, quest);
  const index = track.findIndex((step) => step.id === stepId);
  const step = quest.objectives[index];
  if (quest.status !== 'active' || !step || step.done) return;
  step.description = description;
  ctx.state.flags[flagFor.questTrack(quest.id)] = JSON.stringify(track.map((entry) => (entry.id === stepId ? { ...entry, siteId } : entry)));
  moveMarker(ctx, quest);
  ctx.events.emit('questAdvanced', { questId: quest.id });
}

/** Sets progress that only the story can judge, such as clues learned, and sees what follows from it. */
export function setStepProgress(ctx: SimContext, quest: QuestState, stepId: string, progress: number): void {
  const index = questTrack(ctx, quest).findIndex((step) => step.id === stepId);
  const step = quest.objectives[index];
  if (quest.status !== 'active' || !step || step.done || step.progress === progress) return;
  step.progress = Math.min(step.count, progress);
  if (step.progress >= step.count) Object.assign(step, { hidden: false, done: true });
  else ctx.events.emit('questAdvanced', { questId: quest.id });
  refreshQuest(ctx, quest);
}

/** Shows whatever steps have now become possible: those whose needs are met, or simply the next once everything in view is done. */
function revealNextSteps(ctx: SimContext, quest: QuestState): boolean {
  const track = questTrack(ctx, quest);
  const isDone = (id: string): boolean => track.every((entry, index) => entry.id !== id || quest.objectives[index]?.done !== false);
  const ready = quest.objectives.filter((step, index) => step.hidden && track[index]?.needs?.every(isDone));
  for (const step of ready) step.hidden = false;
  if (ready.length > 0) return true;
  if (quest.objectives.some((step) => !step.hidden && !step.done)) return false;
  const next = quest.objectives.find((step) => step.hidden);
  if (!next) return false;
  next.hidden = false;
  return true;
}

/** Progress that can be read off the world, or null for steps that only events can advance. */
function measureProgress(ctx: SimContext, quest: QuestState, step: QuestObjective): number | null {
  const { state } = ctx;
  const target = step.targetId ?? -1;
  switch (step.kind) {
    case 'reach_site': return isAtSite(ctx, target) && isEscortPresent(ctx, quest) && isCarrying(ctx, step) ? 1 : 0;
    case 'acquire_item': return isPartInPlace(ctx, step) ? step.count : Math.min(step.count, countOwned(ctx, step.item!));
    // Steps with no target of their own are counted by the story: see `setStepProgress`.
    case 'use_device': return target < 0 ? null : state.interactables[target]?.activated ? 1 : 0;
    // Papers are "searched" by reading them.
    case 'search_container': return target < 0 ? null : state.interactables[target]?.opened || state.interactables[target]?.read ? 1 : 0;
    // With no structure named, the thing to build is the bar on that building's door.
    case 'build_structure': return (step.structure ? state.base.structures.some((s) => s.kind === step.structure) : isDoorBarred(state, target)) ? 1 : 0;
    case 'recruit': return Math.min(step.count, household(ctx).length);
    case 'survive_until': return state.clockMinutes >= target ? 1 : 0;
    case 'kill_monsters': return !isGuardianAwaited(ctx, quest) && nothingLeftToKill(ctx, step) ? step.count : null;
    case 'talk_to':
    case 'deliver_item': return null;
  }
}

/** An escort counts only while the person is still walking with the player. */
function isEscortPresent(ctx: SimContext, quest: QuestState): boolean {
  const escorted = flagNumber(ctx.state, flagFor.questEscort(quest.id), -1);
  return escorted < 0 || ctx.state.player.followerId === escorted;
}

function isGuardianAwaited(ctx: SimContext, quest: QuestState): boolean {
  return flagSet(ctx.state, flagFor.guardianAwaited(quest.id));
}

/** Some places can only be reached with the right thing in the pack. */
function isCarrying(ctx: SimContext, step: QuestObjective): boolean {
  return step.item === undefined || countItem(ctx.state.player.inventory, step.item) > 0;
}

/** Whether the thing to be found has already done its work: the door is open, or the part is in the machine. */
function isPartInPlace(ctx: SimContext, step: QuestObjective): boolean {
  if (step.targetId === undefined) return false;
  if (step.item!.endsWith('_key')) return ctx.state.unlockedBuildings.includes(step.targetId);
  const device = ctx.state.interactables[step.targetId];
  return device?.activated === true || (device?.fitted?.includes(step.item!) ?? false);
}

function nothingLeftToKill(ctx: SimContext, step: QuestObjective): boolean {
  return !livingMonsters(ctx.state).some((m) => !m.isHallucination && matchesKill(step, m.kind, m.siteId));
}

function matchesKill(step: QuestObjective, kind: MonsterKind, siteId: number | null): boolean {
  return (step.monsterKind === undefined || step.monsterKind === kind) && (step.targetId === undefined || step.targetId === siteId);
}

/** Counts a kill towards any quest that wanted it. */
export function noteKill(ctx: SimContext, kind: MonsterKind, siteId: number | null): void {
  for (const quest of activeQuests(ctx)) {
    if (isGuardianAwaited(ctx, quest)) continue;
    const step = quest.objectives.find((o) => o.kind === 'kill_monsters' && !o.hidden && !o.done && matchesKill(o, kind, siteId));
    if (!step) continue;
    step.progress++;
    if (step.progress < step.count) ctx.events.emit('questAdvanced', { questId: quest.id });
    refreshQuest(ctx, quest);
  }
}

/** Active quests whose current step is to speak to this person. */
export function questsAwaitingTalk(ctx: SimContext, survivorId: number): QuestState[] {
  return activeQuests(ctx).filter((quest) =>
    quest.objectives.some((o) => o.kind === 'talk_to' && !o.hidden && !o.done && o.targetId === survivorId));
}

/** Marks a conversation as having happened, for every step that was waiting for it. Returns the quests it finished. */
export function noteTalk(ctx: SimContext, survivorId: number): QuestState[] {
  const waiting = questsAwaitingTalk(ctx, survivorId);
  for (const quest of waiting) {
    // One conversation serves for everything that was open when it began, but not for what it opens.
    for (const step of quest.objectives.filter((o) => o.kind === 'talk_to' && !o.hidden && !o.done && o.targetId === survivorId)) step.progress = step.count;
    refreshQuest(ctx, quest);
  }
  return waiting.filter((quest) => quest.status === 'completed');
}

/** The hand-over a quest is waiting for from this person, if any. */
export function pendingDelivery(quest: QuestState, survivorId: number): (QuestObjective & { item: ItemStack['item'] }) | null {
  const step = quest.objectives.find((o) => o.kind === 'deliver_item' && !o.hidden && !o.done && o.targetId === survivorId);
  return step?.item ? { ...step, item: step.item } : null;
}

/** Hands the goods over from the pack. Returns false if the player has not got them. */
export function deliver(ctx: SimContext, quest: QuestState, survivorId: number): boolean {
  const wanted = pendingDelivery(quest, survivorId);
  if (!wanted || !takeFromPack(ctx, [{ item: wanted.item, quantity: wanted.count }])) return false;
  // Taking the items may itself have refreshed the quests, so find the step afresh.
  const step = quest.objectives.find((o) => o.kind === 'deliver_item' && !o.done && o.targetId === survivorId)!;
  step.progress = step.count;
  refreshQuest(ctx, quest);
  return true;
}

// ---------------------------------------------------------------------------
// Endings
// ---------------------------------------------------------------------------

function completeQuest(ctx: SimContext, quest: QuestState): void {
  if (quest.status !== 'active') return;
  quest.status = 'completed';
  const { done } = questLines(ctx, quest);
  if (done) writeJournal(ctx, 'quest', quest.title, done);
  const giver = giverOf(ctx, quest);
  if (giver) changeTrust(giver, quest.reward.trust);
  changeSanity(ctx, quest.reward.sanity);
  if (!isStoryQuest(quest)) changeHouseholdMorale(ctx, COMPLETED_QUEST_MORALE);
  giveItems(ctx, quest.reward.items);
  forgetQuest(ctx, quest);
  ctx.events.emit('questCompleted', { questId: quest.id });
}

export function failQuest(ctx: SimContext, quest: QuestState): void {
  if (quest.status !== 'active') return;
  quest.status = 'failed';
  const { failed } = questLines(ctx, quest);
  if (failed) writeJournal(ctx, 'quest', quest.title, failed);
  const giver = giverOf(ctx, quest);
  if (giver) changeTrust(giver, FAILED_QUEST_TRUST);
  changeHouseholdMorale(ctx, FAILED_QUEST_MORALE);
  forgetQuest(ctx, quest);
  ctx.events.emit('questFailed', { questId: quest.id });
}

function giverOf(ctx: SimContext, quest: QuestState): SurvivorState | undefined {
  const giver = quest.giverSurvivorId === null ? undefined : findSurvivor(ctx.state, quest.giverSurvivorId);
  return giver?.status === 'dead' ? undefined : giver;
}

/** Drops what only an unfinished quest needs. The thanks line stays, to be spoken once. */
function forgetQuest(ctx: SimContext, quest: QuestState): void {
  delete ctx.state.flags[flagFor.questEscort(quest.id)];
  delete ctx.state.flags[flagFor.guardianAwaited(quest.id)];
}

/** Fails quests that are out of time. Main-story quests have no deadline. */
export function checkDeadlines(ctx: SimContext): void {
  for (const quest of activeQuests(ctx)) {
    if (quest.deadlineMinute !== null && ctx.state.clockMinutes > quest.deadlineMinute) failQuest(ctx, quest);
  }
}

/** Fails quests that needed someone who is now dead or gone for good. The story itself finds another way. */
export function failQuestsNeeding(ctx: SimContext, survivorId: number): void {
  for (const quest of activeQuests(ctx)) {
    if (isStoryQuest(quest)) {
      skipTalkingTo(ctx, quest, survivorId);
      continue;
    }
    const needed = quest.giverSurvivorId === survivorId || quest.objectives.some((o) =>
      !o.done && (o.kind === 'talk_to' || o.kind === 'deliver_item') && o.targetId === survivorId);
    if (needed) failQuest(ctx, quest);
  }
}

function skipTalkingTo(ctx: SimContext, quest: QuestState, survivorId: number): void {
  for (const step of quest.objectives) {
    if (step.kind === 'talk_to' && step.targetId === survivorId) Object.assign(step, { hidden: false, done: true, progress: step.count });
  }
  refreshQuest(ctx, quest);
}

/** Finishes a quest whose purpose has been served some other way. */
export function settleQuest(ctx: SimContext, quest: QuestState): void {
  for (const step of quest.objectives) Object.assign(step, { hidden: false, done: true, progress: step.count });
  refreshQuest(ctx, quest);
}

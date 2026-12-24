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
import { flagFor, flagNumber, flagText } from '../flags';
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
  /** Sets the stage when the quest begins: places people, hides things. May finish filling in objectives. */
  begin?: (ctx: SimContext, quest: QuestState) => void;
}

/** Builds an objective; steps after the first usually start hidden. */
export function objective(
  kind: ObjectiveKind, description: string, details: Partial<QuestObjective> = {},
): QuestObjective {
  return { kind, description, count: 1, progress: 0, done: false, hidden: false, ...details };
}

/** Begins a quest and records it. Steps that are already satisfied complete at once. */
export function startQuest(ctx: SimContext, draft: QuestDraft): QuestState {
  const { begin, lines, ...fields } = draft;
  const quest: QuestState = { ...fields, id: ctx.state.storyteller.nextQuestId++, status: 'active' };
  ctx.state.quests.push(quest);
  ctx.state.flags[flagFor.questLines(quest.id)] = JSON.stringify(lines);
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

function refreshQuest(ctx: SimContext, quest: QuestState): void {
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
    if (revealNextStep(quest)) { changed = true; settled = false; }
  }
  if (quest.objectives.every((step) => step.done)) completeQuest(ctx, quest);
  else if (changed) ctx.events.emit('questAdvanced', { questId: quest.id });
}

/** Shows the next hidden step once everything in view is done. */
function revealNextStep(quest: QuestState): boolean {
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
    case 'reach_site': return isAtSite(ctx, target) && isEscortPresent(ctx, quest) ? 1 : 0;
    case 'acquire_item': return Math.min(step.count, countOwned(ctx, step.item!));
    case 'use_device': return state.interactables[target]?.activated ? 1 : 0;
    case 'search_container': return state.interactables[target]?.opened ? 1 : 0;
    case 'build_structure': return state.base.structures.some((s) => s.kind === step.structure) ? 1 : 0;
    case 'recruit': return Math.min(step.count, household(ctx).length);
    case 'survive_until': return state.clockMinutes >= target ? 1 : 0;
    case 'kill_monsters': return nothingLeftToKill(ctx, step) ? step.count : null;
    case 'talk_to':
    case 'deliver_item': return null;
  }
}

/** An escort counts only while the person is still walking with the player. */
function isEscortPresent(ctx: SimContext, quest: QuestState): boolean {
  const escorted = flagNumber(ctx.state, flagFor.questEscort(quest.id), -1);
  return escorted < 0 || ctx.state.player.followerId === escorted;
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

/** Marks a conversation as having happened. Returns the quests it finished. */
export function noteTalk(ctx: SimContext, survivorId: number): QuestState[] {
  const waiting = questsAwaitingTalk(ctx, survivorId);
  for (const quest of waiting) {
    const step = quest.objectives.find((o) => o.kind === 'talk_to' && !o.hidden && !o.done && o.targetId === survivorId)!;
    step.progress = step.count;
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
  if (!quest.isMainStory) changeHouseholdMorale(ctx, COMPLETED_QUEST_MORALE);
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
}

/** Fails quests that are out of time. Main-story quests have no deadline. */
export function checkDeadlines(ctx: SimContext): void {
  for (const quest of activeQuests(ctx)) {
    if (quest.deadlineMinute !== null && ctx.state.clockMinutes > quest.deadlineMinute) failQuest(ctx, quest);
  }
}

/** Fails quests that needed someone who is now dead or gone for good. */
export function failQuestsNeeding(ctx: SimContext, survivorId: number): void {
  for (const quest of activeQuests(ctx)) {
    const needed = quest.giverSurvivorId === survivorId || quest.objectives.some((o) =>
      !o.done && (o.kind === 'talk_to' || o.kind === 'deliver_item') && o.targetId === survivorId);
    if (needed && !quest.isMainStory) failQuest(ctx, quest);
  }
}

/** Finishes a quest whose purpose has been served some other way. */
export function settleQuest(ctx: SimContext, quest: QuestState): void {
  for (const step of quest.objectives) Object.assign(step, { hidden: false, done: true, progress: step.count });
  refreshQuest(ctx, quest);
}

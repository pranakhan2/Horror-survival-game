/**
 * Sees to it that the journal always has one clear main objective. Of the story
 * quests under way one leads, and is marked as the main story; the rest are optional.
 */
import type { SimContext } from '../context';
import type { QuestState } from '../types';
import { activeQuests, isStoryQuest } from './quests/engine';

/** Earlier leads. Chapters come between these two lists, in the order they were begun. */
const BEFORE_CHAPTERS: readonly string[] = ['main:seal', 'main:arrival', 'main:study', 'main:first_favour'];
const AFTER_CHAPTERS: readonly string[] = ['main:stones', 'main:line', 'main:radio', 'main:ferry', 'main:cellar', 'main:settle', 'main:grave'];

function rank(ctx: SimContext, quest: QuestState): number {
  // Making the house safe leads only while it is the newest thing to have happened.
  if (quest.templateId === 'main:settle' && ctx.state.storyteller.mainStoryStage === 'homecoming') return 0;
  const before = BEFORE_CHAPTERS.indexOf(quest.templateId);
  if (before >= 0) return before;
  const after = AFTER_CHAPTERS.indexOf(quest.templateId);
  return after >= 0 ? BEFORE_CHAPTERS.length + 1 + after : BEFORE_CHAPTERS.length;
}

/** Call whenever a story quest begins or ends. */
export function chooseLeadingQuest(ctx: SimContext): void {
  const candidates = activeQuests(ctx).filter(isStoryQuest);
  const leader = [...candidates].sort((a, b) => rank(ctx, a) - rank(ctx, b) || a.id - b.id)[0];
  for (const quest of candidates) quest.isMainStory = quest === leader;
}

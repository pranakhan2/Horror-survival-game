/** Drafts the story's own quests: the main line, the four chapters, and the threads that run between them. */
import type { QuestObjective } from '../../types';
import type { QuestDraft } from './engine';

/** One step of a story quest: a name the story can find it by, and where on the map it is done. */
export interface StoryStep {
  id: string;
  siteId: number | null;
  objective: QuestObjective;
}

/** A story quest: no giver, no deadline, no reward but what comes of it. Steps are shown one at a time. */
export function storyQuest(
  templateId: string, parts: { title: string; description: string; done: string; steps: readonly StoryStep[] },
): QuestDraft {
  return {
    templateId, title: parts.title, description: parts.description,
    objectives: parts.steps.map(({ objective }, index) => ({ ...objective, hidden: index > 0 })),
    track: parts.steps.map(({ id, siteId }) => ({ id, siteId })),
    reward: { items: [], trust: 0, sanity: 0 }, deadlineMinute: null, markerSiteId: parts.steps[0]?.siteId ?? null,
    // Which one leads is decided by leadingQuest.ts.
    isMainStory: false, giverSurvivorId: null, lines: { remind: '', thanks: '', done: parts.done, failed: '' },
  };
}

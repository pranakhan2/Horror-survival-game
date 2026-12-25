/** Drafts the story's own quests: the main line, the four chapters, and the threads that run between them. */
import type { QuestObjective } from '../../types';
import type { QuestDraft } from './engine';

/** One step of a story quest: a name the story can find it by, and where on the map it is done. */
export interface StoryStep {
  id: string;
  siteId: number | null;
  objective: QuestObjective;
  /** What has to be done before it comes into view; left out where steps are taken one after another. */
  needs?: readonly string[];
}

/** A story quest: no giver, no deadline, no reward but what comes of it. Steps are shown as they become possible, which is one at a time unless they say otherwise. */
export function storyQuest(
  templateId: string, parts: { title: string; description: string; done: string; steps: readonly StoryStep[] },
): QuestDraft {
  return {
    templateId, title: parts.title, description: parts.description,
    objectives: parts.steps.map(({ objective }, index) => ({ ...objective, hidden: index > 0 })),
    track: parts.steps.map(({ id, siteId, needs }) => (needs ? { id, siteId, needs } : { id, siteId })),
    reward: { items: [], trust: 0, sanity: 0 }, deadlineMinute: null, markerSiteId: parts.steps[0]?.siteId ?? null,
    // Which one leads is decided by leadingQuest.ts.
    isMainStory: false, giverSurvivorId: null, lines: { remind: '', thanks: '', done: parts.done, failed: '' },
  };
}

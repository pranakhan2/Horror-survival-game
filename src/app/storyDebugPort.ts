/** The story's half of the debug tools, as the debug panel sees them. */
import type { ActionResult } from '../sim/gameplay';
import type { SimContext } from '../sim/context';

export interface StoryDebugPort {
  /** What the story is up to, as pairs of name and value. */
  status(): readonly { label: string; value: string }[];
  checkpoints(): readonly { id: string; label: string }[];
  jumpTo(checkpointId: string): ActionResult;
  completeObjective(questId: number): ActionResult;
  completeQuest(questId: number): ActionResult;
  incidents(): readonly { id: string; label: string }[];
  triggerIncident(id: string): ActionResult;
  offerQuest(survivorId: number): ActionResult;
  recruit(survivorId: number): ActionResult;
  setTrust(survivorId: number, trust: number): ActionResult;
  setTension(tension: number): ActionResult;
  buildAll(): ActionResult;
  fillStash(): ActionResult;
}

const MISSING: ActionResult = { ok: false, reason: 'The story has no tool for this yet.' };

export function createStoryDebugPort({ state }: SimContext): StoryDebugPort {
  return {
    status: () => [{ label: 'Stage', value: state.storyteller.mainStoryStage }, { label: 'Tension', value: String(Math.round(state.storyteller.tension)) }],
    checkpoints: () => [], jumpTo: () => MISSING, completeObjective: () => MISSING, completeQuest: () => MISSING,
    incidents: () => [], triggerIncident: () => MISSING, offerQuest: () => MISSING, recruit: () => MISSING,
    setTrust: () => MISSING, setTension: () => MISSING, buildAll: () => MISSING, fillStash: () => MISSING,
  };
}

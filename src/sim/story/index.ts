/**
 * The story system's public face: what the integrator and the interface need, and
 * nothing else. Functions that can be refused answer `{ ok: false, reason }`, where
 * `reason` is written to be shown to the player.
 *
 * What the renderer may read from `state.flags` is listed, marked (public), in flags.ts.
 */
export { storySystem } from './storySystem';
export { FLAGS } from './flags';
export type { IntentResult } from './effects';

// Conversations: open one, then pass back the id of the option chosen (null closes).
export { getDialogue, chooseDialogueOption } from './dialogue/index';

// Decisions at altars, ramps and shrines: show these as buttons whenever the list is not empty.
export { availableStoryChoices, chooseStoryChoice, performRitual, acceptTheFog, confirmLeaveIsland } from './choices';
export type { StoryChoice } from './choices';

// The house
export { buildOptions, buildStructure, repairStructure, repairCost, baseDefence, baseSummary } from './base/building';
export type { BuildOption, BaseSummary } from './base/building';
export { assignJob, jobRefusal, JOB_LABELS } from './base/jobs';
export { rest, restAtBase } from './base/rest';
export type { RestResult } from './base/rest';

// Reading
export { currentObjective } from './quests/engine';
export { isWoman } from './phrases';

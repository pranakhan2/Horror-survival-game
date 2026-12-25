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

// Whether the story has the player's attention just now, for anything that would otherwise speak up of its own accord.
export { isStoryBusy } from './pending';
export type { StoryChoice } from './choices';

// The house
export { buildOptions, buildStructure, repairStructure, repairCost, baseDefence, baseSummary } from './base/building';
export type { BuildOption, BaseSummary } from './base/building';
export { assignJob, jobRefusal, JOB_LABELS } from './base/jobs';
export { rest, restAtBase } from './base/rest';
export type { RestResult } from './base/rest';

// What gameplay asks before it opens a container: why a piece of the seal cannot be reached yet, or null.
export { pieceBarredReason } from './chapters/barriers';

// Testing a long game
export {
  debugStoryStatus, debugListCheckpoints, debugJumpTo, debugCompleteObjective, debugCompleteQuest, debugListIncidents, debugTriggerIncident,
  debugListQuestTemplates, debugOfferQuest, debugRecruit, debugSetTrust, debugSetTension, debugBuildAll, debugFillStash,
} from './debugTools';
export type { DebugCheckpoint, DebugStoryStatus } from './debugTools';
export { debugStoryTruth, debugListChapterVariants, debugSetChapterVariant, debugListEncounters, debugTriggerEncounter } from './debugTruth';
export type { DebugStoryTruth } from './debugTruth';

// What the player knows, and what waits for him
export { beliefStatement } from './truth/beliefs';
export { isCurioLookedAt } from './curios';
export { sceneWaiting } from './scenes/roleScenes';
export { favourWaiting } from './quests/offers';

// The puzzle under the player's hand, and what the story asks of him next
export { puzzleAtHand, enterAnswer } from './puzzleAtHand';
export type { PuzzleAtHand, PuzzleReply, PuzzleSource, PuzzleTry } from './puzzleAtHand';
export { openStepsOf } from './quests/openSteps';
export type { OpenStep } from './quests/openSteps';

// Reading
export { currentObjective } from './quests/engine';
export { isWoman } from './phrases';

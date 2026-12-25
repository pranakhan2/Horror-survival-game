/** The story's half of the debug tools, as the debug panel sees them. */
import type { SimContext } from '../sim/context';
import type { ActionResult } from '../sim/gameplay';
import {
  type DebugStoryTruth, debugBuildAll, debugCompleteObjective, debugCompleteQuest, debugFillStash, debugJumpTo,
  debugListChapterVariants, debugListCheckpoints, debugListEncounters, debugListIncidents,
  debugListQuestTemplates, debugOfferQuest, debugRecruit, debugSetChapterVariant, debugSetTension, debugSetTrust, debugStoryStatus, debugStoryTruth,
  debugTriggerEncounter, debugTriggerIncident,
} from '../sim/story';

interface Named { id: string; label: string }
type GroundId = DebugStoryTruth['chapters'][number]['ground'];

/** One chapter: the ways it can be told, the one it was dealt, and whether it is too late to change that. */
export interface ChapterTellings {
  label: string;
  tellings: readonly Named[];
  current: string;
  hasBegun: boolean;
}

export interface StoryDebugPort {
  /** What the story is up to, as pairs of name and value. */
  status(): readonly { label: string; value: string }[];
  checkpoints(): readonly Named[];
  jumpTo(checkpointId: string): ActionResult;
  completeObjective(questId: number): ActionResult;
  completeQuest(questId: number): ActionResult;
  incidents(): readonly Named[];
  triggerIncident(id: string): ActionResult;
  encounters(): readonly Named[];
  triggerEncounter(id: string): ActionResult;
  chapters(): readonly ChapterTellings[];
  setTelling(variantId: string): ActionResult;
  /** What this game was dealt. It gives the story away. */
  truth(): DebugStoryTruth;
  questTemplates(): readonly Named[];
  /** Without a template the person asks for whatever they would have asked next. */
  offerQuest(options: { templateId?: string; survivorId?: number }): ActionResult;
  recruit(survivorId: number): ActionResult;
  setTrust(survivorId: number, trust: number): ActionResult;
  setTension(tension: number): ActionResult;
  buildAll(): ActionResult;
  fillStash(): ActionResult;
}

export function createStoryDebugPort(context: SimContext): StoryDebugPort {
  return {
    status: () => Object.entries(debugStoryStatus(context)).map(([name, value]) => ({ label: labelFor(name), value: inWords(value) })),
    checkpoints: debugListCheckpoints,
    jumpTo: (checkpointId) => debugJumpTo(context, checkpointId),
    completeObjective: (questId) => debugCompleteObjective(context, questId),
    completeQuest: (questId) => debugCompleteQuest(context, questId),
    incidents: debugListIncidents,
    triggerIncident: (id) => debugTriggerIncident(context, id),
    encounters: debugListEncounters,
    triggerEncounter: (id) => debugTriggerEncounter(context, id),
    chapters: () => chapterTellings(context),
    setTelling: (variantId) => debugSetChapterVariant(context, variantId),
    truth: () => debugStoryTruth(context),
    questTemplates: debugListQuestTemplates,
    offerQuest: ({ templateId, survivorId }) => debugOfferQuest(context, templateId, survivorId),
    recruit: (survivorId) => debugRecruit(context, survivorId),
    setTrust: (survivorId, trust) => debugSetTrust(context, survivorId, trust),
    setTension: (tension) => debugSetTension(context, tension),
    buildAll: () => debugBuildAll(context),
    fillStash: () => debugFillStash(context),
  };
}

const GROUND_NAMES: Record<GroundId, string> = { chapel: 'The chapel', light: 'The lighthouse', marsh: 'The marsh', wreck: 'The wreck', radio: 'The radio mast' };

function chapterTellings(context: SimContext): ChapterTellings[] {
  return debugStoryTruth(context).chapters.map(({ ground, variant }) => {
    const tellings = debugListChapterVariants().filter((candidate) => candidate.ground === ground);
    // An older save names a telling without the strands woven into it, which stands for the first that has any.
    const current = tellings.find(({ id }) => id === variant || id.startsWith(`${variant}+`))?.id ?? variant;
    return {
      label: GROUND_NAMES[ground], current, hasBegun: hasBegun(context, ground),
      tellings: tellings.map(({ id, label }) => ({ id, label: withoutChapter(label) })),
    };
  });
}

/** The mast's quest is older than the chapters, and has a name of its own. */
function hasBegun({ state }: SimContext, ground: GroundId): boolean {
  const templateId = ground === 'radio' ? 'main:radio' : `chapter:${ground}`;
  return state.quests.some((quest) => quest.templateId === templateId);
}

/** "The Light: the fifth window, with The horn" stands under a heading that says it is the lighthouse. */
function withoutChapter(label: string): string {
  const title = label.slice(label.indexOf(': ') + 1).trim();
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/** "nextIncident" becomes "Next incident". */
function labelFor(name: string): string {
  const spaced = name.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Any value of the status in words. Lists of things take a line each. */
function inWords(value: unknown): string {
  if (value === null || value === undefined) return 'none';
  if (typeof value === 'number') return String(Math.round(value * 10) / 10);
  if (Array.isArray(value)) return value.length === 0 ? 'none' : value.map(inWords).join('\n');
  if (typeof value === 'object') {
    const parts = Object.entries(value).filter(([, part]) => part !== null && part !== false && !(Array.isArray(part) && part.length === 0));
    return parts.map(([name, part]) => (Array.isArray(part) ? `\n${labelFor(name)}:\n${inWords(part)}` : `${labelFor(name).toLowerCase()} ${inWords(part)}`)).join(', ') || 'none';
  }
  return String(value).replaceAll('_', ' ');
}

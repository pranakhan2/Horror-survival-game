/** The story's half of the debug tools, as the debug panel sees them. */
import type { SimContext } from '../sim/context';
import type { ActionResult } from '../sim/gameplay';
import {
  debugBuildAll, debugCompleteObjective, debugCompleteQuest, debugFillStash, debugJumpTo, debugListCheckpoints, debugListIncidents,
  debugListQuestTemplates, debugOfferQuest, debugRecruit, debugSetTension, debugSetTrust, debugStoryStatus, debugTriggerIncident,
} from '../sim/story';

interface Named { id: string; label: string }

export interface StoryDebugPort {
  /** What the story is up to, as pairs of name and value. */
  status(): readonly { label: string; value: string }[];
  checkpoints(): readonly Named[];
  jumpTo(checkpointId: string): ActionResult;
  completeObjective(questId: number): ActionResult;
  completeQuest(questId: number): ActionResult;
  incidents(): readonly Named[];
  triggerIncident(id: string): ActionResult;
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
    questTemplates: debugListQuestTemplates,
    offerQuest: ({ templateId, survivorId }) => debugOfferQuest(context, templateId, survivorId),
    recruit: (survivorId) => debugRecruit(context, survivorId),
    setTrust: (survivorId, trust) => debugSetTrust(context, survivorId, trust),
    setTension: (tension) => debugSetTension(context, tension),
    buildAll: () => debugBuildAll(context),
    fillStash: () => debugFillStash(context),
  };
}

/** "nextIncident" becomes "Next incident". */
function labelFor(name: string): string {
  const spaced = name.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Any value of the status, on as few lines as it needs. */
function inWords(value: unknown): string {
  if (value === null || value === undefined) return 'none';
  if (typeof value === 'number') return String(Math.round(value * 10) / 10);
  if (Array.isArray(value)) return value.length === 0 ? 'none' : value.map(inWords).join(', ');
  if (typeof value === 'object') return Object.entries(value).map(([name, part]) => `${name}: ${inWords(part)}`).join(', ') || 'none';
  return String(value).replaceAll('_', ' ');
}

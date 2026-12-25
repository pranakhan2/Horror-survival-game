/**
 * The islanders' own stories, scene by scene, in conversation. A scene opens when the person
 * trusts the player enough and the island has come far enough; some send him on an errand,
 * and the next waits until it is done.
 */
import { NEEDS_TRUST_FOR_SCENE, UNFINISHED_ENDING, ROLE_ARCS } from '../../../content/story/roles/index';
import type { RoleId, RoleScene } from '../../../content/story/sceneTypes';
import type { SiteKind } from '../../../world/types';
import { distance } from '../../../core/grid';
import type { SimContext } from '../../context';
import { findSurvivor } from '../../queries';
import type { DialogueOption, QuestState, SurvivorState } from '../../types';
import { showCard } from '../cards';
import { flagNumber } from '../flags';
import { fill } from '../phrases';
import { siteById } from '../places';
import { QuestDraft, activeQuests, findQuest, objective, questTrack, setStepProgress, startQuest } from '../quests/engine';
import { MINUTES_PER_HOUR } from '../tuning';
import { allHold } from './conditions';
import { answersOnOffer, carryOut, isOpen } from './effects';
import { outcomeOf } from './marks';
import { isAbout, partOf, sceneSlots } from './sceneSlots';

/** Nobody says everything at once: the least time between two of a person's scenes. */
const SCENE_GAP_MINUTES = 3 * MINUTES_PER_HOUR;
const ERRAND_PREFIX = 'errand:';
/** The step of an errand that is done at the uncle's desk. */
const DESK_STEP = 'desk_papers';
/** What serves on an island without a place of the kind an errand asks for. */
const INSTEAD_OF: Partial<Record<SiteKind, readonly SiteKind[]>> = { fishing_camp: ['ferry_dock'], cemetery: ['church'] };

const sceneFlag = (role: RoleId): string => `roleScene:${role}`;
const gapFlag = (role: RoleId): string => `roleSceneNotBefore:${role}`;
const errandTemplate = (role: RoleId, scene: RoleScene): string => `${ERRAND_PREFIX}${role}:${scene.id}`;

/** The scene a person has come to, or null when there are no more, or the errand between is not done. */
export function nextScene(ctx: SimContext, person: SurvivorState): RoleScene | null {
  const role = partOf(ctx, person.id);
  if (!role || !ctx.state.base.established || outcomeOf(ctx, role) !== null) return null;
  const { scenes } = ROLE_ARCS[role];
  const position = flagNumber(ctx.state, sceneFlag(role));
  const previous = scenes[position - 1];
  if (previous?.errand && findQuest(ctx, errandTemplate(role, previous))?.status === 'active') return null;
  const scene = scenes[position];
  return scene && ctx.state.clockMinutes >= flagNumber(ctx.state, gapFlag(role)) && allHold(ctx, scene.when) ? scene : null;
}

/** The button that begins the next scene, greyed out while the person will not yet speak of it. */
export function sceneOption(ctx: SimContext, person: SurvivorState): DialogueOption | null {
  const scene = nextScene(ctx, person);
  if (!scene) return null;
  const label = fill(scene.opening, sceneSlots(ctx, person));
  return person.trust < scene.trust ? { id: 'scene', label, disabledReason: NEEDS_TRUST_FOR_SCENE } : { id: 'scene', label };
}

/** The next scene of somebody's own story, if there is one to be had now: what the player would say to begin it, and whether they trust him enough yet. */
export function sceneWaiting(ctx: SimContext, survivorId: number): { sceneId: string; opening: string; isTrusted: boolean } | null {
  const person = findSurvivor(ctx.state, survivorId);
  const scene = isAbout(person) ? nextScene(ctx, person) : null;
  if (!scene || !person) return null;
  return { sceneId: scene.id, opening: fill(scene.opening, sceneSlots(ctx, person)), isTrusted: person.trust >= scene.trust };
}

/** The scene as it opens: what is said, and what can be said back. */
export function openScene(ctx: SimContext, person: SurvivorState): { text: string; options: DialogueOption[] } | null {
  const scene = nextScene(ctx, person);
  if (!scene || person.trust < scene.trust) return null;
  const slots = sceneSlots(ctx, person);
  return {
    text: fill(scene.says, slots),
    options: answersOnOffer(ctx, scene.answers).map((answer) => ({ id: `say:${scene.id}/${answer.id}`, label: fill(answer.label, slots) })),
  };
}

/** The player has answered. Returns what they say to that, and moves their story on. */
export function answerInScene(ctx: SimContext, person: SurvivorState, argument: string): string | null {
  const scene = nextScene(ctx, person);
  const [sceneId, answerId] = argument.split('/');
  const answer = scene?.id === sceneId ? scene?.answers.find(({ id }) => id === answerId) : undefined;
  const role = partOf(ctx, person.id);
  if (!scene || !answer || !role || !isOpen(ctx, answer)) return null;
  const spoken = fill(answer.then, sceneSlots(ctx, person));
  ctx.state.flags[sceneFlag(role)] = flagNumber(ctx.state, sceneFlag(role)) + 1;
  ctx.state.flags[gapFlag(role)] = ctx.state.clockMinutes + SCENE_GAP_MINUTES;
  carryOut(ctx, answer.effects, person);
  if (scene.errand && isAbout(person)) startErrand(ctx, person, role, scene);
  return spoken;
}

// ---------------------------------------------------------------------------
// Errands
// ---------------------------------------------------------------------------

function startErrand(ctx: SimContext, person: SurvivorState, role: RoleId, scene: RoleScene): void {
  const errand = scene.errand!;
  const slots = sceneSlots(ctx, person);
  const site = 'go' in errand ? placeFor(ctx, errand.go) : null;
  const task = fill(errand.task, slots);
  const step = 'fetch' in errand
    ? objective('deliver_item', task, { targetId: person.id, item: errand.fetch, count: errand.count })
    // Papers at the house are looked for in the desk; everywhere else it is enough to go and see.
    : errand.go === 'family_home' ? objective('use_device', task) : objective('reach_site', task, { targetId: site! });
  const draft: QuestDraft = {
    templateId: errandTemplate(role, scene), title: errand.title, description: fill(errand.description, slots), objectives: [step],
    track: [{ id: errandStepId(errand), siteId: site }], reward: { items: [], trust: 6, sanity: 0 }, deadlineMinute: null, markerSiteId: site,
    isMainStory: false, giverSurvivorId: person.id,
    lines: { remind: fill(scene.says, slots), thanks: 'fetch' in errand ? fill(errand.found, slots) : '', done: fill(errand.found, slots), failed: '' },
  };
  startQuest(ctx, draft);
}

const errandStepId = (errand: NonNullable<RoleScene['errand']>): string => ('go' in errand && errand.go === 'family_home' ? DESK_STEP : 'errand');

/** The nearest place of a kind to the house, or the next best thing. */
function placeFor(ctx: SimContext, kind: SiteKind): number {
  const home = siteById(ctx, ctx.island.landmarks.familyHome);
  for (const wanted of [kind, ...(INSTEAD_OF[kind] ?? [])]) {
    const [nearest] = ctx.island.sites.filter((site) => site.kind === wanted).sort((a, b) => distance(a.centre, home.centre) - distance(b.centre, home.centre));
    if (nearest) return nearest.id;
  }
  return home.id;
}

/** An errand is done: what was found is shown, where there was something to find. */
export function onErrandCompleted(ctx: SimContext, quest: QuestState): void {
  const found = errandOf(quest);
  const person = findSurvivor(ctx.state, quest.giverSurvivorId ?? -1);
  if (!found?.errand || !person || !('go' in found.errand)) return;
  showCard(ctx, `errand:${found.id}`, { title: quest.title, text: found.errand.found }, sceneSlots(ctx, person));
}

function errandOf(quest: QuestState): RoleScene | undefined {
  if (!quest.templateId.startsWith(ERRAND_PREFIX)) return undefined;
  const [, role, sceneId] = quest.templateId.split(':');
  return ROLE_ARCS[role as RoleId]?.scenes.find(({ id }) => id === sceneId);
}

/** The player has sat down at the desk: if somebody has asked him to look for papers there, he looks. Returns whether he did. */
export function lookThroughDesk(ctx: SimContext): boolean {
  const quest = activeQuests(ctx).find((candidate) => questTrack(ctx, candidate)[0]?.id === DESK_STEP);
  if (!quest) return false;
  setStepProgress(ctx, quest, DESK_STEP, 1);
  return true;
}

// ---------------------------------------------------------------------------
// Endings
// ---------------------------------------------------------------------------

/** How a part's story stands at the end of the game, seen through or not. */
export function endingOf(ctx: SimContext, role: RoleId): string {
  const { endings } = ROLE_ARCS[role];
  return endings[outcomeOf(ctx, role) ?? UNFINISHED_ENDING[role]]!;
}

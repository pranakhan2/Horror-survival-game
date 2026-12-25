/**
 * What this game was dealt, laid open for the debug panel: the truth, the cast, the tellings of
 * the chapters and the evidence still to be found; and the means of dealing something else.
 */
import { ENCOUNTERS } from '../../content/story/encounters/index';
import { VARIANTS, variantById } from '../../content/story/chapters/index';
import { isNameOf } from '../../content/story/chapters/strands';
import { ROLE_IDS, RoleId, TRUTH_TOPICS, TruthTopic } from '../../content/story/sceneTypes';
import type { SimContext } from '../context';
import { markDebugUsed } from '../gameplay/debugOptions';
import { findSurvivor } from '../queries';
import { chapterQuest } from './chapters/progress';
import type { GroundId } from './chapters/layout';
import { IslandTruth, StoryDeal, dealOf, rememberDeal } from './deal';
import { IntentResult, OK, refuse } from './effects';
import { forceEncounter } from './encounters';
import { flagNumber, flagSet } from './flags';
import { siteName } from './phrases';
import { siteById } from './places';
import { outcomeOf } from './scenes/marks';
import { holderOf } from './scenes/sceneSlots';
import { beliefOn } from './truth/beliefs';
import { evidenceById, unresolvedEvidence } from './truth/evidence';

export interface DebugStoryTruth {
  truth: Omit<IslandTruth, 'betrayerId' | 'heirId' | 'suspectId'> & { betrayer: string; heir: string; suspect: string };
  cast: { role: RoleId; name: string; scenesPlayed: number; outcome: string | null }[];
  chapters: { ground: GroundId; variant: string; title: string }[];
  encounters: { id: string; met: boolean }[];
  /** What the player would say to each question by now. */
  beliefs: Record<TruthTopic, string | null>;
  /** Evidence not yet come upon, and where it is. */
  unresolved: { id: string; topic: TruthTopic; where: string }[];
}

/** Everything the seed decided. Plain data; reading it changes nothing. */
export function debugStoryTruth(ctx: SimContext): DebugStoryTruth {
  const { truth, chapters, encounters } = dealOf(ctx);
  const { betrayerId, heirId, suspectId, ...facts } = truth;
  const nameOf = (id: number): string => findSurvivor(ctx.state, id)?.name ?? 'nobody';
  return {
    truth: { ...facts, betrayer: nameOf(betrayerId), heir: nameOf(heirId), suspect: nameOf(suspectId) },
    cast: ROLE_IDS.flatMap((role) => {
      const person = holderOf(ctx, role);
      return person ? [{ role, name: person.name, scenesPlayed: flagNumber(ctx.state, `roleScene:${role}`), outcome: outcomeOf(ctx, role) }] : [];
    }),
    chapters: (Object.entries(chapters) as [GroundId, string][])
      .map(([ground, variant]) => ({ ground, variant, title: variantById(variant).title })),
    encounters: encounters.map((id) => ({ id, met: flagSet(ctx.state, `encounterMet:${id}`) })),
    beliefs: Object.fromEntries(TRUTH_TOPICS.map((topic) => [topic, beliefOn(ctx, topic)])) as DebugStoryTruth['beliefs'],
    unresolved: unresolvedEvidence(ctx).map(({ id, by, at }) => ({ id, topic: evidenceById(id).topic, where: by === 'person' ? nameOf(at) : placeOf(ctx, by, at) })),
  };
}

function placeOf(ctx: SimContext, by: string, interactableId: number): string {
  const spot = ctx.island.interactables[interactableId]!;
  const look = spot.type === 'device' && spot.look ? spot.look.replace(/_/g, ' ') : by;
  return `${look} at ${siteName(siteById(ctx, spot.siteId))} (${spot.tile.x}, ${spot.tile.y})`;
}

export function debugListChapterVariants(): readonly { id: string; ground: GroundId; label: string }[] {
  return VARIANTS.map(({ id, chapter, title, strand }) => ({ id, ground: chapter, label: strand ? `${title}, with ${strand}` : title }));
}

/** Has a chapter told in another way. It must not have been begun, since the telling settles its steps. */
export function debugSetChapterVariant(ctx: SimContext, variantId: string): IntentResult {
  const variant = VARIANTS.find((candidate) => isNameOf(variantId, candidate));
  if (!variant) return refuse('There is no such telling.');
  if (chapterQuest(ctx, variant.chapter)) return refuse('That chapter has already begun.');
  markDebugUsed(ctx.state);
  const deal = dealOf(ctx);
  const changed: StoryDeal = { ...deal, chapters: { ...deal.chapters, [variant.chapter]: variant.id } };
  rememberDeal(ctx, changed);
  return OK;
}

export function debugListEncounters(): readonly { id: string; label: string }[] {
  return ENCOUNTERS.map(({ id, title }) => ({ id, label: title }));
}

/** Puts an encounter before the player where he stands, whether or not it was dealt. */
export function debugTriggerEncounter(ctx: SimContext, id: string): IntentResult {
  if (ctx.state.combat || ctx.state.ending) return refuse('Not just now.');
  markDebugUsed(ctx.state);
  return forceEncounter(ctx, id);
}

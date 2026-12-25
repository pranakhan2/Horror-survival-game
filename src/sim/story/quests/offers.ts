/**
 * What each person would ask of you if you asked them. An offer is remembered as a
 * template and a seed, so it can be put in the same words each time it is raised and
 * is quietly dropped if the island changes and it could no longer be done.
 */
import { Rng } from '../../../core/rng';
import { QUEST_TEMPLATE_IDS, QuestTemplateId } from '../../../content/text/questText';
import type { SimContext } from '../../context';
import { findSurvivor } from '../../queries';
import type { QuestState, SurvivorState } from '../../types';
import { isAbout } from '../scenes/sceneSlots';
import { flagFor, flagNumber, flagText } from '../flags';
import { isIll, livesAtHouse } from '../survivors';
import { MAX_ACTIVE_FAVOURS, OFFER_COOLDOWN_MINUTES } from '../tuning';
import { QuestDraft, activeQuests, startQuest } from './engine';
import { markPersonal, personalStage } from './personal';
import { OfferLines, draftQuest } from './templates';

/** Requests that arise from the state of the house, most pressing first. */
const PRACTICAL_NEEDS: readonly QuestTemplateId[] = [
  'boards_for_windows', 'raise_structure', 'gather_materials', 'hunt_creatures', 'boarded_house',
  'constables_revolver', 'light_in_window',
];

export interface QuestOffer {
  templateId: QuestTemplateId;
  draft: QuestDraft;
  spoken: OfferLines;
  /** Part of the giver's own three-part story; see personal.ts. */
  isPersonal?: boolean;
}

/** Whether this person may be asked for a new favour just now. Nobody asks anything of a man with no roof of his own. */
export function mayOfferQuest(ctx: SimContext, survivor: SurvivorState): boolean {
  const favours = activeQuests(ctx).filter((quest) => quest.giverSurvivorId !== null);
  return ctx.state.base.established && hasAnythingToAsk(ctx, survivor) && favours.length < MAX_ACTIVE_FAVOURS
    && !favours.some((quest) => quest.giverSurvivorId === survivor.id)
    && ctx.state.clockMinutes >= flagNumber(ctx.state, flagFor.offerCooldown(survivor.id));
}

/** The standing offer from this person, making one up if there is none. Null when they want nothing. */
export function offerFrom(ctx: SimContext, survivor: SurvivorState): QuestOffer | null {
  if (!mayOfferQuest(ctx, survivor)) return null;
  return standingOffer(ctx, survivor) ?? makeOffer(ctx, survivor);
}

function standingOffer(ctx: SimContext, survivor: SurvivorState): QuestOffer | null {
  const stored = flagText(ctx.state, flagFor.offer(survivor.id));
  if (!stored) return null;
  const [templateId, seed, personal] = stored.split('|');
  const id = QUEST_TEMPLATE_IDS.find((known) => known === templateId);
  const drafted = id ? draftQuest(ctx, id, survivor, new Rng(Number(seed))) : null;
  if (id && drafted) return personal ? withLeadIn(ctx, survivor, { templateId: id, ...drafted }) : { templateId: id, ...drafted };
  delete ctx.state.flags[flagFor.offer(survivor.id)];
  return null;
}

/** Decides what this person will ask for next, and remembers it. */
export function makeOffer(ctx: SimContext, survivor: SurvivorState, only?: QuestTemplateId): QuestOffer | null {
  const seed = ctx.rng.int(1, 0x7fffffff);
  const seedFor = (): Rng => new Rng(seed);
  const stage = only ? null : personalStage(ctx, survivor);
  const personal = stage?.templates.find((id) => draftQuest(ctx, id, survivor, seedFor()) !== null);
  const templateId = only ?? personal ?? practicalNeed(ctx, survivor, seedFor);
  const drafted = templateId ? draftQuest(ctx, templateId, survivor, new Rng(seed)) : null;
  if (!templateId || !drafted) return null;
  // Whatever is asked while the story is unfinished carries it on, even if the island could not support the fitting favour.
  ctx.state.flags[flagFor.offer(survivor.id)] = `${templateId}|${seed}${stage ? '|personal' : ''}`;
  return stage ? withLeadIn(ctx, survivor, { templateId, ...drafted }) : { templateId, ...drafted };
}

/**
 * Something the household really is short of. Nobody makes up work: each need is raised once by
 * anybody until it has been seen to, and not again.
 */
function practicalNeed(ctx: SimContext, survivor: SurvivorState, seedFor: () => Rng): QuestTemplateId | null {
  if (!livesAtHouse(survivor)) return null;
  return PRACTICAL_NEEDS.find((id) => !ctx.state.quests.some((quest) => quest.templateId === id) && draftQuest(ctx, id, survivor, seedFor()) !== null) ?? null;
}

/** Whether this person has anything to ask at all. Those who play a part in the story ask in its scenes instead. */
function hasAnythingToAsk(ctx: SimContext, survivor: SurvivorState): boolean {
  if (hasStandingOffer(ctx, survivor)) return true;
  const anySeed = (): Rng => new Rng(1);
  return personalStage(ctx, survivor)?.templates.some((id) => draftQuest(ctx, id, survivor, anySeed()) !== null) === true
    || practicalNeed(ctx, survivor, anySeed) !== null;
}

/** Whether somebody has a favour to ask that could really be taken on now, so that the player can be told without having to call. Changes nothing. */
export function favourWaiting(ctx: SimContext, survivorId: number): boolean {
  const survivor = findSurvivor(ctx.state, survivorId);
  return survivor !== undefined && isAbout(survivor) && !isIll(ctx, survivor) && mayOfferQuest(ctx, survivor);
}

/** Puts the thread of someone's own story before the request. */
function withLeadIn(ctx: SimContext, survivor: SurvivorState, offer: QuestOffer): QuestOffer {
  const stage = personalStage(ctx, survivor);
  if (!stage) return offer;
  return { ...offer, isPersonal: true, spoken: { ...offer.spoken, offer: `${stage.leadIn} ${offer.spoken.offer}` } };
}

/** Takes the offer up. Returns the quest and the giver's parting words, or null if it has lapsed. */
export function acceptOffer(ctx: SimContext, survivor: SurvivorState): { quest: QuestState; spoken: string } | null {
  const offer = standingOffer(ctx, survivor);
  if (!offer || !mayOfferQuest(ctx, survivor)) return null;
  endOffer(ctx, survivor);
  const quest = startQuest(ctx, offer.draft);
  if (offer.isPersonal) markPersonal(ctx, quest);
  return { quest, spoken: offer.spoken.accept };
}

/** Turns the offer down; they will not raise another for some hours. */
export function declineOffer(ctx: SimContext, survivor: SurvivorState): string | null {
  const offer = standingOffer(ctx, survivor);
  endOffer(ctx, survivor);
  return offer?.spoken.decline ?? null;
}

function endOffer(ctx: SimContext, survivor: SurvivorState): void {
  delete ctx.state.flags[flagFor.offer(survivor.id)];
  ctx.state.flags[flagFor.offerCooldown(survivor.id)] = Math.floor(ctx.state.clockMinutes) + OFFER_COOLDOWN_MINUTES;
}

export function hasStandingOffer(ctx: SimContext, survivor: SurvivorState): boolean {
  return flagText(ctx.state, flagFor.offer(survivor.id)) !== null;
}

/**
 * What may be said to someone, as short lists. A person can be asked about a dozen things,
 * and a dozen buttons is too many to read, so whatever will not fit is gathered under a
 * heading: things to ask about, things to give or trade, and living and walking together.
 */
import type { ItemId } from '../../../content/ids';
import { ITEMS } from '../../../content/items';
import type { SimContext } from '../../context';
import { countItem } from '../../inventory';
import type { DialogueOption, SurvivorState } from '../../types';
import { JOBS, JOB_LABELS, jobRefusal } from '../base/jobs';
import { hasCampfire } from '../base/settled';
import { describeStack } from '../effects';
import { fill, personSlots } from '../phrases';
import { activeQuests, pendingDelivery } from '../quests/engine';
import { hasStandingOffer, mayOfferQuest } from '../quests/offers';
import { sceneOption } from '../scenes/roleScenes';
import { accuseOption } from '../truth/confronting';
import { bedCapacity, household, isIll, livesAtHouse } from '../survivors';
import { TRUST_TO_FOLLOW, TRUST_TO_INVITE } from '../tuning';
import { NEEDS_TRUST, openTopics, topicLabel } from './topics';
import { giftableItems } from './trade';

/** The most that is offered at once, as far as things can be gathered under headings. */
export const MOST_OPTIONS = 6;
/** Entries on one page of a longer list, leaving room for "something else" and "back". */
const ENTRIES_PER_PAGE = MOST_OPTIONS - 2;

export const GOODBYE: DialogueOption = { id: 'bye', label: 'Goodbye' };
export const BACK: DialogueOption = { id: 'back', label: 'Back' };
/** `ask:` and this, followed by the questions not yet put, opens the list of questions. */
export const ANY_TOPIC = 'any/';

/** Everything that can be said at the start of a conversation, gathered under headings where there is too much of it. */
export function mainOptions(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
  const errands = [...storyOptions(ctx, survivor), ...errandOptions(ctx, survivor)];
  const topics = topicEntries(ctx, survivor);
  let goods = [giftsOption(ctx), TRADES];
  let company = companyOptions(ctx, survivor);
  const roomForTopics = (): number => MOST_OPTIONS - errands.length - goods.length - company.length - 1;
  const fewestTopicButtons = Math.min(1, topics.length);
  if (roomForTopics() < fewestTopicButtons) goods = [{ id: 'goods', label: 'Trade, or give something' }];
  if (roomForTopics() < fewestTopicButtons) company = gatherCompany(survivor, company);
  return [...errands, ...fitTopics(survivor, topics, Math.max(fewestTopicButtons, roomForTopics())), ...goods, ...company, GOODBYE].map(withoutEmptyReason);
}

/** What can be said after an answer: more questions while there are some not yet asked, or else everything again. */
export function optionsAfterAsking(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
  const isGathered = mainOptions(ctx, survivor).some((option) => option.id.startsWith(`ask:${ANY_TOPIC}`));
  return isGathered ? topicOptions(ctx, survivor) : mainOptions(ctx, survivor);
}

// ---------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------

interface TopicEntry extends DialogueOption {
  isNew: boolean;
}

/** Every question that can be put: first those not asked before, then the rest, and last those not yet welcome. */
function topicEntries(ctx: SimContext, survivor: SurvivorState): TopicEntry[] {
  const entries = openTopics(ctx, survivor).map((topic) => ({
    id: `ask:${topic.id}`, label: topicLabel(survivor, topic), disabledReason: topic.blocked?.(ctx, survivor),
    isNew: !survivor.toldTopics.includes(topic.id),
  }));
  const rank = ({ disabledReason, isNew }: TopicEntry): number => (disabledReason !== undefined ? 2 : isNew ? 0 : 1);
  return entries.sort((a, b) => rank(a) - rank(b));
}

/** As many questions as there is room for, the last button leading to the others. */
function fitTopics(survivor: SurvivorState, topics: readonly TopicEntry[], room: number): DialogueOption[] {
  if (topics.length <= room) return topics.map(plainOption);
  const shown = topics.slice(0, room - 1);
  const unasked = topics.filter((topic) => topic.isNew && topic.disabledReason === undefined).map((topic) => topic.id.slice('ask:'.length));
  // The id names what is still to be asked, so that it changes whenever there is something new behind it.
  const id = unasked.length > 0 ? `ask:${ANY_TOPIC}${unasked.join('+')}` : 'topics:0';
  const label = shown.length > 0 ? 'Ask about something else' : fill('Ask {him} about something', personSlots(survivor));
  return [...shown.map(plainOption), { id, label }];
}

/** One page of the questions. */
export function topicOptions(ctx: SimContext, survivor: SurvivorState, page = 0): DialogueOption[] {
  return pageOf(topicEntries(ctx, survivor).map(plainOption), page, 'topics');
}

function plainOption({ id, label, disabledReason }: DialogueOption): DialogueOption {
  return withoutEmptyReason({ id, label, disabledReason });
}

/** Part of a long list, with a way on to the next part and a way back. */
function pageOf(entries: readonly DialogueOption[], page: number, listId: string): DialogueOption[] {
  if (entries.length <= MOST_OPTIONS - 1) return [...entries, BACK];
  const pageCount = Math.ceil(entries.length / ENTRIES_PER_PAGE);
  const current = Number.isInteger(page) ? page % pageCount : 0;
  const start = current * ENTRIES_PER_PAGE;
  return [...entries.slice(start, start + ENTRIES_PER_PAGE), { id: `${listId}:${(current + 1) % pageCount}`, label: 'Something else' }, BACK];
}

// ---------------------------------------------------------------------------
// Goods
// ---------------------------------------------------------------------------

const TRADES: DialogueOption = { id: 'trades', label: 'Trade' };

function giftsOption(ctx: SimContext): DialogueOption {
  return withoutEmptyReason({
    id: 'gifts', label: 'Give something', disabledReason: giftableItems(ctx).length === 0 ? 'You have nothing to give.' : undefined,
  });
}

export function goodsOptions(ctx: SimContext): DialogueOption[] {
  return [giftsOption(ctx), TRADES, BACK];
}

/** What could be given away, the least valuable first, and things that mean something last. */
export function giftOptions(ctx: SimContext, page = 0): DialogueOption[] {
  const cost = (item: ItemId): number => ITEMS[item].value || Infinity;
  const items = giftableItems(ctx).sort((a, b) => (cost(a) === cost(b) ? 0 : cost(a) - cost(b)));
  return pageOf(items.map((item) => ({ id: `gift:${item}`, label: ITEMS[item].name })), page, 'gifts');
}

export function jobOptions(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
  const options = JOBS.filter((job) => job !== survivor.job).map((job) =>
    withoutEmptyReason({ id: `job:${job}`, label: JOB_LABELS[job], disabledReason: jobRefusal(ctx, survivor, job) }));
  return [...options, BACK];
}

function withoutEmptyReason(option: DialogueOption): DialogueOption {
  return option.disabledReason === undefined ? { id: option.id, label: option.label } : option;
}

// ---------------------------------------------------------------------------
// Favours and company
// ---------------------------------------------------------------------------

/** What belongs to this person's own part in things, which comes before anything else. */
function storyOptions(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
  if (isIll(ctx, survivor)) return [];
  return [accuseOption(ctx, survivor), sceneOption(ctx, survivor)].filter((option): option is DialogueOption => option !== null);
}

/** Favours under way, and the asking of new ones. */
function errandOptions(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
  const options: DialogueOption[] = [];
  const say = (label: string): string => fill(label, personSlots(survivor));
  for (const quest of activeQuests(ctx)) {
    const wanted = pendingDelivery(quest, survivor.id);
    const isInHand = wanted !== null && countItem(ctx.state.player.inventory, wanted.item) >= wanted.count;
    // Someone waiting for a thing is asked about it, until it can be handed over.
    if (quest.giverSurvivorId === survivor.id && !isInHand) options.push({ id: `remind:${quest.id}`, label: `Ask about the task: ${quest.title}` });
    else if (wanted) {
      options.push({
        id: `deliver:${quest.id}`,
        label: `Hand over the ${describeStack({ item: wanted.item, quantity: wanted.count })}`,
        disabledReason: isInHand ? undefined : 'You are not carrying it.',
      });
    }
  }
  if (isIll(ctx, survivor)) {
    const alreadyListed = options.some((option) => option.id.startsWith('deliver:'));
    if (!alreadyListed) {
      options.push({
        id: 'cure', label: say('Give {him} medicine'),
        disabledReason: countItem(ctx.state.player.inventory, 'medicine') > 0 ? undefined : 'You have no medicine.',
      });
    }
  } else if (mayOfferQuest(ctx, survivor)) {
    options.push({ id: 'need', label: say(hasStandingOffer(ctx, survivor) ? 'Ask what {he} wanted to see me about' : 'Ask what {he} needs') });
  }
  return options;
}

/** Walking together, living together, and work. */
export function companyOptions(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
  // Until there is a house to come to, nobody will leave where they are hidden.
  if (!ctx.state.base.established) return [];
  const options: DialogueOption[] = [];
  const say = (label: string): string => fill(label, personSlots(survivor));
  if (!livesAtHouse(survivor)) options.push({ id: 'invite', label: say('Ask {him} to come and live at the house'), disabledReason: invitationRefusal(ctx, survivor) });
  if (survivor.status === 'follower') {
    options.push({ id: 'wait', label: say('Ask {him} to wait here') });
  } else {
    options.push({
      id: 'follow', label: say('Ask {him} to come with me'), disabledReason: followRefusal(ctx, survivor),
    });
  }
  if (livesAtHouse(survivor) && survivor.status !== 'resident') options.push({ id: 'home', label: say('Send {him} back to the house') });
  if (survivor.status === 'resident') options.push({ id: 'jobs', label: say('Give {him} a job'), disabledReason: isIll(ctx, survivor) ? TOO_ILL : undefined });
  return options;
}

/** Puts company under one heading, but for an invitation that would be accepted. */
function gatherCompany(survivor: SurvivorState, options: DialogueOption[]): DialogueOption[] {
  const invitation = options.filter((option) => option.id === 'invite' && option.disabledReason === undefined);
  const others = options.filter((option) => !invitation.includes(option));
  return others.length < 2 ? options : [...invitation, { id: 'company', label: fill('Ask {him} to do something', personSlots(survivor)) }];
}

const TOO_ILL = 'Too ill just now.';

/**
 * Why someone will not walk with the player yet, or undefined when they will. Company comes
 * after the house has a fire, and from people he has helped or who already trust him.
 */
export function followRefusal(ctx: SimContext, survivor: SurvivorState): string | undefined {
  if (!ctx.state.base.established) return 'Nobody will leave their hiding place until you have a house.';
  if (!hasCampfire(ctx)) return 'Build a campfire at the house first.';
  if (isIll(ctx, survivor)) return TOO_ILL;
  if (survivor.trust < TRUST_TO_FOLLOW && !hasBeenHelped(ctx, survivor)) return NEEDS_TRUST;
  return ctx.state.player.followerId !== null ? 'Someone is already walking with you.' : undefined;
}

function hasBeenHelped(ctx: SimContext, survivor: SurvivorState): boolean {
  return ctx.state.quests.some((quest) => quest.giverSurvivorId === survivor.id && quest.status === 'completed');
}

/** Why someone cannot be asked to live at the family home yet, or undefined when they can. */
export function invitationRefusal(ctx: SimContext, survivor: SurvivorState): string | undefined {
  if (!ctx.state.base.established) return 'You have no house to offer yet.';
  if (survivor.trust < TRUST_TO_INVITE) return NEEDS_TRUST;
  if (household(ctx).length >= bedCapacity(ctx)) return 'There is no bed free. Build bunks.';
  return undefined;
}

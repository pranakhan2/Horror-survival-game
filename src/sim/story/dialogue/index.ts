/**
 * Conversations. A view is what someone has just said and what you may say back.
 * Nothing about a conversation is stored between choices: option ids carry all
 * that is needed, and what has been said is remembered in the person's `toldTopics`.
 */
import type { Rng } from '../../../core/rng';
import type { ItemId } from '../../../content/ids';
import { ITEMS } from '../../../content/items';
import {
  CAME_TO_THE_HOUSE, CLOSED_DOOR, COMING_HOME, DANGER_FACTS, FOLLOW_ACCEPTED, GIFT_ACCEPTED, GIFT_LOVED, GIFT_QUESTION, GIFT_UNEASY,
  GO_HOME_ACCEPTED, GO_TO_THE_HOUSE_FIRST, HIDING_PLACES, ILL_ANSWERS, ILL_CURED, INTRODUCTIONS, INVITE_ACCEPTED, JOB_ACCEPTED, JOB_QUESTION,
  TRADE_DONE, TRADE_NOTHING, TRADE_OPENERS, WAIT_ACCEPTED,
} from '../../../content/text/dialogueTopics';
import { FOUND_GREETINGS } from '../../../content/text/dialogueVoice';
import { NOTHING_NEEDED } from '../../../content/text/questText';
import { BACKGROUND_KINSHIP } from '../../../content/text/backgroundText';
import { FIRST_ADVICE } from '../../../content/text/shelterText';
import type { SimContext } from '../../context';
import { countItem } from '../../inventory';
import { findSurvivor } from '../../queries';
import type { DialogueOption, DialogueView, QuestState, SurvivorJob, SurvivorState } from '../../types';
import { JOB_LABELS, assignJob, jobRefusal } from '../base/jobs';
import { hasCampfire } from '../base/settled';
import { hearTestimony } from '../chapters/index';
import { changeTrust, describeStack, takeFromPack } from '../effects';
import { FLAGS, flagSet } from '../flags';
import { cureIllness } from '../illness';
import { fill, personSlots, siteName, worldSlots } from '../phrases';
import { siteById } from '../places';
import { activeQuests, deliver, noteTalk, pendingDelivery, questLines, questsAwaitingTalk } from '../quests/engine';
import { acceptOffer, declineOffer, hasStandingOffer, mayOfferQuest, offerFrom } from '../quests/offers';
import { bedCapacity, household, isIll, joinHousehold, livesAtHouse, meetSurvivor } from '../survivors';
import { GIFT_TRUST, KINSHIP_TRUST, TRUST_PER_TRADE, TRUST_TO_FOLLOW, TRUST_TO_INVITE } from '../tuning';
import { NEEDS_TRUST, TOPICS, openTopics, raiseTopic, topicLabel, wayToTheHouse } from './topics';
import { acceptTrade, giftReaction, giftableItems, tradeOffers } from './trade';
import { conversationRng, farewell, greeting, inTheirVoice } from './voice';

const GOODBYE: DialogueOption = { id: 'bye', label: 'Goodbye' };
const BACK: DialogueOption = { id: 'back', label: 'Back' };
const JOBS: readonly SurvivorJob[] = ['guard', 'scavenge', 'garden', 'tinker', 'nurse', 'idle'];

/** Opens a conversation. First words make a stranger known, and finish any errand that was to speak to them. */
export function getDialogue(ctx: SimContext, survivorId: number): DialogueView {
  const survivor = findSurvivor(ctx.state, survivorId);
  if (!survivor || survivor.status === 'dead' || survivor.status === 'missing') {
    return { survivorId, speakerName: survivor?.name ?? 'No one', text: CLOSED_DOOR, options: [GOODBYE] };
  }
  const rng = conversationRng(ctx, survivor, 'greeting');
  const wasLost = questsAwaitingTalk(ctx, survivorId).some((quest) => quest.templateId.startsWith('missing') && quest.giverSurvivorId !== survivorId);
  const isStranger = !survivor.toldTopics.includes('greeted');
  const testimony = hearTestimony(ctx, survivorId);
  meetSurvivor(ctx, survivor);
  if (!survivor.toldTopics.includes('greeted')) survivor.toldTopics.push('greeted');
  const finished = noteTalk(ctx, survivorId);
  const thanks = finished.filter((quest) => quest.giverSurvivorId === survivorId).map((quest) => questLines(ctx, quest).thanks);
  const say = (...words: (string | null)[]): DialogueView =>
    view(ctx, survivor, [...words, testimony].filter((part) => part !== null).join(' '));
  if (thanks.length > 0) return say(...thanks);
  if (wasLost) return say(rng.pick(FOUND_GREETINGS), isStranger ? introduction(survivor) : null, livesAtHouse(survivor) ? COMING_HOME : null);
  if (isIll(ctx, survivor)) return say(rng.pick(ILL_ANSWERS));
  if (!isStranger) return say(greeting(ctx, rng, survivor), kinship(ctx, survivor, rng), firstAdvice(ctx, rng));
  return say(...firstWords(ctx, survivor, rng, testimony !== null));
}

/** What a stranger says of themselves: who, where they have been, one thing to be careful of, and before all that is settled, where to go. */
function firstWords(ctx: SimContext, survivor: SurvivorState, rng: Rng, hasMoreToSay: boolean): (string | null)[] {
  // Shared ground stands in for the usual wariness.
  const opening = kinship(ctx, survivor, rng) ?? greeting(ctx, rng, survivor);
  const words = [opening, introduction(survivor)];
  if (!ctx.state.base.established) {
    const slots = { ...worldSlots(ctx), houseWhere: wayToTheHouse(ctx, survivor) };
    return [...words, fill(rng.pick(GO_TO_THE_HOUSE_FIRST), slots), firstAdvice(ctx, rng)];
  }
  const cameHere = survivor.homeSiteId === ctx.island.landmarks.familyHome;
  words.push(cameHere ? CAME_TO_THE_HOUSE : fill(rng.pick(HIDING_PLACES), { site: siteName(siteById(ctx, survivor.homeSiteId)) }));
  return [...words, firstAdvice(ctx, rng) ?? (hasMoreToSay ? null : rng.pick(DANGER_FACTS))];
}

function introduction(survivor: SurvivorState): string {
  return fill(INTRODUCTIONS[survivor.profession], personSlots(survivor));
}

/** Someone who shares the player's trade, or respects it, says so once and thinks the better of him. */
function kinship(ctx: SimContext, survivor: SurvivorState, rng: Rng): string | null {
  const { professions, lines } = BACKGROUND_KINSHIP[ctx.state.player.background];
  if (!professions.includes(survivor.profession) || survivor.toldTopics.includes('kinship')) return null;
  survivor.toldTopics.push('kinship');
  changeTrust(survivor, KINSHIP_TRUST);
  return rng.pick(lines);
}

/** Whoever the player speaks to first tells him the one thing he has to know before dark. */
function firstAdvice(ctx: SimContext, rng: Rng): string | null {
  if (flagSet(ctx.state, FLAGS.boardingAdvised)) return null;
  ctx.state.flags[FLAGS.boardingAdvised] = true;
  return rng.pick(FIRST_ADVICE);
}

/** Says something. Returns what comes back, or null when the conversation is over. */
export function chooseDialogueOption(ctx: SimContext, survivorId: number, optionId: string): DialogueView | null {
  const survivor = findSurvivor(ctx.state, survivorId);
  if (!survivor || survivor.status === 'dead' || survivor.status === 'missing') return null;
  if (optionId === GOODBYE.id) {
    ctx.events.emit('log', { text: `${survivor.name}: "${farewell(conversationRng(ctx, survivor, 'bye'), survivor)}"`, tone: 'neutral' });
    return null;
  }
  const rng = conversationRng(ctx, survivor, optionId);
  const [action, argument = ''] = splitOnce(optionId);
  switch (action) {
    case 'ask': return askAbout(ctx, survivor, argument);
    case 'need': return askWhatTheyNeed(ctx, survivor);
    case 'accept': {
      const accepted = acceptOffer(ctx, survivor);
      return view(ctx, survivor, accepted?.spoken ?? rng.pick(NOTHING_NEEDED));
    }
    case 'decline': return view(ctx, survivor, declineOffer(ctx, survivor) ?? rng.pick(NOTHING_NEEDED));
    case 'remind': return remind(ctx, survivor, Number(argument));
    case 'deliver': return handOver(ctx, survivor, Number(argument));
    case 'cure': return giveMedicine(ctx, survivor);
    case 'gifts': return view(ctx, survivor, GIFT_QUESTION, giftOptions(ctx));
    case 'gift': return giveGift(ctx, survivor, argument);
    case 'trades': return showTrades(ctx, survivor);
    case 'trade': return completeTrade(ctx, survivor, optionId);
    case 'invite': return inviteHome(ctx, survivor);
    case 'follow': return startFollowing(ctx, survivor);
    case 'wait': return stopFollowing(ctx, survivor);
    case 'home': return sendHome(ctx, survivor);
    case 'jobs': return view(ctx, survivor, JOB_QUESTION, jobOptions(ctx, survivor));
    case 'job': return changeJob(ctx, survivor, argument);
    default: return getDialogue(ctx, survivorId);
  }
}

function splitOnce(optionId: string): [string, string | undefined] {
  const colon = optionId.indexOf(':');
  return colon < 0 ? [optionId, undefined] : [optionId.slice(0, colon), optionId.slice(colon + 1)];
}

function view(ctx: SimContext, survivor: SurvivorState, text: string, options = mainOptions(ctx, survivor)): DialogueView {
  return { survivorId: survivor.id, speakerName: survivor.name, text, options };
}

// ---------------------------------------------------------------------------
// What can be said
// ---------------------------------------------------------------------------

function mainOptions(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
  return [
    ...errandOptions(ctx, survivor),
    ...openTopics(ctx, survivor).map((topic) => ({ id: `ask:${topic.id}`, label: topicLabel(survivor, topic), disabledReason: topic.blocked?.(ctx, survivor) })),
    { id: 'gifts', label: 'Give something', disabledReason: giftableItems(ctx).length === 0 ? 'You have nothing to give.' : undefined },
    { id: 'trades', label: 'Trade' },
    ...companyOptions(ctx, survivor),
    GOODBYE,
  ].map(withoutEmptyReason);
}

function withoutEmptyReason(option: DialogueOption): DialogueOption {
  return option.disabledReason === undefined ? { id: option.id, label: option.label } : option;
}

/** Favours under way, and the asking of new ones. */
function errandOptions(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
  const options: DialogueOption[] = [];
  const say = (label: string): string => fill(label, personSlots(survivor));
  for (const quest of activeQuests(ctx)) {
    const wanted = pendingDelivery(quest, survivor.id);
    if (wanted) {
      const enough = countItem(ctx.state.player.inventory, wanted.item) >= wanted.count;
      options.push({
        id: `deliver:${quest.id}`,
        label: `Hand over the ${describeStack({ item: wanted.item, quantity: wanted.count })}`,
        disabledReason: enough ? undefined : 'You are not carrying it.',
      });
    }
    if (quest.giverSurvivorId === survivor.id) options.push({ id: `remind:${quest.id}`, label: `Ask about the task: ${quest.title}` });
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
function companyOptions(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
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

// ---------------------------------------------------------------------------
// What comes of saying it
// ---------------------------------------------------------------------------

function askAbout(ctx: SimContext, survivor: SurvivorState, topicId: string): DialogueView {
  const topic = openTopics(ctx, survivor).find((candidate) => candidate.id === topicId);
  if (!topic || topic.blocked?.(ctx, survivor) || !TOPICS.includes(topic)) return view(ctx, survivor, farewell(conversationRng(ctx, survivor, topicId), survivor));
  const rng = conversationRng(ctx, survivor, `ask:${topicId}`);
  const answer = raiseTopic(ctx, survivor, topic, rng);
  // Only a story gets the teller's manner around it. Directions and advice are given straight.
  return view(ctx, survivor, topic.isStory ? inTheirVoice(rng, survivor, answer) : answer);
}

function askWhatTheyNeed(ctx: SimContext, survivor: SurvivorState): DialogueView {
  const offer = isIll(ctx, survivor) ? null : offerFrom(ctx, survivor);
  if (!offer) return view(ctx, survivor, conversationRng(ctx, survivor, 'need').pick(NOTHING_NEEDED));
  return view(ctx, survivor, offer.spoken.offer, [{ id: 'accept', label: 'Agree to help' }, { id: 'decline', label: 'Say no for now' }]);
}

function questById(ctx: SimContext, questId: number): QuestState | undefined {
  return activeQuests(ctx).find((quest) => quest.id === questId);
}

function remind(ctx: SimContext, survivor: SurvivorState, questId: number): DialogueView {
  const quest = questById(ctx, questId);
  return view(ctx, survivor, quest ? questLines(ctx, quest).remind : conversationRng(ctx, survivor, 'need').pick(NOTHING_NEEDED));
}

function handOver(ctx: SimContext, survivor: SurvivorState, questId: number): DialogueView {
  const quest = questById(ctx, questId);
  const rng = conversationRng(ctx, survivor, 'deliver');
  if (!quest) return view(ctx, survivor, rng.pick(NOTHING_NEEDED));
  const lines = questLines(ctx, quest);
  if (!deliver(ctx, quest, survivor.id)) return view(ctx, survivor, lines.remind);
  // Read afresh: finishing a favour may have given them more to say.
  return view(ctx, survivor, quest.templateId === 'fetch_medicine' ? rng.pick(ILL_CURED) : questLines(ctx, quest).thanks);
}

function giveMedicine(ctx: SimContext, survivor: SurvivorState): DialogueView {
  const rng = conversationRng(ctx, survivor, 'cure');
  if (!isIll(ctx, survivor) || !takeFromPack(ctx, [{ item: 'medicine', quantity: 1 }])) return view(ctx, survivor, rng.pick(ILL_ANSWERS));
  cureIllness(ctx, survivor);
  changeTrust(survivor, GIFT_TRUST.loved);
  return view(ctx, survivor, rng.pick(ILL_CURED));
}

function giftOptions(ctx: SimContext): DialogueOption[] {
  return [...giftableItems(ctx).map((item) => ({ id: `gift:${item}`, label: ITEMS[item].name })), BACK];
}

function giveGift(ctx: SimContext, survivor: SurvivorState, itemId: string): DialogueView {
  const item = giftableItems(ctx).find((candidate): candidate is ItemId => candidate === itemId);
  const rng = conversationRng(ctx, survivor, `gift:${itemId}`);
  if (!item) return getDialogue(ctx, survivor.id);
  const reaction = giftReaction(survivor, item);
  if (reaction !== 'uneasy') takeFromPack(ctx, [{ item, quantity: 1 }]);
  changeTrust(survivor, GIFT_TRUST[reaction]);
  const lines = { loved: GIFT_LOVED, accepted: GIFT_ACCEPTED, uneasy: GIFT_UNEASY }[reaction];
  const name = ITEMS[item].name;
  return view(ctx, survivor, fill(rng.pick(lines), { item: name.toLowerCase(), Item: name }));
}

function showTrades(ctx: SimContext, survivor: SurvivorState): DialogueView {
  const rng = conversationRng(ctx, survivor, 'trades');
  const offers = tradeOffers(ctx, survivor);
  if (offers.length === 0) return view(ctx, survivor, rng.pick(TRADE_NOTHING));
  const options = offers.map((offer) => ({ id: offer.id, label: `Give ${describeStack(offer.give)} for ${describeStack(offer.get)}` }));
  return view(ctx, survivor, rng.pick(TRADE_OPENERS), [...options, BACK]);
}

function completeTrade(ctx: SimContext, survivor: SurvivorState, offerId: string): DialogueView {
  const rng = conversationRng(ctx, survivor, offerId);
  if (!acceptTrade(ctx, survivor, offerId)) return view(ctx, survivor, rng.pick(TRADE_NOTHING));
  changeTrust(survivor, TRUST_PER_TRADE);
  return view(ctx, survivor, rng.pick(TRADE_DONE));
}

function inviteHome(ctx: SimContext, survivor: SurvivorState): DialogueView {
  const refusal = invitationRefusal(ctx, survivor);
  const rng = conversationRng(ctx, survivor, 'invite');
  if (refusal || livesAtHouse(survivor)) return view(ctx, survivor, farewell(rng, survivor));
  joinHousehold(ctx, survivor);
  return view(ctx, survivor, fill(rng.pick(INVITE_ACCEPTED), worldSlots(ctx)));
}

function startFollowing(ctx: SimContext, survivor: SurvivorState): DialogueView {
  const rng = conversationRng(ctx, survivor, 'follow');
  if (followRefusal(ctx, survivor) !== undefined) return view(ctx, survivor, farewell(rng, survivor));
  survivor.status = 'follower';
  ctx.state.player.followerId = survivor.id;
  return view(ctx, survivor, rng.pick(FOLLOW_ACCEPTED));
}

function stopFollowing(ctx: SimContext, survivor: SurvivorState): DialogueView {
  if (survivor.status === 'follower') {
    survivor.status = 'met';
    survivor.path = [];
    survivor.progress = 0;
    ctx.state.player.followerId = null;
  }
  return view(ctx, survivor, conversationRng(ctx, survivor, 'wait').pick(WAIT_ACCEPTED));
}

function sendHome(ctx: SimContext, survivor: SurvivorState): DialogueView {
  if (livesAtHouse(survivor)) joinHousehold(ctx, survivor);
  return view(ctx, survivor, conversationRng(ctx, survivor, 'home').pick(GO_HOME_ACCEPTED));
}

function jobOptions(ctx: SimContext, survivor: SurvivorState): DialogueOption[] {
  const options = JOBS.filter((job) => job !== survivor.job).map((job) =>
    withoutEmptyReason({ id: `job:${job}`, label: JOB_LABELS[job], disabledReason: jobRefusal(ctx, survivor, job) }));
  return [...options, BACK];
}

function changeJob(ctx: SimContext, survivor: SurvivorState, jobId: string): DialogueView {
  const job = JOBS.find((candidate) => candidate === jobId);
  const rng = conversationRng(ctx, survivor, 'job');
  if (!job || !assignJob(ctx, survivor.id, job).ok) return view(ctx, survivor, farewell(rng, survivor));
  return view(ctx, survivor, rng.pick(JOB_ACCEPTED[job]));
}

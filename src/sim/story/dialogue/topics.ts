/**
 * Conversation subjects: which can be raised with whom, and what comes of raising
 * them. Each topic returns what the person says and makes any lasting change.
 */
import {
  BLOOD_ANSWERS, CULT_LORE, CULT_NEEDS_TRUST, CULT_NOTHING_MORE, FOG_ACCOUNTS, FRAGMENT_LEAD_ANSWERS,
  HYMN_ORDER_ANSWERS, MOOD_ANSWERS, NOTICE_CONFESSIONS, NOTICE_DENIALS, NOTICE_EVASIONS, NO_FRAGMENT_LEADS,
  NO_MORE_SITES, SELF_ANSWERS, SITE_DESCRIPTIONS, UNCLE_BY_REPUTATION, UNCLE_MEMORIES, WAY_TO_THE_HOUSE,
} from '../../../content/text/dialogueTopics';
import { NIGHT_ADVICE } from '../../../content/text/shelterText';
import { distance } from '../../../core/grid';
import type { Rng } from '../../../core/rng';
import type { Site } from '../../../world/types';
import type { SimContext } from '../../context';
import type { SurvivorState } from '../../types';
import { changeSanity, changeTrust, revealSite } from '../effects';
import { FLAGS, flagNumber, flagSet } from '../flags';
import { fragmentSlots, learnOfFragment, unknownFragments } from '../fragments';
import { writeJournal } from '../journal';
import { capitalise, fill, firstName, personSlots, siteName, worldSlots } from '../phrases';
import { siteById, whereabouts } from '../places';
import { isNoticeSender, isOfTheBlood, knewUncle, livesAtHouse } from '../survivors';
import { evidenceWords, noteEvidence, untoldTestimony } from '../truth/evidence';
import {
  SANITY, TRUST_FOR_FRAGMENT_LEAD, TRUST_FOR_TESTIMONY, TRUST_FOR_HYMN_ORDER, TRUST_PER_NEW_TOPIC, TRUST_TO_CONFESS_NOTICE,
} from '../tuning';

interface Topic {
  id: string;
  /** What the button says; {he} {him} {his} are the person spoken to. */
  label: string;
  /** Whether it can be raised at all; undefined means always. */
  available?: (ctx: SimContext, survivor: SurvivorState) => boolean;
  /** Why it is greyed out, if it is. */
  blocked?: (ctx: SimContext, survivor: SurvivorState) => string | undefined;
  /** Topics asked once are not offered again; others stay until `available` says no. */
  once: boolean;
  /** An account of what they went through, rather than something to be acted on. */
  isStory?: boolean;
  answer: (ctx: SimContext, survivor: SurvivorState, rng: Rng) => string;
}

export const NEEDS_TRUST = 'Not enough trust yet. Help with a task, give a gift or trade.';

export const TOPICS: readonly Topic[] = [
  {
    id: 'way', label: "Ask the way to my uncle's house", once: false,
    available: (ctx) => !ctx.state.base.established,
    answer: (ctx, survivor, rng) => fill(rng.pick(WAY_TO_THE_HOUSE), { ...worldSlots(ctx), houseWhere: wayToTheHouse(ctx, survivor) }),
  },
  {
    id: 'self', label: 'Ask about {his} life on the island', once: true,
    answer: (_, survivor, rng) => rng.pick(SELF_ANSWERS[survivor.profession]),
  },
  {
    id: 'night', label: 'Ask what happened to the island', once: true, isStory: true,
    answer: (ctx, survivor, rng) => fill(rng.pick(FOG_ACCOUNTS[survivor.profession]), worldSlots(ctx)),
  },
  { id: 'boards', label: 'Ask how to stay safe at night', once: true, answer: (_ctx, _survivor, rng) => rng.pick(NIGHT_ADVICE) },
  {
    id: 'island', label: 'Ask about places to search', once: false,
    available: (_, survivor) => !survivor.toldTopics.includes('island:done'),
    answer: tellOfPlace,
  },
  {
    id: 'uncle', label: 'Ask about my uncle', once: true,
    answer: (ctx, survivor, rng) => {
      const pool = knewUncle(survivor) ? UNCLE_MEMORIES : UNCLE_BY_REPUTATION;
      const told = new Set(ctx.state.survivors.flatMap((s) => s.toldTopics));
      const untold = pool.filter((_line, index) => !told.has(`memory:${knewUncle(survivor)}:${index}`));
      const line = rng.pick(untold.length > 0 ? untold : pool);
      survivor.toldTopics.push(`memory:${knewUncle(survivor)}:${pool.findIndex((candidate) => candidate === line)}`);
      return fill(line, worldSlots(ctx));
    },
  },
  { id: 'cult', label: 'Ask about the chapel and the Third Oath', once: false, available: (_, s) => !s.toldTopics.includes('cult:done'), answer: tellOfTheOath },
  {
    // Everybody saw something. Each piece is told once, and the page of beliefs keeps what it comes to.
    id: 'testimony', label: 'Ask what {he} saw of it all', once: false,
    available: (ctx, survivor) => ctx.state.base.established && untoldTestimony(ctx, survivor.id) !== null,
    blocked: (_, survivor) => (survivor.trust < TRUST_FOR_TESTIMONY ? NEEDS_TRUST : undefined),
    answer: tellWhatTheySaw,
  },
  {
    id: 'fragments', label: 'Ask about the green stone pieces', once: true,
    available: (ctx) => ['the_study', 'gathering'].includes(ctx.state.storyteller.mainStoryStage),
    blocked: (_, survivor) => (survivor.trust < TRUST_FOR_FRAGMENT_LEAD ? NEEDS_TRUST : undefined),
    answer(ctx, _survivor, rng) {
      const container = unknownFragments(ctx)[0];
      if (!container) return rng.pick(NO_FRAGMENT_LEADS);
      const line = fill(rng.pick(FRAGMENT_LEAD_ANSWERS), fragmentSlots(ctx, container));
      learnOfFragment(ctx, container);
      return line;
    },
  },
  {
    id: 'hymn', label: 'Ask what the hymn means', once: true,
    available: (ctx, survivor) => survivor.profession === 'ex_cultist' && ctx.island.runeOrder.length > 0,
    blocked: (_, survivor) => (survivor.trust < TRUST_FOR_HYMN_ORDER ? NEEDS_TRUST : undefined),
    answer: (ctx, _survivor, rng) => fill(rng.pick(HYMN_ORDER_ANSWERS), worldSlots(ctx)),
  },
  {
    id: 'notice', label: 'Ask who sent the funeral notice', once: false,
    available: (ctx, survivor) => !flagSet(ctx.state, FLAGS.noticeConfessed) && !survivor.toldTopics.includes('notice:denied'),
    answer: askAboutNotice,
  },
  {
    id: 'blood', label: 'Ask about {his} family', once: true,
    available: (_, survivor) => isOfTheBlood(survivor),
    blocked: (_, survivor) => (survivor.trust < TRUST_FOR_HYMN_ORDER ? NEEDS_TRUST : undefined),
    answer(ctx, _survivor, rng) {
      changeSanity(ctx, SANITY.loreHeard);
      return rng.pick(BLOOD_ANSWERS);
    },
  },
  {
    id: 'mood', label: 'Ask how things are at the house', once: false,
    available: (_, survivor) => livesAtHouse(survivor),
    answer: (_, survivor, rng) => rng.pick(MOOD_ANSWERS[survivor.morale >= 65 ? 'high' : survivor.morale >= 35 ? 'middling' : 'low']),
  },
];

/** Topics that can be raised with this person now. */
export function openTopics(ctx: SimContext, survivor: SurvivorState): Topic[] {
  return TOPICS.filter((topic) =>
    !(topic.once && survivor.toldTopics.includes(topic.id)) && (topic.available?.(ctx, survivor) ?? true));
}

/** The words on a topic's button, for this person. */
export function topicLabel(survivor: SurvivorState, topic: Topic): string {
  return fill(topic.label, personSlots(survivor));
}

/** Where the family home lies from where this person stands. */
export function wayToTheHouse(ctx: SimContext, survivor: SurvivorState): string {
  return whereabouts(survivor.tile, siteById(ctx, ctx.island.landmarks.familyHome).centre);
}

/** Raises a topic. Being listened to is itself worth a little trust, once per subject. */
export function raiseTopic(ctx: SimContext, survivor: SurvivorState, topic: Topic, rng: Rng): string {
  const answer = topic.answer(ctx, survivor, rng);
  if (!survivor.toldTopics.includes(topic.id)) {
    survivor.toldTopics.push(topic.id);
    changeTrust(survivor, TRUST_PER_NEW_TOPIC);
  }
  return answer;
}

/** Names the nearest place the player has not found, once or twice per person. */
function tellOfPlace(ctx: SimContext, survivor: SurvivorState, rng: Rng): string {
  const PLACES_PER_PERSON = 2;
  const toldBefore = survivor.toldTopics.filter((topic) => topic.startsWith('place:')).length;
  const unknown = ctx.island.sites
    .filter((site) => !ctx.state.discoveredSites.includes(site.id))
    .sort((a, b) => distance(a.centre, survivor.tile) - distance(b.centre, survivor.tile));
  const site = unknown[0];
  if (!site || toldBefore >= PLACES_PER_PERSON) {
    survivor.toldTopics.push('island:done');
    return rng.pick(NO_MORE_SITES);
  }
  survivor.toldTopics.push(`place:${site.id}`);
  const spoken = describePlace(ctx, survivor, site, rng);
  revealSite(ctx, site.id);
  writeJournal(ctx, 'lore', capitalise(siteName(site)), `${firstName(survivor)}, on ${siteName(site)}: "${spoken}"`);
  return spoken;
}

function describePlace(ctx: SimContext, survivor: SurvivorState, site: Site, rng: Rng): string {
  return fill(rng.pick(SITE_DESCRIPTIONS[site.kind]), {
    ...worldSlots(ctx), site: siteName(site), where: whereabouts(survivor.tile, site.centre),
  });
}

/** The next part of the island's one long story, if this person will trust the player with it. */
function tellOfTheOath(ctx: SimContext, survivor: SurvivorState, rng: Rng): string {
  const told = flagNumber(ctx.state, FLAGS.loreTold);
  const next = CULT_LORE[told];
  if (!next) {
    survivor.toldTopics.push('cult:done');
    return rng.pick(CULT_NOTHING_MORE);
  }
  if (survivor.trust < next.minimumTrust) return rng.pick(CULT_NEEDS_TRUST);
  ctx.state.flags[FLAGS.loreTold] = told + 1;
  const slots = worldSlots(ctx);
  writeJournal(ctx, 'lore', next.title, fill(next.journal, slots));
  changeSanity(ctx, SANITY.loreHeard);
  return fill(next.spoken, slots);
}

/** The next thing this person knows that bears on what happened, true or not. */
function tellWhatTheySaw(ctx: SimContext, survivor: SurvivorState): string {
  const piece = untoldTestimony(ctx, survivor.id)!;
  const { title, text } = evidenceWords(ctx, piece);
  writeJournal(ctx, 'lore', title, `${survivor.name}: "${text}"`);
  noteEvidence(ctx, piece);
  return text;
}

function askAboutNotice(ctx: SimContext, survivor: SurvivorState, rng: Rng): string {
  if (!isNoticeSender(ctx, survivor)) {
    survivor.toldTopics.push('notice:denied');
    return rng.pick(NOTICE_DENIALS);
  }
  if (survivor.trust < TRUST_TO_CONFESS_NOTICE) return rng.pick(NOTICE_EVASIONS);
  ctx.state.flags[FLAGS.noticeConfessed] = true;
  const spoken = fill(rng.pick(NOTICE_CONFESSIONS), worldSlots(ctx));
  writeJournal(ctx, 'person', `Who sent for me`, `It was ${survivor.name} who sent the notice. "${spoken}" I found that I was not angry. I have been trying to work out what I am instead.`);
  return spoken;
}

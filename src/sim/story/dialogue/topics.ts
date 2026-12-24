/**
 * Conversation subjects: which can be raised with whom, and what comes of raising
 * them. Each topic returns what the person says and makes any lasting change.
 */
import {
  BLOOD_ANSWERS, CULT_LORE, CULT_NEEDS_TRUST, CULT_NOTHING_MORE, FOG_ACCOUNTS, FRAGMENT_LEAD_ANSWERS,
  HYMN_ORDER_ANSWERS, MOOD_ANSWERS, NOTICE_CONFESSIONS, NOTICE_DENIALS, NOTICE_EVASIONS, NO_FRAGMENT_LEADS,
  NO_MORE_SITES, RING_ORDER_ANSWERS, SELF_ANSWERS, SITE_DESCRIPTIONS, UNCLE_BY_REPUTATION, UNCLE_MEMORIES,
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
import { capitalise, fill, firstName, siteName, worldSlots } from '../phrases';
import { whereabouts } from '../places';
import { describeRuneOrder, learnRuneOrder } from '../runes';
import { isNoticeSender, isOfTheBlood, knewUncle, livesAtHouse } from '../survivors';
import {
  SANITY, TRUST_FOR_FRAGMENT_LEAD, TRUST_FOR_HYMN_ORDER, TRUST_FOR_RING_ORDER, TRUST_PER_NEW_TOPIC, TRUST_TO_CONFESS_NOTICE,
} from '../tuning';

interface Topic {
  id: string;
  label: string;
  /** Whether it can be raised at all; undefined means always. */
  available?: (ctx: SimContext, survivor: SurvivorState) => boolean;
  /** Why it is greyed out, if it is. */
  blocked?: (ctx: SimContext, survivor: SurvivorState) => string | undefined;
  /** Topics asked once are not offered again; others stay until `available` says no. */
  once: boolean;
  answer: (ctx: SimContext, survivor: SurvivorState, rng: Rng) => string;
}

const NEEDS_TRUST = 'They do not trust you enough yet.';

export const TOPICS: readonly Topic[] = [
  {
    id: 'self', label: 'Tell me about yourself.', once: true,
    answer: (_, survivor, rng) => rng.pick(SELF_ANSWERS[survivor.profession]),
  },
  {
    id: 'night', label: 'What happened here?', once: true,
    answer: (ctx, survivor, rng) => fill(rng.pick(FOG_ACCOUNTS[survivor.profession]), worldSlots(ctx)),
  },
  { id: 'boards', label: 'How do you get through the nights?', once: true, answer: (_ctx, _survivor, rng) => rng.pick(NIGHT_ADVICE) },
  {
    id: 'island', label: 'Is there anywhere I should look?', once: false,
    available: (_, survivor) => !survivor.toldTopics.includes('island:done'),
    answer: tellOfPlace,
  },
  {
    id: 'uncle', label: 'Did you know my uncle?', once: true,
    answer: (ctx, survivor, rng) => {
      const pool = knewUncle(survivor) ? UNCLE_MEMORIES : UNCLE_BY_REPUTATION;
      const told = new Set(ctx.state.survivors.flatMap((s) => s.toldTopics));
      const untold = pool.filter((_line, index) => !told.has(`memory:${knewUncle(survivor)}:${index}`));
      const line = rng.pick(untold.length > 0 ? untold : pool);
      survivor.toldTopics.push(`memory:${knewUncle(survivor)}:${pool.findIndex((candidate) => candidate === line)}`);
      return fill(line, worldSlots(ctx));
    },
  },
  { id: 'cult', label: 'Who were the Third Oath?', once: false, available: (_, s) => !s.toldTopics.includes('cult:done'), answer: tellOfTheOath },
  {
    id: 'fragments', label: 'The green stones. Where did they go?', once: true,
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
    id: 'hymn', label: 'What does the hymn mean?', once: true,
    available: (ctx, survivor) => survivor.profession === 'ex_cultist' && ctx.island.runeOrder.length > 0,
    blocked: (_, survivor) => (survivor.trust < TRUST_FOR_HYMN_ORDER ? NEEDS_TRUST : undefined),
    answer: (ctx, survivor, rng) => tellRuneOrder(ctx, survivor, rng.pick(HYMN_ORDER_ANSWERS)),
  },
  {
    id: 'ring', label: 'Did you ever see him at the ring?', once: true,
    available: (ctx, survivor) => survivor.profession !== 'ex_cultist' && knewUncle(survivor)
      && survivor.trust >= TRUST_FOR_RING_ORDER && !flagSet(ctx.state, FLAGS.runeOrderKnown) && ctx.island.runeOrder.length > 0,
    answer: (ctx, survivor, rng) => tellRuneOrder(ctx, survivor, rng.pick(RING_ORDER_ANSWERS)),
  },
  {
    id: 'notice', label: 'Someone sent me a funeral notice.', once: false,
    available: (ctx, survivor) => !flagSet(ctx.state, FLAGS.noticeConfessed) && !survivor.toldTopics.includes('notice:denied'),
    answer: askAboutNotice,
  },
  {
    id: 'blood', label: 'Your family came from Innsmouth.', once: true,
    available: (_, survivor) => isOfTheBlood(survivor),
    blocked: (_, survivor) => (survivor.trust < TRUST_FOR_HYMN_ORDER ? NEEDS_TRUST : undefined),
    answer(ctx, _survivor, rng) {
      changeSanity(ctx, SANITY.loreHeard);
      return rng.pick(BLOOD_ANSWERS);
    },
  },
  {
    id: 'mood', label: 'How are things at the house?', once: false,
    available: (_, survivor) => livesAtHouse(survivor),
    answer: (_, survivor, rng) => rng.pick(MOOD_ANSWERS[survivor.morale >= 65 ? 'high' : survivor.morale >= 35 ? 'middling' : 'low']),
  },
];

/** Topics that can be raised with this person now. */
export function openTopics(ctx: SimContext, survivor: SurvivorState): Topic[] {
  return TOPICS.filter((topic) =>
    !(topic.once && survivor.toldTopics.includes(topic.id)) && (topic.available?.(ctx, survivor) ?? true));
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

function tellRuneOrder(ctx: SimContext, survivor: SurvivorState, line: string): string {
  const order = describeRuneOrder(ctx);
  const spoken = fill(line, { ...worldSlots(ctx), order });
  writeJournal(ctx, 'lore', 'The order of the stones', `From ${survivor.name}. ${order}.`);
  learnRuneOrder(ctx);
  return spoken;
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

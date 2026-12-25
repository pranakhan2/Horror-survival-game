/**
 * Decides, once and from the seed, what happened on this island and who plays which part
 * in finding it out, and lays the evidence where it can be found.
 */
import { CHAPTER_IDS } from '../../../content/text/chapterText';
import type { Encounter, RoleId } from '../../../content/story/sceneTypes';
import {
  EVIDENCE, Evidence, FATE_IDS, HERRING_IDS, HOPE_IDS, MOTIVE_IDS, SPOILING_IDS, WANT_IDS,
} from '../../../content/story/truthText';
import { VARIANTS } from '../../../content/story/chapters/index';
import { ENCOUNTERS, partsNamedIn } from '../../../content/story/encounters/index';
import { Rng } from '../../../core/rng';
import type { DeviceSpot, NoteSpot } from '../../../world/types';
import type { SimContext } from '../../context';
import type { SurvivorProfession, SurvivorState } from '../../types';
import { isClaimed } from '../chapters/curioClaims';
import { IslandTruth, PlacedEvidence, StoryDeal, rememberDeal } from '../deal';
import { FLAGS, flagNumber } from '../flags';
import { spareNotes } from '../papers';
import { devicesOfKind } from '../places';
import { isStoryReachable } from '../rooms';

/** Small encounters lying in wait in one game, out of the whole deck. */
const ENCOUNTERS_DEALT = 18;
/** The most a single person has to tell about the night. */
const MOST_TESTIMONY_EACH = 3;

/** Trades that suit a part. Anybody may be given any part, but these come to it first. */
const SUITED_TO: Partial<Record<RoleId, readonly SurvivorProfession[]>> = {
  penitent: ['ex_cultist', 'priest'], keeper: ['lighthouse_keeper', 'priest', 'teacher'],
  sceptic: ['doctor', 'teacher', 'mechanic', 'constable'], order_child: ['ex_cultist', 'publican'], sea_bound: ['fisher', 'drifter'],
};
/** Of the parts not everybody's story needs, how many are dealt. The rest wait for another game, and leave some people with only their own affairs. */
const OTHER_PARTS_DEALT = 4;
/** Parts that somebody always has. */
const ALWAYS_CAST: readonly RoleId[] = ['witness'];
const OFTEN_CAST: readonly RoleId[] = ['penitent', 'keeper', 'sea_bound', 'mothers_friend', 'sceptic', 'order_child'];

/** New game: settles the whole story of this island. The islanders must already be there. */
export function dealStory(ctx: SimContext): void {
  const rng = new Rng(`${ctx.state.seed}:story`);
  const people = [...ctx.state.survivors];
  if (people.length < 3) throw new Error('A story needs at least three people');
  const truth = dealTruth(ctx, rng.fork('truth'), people);
  const cast = dealParts(rng.fork('cast'), people, truth, flagNumber(ctx.state, FLAGS.noticeSender, -1));
  const deal: StoryDeal = {
    truth, cast, chapters: dealChapters(rng.fork('chapters')),
    encounters: dealEncounters(rng.fork('encounters'), truth, cast),
    evidence: [],
  };
  // The chapters choose their things first; the evidence is laid among what is left.
  rememberDeal(ctx, deal);
  rememberDeal(ctx, { ...deal, evidence: layEvidence(ctx, rng.fork('evidence'), truth) });
}

/** Some of the deck, with whatever may come of each laid on top, so that it is not kept waiting by something new. */
function dealEncounters(rng: Rng, truth: IslandTruth, cast: StoryDeal['cast']): string[] {
  const possible = ENCOUNTERS.filter((encounter) => couldHappen(encounter, truth, cast));
  const dealt = rng.shuffled(possible.filter(({ follows }) => follows === undefined)).slice(0, ENCOUNTERS_DEALT);
  const later = possible.filter(({ follows }) => dealt.some(({ id }) => id === follows));
  return [...later, ...dealt].map(({ id }) => id);
}

function dealTruth(ctx: SimContext, rng: Rng, people: readonly SurvivorState[]): IslandTruth {
  const sender = flagNumber(ctx.state, FLAGS.noticeSender, -1);
  // The one who told was an outsider to the chapel, and is not the one who sent for the player, if there is anybody else.
  const outsiders = people.filter((person) => person.profession !== 'ex_cultist' && person.id !== sender);
  const betrayer = rng.pick(outsiders.length > 0 ? outsiders : people);
  // Whoever sent for the player has a story of their own to tell.
  const others = rng.shuffled(people.filter((person) => person !== betrayer)).sort((a, b) => Number(a.id === sender) - Number(b.id === sender));
  const [heir, suspect] = others;
  return {
    betrayerId: betrayer.id, motive: rng.pick(MOTIVE_IDS), heirId: heir!.id, spoiling: rng.pick(SPOILING_IDS), want: rng.pick(WANT_IDS),
    fate: rng.pick(FATE_IDS), hope: rng.pick(HOPE_IDS), suspectId: suspect!.id, herring: rng.pick(HERRING_IDS),
  };
}

function dealParts(rng: Rng, people: readonly SurvivorState[], truth: IslandTruth, senderId: number): StoryDeal['cast'] {
  const cast: StoryDeal['cast'] = { betrayer: truth.betrayerId, heir: truth.heirId };
  const free = rng.shuffled(people.filter(({ id }) => id !== truth.betrayerId && id !== truth.heirId && id !== senderId));
  for (const role of [...ALWAYS_CAST, ...rng.shuffled(OFTEN_CAST).slice(0, OTHER_PARTS_DEALT)]) {
    const suited = free.findIndex(({ profession }) => SUITED_TO[role]?.includes(profession));
    const [person] = free.splice(Math.max(0, suited), 1);
    if (!person) break;
    cast[role] = person.id;
  }
  return cast;
}

/** Leaves out encounters that turn on some other island's truth, or on a part that nobody has here. */
function couldHappen(encounter: Encounter, truth: IslandTruth, cast: StoryDeal['cast']): boolean {
  const fitsTruth = (encounter.when ?? []).every((condition) => condition.is !== 'truth' || truth[condition.topic] === condition.value);
  return fitsTruth && partsNamedIn(encounter).every((role) => cast[role] !== undefined);
}

function dealChapters(rng: Rng): StoryDeal['chapters'] {
  const pick = (id: keyof StoryDeal['chapters']): string => rng.pick(VARIANTS.filter((variant) => variant.chapter === id)).id;
  return Object.fromEntries([...CHAPTER_IDS, 'radio' as const].map((id) => [id, pick(id)])) as StoryDeal['chapters'];
}

// ---------------------------------------------------------------------------
// Evidence
// ---------------------------------------------------------------------------

/** Whether a piece belongs to what happened here, or to the lies told about it. */
export function belongsToTruth(truth: IslandTruth, { topic, value }: Evidence): boolean {
  if (value === 'rumour' || value === 'lie') return true;
  if (topic === 'heir') return true;
  if (topic === 'betrayer') return value === truth.motive || value === truth.herring;
  return truth[topic] === value;
}

/** Finds a place for each piece. One with nowhere to go is left out; there is always enough without it. */
function layEvidence(ctx: SimContext, rng: Rng, truth: IslandTruth): PlacedEvidence[] {
  const pieces = EVIDENCE.filter((piece) => belongsToTruth(truth, piece));
  const papers = rng.shuffled(spareNotes(ctx.island).filter((note) => isStoryReachable(ctx.island, note)));
  const curios = rng.shuffled(devicesOfKind(ctx, 'curio').filter((curio) => !isClaimed(ctx, curio.id) && isStoryReachable(ctx.island, curio)));
  const told = new Map<number, number>();
  return pieces.flatMap((piece): PlacedEvidence[] => {
    const at = piece.by === 'note' ? takePaper(papers, piece) : piece.by === 'curio' ? takeCurio(curios, piece) : chooseTeller(ctx, rng, truth, piece, told);
    return at === undefined ? [] : [{ id: piece.id, by: piece.by, at }];
  });
}

/** A paper of the right kind if there is one, or any. */
function takePaper(papers: NoteSpot[], piece: Extract<Evidence, { by: 'note' }>): number | undefined {
  const index = papers.findIndex((note) => note.theme === piece.theme);
  return papers.splice(Math.max(0, index), 1)[0]?.id;
}

function takeCurio(curios: DeviceSpot[], piece: Extract<Evidence, { by: 'curio' }>): number | undefined {
  const index = curios.findIndex((curio) => curio.look !== undefined && piece.looks.includes(curio.look));
  return index < 0 ? undefined : curios.splice(index, 1)[0]!.id;
}

/** Nobody tells tales of themselves, and the betrayer tells only the lie. */
function chooseTeller(ctx: SimContext, rng: Rng, truth: IslandTruth, piece: Extract<Evidence, { by: 'person' }>, told: Map<number, number>): number | undefined {
  if (piece.toldBy === 'betrayer') return truth.betrayerId;
  const about = piece.topic === 'heir' ? truth.heirId : piece.value === truth.herring ? truth.suspectId : -1;
  const count = (id: number): number => told.get(id) ?? 0;
  const tellers = rng.shuffled(ctx.state.survivors.filter(({ id }) => id !== truth.betrayerId && id !== about && count(id) < MOST_TESTIMONY_EACH))
    .sort((a, b) => count(a.id) - count(b.id));
  const [teller] = tellers;
  if (teller) told.set(teller.id, count(teller.id) + 1);
  return teller?.id;
}

/** Evidence as the player comes upon it: read, noticed or told, and written down for the page of beliefs. */
import type { TruthTopic } from '../../../content/story/sceneTypes';
import { EVIDENCE, Evidence } from '../../../content/story/truthText';
import { PROFESSION_LABELS } from '../../../content/text/peopleText';
import type { SimContext } from '../../context';
import { findSurvivor } from '../../queries';
import type { SurvivorState } from '../../types';
import { PlacedEvidence, dealOf } from '../deal';
import { flagText } from '../flags';
import { writeJournal } from '../journal';
import { Slots, capitalise, fill, personSlots } from '../phrases';
import { sceneSlots } from '../scenes/sceneSlots';
import { rewriteBeliefs } from './beliefs';
import { belongsToTruth } from './deal';

const FOUND_FLAG = 'story.evidenceFound';

export function evidenceById(id: string): Evidence {
  const piece = EVIDENCE.find((candidate) => candidate.id === id);
  if (!piece) throw new Error(`No evidence called ${id}`);
  return piece;
}

/** What the player has found out so far, in the order he found it. */
export function evidenceFound(ctx: SimContext): Evidence[] {
  const found = flagText(ctx.state, FOUND_FLAG);
  return found ? found.split(',').map(evidenceById) : [];
}

export function isFound(ctx: SimContext, id: string): boolean {
  return evidenceFound(ctx).some((piece) => piece.id === id);
}

/** The piece laid at a paper or a curio, if there is one. */
export function evidenceAt(ctx: SimContext, interactableId: number): Evidence | null {
  const placed = dealOf(ctx).evidence.find(({ by, at }) => by !== 'person' && at === interactableId);
  return placed ? evidenceById(placed.id) : null;
}

/** What this person has still to tell. */
export function untoldTestimony(ctx: SimContext, survivorId: number): Evidence | null {
  const placed = dealOf(ctx).evidence.find(({ id, by, at }) => by === 'person' && at === survivorId && !isFound(ctx, id));
  return placed ? evidenceById(placed.id) : null;
}

/** Laid somewhere, and not yet come upon. */
export function unresolvedEvidence(ctx: SimContext): PlacedEvidence[] {
  return dealOf(ctx).evidence.filter(({ id }) => !isFound(ctx, id));
}

/** The names and manners of the people the evidence is about. */
export function evidenceSlots(ctx: SimContext): Slots {
  const { truth } = dealOf(ctx);
  return {
    ...sceneSlots(ctx),
    ...slotsAbout('betrayer', findSurvivor(ctx.state, truth.betrayerId)), ...slotsAbout('heir', findSurvivor(ctx.state, truth.heirId)),
    ...slotsAbout('suspect', findSurvivor(ctx.state, truth.suspectId)),
  };
}

function slotsAbout(prefix: string, person: SurvivorState | undefined): Slots {
  if (!person) return {};
  const { he, him, his, first } = personSlots(person) as Record<'he' | 'him' | 'his' | 'first', string>;
  return {
    [prefix]: first, [`${prefix}He`]: he, [`${prefix}Him`]: him, [`${prefix}His`]: his, [`${prefix}Trade`]: PROFESSION_LABELS[person.profession],
  };
}

export function evidenceWords(ctx: SimContext, piece: Evidence): { title: string; text: string; shows: string } {
  const slots = evidenceSlots(ctx);
  return { title: capitalise(fill(piece.title, slots)), text: fill(piece.text, slots), shows: fill(piece.shows, slots) };
}

/** The player has taken this in. The page of beliefs is written again. */
export function noteEvidence(ctx: SimContext, piece: Evidence): void {
  if (isFound(ctx, piece.id)) return;
  const found = flagText(ctx.state, FOUND_FLAG);
  ctx.state.flags[FOUND_FLAG] = found ? `${found},${piece.id}` : piece.id;
  rewriteBeliefs(ctx);
}

/** Somebody has told the player outright something he had not yet found on this subject. */
export function learnNext(ctx: SimContext, topic: TruthTopic): void {
  const { truth } = dealOf(ctx);
  const next = EVIDENCE.find((piece) => piece.topic === topic && !piece.isFalse && belongsToTruth(truth, piece) && piece.value !== truth.herring && !isFound(ctx, piece.id));
  if (!next) return;
  const { title, shows } = evidenceWords(ctx, next);
  writeJournal(ctx, 'lore', title, `${capitalise(shows)}.`);
  noteEvidence(ctx, next);
}

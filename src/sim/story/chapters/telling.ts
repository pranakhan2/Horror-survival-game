/** Which telling of each chapter this game was dealt, and who the player is sent to ask. */
import { variantById } from '../../../content/story/chapters/index';
import type { ChapterVariant, VariantStep } from '../../../content/story/chapters/variantTypes';
import { NOBODY_TO_ASK } from '../../../content/text/chapterText';
import { distance } from '../../../core/grid';
import type { SimContext } from '../../context';
import { findSurvivor } from '../../queries';
import type { SurvivorProfession, SurvivorState } from '../../types';
import { dealOf } from '../deal';
import { flagNumber } from '../flags';
import { firstName } from '../phrases';
import { holderOf, isAbout } from '../scenes/sceneSlots';
import type { Ground, GroundId } from './layout';

/** Whose trade makes them the one to ask when nobody holds a fitting part, best first. */
const TRADES_TO_ASK: Record<GroundId, readonly SurvivorProfession[]> = {
  light: ['lighthouse_keeper', 'mechanic', 'fisher', 'constable'], chapel: ['ex_cultist', 'priest', 'teacher', 'publican'],
  wreck: ['fisher', 'lighthouse_keeper', 'mechanic', 'drifter'], marsh: ['ex_cultist', 'farmer', 'doctor', 'teacher'],
  radio: ['mechanic', 'constable', 'teacher'],
};

type AskStep = Extract<VariantStep, { do: 'ask' }>;

const personFlag = (id: GroundId): string => `chapterPerson:${id}`;

export function tellingOf(ctx: SimContext, id: GroundId): ChapterVariant {
  return variantById(dealOf(ctx).chapters[id]);
}

/** The islander who belongs to a chapter: the holder of a fitting part, then a fitting trade, then whoever is nearest. Settled once the chapter begins. */
export function personFor(ctx: SimContext, ground: Ground): SurvivorState | undefined {
  const settled = findSurvivor(ctx.state, flagNumber(ctx.state, personFlag(ground.id), -1));
  if (settled) return settled;
  const present = ctx.state.survivors.filter(isAbout);
  for (const role of tellingOf(ctx, ground.id).asks) {
    const holder = holderOf(ctx, role);
    if (isAbout(holder)) return holder;
  }
  for (const profession of TRADES_TO_ASK[ground.id]) {
    const match = present.find((survivor) => survivor.profession === profession);
    if (match) return match;
  }
  return [...present].sort((a, b) => distance(a.tile, ground.place.centre) - distance(b.tile, ground.place.centre))[0];
}

const askedFlag = (id: GroundId, stepId: string): string => `chapterAsked:${id}:${stepId}`;

/** Fixes who is to be asked at each step, so that nobody's coming or going changes it afterwards. */
export function settlePerson(ctx: SimContext, ground: Ground): void {
  const person = personFor(ctx, ground);
  if (person) ctx.state.flags[personFlag(ground.id)] = person.id;
  for (const step of asksOf(ctx, ground.id)) {
    const other = otherPersonFor(ctx, ground, step);
    if (other) ctx.state.flags[askedFlag(ground.id, step.id)] = other.id;
  }
}

/** The steps of a telling that send the player to somebody besides the chapter's own person. */
export function asksOf(ctx: SimContext, id: GroundId): AskStep[] {
  return tellingOf(ctx, id).steps.filter((step): step is AskStep => step.do === 'ask' && step.of !== undefined);
}

/** Who is asked at a step that wants somebody else: the holder of a fitting part, or whoever is nearest and not yet spoken for. */
export function otherPersonFor(ctx: SimContext, ground: Ground, step: AskStep): SurvivorState | undefined {
  const settled = findSurvivor(ctx.state, flagNumber(ctx.state, askedFlag(ground.id, step.id), -1));
  if (settled) return settled;
  const spokenFor = [personFor(ctx, ground)?.id, ...asksOf(ctx, ground.id).filter(({ id }) => id !== step.id).map(({ id }) => flagNumber(ctx.state, askedFlag(ground.id, id), -1))];
  const free = ctx.state.survivors.filter((survivor) => isAbout(survivor) && !spokenFor.includes(survivor.id));
  const holder = (step.of ?? []).map((role) => holderOf(ctx, role)).find((candidate) => free.some((survivor) => survivor === candidate));
  return holder ?? [...free].sort((a, b) => distance(a.tile, ground.place.centre) - distance(b.tile, ground.place.centre))[0];
}

export function nameToAsk(ctx: SimContext, ground: Ground): string {
  const person = personFor(ctx, ground);
  return person ? firstName(person) : NOBODY_TO_ASK;
}

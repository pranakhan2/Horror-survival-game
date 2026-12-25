/** Which telling of each chapter this game was dealt, and who the player is sent to ask. */
import { variantById } from '../../../content/story/chapters/index';
import type { ChapterVariant } from '../../../content/story/chapters/variantTypes';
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

export function settlePerson(ctx: SimContext, ground: Ground): void {
  const person = personFor(ctx, ground);
  if (person) ctx.state.flags[personFlag(ground.id)] = person.id;
}

export function nameToAsk(ctx: SimContext, ground: Ground): string {
  const person = personFor(ctx, ground);
  return person ? firstName(person) : NOBODY_TO_ASK;
}

/**
 * The three movements of a telling, and which steps belong to each: making ready and finding out more,
 * which can be gone about in any order and so in one round; the place itself, a step at a time; and what
 * comes of it. Whatever has to be fetched or made is asked for in the first, so that nobody has to go home
 * for a rope in the middle of the second.
 */
import type { ChapterVariant, VariantStep } from './variantTypes';

export type MovementId = 'opening' | 'approach' | 'place' | 'aftermath';

/** Papers that lie at the place itself: more where the piece has a lock whose number they share out between them. */
export function papersAtThePlace(chapter: ChapterVariant['chapter']): number {
  switch (chapter) {
    case 'light': case 'marsh': return 2;
    case 'chapel': case 'wreck': return 4;
    case 'radio': return 1;
  }
}

/** The papers of a telling's that are lying somewhere else on the island, by their numbers, in the order they are asked for. */
export function farPapersOf({ chapter, steps }: Pick<ChapterVariant, 'chapter' | 'steps'>): number[] {
  return steps.flatMap((step) => (step.do === 'read' && step.paper >= papersAtThePlace(chapter) ? [step.paper] : []));
}

/** Which movement each step of a telling belongs to, by its name. */
export function movementsOf({ chapter, steps }: Pick<ChapterVariant, 'chapter' | 'steps'>): Map<string, MovementId> {
  const nearPapers = papersAtThePlace(chapter);
  const turn = turningPoint(steps);
  return new Map(steps.map((step, index) => {
    if (index > turn) return [step.id, 'aftermath'];
    if (index === 0) return [step.id, 'opening'];
    return [step.id, isDoneBeforehand(step, nearPapers) ? 'approach' : 'place'];
  }));
}

/** The same steps with each movement gathered together. */
export function inMovements(telling: Pick<ChapterVariant, 'chapter' | 'steps'>): VariantStep[] {
  const movements = movementsOf(telling);
  const inOrder: readonly MovementId[] = ['opening', 'approach', 'place', 'aftermath'];
  return inOrder.flatMap((movement) => telling.steps.filter(({ id }) => movements.get(id) === movement));
}

/** The finding of the piece; for the mast, which has none, the last thing done at the place. */
function turningPoint(steps: readonly VariantStep[]): number {
  const piece = steps.findIndex((step) => step.do === 'piece');
  return piece >= 0 ? piece : steps.map((step) => step.do === 'examine' && step.at === undefined).lastIndexOf(true);
}

function isDoneBeforehand(step: VariantStep, nearPapers: number): boolean {
  switch (step.do) {
    case 'ask': case 'bring': case 'build': case 'company': case 'part': case 'plank': return true;
    case 'read': return step.paper >= nearPapers;
    case 'examine': return step.at !== undefined;
    case 'key': return step.to === 'place';
    default: return false;
  }
}

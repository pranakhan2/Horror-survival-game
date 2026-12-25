/** Which of the island's papers are free for the story to write on, once the chapters and the locks have had theirs. */
import { Rng } from '../../core/rng';
import type { IslandData, NoteSpot } from '../../world/types';
import { chapterLayouts, nearestToLanding, papersOf, radioGround } from './chapters/layout';

/** Ordinary papers that hint at a piece of the seal, for those who read before they reach the desk. */
export const LEAD_PAPERS = 3;

export function allNotes(island: IslandData): NoteSpot[] {
  return island.interactables.filter((i): i is NoteSpot => i.type === 'note');
}

/** Papers with no lock and no chapter, in an order fixed by the seed. The first few give leads. */
export function plainNotes(island: IslandData): NoteSpot[] {
  const chapterPapers = new Set([...chapterLayouts(island), radioGround(island)].flatMap((layout) => papersOf(layout).map((paper) => paper.id)));
  const landing = nearestToLanding(island)?.id;
  const plain = allNotes(island).filter((note) => note.revealsCodeFor === null && !chapterPapers.has(note.id) && note.id !== landing);
  return new Rng(`${island.seed}:note-roles`).shuffled(plain);
}

/** Papers that would otherwise say nothing to the purpose. */
export function spareNotes(island: IslandData): NoteSpot[] {
  return plainNotes(island).slice(LEAD_PAPERS);
}

/**
 * The number of the lock on a piece of the seal is shared out among the papers that
 * tell it, so that all of them are worth finding. Each says plainly which part it gives.
 */
import { CODE_COMPLETE, CODE_SHARE, PIECE_CODES } from '../../../content/text/chapterText';
import type { NoteSpot } from '../../../world/types';
import type { SimContext } from '../../context';
import { writeJournal } from '../journal';
import { fill, listInProse, numberWord } from '../phrases';
import type { ChapterLayout } from './layout';
import { chapterSlots } from './steps';

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'] as const;

/** What a paper adds about the lock on its chapter's piece, or null if it has nothing to tell. */
export function lockLine(note: NoteSpot, layout: ChapterLayout): string | null {
  const digits = codeOf(layout);
  if (digits === null || note.revealsCodeFor !== layout.piece.id) return null;
  return fill(PIECE_CODES[layout.id], { length: numberWord(digits.length), numbers: shareOf(note, layout, digits) });
}

/** Writes the whole number down once every part of it has been read. */
export function noteWholeNumber(ctx: SimContext, layout: ChapterLayout, justRead: NoteSpot): void {
  const digits = codeOf(layout);
  if (digits === null || justRead.revealsCodeFor !== layout.piece.id) return;
  if (!cluesOf(layout).every((clue) => ctx.state.interactables[clue.id]?.read)) return;
  const slots = { ...chapterSlots(ctx, layout), digits };
  writeJournal(ctx, 'lore', fill(CODE_COMPLETE.title, slots), fill(CODE_COMPLETE.text, slots));
  ctx.events.emit('log', { text: fill(CODE_COMPLETE.log, slots), tone: 'story' });
}

function codeOf({ piece }: ChapterLayout): string | null {
  return piece.lock?.type === 'code' ? piece.lock.digits : null;
}

function cluesOf({ notes, piece }: ChapterLayout): readonly NoteSpot[] {
  return notes.filter((note) => note.revealsCodeFor === piece.id);
}

/** "the first and second numbers are 4 and 7". With more papers than numbers, some repeat one. */
function shareOf(note: NoteSpot, layout: ChapterLayout, digits: string): string {
  const clues = cluesOf(layout);
  if (clues.length === 1) return fill(CODE_SHARE.all, { digits });
  const turn = clues.indexOf(note);
  const boundary = (position: number): number => Math.floor((position * digits.length) / clues.length);
  const start = Math.min(boundary(turn), digits.length - 1);
  const positions = Array.from({ length: Math.max(1, boundary(turn + 1) - start) }, (_, offset) => start + offset);
  const slots = { which: listInProse(positions.map((position) => ORDINALS[position]!)), digits: listInProse(positions.map((position) => digits[position]!)) };
  return fill(positions.length === 1 ? CODE_SHARE.one : CODE_SHARE.several, slots);
}

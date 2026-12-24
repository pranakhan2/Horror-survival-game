/**
 * The island's papers. What a note says is fixed by the island's seed and its
 * people, so the same note always reads the same. Some belong to a chapter and are
 * written for it; others give away a lock, or where a piece of the seal was taken.
 */
import { Rng } from '../../core/rng';
import { CHAPTER_TEXT, PIECE_CODES } from '../../content/text/chapterText';
import { CODE_CLOSINGS, FRAGMENT_CLOSINGS, NOTE_BODIES } from '../../content/text/noteText';
import { BOARDING_CLOSINGS } from '../../content/text/shelterText';
import { CORRESPONDENT_NAMES } from '../../content/text/names';
import type { ContainerSpot, IslandData, NoteSpot } from '../../world/types';
import type { SimContext } from '../context';
import { RING_CLUE, startChapter } from './chapters/index';
import { ChapterLayout, chapterLayouts, nearestToLanding } from './chapters/layout';
import { chapterSlots } from './chapters/steps';
import { fragmentContainers, learnOfFragment } from './fragments';
import { writeJournal } from './journal';
import { Slots, fill, siteName, worldSlots } from './phrases';
import { siteById } from './places';
import { learnRuneClue, runeSlots } from './runes';

/** Which of a chapter's papers tells what: first how to go about it, then the sign of the ring. */
const RUNE_PAPER = 1;
/** Ordinary papers that hint at a piece, for those who read before they reach the desk. */
const LEAD_PAPERS = 3;

/** What a note is for, beyond its atmosphere. */
type NoteRole = { type: 'plain' } | { type: 'boarding' } | { type: 'code'; digits: string } | { type: 'chapter'; layout: ChapterLayout; index: number } | { type: 'fragment'; container: ContainerSpot };

export interface NoteContent {
  title: string;
  text: string;
  role: NoteRole['type'];
}

/** The player reads a note: it is shown, kept in the journal, and anything it reveals is learned. */
export function readNote(ctx: SimContext, note: NoteSpot): void {
  const content = noteContent(ctx, note);
  const progress = (ctx.state.interactables[note.id] ??= {});
  const firstReading = !progress.read;
  progress.read = true;
  if (!firstReading) {
    // Announced as a card, not as `noteRead`, because reading is rewarded and should be rewarded once.
    ctx.events.emit('incident', { id: 'note_reread', title: content.title, text: content.text });
    return;
  }
  ctx.events.emit('noteRead', { interactableId: note.id, title: content.title, text: content.text });
  writeJournal(ctx, 'lore', content.title, content.text);
  const role = roleOf(ctx, note);
  if (role.type === 'chapter') {
    if (role.index === RUNE_PAPER) learnRuneClue(ctx, RING_CLUE[role.layout.id]);
    startChapter(ctx, role.layout.id);
  }
  if (role.type === 'fragment') learnOfFragment(ctx, role.container);
}

/** The finished title and text of a note. Pure: reading it changes nothing. */
export function noteContent(ctx: SimContext, note: NoteSpot): NoteContent {
  const rng = new Rng(`${ctx.island.seed}:note:${note.id}`);
  const slots = noteSlots(ctx, rng);
  const role = roleOf(ctx, note);
  if (role.type === 'chapter') return chapterPaper(ctx, note, role.layout, role.index);
  const body = bodyFor(ctx.island, note);
  const closing = closingFor(ctx, note, role, rng, slots);
  const text = fill(body.text, slots);
  return { title: fill(body.title, slots), text: closing ? `${text}\n\n${closing}` : text, role: role.type };
}

/** A paper written for its chapter, with the lock's number added if it is one of those that tells it. */
function chapterPaper(ctx: SimContext, note: NoteSpot, layout: ChapterLayout, index: number): NoteContent {
  const slots = { ...chapterSlots(ctx, layout), ...runeSlots(ctx, RING_CLUE[layout.id]) };
  const paper = CHAPTER_TEXT[layout.id].notes[index]!;
  const code = pieceCode(ctx.island, note, layout);
  const text = fill(paper.text, slots);
  return { title: fill(paper.title, slots), text: code ? `${text}\n\n${code}` : text, role: 'chapter' };
}

/** The number of the lock on a chapter's piece, if this paper tells it. */
function pieceCode(island: IslandData, note: NoteSpot, { id, piece }: ChapterLayout): string | null {
  if (note.revealsCodeFor !== piece.id || island.interactables[piece.id]?.type !== 'container') return null;
  return piece.lock?.type === 'code' ? fill(PIECE_CODES[id], { code: piece.lock.digits }) : null;
}

/** Deals each theme's texts out in a shuffled order, so none repeats until all have been used. */
function bodyFor(island: IslandData, note: NoteSpot): { title: string; text: string } {
  const sameTheme = allNotes(island).filter((other) => other.theme === note.theme);
  const deck = new Rng(`${island.seed}:notes:${note.theme}`).shuffled(NOTE_BODIES[note.theme]);
  return deck[sameTheme.findIndex((other) => other.id === note.id) % deck.length]!;
}

function allNotes(island: IslandData): NoteSpot[] {
  return island.interactables.filter((i): i is NoteSpot => i.type === 'note');
}

/** Hands out the island's secrets: the chapters' own papers first, then other locks, a few leads, and one piece of advice. */
function roleOf(ctx: SimContext, note: NoteSpot): NoteRole {
  const { island } = ctx;
  const layouts = chapterLayouts(island);
  for (const layout of layouts) {
    const index = layout.notes.findIndex((paper) => paper.id === note.id);
    if (index >= 0) return { type: 'chapter', layout, index };
  }
  if (note.revealsCodeFor !== null) {
    const safe = island.interactables[note.revealsCodeFor];
    if (safe?.type === 'container' && safe.lock?.type === 'code') return { type: 'code', digits: safe.lock.digits };
  }
  if (nearestToLanding(island)?.id === note.id) return { type: 'boarding' };
  const chapterPapers = new Set(layouts.flatMap((layout) => layout.notes.map((paper) => paper.id)));
  const spare = allNotes(island).filter((n) => n.revealsCodeFor === null && !chapterPapers.has(n.id) && n.id !== nearestToLanding(island)?.id);
  const position = new Rng(`${island.seed}:note-roles`).shuffled(spare).findIndex((n) => n.id === note.id);
  const container = position >= 0 && position < LEAD_PAPERS ? fragmentContainers(ctx)[position + 1] : undefined;
  return container ? { type: 'fragment', container } : { type: 'plain' };
}

function closingFor(ctx: SimContext, note: NoteSpot, role: Exclude<NoteRole, { type: 'chapter' }>, rng: Rng, slots: Slots): string | null {
  switch (role.type) {
    case 'plain': return null;
    case 'boarding': return rng.pick(BOARDING_CLOSINGS);
    case 'code': return fill(rng.pick(CODE_CLOSINGS[note.theme]), { ...slots, code: role.digits });
    case 'fragment': return fill(rng.pick(FRAGMENT_CLOSINGS[note.theme]), { ...slots, fragmentSite: siteName(siteById(ctx, role.container.siteId)) });
  }
}

/** Real people and places for a note to mention. Only the island's first inhabitants, so that newcomers do not alter old papers. */
function noteSlots(ctx: SimContext, rng: Rng): Slots {
  const originals = ctx.state.survivors.slice(0, ctx.island.survivorSpawns.length).map((s) => s.name);
  const people = rng.shuffled(originals.length >= 2 ? originals : [...originals, 'Mrs. Snow', 'Mr. Lunt']);
  const sites = rng.shuffled(ctx.island.sites.filter((s) => s.id !== ctx.island.landmarks.ritualSite));
  return {
    ...worldSlots(ctx),
    personA: people[0]!, personB: people[1]!, correspondent: rng.pick(CORRESPONDENT_NAMES),
    siteA: siteName(sites[0]!), siteB: siteName(sites[1] ?? sites[0]!),
  };
}

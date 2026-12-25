/**
 * The island's papers. What a note says is fixed by the island's seed and its
 * people, so the same note always reads the same. Some belong to a chapter and are
 * written for it; some bear on what happened here; others give away a lock, or where a piece of the seal was taken.
 */
import { Rng } from '../../core/rng';
import { CODE_CLOSINGS, FRAGMENT_CLOSINGS, NOTE_BODIES } from '../../content/text/noteText';
import { BOARDING_CLOSINGS } from '../../content/text/shelterText';
import { farPapersOf, papersAtThePlace } from '../../content/story/chapters/movements';
import { CORRESPONDENT_NAMES } from '../../content/text/names';
import type { Evidence } from '../../content/story/truthText';
import type { ContainerSpot, IslandData, NoteSpot } from '../../world/types';
import type { SimContext } from '../context';
import { RING_CLUE, startChapter } from './chapters/index';
import { ChapterLayout, Ground, chapterLayouts, nearestToLanding, radioGround } from './chapters/layout';
import { lockLine, noteWholeNumber } from './chapters/lockNumbers';
import { chapterSlots } from './chapters/steps';
import { tellingOf } from './chapters/telling';
import { startRadioQuest } from './ferry';
import { fragmentContainers, learnOfFragment } from './fragments';
import { writeJournal } from './journal';
import { LEAD_PAPERS, allNotes, plainNotes } from './papers';
import { Slots, fill, siteName, worldSlots } from './phrases';
import { siteById } from './places';
import { learnRuneClue, runeSlots } from './runes';
import { evidenceAt, evidenceWords, noteEvidence } from './truth/evidence';

/** Which of a chapter's papers tells what: first how to go about it, then the sign of the ring. */
const RUNE_PAPER = 1;

/** What a note is for, beyond its atmosphere. */
type NoteRole = { type: 'plain' } | { type: 'boarding' } | { type: 'code'; digits: string } | { type: 'chapter'; layout: ChapterLayout; index: number } | { type: 'fragment'; container: ContainerSpot }
  | { type: 'radio'; ground: Ground; index: number } | { type: 'evidence'; piece: Evidence };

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
    noteWholeNumber(ctx, role.layout, note);
  }
  if (role.type === 'fragment') learnOfFragment(ctx, role.container);
  if (role.type === 'evidence') noteEvidence(ctx, role.piece);
  if (role.type === 'radio') startRadioQuest(ctx);
}

/** The finished title and text of a note. Pure: reading it changes nothing. */
export function noteContent(ctx: SimContext, note: NoteSpot): NoteContent {
  const rng = new Rng(`${ctx.island.seed}:note:${note.id}`);
  const slots = noteSlots(ctx, rng);
  const role = roleOf(ctx, note);
  if (role.type === 'chapter') return chapterPaper(ctx, note, role.layout, role.index);
  if (role.type === 'radio') {
    const { papers } = tellingOf(ctx, 'radio');
    const paper = papers[role.index % papers.length];
    const words = chapterSlots(ctx, role.ground);
    return { title: fill(paper!.title, words), text: fill(paper!.text, words), role: 'radio' };
  }
  if (role.type === 'evidence') {
    const { title, text } = evidenceWords(ctx, role.piece);
    return { title, text, role: 'evidence' };
  }
  const body = bodyFor(ctx.island, note);
  const closing = closingFor(ctx, note, role, rng, slots);
  const text = fill(body.text, slots);
  return { title: fill(body.title, slots), text: closing ? `${text}\n\n${closing}` : text, role: role.type };
}

/** A paper written for its chapter, with its share of the lock's number added if it is one of those that tells it. */
function chapterPaper(ctx: SimContext, note: NoteSpot, layout: ChapterLayout, index: number): NoteContent {
  const slots = { ...chapterSlots(ctx, layout), ...runeSlots(ctx, RING_CLUE[layout.id]) };
  const { papers } = tellingOf(ctx, layout.id);
  const paper = papers[index % papers.length]!;
  const code = lockLine(note, layout);
  const text = fill(paper.text, slots);
  return { title: fill(paper.title, slots), text: code ? `${text}\n\n${code}` : text, role: 'chapter' };
}

/** Deals each theme's texts out in a shuffled order, so none repeats until all have been used. */
function bodyFor(island: IslandData, note: NoteSpot): { title: string; text: string } {
  const sameTheme = allNotes(island).filter((other) => other.theme === note.theme);
  const deck = new Rng(`${island.seed}:notes:${note.theme}`).shuffled(NOTE_BODIES[note.theme]);
  return deck[sameTheme.findIndex((other) => other.id === note.id) % deck.length]!;
}

/** Which of a chapter's texts a paper carries, or -1. A place with papers to spare begins its own again; those further off keep to theirs. */
function textIndexOf(ctx: SimContext, { id, notes, farNotes }: Ground, note: NoteSpot): number {
  const near = notes.findIndex((other) => other.id === note.id);
  if (near >= 0) return near % papersAtThePlace(id);
  const far = farNotes.findIndex((other) => other.id === note.id);
  return far >= 0 ? farPapersOf(tellingOf(ctx, id))[far] ?? -1 : -1;
}

/** Hands out the island's secrets: the chapters' own papers first, then other locks, a few leads, and one piece of advice. */
function roleOf(ctx: SimContext, note: NoteSpot): NoteRole {
  const { island } = ctx;
  const layouts = chapterLayouts(island);
  for (const layout of layouts) {
    const index = textIndexOf(ctx, layout, note);
    if (index >= 0) return { type: 'chapter', layout, index };
  }
  if (note.revealsCodeFor !== null) {
    const safe = island.interactables[note.revealsCodeFor];
    if (safe?.type === 'container' && safe.lock?.type === 'code') return { type: 'code', digits: safe.lock.digits };
  }
  if (nearestToLanding(island)?.id === note.id) return { type: 'boarding' };
  const mast = radioGround(island);
  const mastIndex = textIndexOf(ctx, mast, note);
  if (mastIndex >= 0) return { type: 'radio', ground: mast, index: mastIndex };
  const piece = evidenceAt(ctx, note.id);
  if (piece) return { type: 'evidence', piece };
  const position = plainNotes(island).findIndex((plain) => plain.id === note.id);
  const container = position >= 0 && position < LEAD_PAPERS ? fragmentContainers(ctx)[position + 1] : undefined;
  return container ? { type: 'fragment', container } : { type: 'plain' };
}

function closingFor(ctx: SimContext, note: NoteSpot, role: Exclude<NoteRole, { type: 'chapter' | 'radio' | 'evidence' }>, rng: Rng, slots: Slots): string | null {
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

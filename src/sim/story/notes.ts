/**
 * The island's papers. What a note says is fixed by the island's seed and its
 * people, so the same note always reads the same; some give away a lock, the
 * order of the stones, or where a piece of the seal was taken.
 */
import { Rng } from '../../core/rng';
import { CODE_CLOSINGS, FRAGMENT_CLOSINGS, NOTE_BODIES, RUNE_CLOSINGS } from '../../content/text/noteText';
import { BOARDING_CLOSINGS } from '../../content/text/shelterText';
import { CORRESPONDENT_NAMES } from '../../content/text/names';
import { EXTRA_PAGE, UNCLE_PAGES } from '../../content/text/storyText';
import type { ContainerSpot, IslandData, NoteSpot } from '../../world/types';
import { distance } from '../../core/grid';
import type { SimContext } from '../context';
import { changeSanity } from './effects';
import { FLAGS, flagNumber } from './flags';
import { fragmentContainers, fragmentSlots, learnOfFragment, unknownFragments } from './fragments';
import { writeJournal } from './journal';
import { Slots, fill, siteName, worldSlots } from './phrases';
import { siteById } from './places';
import { describeRuneOrder, learnRuneOrder } from './runes';
import { SANITY } from './tuning';

/** What a note is for, beyond its atmosphere. */
type NoteRole = { type: 'plain' } | { type: 'boarding' } | { type: 'code'; digits: string } | { type: 'runes' } | { type: 'fragment'; container: ContainerSpot };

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
  if (role.type === 'runes') learnRuneOrder(ctx);
  if (role.type === 'fragment') learnOfFragment(ctx, role.container);
}

/** The finished title and text of a note. Pure: reading it changes nothing. */
export function noteContent(ctx: SimContext, note: NoteSpot): NoteContent {
  const rng = new Rng(`${ctx.island.seed}:note:${note.id}`);
  const slots = noteSlots(ctx, rng);
  const body = bodyFor(ctx.island, note);
  const role = roleOf(ctx, note);
  const closing = closingFor(ctx, note, role, rng, slots);
  const text = fill(body.text, slots);
  return { title: fill(body.title, slots), text: closing ? `${text}\n\n${closing}` : text, role: role.type };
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

/** Hands out the island's secrets: one note (two if there are plenty) for the stones, the next few for the fragments. */
function roleOf(ctx: SimContext, note: NoteSpot): NoteRole {
  const { island } = ctx;
  if (note.revealsCodeFor !== null) {
    const safe = island.interactables[note.revealsCodeFor];
    if (safe?.type === 'container' && safe.lock?.type === 'code') return { type: 'code', digits: safe.lock.digits };
  }
  const PLENTY_OF_NOTES = 10;
  const spare = new Rng(`${island.seed}:note-roles`).shuffled(allNotes(island).filter((n) => n.revealsCodeFor === null));
  const position = spare.findIndex((n) => n.id === note.id);
  const runeNotes = island.runeOrder.length === 0 ? 0 : spare.length >= PLENTY_OF_NOTES ? 2 : 1;
  if (position < 0) return { type: 'plain' };
  if (position < runeNotes) return { type: 'runes' };
  // Leave the piece nearest home to the uncle's desk, which gives it away for certain.
  const container = fragmentContainers(ctx)[position - runeNotes + 1];
  if (container) return { type: 'fragment', container };
  const plain = spare.slice(runeNotes + fragmentContainers(ctx).length - 1);
  return nearestToLanding(island, plain)?.id === note.id ? { type: 'boarding' } : { type: 'plain' };
}

/** The note a newcomer is likeliest to read first carries the first thing a newcomer needs to know. */
function nearestToLanding(island: IslandData, notes: readonly NoteSpot[]): NoteSpot | undefined {
  return [...notes].sort((a, b) => distance(a.tile, island.playerStart) - distance(b.tile, island.playerStart))[0];
}

function closingFor(ctx: SimContext, note: NoteSpot, role: NoteRole, rng: Rng, slots: Slots): string | null {
  switch (role.type) {
    case 'plain': return null;
    case 'boarding': return rng.pick(BOARDING_CLOSINGS);
    case 'code': return fill(rng.pick(CODE_CLOSINGS[note.theme]), { ...slots, code: role.digits });
    case 'runes': return fill(rng.pick(RUNE_CLOSINGS[note.theme]), { ...slots, order: describeRuneOrder(ctx) });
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

/** A loose page of the uncle's diary has come to hand: the next part of his last weeks. */
export function readUnclePage(ctx: SimContext): void {
  const found = flagNumber(ctx.state, FLAGS.pagesFound);
  ctx.state.flags[FLAGS.pagesFound] = found + 1;
  const page = UNCLE_PAGES[found];
  if (!page) {
    if (found === UNCLE_PAGES.length) writeJournal(ctx, 'lore', EXTRA_PAGE.title, EXTRA_PAGE.text);
    return;
  }
  const container = page.reveals === 'fragment' ? unknownFragments(ctx)[0] ?? fragmentContainers(ctx)[0] : undefined;
  const slots = container ? fragmentSlots(ctx, container) : { ...worldSlots(ctx), fragmentSite: worldSlots(ctx).ritual! };
  const text = fill(page.text, slots);
  writeJournal(ctx, 'lore', page.title, text);
  ctx.events.emit('incident', { id: `uncle_page_${found + 1}`, title: page.title, text });
  changeSanity(ctx, SANITY.page);
  if (page.reveals === 'altar') ctx.state.flags[FLAGS.altarKnown] = true;
  if (container) learnOfFragment(ctx, container);
}

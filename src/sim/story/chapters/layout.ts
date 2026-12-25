/**
 * Where each of the four chapters happens on this island: which piece of the seal it
 * leads to, and which papers belong to it. World generation puts the pieces at the
 * crypt, the lighthouse, the wreck and the inmost marsh shrine; if a piece is found
 * anywhere else, the chapter that lacks one is told there instead.
 */
import { papersAtThePlace } from '../../../content/story/chapters/movements';
import { CHAPTER_IDS, ChapterId } from '../../../content/text/chapterText';
import { distance } from '../../../core/grid';
import { liesInItsSite } from '../../../world/siteBounds';
import type { ContainerSpot, DeviceSpot, IslandData, NoteSpot, Site, SiteKind } from '../../../world/types';
import { doorsBefore, isEverReachable } from '../rooms';
import { outOfTheWay } from './rounds';

/** The chapters, and the mast, which is laid out like one but leads to no piece. */
export type GroundId = ChapterId | 'radio';

export interface Ground {
  id: GroundId;
  /** The place the chapter is about. */
  place: Site;
  /** Where the piece is; usually the same place. */
  pieceSite: Site;
  piece?: ContainerSpot;
  /** Papers that carry the chapter's texts, in the order the player is sent to them: every one that tells the piece's lock, and at least three. */
  notes: readonly NoteSpot[];
  /** Papers of the chapter's that lie elsewhere on the island, those least out of the way first. */
  farNotes: readonly NoteSpot[];
  /** For the marsh: the shrines to be shut down, in order, the inmost last. */
  shrines: readonly DeviceSpot[];
}

export interface ChapterLayout extends Ground {
  id: ChapterId;
  piece: ContainerSpot;
}

/** How many papers of a chapter's lie away from its own place: the telling's own, and one for each strand. The rest are handed over by people. */
export const FAR_NOTES = 3;
/** The mast has fewer. */
const FAR_NOTES_FOR_THE_MAST = 1;
const MOST_SHRINES = 3;
/** Kinds of place where each chapter's piece belongs, best first. */
const BELONGS_AT: Record<ChapterId, readonly SiteKind[]> = {
  light: ['lighthouse'], chapel: ['cemetery', 'church'], wreck: ['shipwreck'], marsh: ['marsh_shrine'],
};

const remembered = new WeakMap<IslandData, readonly ChapterLayout[]>();

/** The chapters this island can tell, in the order they are suggested to the player. Fixed by the island. */
export function chapterLayouts(island: IslandData): readonly ChapterLayout[] {
  const known = remembered.get(island);
  if (known) return known;
  const layouts = layOutChapters(island);
  remembered.set(island, layouts);
  return layouts;
}

export function layoutOf(island: IslandData, id: ChapterId): ChapterLayout | undefined {
  return chapterLayouts(island).find((layout) => layout.id === id);
}

const rememberedMasts = new WeakMap<IslandData, Ground>();

/** The mast, with one paper of its own, the nearest that no chapter has taken, and others further off. */
export function radioGround(island: IslandData): Ground {
  const known = rememberedMasts.get(island);
  if (known) return known;
  const place = island.sites[island.landmarks.radioTower]!;
  const taken = new Set(chapterLayouts(island).flatMap((layout) => papersOf(layout).map((note) => note.id)));
  const notes = plainPapersNear(island, place, taken).slice(0, papersAtThePlace('radio'));
  for (const note of notes) taken.add(note.id);
  const ground: Ground = { id: 'radio', place, pieceSite: place, notes, farNotes: chooseFarPapers(island, place, [place.id], taken).slice(0, FAR_NOTES_FOR_THE_MAST), shrines: [] };
  rememberedMasts.set(island, ground);
  return ground;
}

/** Every paper of a chapter's, in the order its texts are written. */
export function papersOf({ notes, farNotes }: Pick<Ground, 'notes' | 'farNotes'>): readonly NoteSpot[] {
  return [...notes, ...farNotes];
}

function layOutChapters(island: IslandData): ChapterLayout[] {
  const pieces = assignPieces(island);
  const taken = new Set<number>();
  const grounds = CHAPTER_IDS.flatMap((id) => {
    const piece = pieces.get(id);
    if (!piece) return [];
    const pieceSite = island.sites[piece.siteId]!;
    const place = placeOf(island, id, pieceSite);
    const notes = choosePapers(island, id, piece, place, taken);
    for (const note of notes) taken.add(note.id);
    return [{ id, place, pieceSite, piece, notes, shrines: id === 'marsh' ? chooseShrines(island, pieceSite) : [] }];
  });
  // Only once every chapter has the papers at its own place are others looked for further off.
  const ownPlaces = grounds.flatMap(({ place, pieceSite }) => [place.id, pieceSite.id]);
  return grounds.map((ground) => {
    const farNotes = chooseFarPapers(island, ground.place, ownPlaces, taken);
    for (const note of farNotes) taken.add(note.id);
    return { ...ground, farNotes };
  });
}

/** First every piece that lies where a chapter expects it, then whatever is left to whichever chapter has none. */
function assignPieces(island: IslandData): Map<ChapterId, ContainerSpot> {
  const spare = island.interactables.filter((i): i is ContainerSpot =>
    i.type === 'container' && i.guaranteed.some((stack) => stack.item === 'ritual_fragment'));
  const assigned = new Map<ChapterId, ContainerSpot>();
  const assign = (id: ChapterId, index: number): void => {
    if (index >= 0) assigned.set(id, spare.splice(index, 1)[0]!);
  };
  for (const id of CHAPTER_IDS) {
    for (const kind of BELONGS_AT[id]) {
      if (!assigned.has(id)) assign(id, spare.findIndex((piece) => island.sites[piece.siteId]!.kind === kind));
    }
  }
  for (const id of CHAPTER_IDS) if (!assigned.has(id)) assign(id, spare.length > 0 ? 0 : -1);
  return assigned;
}

function placeOf(island: IslandData, id: ChapterId, pieceSite: Site): Site {
  if (id === 'light') return island.sites[island.landmarks.lighthouse]!;
  if (id === 'chapel') return island.sites[island.landmarks.church]!;
  if (id === 'marsh') return pieceSite;
  return island.sites.find((site) => site.kind === 'shipwreck') ?? pieceSite;
}

/** The papers that tell the piece's lock, and enough of the nearest others to carry the chapter's texts. */
function choosePapers(island: IslandData, id: ChapterId, piece: ContainerSpot, place: Site, taken: ReadonlySet<number>): NoteSpot[] {
  const own = island.interactables.filter((i): i is NoteSpot => i.type === 'note' && i.revealsCodeFor === piece.id && !taken.has(i.id));
  return [...own, ...plainPapersNear(island, place, taken)].slice(0, Math.max(papersAtThePlace(id), own.length));
}

/** The free papers that take the player least out of his way, among those that lie at none of the given places. */
function chooseFarPapers(island: IslandData, place: Site, except: readonly number[], taken: ReadonlySet<number>): NoteSpot[] {
  const free = plainPapersNear(island, place, taken).filter(({ siteId }) => !except.includes(siteId));
  const chosen: NoteSpot[] = [];
  while (chosen.length < FAR_NOTES && free.length > 0) {
    const stops = [island.sites[island.landmarks.familyHome]!.centre, place.centre, ...chosen.map(({ tile }) => tile)];
    const best = free.reduce((nearest, note) => (outOfTheWay(stops, note.tile) < outOfTheWay(stops, nearest.tile) ? note : nearest));
    chosen.push(...free.splice(free.indexOf(best), 1));
  }
  return chosen;
}

/** Papers with nothing else to say that lie where their site is marked and can be reached, nearest first. */
function plainPapersNear(island: IslandData, place: Site, taken: ReadonlySet<number>): NoteSpot[] {
  const landing = nearestToLanding(island)?.id;
  return island.interactables
    .filter((i): i is NoteSpot => i.type === 'note' && !taken.has(i.id) && i.revealsCodeFor === null && i.id !== landing
      && isReadable(island, i, place) && liesInItsSite(island.sites, i))
    .sort((a, b) => distance(a.tile, place.centre) - distance(b.tile, place.centre));
}

/** Not shut in some other building whose key the chapter knows nothing about. */
function isReadable(island: IslandData, note: NoteSpot, place: Site): boolean {
  if (doorsBefore(island, note).length > 0 || !isEverReachable(island, note)) return false;
  if (note.siteId === place.id || note.buildingId === null) return true;
  const { keyItem } = island.buildings[note.buildingId]!;
  return keyItem === null || keyItem === 'family_home_key';
}

/** The paper a newcomer is likeliest to come upon first; it has a job of its own (see notes.ts). */
export function nearestToLanding(island: IslandData): NoteSpot | undefined {
  return island.interactables
    .filter((i): i is NoteSpot => i.type === 'note' && i.revealsCodeFor === null)
    .sort((a, b) => distance(a.tile, island.playerStart) - distance(b.tile, island.playerStart))[0];
}

/** The outer shrines from the far side inward, and the inmost last. */
function chooseShrines(island: IslandData, inmost: Site): DeviceSpot[] {
  const howFar = (shrine: DeviceSpot): number => (shrine.siteId === inmost.id ? -1 : distance(shrine.tile, inmost.centre));
  return island.interactables
    .filter((i): i is DeviceSpot => i.type === 'device' && i.kind === 'shrine')
    .sort((a, b) => howFar(a) - howFar(b)).slice(0, MOST_SHRINES).reverse();
}

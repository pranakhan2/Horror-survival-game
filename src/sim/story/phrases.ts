/**
 * Turns written lines with {slots} into finished prose. Every line the story shows
 * passes through `fill`, which throws on a slot nobody supplied, so a missing name
 * is caught by the tests and never reaches the player.
 */
import { Rng, hashString } from '../../core/rng';
import { HIEROPHANT_NAMES, LIBRARIAN_NAMES, UNCLE_NAMES } from '../../content/text/names';
import { PROFESSION_LABELS } from '../../content/text/peopleText';
import type { Site } from '../../world/types';
import type { SimContext } from '../context';
import type { SurvivorState } from '../types';

export type Slots = Record<string, string>;

/** Replaces each {slot} in a line. */
export function fill(line: string, slots: Slots): string {
  return line.replace(/\{(\w+)\}/g, (_, slot: string, offset: number) => {
    const value = slots[slot];
    if (value === undefined) throw new Error(`No text for slot {${slot}} in: ${line.slice(0, 80)}`);
    return startsSentence(line, offset) ? capitalise(value) : value;
  });
}

/** Whether a slot at this position opens a sentence, so "she" must become "She". */
function startsSentence(line: string, offset: number): boolean {
  return offset === 0 || /[.!?]['"]?\s+['"]?$/.test(line.slice(0, offset)) || /^['"]$/.test(line.slice(0, offset));
}

export function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "a, b and c". */
export function listInProse(parts: readonly string[]): string {
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]!}`;
}

/** The three people the story turns on, whose names belong to the island. */
export function namesOfThePast(seed: string): { uncle: string; hierophantFirst: string; librarian: string } {
  const rng = new Rng(hashString(`${seed}:past`));
  return { uncle: rng.pick(UNCLE_NAMES), hierophantFirst: rng.pick(HIEROPHANT_NAMES), librarian: rng.pick(LIBRARIAN_NAMES) };
}

/** Slots any line may use: the island, its landmarks and its dead. */
export function worldSlots(ctx: SimContext): Slots {
  const { island } = ctx;
  const past = namesOfThePast(island.seed);
  const nameOf = (siteId: number): string => siteName(island.sites[siteId]!);
  return {
    island: island.name,
    ...past,
    hierophant: `${past.hierophantFirst} Marsh`,
    dock: nameOf(island.landmarks.ferryDock),
    village: nameOf(island.landmarks.village),
    house: nameOf(island.landmarks.familyHome),
    church: nameOf(island.landmarks.church),
    cemetery: nameOf(island.landmarks.cemetery),
    lighthouse: nameOf(island.landmarks.lighthouse),
    ritual: nameOf(island.landmarks.ritualSite),
    stones: nameOf(island.landmarks.standingStones),
    radio: nameOf(island.landmarks.radioTower),
  };
}

/**
 * Whether a survivor is a woman. The save format has no field for it, so it is read
 * from the appearance seed (even = woman); the character model should agree.
 */
export function isWoman(survivor: Pick<SurvivorState, 'appearanceSeed'>): boolean {
  return survivor.appearanceSeed % 2 === 0;
}

/** Slots describing one person. */
export function personSlots(survivor: SurvivorState): Slots {
  const woman = isWoman(survivor);
  const he = woman ? 'she' : 'he';
  const his = woman ? 'her' : 'his';
  return {
    name: survivor.name,
    first: firstName(survivor),
    he, his, him: woman ? 'her' : 'him', himself: woman ? 'herself' : 'himself',
    He: capitalise(he), His: capitalise(his),
    profession: withArticle(PROFESSION_LABELS[survivor.profession]),
    traits: listInProse(survivor.traits),
    backstory: survivor.backstory,
  };
}

/** The same for the second person in a story: {other} {otherHe} {otherHim} {otherHis}. */
export function otherPersonSlots(survivor: SurvivorState): Slots {
  const slots = personSlots(survivor);
  return { other: firstName(survivor), otherHe: slots.he!, otherHim: slots.him!, otherHis: slots.his! };
}

export function firstName(survivor: SurvivorState): string {
  return survivor.name.split(' ')[0]!;
}

export function withArticle(noun: string): string {
  if (noun.endsWith('s')) return noun;
  return `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
}

/** A site's name as it reads mid-sentence: "the Old Burying Ground", not "The". */
export function siteName(site: Site): string {
  return site.name.replace(/^The /, 'the ').replace(/^Wreck of/, 'the Wreck of');
}

const NUMBER_WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** A small number as it is spoken. */
export function numberWord(count: number): string {
  return NUMBER_WORDS[count] ?? String(count);
}

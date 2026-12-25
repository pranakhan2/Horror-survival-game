/** Makes an omen happen: chooses a kind that suits the place, announces it, and now and then says a word about it. */
import type { SimContext } from '../context';
import type { Omen, OmenKind } from '../events';
import { OMEN_LINES, UNCLE_LINES } from './lines';
import { lastLineOf, note, noteSpoken, recall, rememberLine, rememberOmen, wasLastSpoken } from './memory';
import { Placement, findPlace } from './staging';
import { stageUncle } from './staging/figures';
import { lookAround } from './staging/surroundings';
import { LINE_CHANCE, LINE_CHANCE_AFTER_A_LINE } from './tuning';

/** An omen and how likely it is to be the one chosen. */
export type Repertoire = readonly (readonly [kind: OmenKind, weight: number])[];

/** Performs one of the repertoire that suits the place. Returns null, having done nothing, when none does. */
export function performOneOf(context: SimContext, repertoire: Repertoire, intensity: Omen['intensity']): Omen | null {
  const untried = new Map(repertoire.filter(([, weight]) => weight > 0));
  while (untried.size > 0) {
    const kind = context.rng.pickWeighted([...untried.keys()], (candidate) => untried.get(candidate)!);
    const omen = perform(context, kind, intensity);
    if (omen) return omen;
    untried.delete(kind);
  }
  return null;
}

/** Performs one particular kind, if there is a place for it. */
export function perform(context: SimContext, kind: OmenKind, intensity: Omen['intensity']): Omen | null {
  const place = findPlace(context, kind);
  return place && announce(context, { kind, intensity, ...place }, () => speakOf(context, kind));
}

/** The uncle, who is dead. Always remarked upon, since the words are what give him away. */
export function performUncle(context: SimContext): Omen | null {
  const place: Placement | null = stageUncle(lookAround(context));
  return place && announce(context, { kind: 'figure_in_fog', intensity: 'faint', ...place }, () => say(context, 'uncle', UNCLE_LINES));
}

function announce(context: SimContext, omen: Omen, remark: () => void): Omen {
  rememberOmen(context.state, omen);
  context.events.emit('omen', omen);
  // The hold after a line of unease is for other people's lines; the quiet after an omen is reckoned already.
  const holdUntil = recall(context.state, 'holdUntil');
  remark();
  note(context.state, 'holdUntil', holdUntil);
  context.state.rngState = context.rng.state;
  return omen;
}

function speakOf(context: SimContext, kind: OmenKind): void {
  const chance = LINE_CHANCE[kind] * (wasLastSpoken(context.state) ? LINE_CHANCE_AFTER_A_LINE : 1);
  if (OMEN_LINES[kind].length > 0 && context.rng.chance(chance)) say(context, kind, OMEN_LINES[kind]);
  else noteSpoken(context.state, false);
}

/** One of several lines, never the one used last time. */
function say({ events, rng, state }: SimContext, group: string, lines: readonly string[]): void {
  const last = lastLineOf(state, group);
  const index = rng.pick(lines.map((_, each) => each).filter((each) => each !== last));
  rememberLine(state, group, index);
  noteSpoken(state, true);
  events.emit('log', { text: lines[index]!, tone: 'eerie' });
}

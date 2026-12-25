/**
 * Working out a puzzle from what has been read. No paper states an answer: each gives an order that is
 * mistaken or incomplete, and something seen at the place, or said by a person, puts it right. This finds both
 * accounts among the texts the player has been shown, and sets the one against the other as a person would.
 *
 * It looks only at the content files, which say how each account is worded, and at texts already read.
 * Which mistake an account makes counts as understood once both halves of it have been read, never before,
 * and the content's own note of where in the order the mistake lies (`at`) is never consulted. The game is
 * never asked for the answer: what has not been read cannot be worked out.
 */
import type { Flaw, Puzzle, PuzzleVersion } from '../content/story/chapters/variantTypes';
import { VARIANTS } from '../content/story/chapters/index';

/** What the texts read so far allow him to say of a puzzle. Orders are of options, by the position of their buttons. */
export type Reasoning =
  | { type: 'nothing' }
  /** Only the one account has been read, and nothing yet to doubt it by. */
  | { type: 'taken_on_trust'; written: number[] }
  /** Both have been read. More than one order means that they do not settle it between them. */
  | { type: 'reasoned'; written: number[]; orders: number[][]; flaw: Flaw }
  /** The journal has given it away. */
  | { type: 'told'; order: number[] };

/** Matches any gap in a text. */
const GAP = /(\{\w+\})/;
/** What Farrow's watch gained on the ship's clock, as somebody says in so many words. */
const FAST_WATCH = { words: 'eleven minutes fast', minutes: 11 };
/** The months the calendar in the papers begins with, in order. */
const CALENDAR = ['june', 'july', 'august', 'september'];

/** Thinks a puzzle over. `labels` are the buttons, in order. */
export function reasonFrom(labels: readonly string[], texts: readonly string[]): Reasoning {
  let onTrust: Reasoning = { type: 'nothing' };
  for (const { id, puzzle } of puzzlesWith(labels)) {
    const order = orderGivenBy(puzzle, puzzle.nudge, id, texts);
    if (order) return { type: 'told', order };
    for (const version of puzzle.versions) {
      const written = orderGivenBy(puzzle, version.written, 'said', texts);
      if (!written) continue;
      const evidence = secondSource(puzzle, version, texts);
      if (evidence === null) onTrust = { type: 'taken_on_trust', written };
      else return { type: 'reasoned', written, orders: ordersThatFit(puzzle, version, written, evidence), flaw: version.flaw };
    }
  }
  return onTrust;
}

/** How many of a puzzle's three hints have been written in the journal. */
export function hintsRead(labels: readonly string[], texts: readonly string[]): number {
  const isRead = (puzzle: Puzzle, template: string): boolean => find(puzzle, template, texts) !== null;
  return Math.max(0, ...puzzlesWith(labels).flatMap(({ puzzle }) => [
    isRead(puzzle, puzzle.nudge) ? 3 : 0,
    ...puzzle.versions.map(({ hints: [first, second] }) => (isRead(puzzle, second) ? 2 : isRead(puzzle, first) ? 1 : 0)),
  ]));
}

/** Every puzzle in the game that shows these buttons. */
function puzzlesWith(labels: readonly string[]): { id: string; puzzle: Puzzle }[] {
  const isShown = (puzzle: Puzzle): boolean => puzzle.options.length === labels.length && puzzle.options.every((option, index) => option === labels[index]);
  // A strand's puzzle turns up in every telling it can be woven into.
  const found = new Map<Puzzle, string>();
  for (const step of VARIANTS.flatMap(({ steps }) => steps)) {
    if (step.do === 'examine' && step.puzzle && isShown(step.puzzle)) found.set(step.puzzle, step.id);
  }
  return [...found].map(([puzzle, id]) => ({ id, puzzle }));
}

// ---------------------------------------------------------------------------
// Finding a passage again
// ---------------------------------------------------------------------------

/** The order that a passage gives by its gaps {name} or {name1}, {name2}..., if it has been read. */
function orderGivenBy(puzzle: Puzzle, template: string, name: string, texts: readonly string[]): number[] | null {
  const isWanted = (gap: string): boolean => new RegExp(`^\\{${name}\\d?\\}$`, 'i').test(gap);
  const found = find(puzzle, template, texts);
  if (!found) return null;
  const order: number[] = [];
  gapsIn(template).forEach((gap, index) => {
    if (!isWanted(gap)) return;
    const options = optionsNamedIn(found.gaps[index]!, wordings(puzzle));
    const place = Number(/\d/.exec(gap)?.[0] ?? 1) - 1;
    options.forEach((option, offset) => { order[place + offset] = option; });
  });
  return order.length > 0 ? order : null;
}

/** What has been seen or heard that bears on an account, as it was put; null if nothing has. */
function secondSource(puzzle: Puzzle, { seen, heard }: PuzzleVersion, texts: readonly string[]): string | null {
  const passages = [seen, heard?.text].flatMap((template) => (template ? [find(puzzle, template, texts)?.passage ?? null] : []));
  return passages.includes(null) ? null : passages.join(' ').toLowerCase();
}

/** Looks for a passage among the texts, and for what stands in its gaps. */
function find(puzzle: Puzzle, template: string, texts: readonly string[]): { passage: string; gaps: string[] } | null {
  const pattern = patternOf(puzzle, template);
  for (const text of texts) {
    const found = pattern.exec(text);
    if (found) return { passage: found[0], gaps: found.slice(1) };
  }
  return null;
}

function gapsIn(template: string): string[] {
  return template.split(GAP).filter((part) => GAP.test(part));
}

/** A passage as a pattern: gaps that stand for the puzzle's options hold only those, and any other may hold anything. */
function patternOf(puzzle: Puzzle, template: string): RegExp {
  const anyOption = `(?:${[...wordings(puzzle)].sort((a, b) => b.length - a.length).map(escaped).join('|')})`;
  const anyList = `(${anyOption}(?:(?:, and |, | and )${anyOption})*)`;
  const source = template.split(GAP).map((part) => {
    if (!GAP.test(part)) return escaped(part);
    return /^\{(said|true)\d?\}$|^\{(used|odd|right)\}$/i.test(part) ? anyList : `(${anyList.slice(1, -1)}|[\\s\\S]*?)`;
  }).join('');
  return new RegExp(source, 'i');
}

/** How the papers name each option. */
function wordings(puzzle: Puzzle): string[] {
  return puzzle.options.map((option, index) => puzzle.told?.[index] ?? option.charAt(0).toLowerCase() + option.slice(1));
}

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The options a caught passage names, in the order it names them. */
function optionsNamedIn(part: string, words: readonly string[]): number[] {
  const named: number[] = [];
  let rest = part.toLowerCase();
  while (rest.length > 0) {
    const option = words.map((word, index) => ({ index, word: word.toLowerCase() }))
      .filter(({ word }) => rest.startsWith(word)).sort((a, b) => b.word.length - a.word.length)[0];
    if (option) named.push(option.index);
    rest = rest.slice(option?.word.length ?? 1);
  }
  return named;
}

// ---------------------------------------------------------------------------
// Setting one account against the other
// ---------------------------------------------------------------------------

/** Every order that agrees with the paper once it has been put right by the second source. */
function ordersThatFit(puzzle: Puzzle, version: PuzzleVersion, written: readonly number[], evidence: string): number[][] {
  const named = optionsSpokenOf(puzzle, evidence);
  switch (version.flaw) {
    case 'swapped': return neighboursChangedBack(version, written, evidence, named);
    case 'backwards': return [[...written].reverse()];
    // It goes round: he comes into it at the one that is said to be the first.
    case 'late': return written.flatMap((option, index) => (named.includes(option) ? [[...written.slice(index), ...written.slice(0, index)]] : []));
    case 'stranger': return withoutTheStranger(puzzle, written, evidence, named);
    case 'scattered': return ordersUnder(version, written);
  }
}

/** The options that a text names, as whole words. */
function optionsSpokenOf(puzzle: Puzzle, evidence: string): number[] {
  return wordings(puzzle).flatMap((word, option) => (new RegExp(`(^|[^a-z])${escaped(word.toLowerCase())}([^a-z]|$)`).test(evidence) ? [option] : []));
}

function neighboursChangedBack(version: PuzzleVersion, written: readonly number[], evidence: string, named: readonly number[]): number[][] {
  if (evidence.includes(FAST_WATCH.words)) return [byTheRightTime(version.written, written)];
  const month = CALENDAR.findIndex((name) => evidence.includes(name));
  if (named.length === 1 && month >= 0) return [exchanged(written, month, written.indexOf(named[0]!))];
  return written.slice(1).flatMap((option, index) => (named.includes(option) && named.includes(written[index]!) ? [exchanged(written, index, index + 1)] : []));
}

function exchanged(order: readonly number[], one: number, other: number): number[] {
  return order.map((option, position) => (position === one ? order[other]! : position === other ? order[one]! : option));
}

/** Puts entries in order of time, once those kept by the fast watch have been set back. The times are the paper's own. */
function byTheRightTime(paper: string, written: readonly number[]): number[] {
  const times = [...paper.matchAll(/(\d\d)(\d\d), by (the ship's clock|Lt\. F\.'s watch):/g)]
    .map(([, hours, minutes, clock]) => Number(hours) * 60 + Number(minutes) - (clock!.startsWith('Lt') ? FAST_WATCH.minutes : 0));
  return written.map((option, index) => ({ option, time: times[index]! })).sort((a, b) => a.time - b.time).map(({ option }) => option);
}

/** Takes out what does not belong, and puts what is missing into its place. */
function withoutTheStranger(puzzle: Puzzle, written: readonly number[], evidence: string, named: readonly number[]): number[][] {
  const words = wordings(puzzle);
  const belonging = optionsListedIn(evidence, words, written.length);
  const unused = words.map((_, option) => option).filter((option) => !written.includes(option));
  const missing = belonging ? belonging.filter((option) => !written.includes(option)) : unused.length === 1 ? unused : unused.filter((option) => named.includes(option));
  const strangers = written.filter((option) => (belonging ? !belonging.includes(option) : named.includes(option)));
  return strangers.flatMap((stranger) => missing.map((right) => written.map((option) => (option === stranger ? right : option))));
}

/** A list, somewhere in a text, of exactly so many options one after another. */
function optionsListedIn(evidence: string, words: readonly string[], howMany: number): number[] | null {
  const anyOption = `(?:${[...words].sort((a, b) => b.length - a.length).map((word) => escaped(word.toLowerCase())).join('|')})`;
  const list = new RegExp(`${anyOption}(?:(?:, and |, | and )${anyOption}){${howMany - 1}}`).exec(evidence)?.[0];
  return list ? optionsNamedIn(list, words) : null;
}

/** Every order that keeps to all that the two accounts say of what came before what. */
function ordersUnder({ rules, names }: PuzzleVersion, written: readonly number[]): number[][] {
  const pairs = [...rules!.written, ...rules!.other];
  // The rules speak of things by number; the paper's own order of naming says which is which.
  const optionFor = (thing: number): number => written[names!.indexOf(thing)]!;
  return orderings(written).filter((order) => pairs.every(([earlier, later]) => order.indexOf(optionFor(earlier)) < order.indexOf(optionFor(later))));
}

function orderings(items: readonly number[]): number[][] {
  if (items.length === 0) return [[]];
  return items.flatMap((item) => orderings(items.filter((other) => other !== item)).map((rest) => [item, ...rest]));
}

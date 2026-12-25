/**
 * Working at a puzzle as a person would: taking the paper at its word, or setting it against whatever else he
 * has seen and heard; getting it wrong now and then all the same; and being helped along by the journal.
 * The reasoning itself is in clues.ts. The game is never asked for the answer.
 */
import type { Flaw } from '../content/story/chapters/variantTypes';
import type { StoryChoice } from '../sim/story';
import { offered, take } from './choosing';
import { Reasoning, hintsRead, reasonFrom } from './clues';
import type { AutoPlayer } from './hands';

/** What became of a puzzle, for the report. */
export interface PuzzleRecord {
  attempts: number;
  /** The mistake in the paper, once he had understood it. */
  flaw: Flaw | null;
  /** Whether he entered the order the paper gives, and at which attempt first. */
  trustedPaperAt: number | null;
  /** The attempt at which he had both accounts and they left only one order. */
  reasonedAt: number | null;
  /** How many of the three hints he had been given by the end. */
  hints: number;
  /** What the attempt that came out right was made on; null if none did. */
  solvedBy: Grounds | null;
}
/** What an attempt goes on. */
type Grounds = 'reasoning' | 'the journal' | 'the paper' | 'a guess';

/** Attempts at one sitting. */
const MOST_ATTEMPTS = 12;
/**
 * The chance that someone who has set the two accounts side by side still draws the wrong conclusion, or enters the right
 * one wrongly, at each attempt. Half as likely once the journal has said where to look.
 */
const CHANCE_OF_MISREADING = 0.3;
const CHANCE_OF_MISREADING_WHEN_HELPED = 0.15;

interface Attempt {
  grounds: Grounds;
  plan: number[];
}

/** Tries until it comes out right. The options were read on coming to it. */
export function workOut(player: AutoPlayer): void {
  const id = puzzleChoices(player)[0]!.id.split(':')[1]!;
  const record = player.puzzles.get(id) ?? { attempts: 0, flaw: null, trustedPaperAt: null, reasonedAt: null, hints: 0, solvedBy: null };
  player.puzzles.set(id, record);
  const tried = new Set<string>();
  for (let sitting = 1; sitting <= MOST_ATTEMPTS; sitting++) {
    const choices = puzzleChoices(player);
    if (choices.length === 0 || player.state.combat) return;
    const labels = choices.map(({ label }) => label);
    const texts = player.recorder.textsRead();
    record.attempts++;
    record.hints = hintsRead(labels, texts);
    const { grounds, plan } = decide(player, reasonFrom(labels, texts), record, tried);
    tried.add(setItOut(player, plan).join());
    if (puzzleChoices(player).length === 0) record.solvedBy = grounds;
  }
}

function puzzleChoices(player: AutoPlayer): StoryChoice[] {
  return offered(player, 'puzzle:');
}

/** Makes up his mind what to enter, and takes the time over it that this takes. */
function decide(player: AutoPlayer, reasoning: Reasoning, record: PuzzleRecord, tried: ReadonlySet<string>): Attempt {
  const { recorder, rng, time, profile } = player;
  const isFresh = (order: readonly number[]): boolean => !tried.has(order.join());
  if (reasoning.type === 'told') {
    recorder.charge('thinking', time.secondsPerPuzzleCopied);
    return { grounds: 'the journal', plan: reasoning.order };
  }
  if (reasoning.type === 'nothing') {
    recorder.charge('thinking', time.secondsPerPuzzleCopied);
    return { grounds: 'a guess', plan: [] };
  }
  const orders = reasoning.type === 'reasoned' ? reasoning.orders.filter(isFresh) : [];
  if (reasoning.type === 'reasoned') {
    record.flaw = reasoning.flaw;
    if (reasoning.orders.length === 1) record.reasonedAt ??= record.attempts;
  }
  const isFirst = record.trustedPaperAt === null && record.attempts === 1;
  if (isFresh(reasoning.written) && (orders.length === 0 || (isFirst && rng.chance(profile.chanceOfTrustingThePaper)))) {
    record.trustedPaperAt ??= record.attempts;
    recorder.charge('thinking', time.secondsPerPuzzleCopied);
    return { grounds: 'the paper', plan: reasoning.written };
  }
  recorder.charge('thinking', time.secondsPerPuzzleReasoned);
  if (orders.length === 0) return { grounds: 'a guess', plan: [] };
  const right = rng.pick(orders);
  const wrong = rng.chance(record.hints > 0 ? CHANCE_OF_MISREADING_WHEN_HELPED : CHANCE_OF_MISREADING) ? misread(player, right) : right;
  const plan = isFresh(wrong) ? wrong : right;
  if (plan.join() === reasoning.written.join()) record.trustedPaperAt ??= record.attempts;
  return { grounds: 'reasoning', plan };
}

/** Makes one attempt, a move at a time, and returns it. Moves beyond what is planned are guesses. */
function setItOut(player: AutoPlayer, plan: readonly number[]): number[] {
  const triesOf = (id: string): string => id.split(':')[2]!.split('.')[0]!;
  const entered: number[] = [];
  const attempt = triesOf(puzzleChoices(player)[0]!.id);
  for (;;) {
    const choices = puzzleChoices(player);
    if (choices.length === 0 || triesOf(choices[0]!.id) !== attempt) return entered;
    const options = choices.map((_, index) => index);
    const fresh = options.filter((option) => !entered.includes(option));
    const option = plan[entered.length] ?? player.rng.pick(fresh.length > 0 ? fresh : options);
    entered.push(option);
    player.recorder.charge('thinking', player.time.secondsPerPuzzleMove);
    if (!take(player, choices[option]!.id)) return entered;
  }
}

/** The right order with two neighbouring moves the wrong way round. */
function misread(player: AutoPlayer, right: readonly number[]): number[] {
  const wrong = [...right];
  const first = player.rng.int(0, wrong.length - 2);
  [wrong[first], wrong[first + 1]] = [wrong[first + 1]!, wrong[first]!];
  return wrong;
}

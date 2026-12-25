/**
 * The island's curios: looking at one, doing what a chapter wants done at it, and working
 * out its puzzle. A puzzle is solved from the papers he has read, never by asking the game.
 */
import type { Condition } from '../content/story/sceneTypes';
import { MINUTES_PER_DAY } from '../sim/types';
import { openClaim } from '../sim/story/chapters/examine';
import { allHold } from '../sim/story/scenes/conditions';
import type { DeviceSpot } from '../world/types';
import { offered, readChoices, take, takeAny } from './choosing';
import { answerFromTexts } from './clues';
import { AutoPlayer, use, wait } from './hands';
import { getIntoPack } from './supplies';
import { setLight, sleepUntil } from './survival';

/** The chance that someone who has read the answer still gets it wrong: misremembers it, or reads it carelessly. For each attempt. */
const CHANCE_OF_A_SLIP = 0.3;
/** Attempts at one sitting. */
const MOST_ATTEMPTS = 12;
/** An hour this near is waited for on the spot; for a later one he goes and lies down (game minutes). */
const WORTH_WAITING_FOR = 90;

/** Goes to a curio and does what can be done there. Returns false when it could not be reached. */
export function lookAtCurio(player: AutoPlayer, curio: DeviceSpot): boolean {
  // KNOWS MORE, slightly: having once been told in words what it wants (the hour, a lamp out), he takes all of the meaning at once.
  const wanted = player.curiosPutOff.has(curio.id) ? openClaim(player.ctx, curio)?.step.when ?? [] : [];
  const lacking = wanted.find((condition) => !allHold(player.ctx, [condition]));
  if (lacking && lacking.is !== 'lightOut' && lacking.is !== 'lightLit') return arrange(player, lacking);
  player.curiosLookedAt.add(curio.id);
  // The lamp is seen to last, so that he does not walk there in the dark.
  if (lacking && !use(player, curio.id)) return false;
  if (lacking) setLight(player, lacking.is === 'lightLit');
  if (!use(player, curio.id)) return false;
  player.recorder.charge('looking', player.time.secondsPerCurio);
  player.advance();
  decideAtCurio(player, curio);
  player.lightWish = null;
  return true;
}

function decideAtCurio(player: AutoPlayer, curio: DeviceSpot): void {
  const answers = readChoices(player, 'examine:');
  if (answers.length > 0) takeAny(player, answers);
  else if (readChoices(player, 'puzzle:').length > 0) workOut(player);
  else if (openClaim(player.ctx, curio)) player.curiosPutOff.add(curio.id);
}

/** Does something about one thing that is wanting before a curio will give anything up. */
function arrange(player: AutoPlayer, condition: Condition): boolean {
  switch (condition.is) {
    case 'hour': return waitForHour(player, condition.from);
    case 'carrying': return getIntoPack(player, condition.item, condition.count ?? 1);
    default: return false;
  }
}

/** Lets the day go by until an hour: on the spot if it is close, otherwise in bed. */
function waitForHour(player: AutoPlayer, hour: number): boolean {
  const { state } = player;
  const minutes = (hour * 60 - (state.clockMinutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  player.intention = `waiting for ${hour}:00`;
  if (minutes > WORTH_WAITING_FOR && sleepUntil(player, state.clockMinutes + minutes)) {
    player.stuck.noteProgress('sleeping until evening', state);
    return true;
  }
  wait(player, 30);
  return true;
}

// ---------------------------------------------------------------------------
// Puzzles
// ---------------------------------------------------------------------------

/** Tries until it comes out right. The options were read on coming to it; going back to them is part of the time each attempt is given. */
function workOut(player: AutoPlayer): void {
  for (let attempt = 1; attempt <= MOST_ATTEMPTS; attempt++) {
    const choices = offered(player, 'puzzle:');
    if (choices.length === 0 || player.state.combat) return;
    player.recorder.charge('thinking', player.time.secondsPerPuzzleAttempt);
    const known = answerFromTexts(choices.map(({ label }) => label), player.recorder.textsRead());
    notePuzzle(player, choices[0]!.id.split(':')[1]!, known !== null);
    setItOut(player, known && player.rng.chance(CHANCE_OF_A_SLIP) ? withASlip(player, known) : known ?? []);
  }
}

/** Makes one attempt, a move at a time. Moves beyond what is planned are guesses. */
function setItOut(player: AutoPlayer, plan: readonly number[]): void {
  const triesOf = (id: string): string => id.split(':')[2]!.split('.')[0]!;
  const tried = new Set<number>();
  const attempt = triesOf(offered(player, 'puzzle:')[0]!.id);
  for (let move = 0; ; move++) {
    const choices = offered(player, 'puzzle:');
    if (choices.length === 0 || triesOf(choices[0]!.id) !== attempt) return;
    const options = choices.map((_, index) => index);
    const fresh = options.filter((option) => !tried.has(option));
    const option = plan[move] ?? player.rng.pick(fresh.length > 0 ? fresh : options);
    tried.add(option);
    player.recorder.charge('thinking', player.time.secondsPerPuzzleMove);
    if (!take(player, choices[option]!.id)) return;
  }
}

/** The answer with two neighbouring moves the wrong way round. */
function withASlip(player: AutoPlayer, answer: readonly number[]): number[] {
  const wrong = [...answer];
  const first = player.rng.int(0, wrong.length - 2);
  [wrong[first], wrong[first + 1]] = [wrong[first + 1]!, wrong[first]!];
  return wrong;
}

function notePuzzle(player: AutoPlayer, puzzle: string, isKnown: boolean): void {
  const record = player.puzzles.get(puzzle) ?? { attempts: 0, workedOutAt: null };
  record.attempts++;
  if (isKnown) record.workedOutAt ??= record.attempts;
  player.puzzles.set(puzzle, record);
}

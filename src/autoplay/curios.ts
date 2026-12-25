/** The island's curios: looking at one, and doing what a chapter wants done at it. For their puzzles see puzzles.ts. */
import type { Condition } from '../content/story/sceneTypes';
import { MINUTES_PER_DAY } from '../sim/types';
import { openClaim } from '../sim/story/chapters/examine';
import { allHold } from '../sim/story/scenes/conditions';
import type { DeviceSpot } from '../world/types';
import { readChoices, takeAny } from './choosing';
import { AutoPlayer, use, wait } from './hands';
import { workOut } from './puzzles';
import { getIntoPack } from './supplies';
import { setLight, sleepUntil } from './survival';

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

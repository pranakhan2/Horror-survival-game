/** Who has something to say to the player, so that he need not call on everybody to find out. */
import type { SimContext } from '../sim/context';
import { findSurvivor } from '../sim/queries';
import { favourWaiting, sceneWaiting } from '../sim/story';

/** Said of somebody whose own story is ready to go on. */
const TO_TELL = 'Has something to tell you';
/** Said of somebody with a favour to ask that could be taken on now. */
const TO_ASK = 'Has something to ask of you';

/** What this person is waiting to say; nothing if the player has not met them, or is fighting. */
export function waitingToSay(context: SimContext, survivorId: number): readonly string[] {
  const { state } = context;
  const survivor = findSurvivor(state, survivorId);
  if (!survivor || state.combat || survivor.status === 'stranger' || survivor.status === 'dead') return [];
  const words: string[] = [];
  if (sceneWaiting(context, survivorId)?.isTrusted) words.push(TO_TELL);
  if (favourWaiting(context, survivorId)) words.push(TO_ASK);
  return words;
}

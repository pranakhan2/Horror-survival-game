/**
 * What stands before the player and waits for an answer, told again. The interface remembers a
 * scene it has shown, but not across a reload; without this the choices would come back
 * with nothing to say what they are about.
 */
import { encounterById } from '../content/story/encounters/index';
import type { SimContext } from '../sim/context';
import { chapterLayouts } from '../sim/story/chapters/layout';
import { chapterSlots } from '../sim/story/chapters/steps';
import { tellingOf } from '../sim/story/chapters/telling';
import { flagText } from '../sim/story/flags';
import { ENCOUNTER_FLAG, FACING_FLAG } from '../sim/story/pending';
import { type Slots, capitalise, fill, worldSlots } from '../sim/story/phrases';
import { sceneSlots } from '../sim/story/scenes/sceneSlots';
import type { DecisionScene } from './storyDecisions';

/** The guardian or the encounter in front of the player, as its own card tells it. */
export function pendingScene(context: SimContext): DecisionScene | null {
  const groundId = flagText(context.state, FACING_FLAG);
  const ground = chapterLayouts(context.island).find(({ id }) => id === groundId);
  const guardian = ground && tellingOf(context, ground.id).guardian;
  if (ground && guardian) return told(context, `guardian:${ground.id}`, guardian.card, chapterSlots(context, ground));
  const encounterId = flagText(context.state, ENCOUNTER_FLAG);
  return encounterId === null ? null : told(context, `encounter:${encounterId}`, encounterById(encounterId), sceneSlots(context));
}

function told(context: SimContext, id: string, card: { title: string; text: string }, extra: Slots): DecisionScene {
  const slots = { ...worldSlots(context), ...extra };
  return { id, title: capitalise(fill(card.title, slots)), text: fill(card.text, slots) };
}

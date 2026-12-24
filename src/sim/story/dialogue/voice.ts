/** Puts a person's temperament around what they have to say. */
import { Rng, hashString, mixSeeds } from '../../../core/rng';
import { TRAIT_VOICES, TraitVoice } from '../../../content/text/dialogueVoice';
import { PLAYER_LOOKS_WRONG } from '../../../content/text/dialogueTopics';
import { TRAITS, Trait } from '../../../content/text/peopleText';
import type { SimContext } from '../../context';
import { dayNumber } from '../../queries';
import type { SurvivorState } from '../../types';
import { WARM_TRUST, WE_VOICE_SANITY } from '../tuning';

const OPENER_CHANCE = 0.45;
const CLOSER_CHANCE = 0.4;

/**
 * Randomness for one line of one conversation. It depends only on who, what and when,
 * so redrawing the same view gives the same words.
 */
export function conversationRng(ctx: SimContext, survivor: SurvivorState, subject: string): Rng {
  return new Rng(mixSeeds(hashString(ctx.state.seed), survivor.id, hashString(subject), dayNumber(ctx.state), survivor.toldTopics.length));
}

function voices(survivor: SurvivorState): TraitVoice[] {
  return survivor.traits.filter((trait): trait is Trait => (TRAITS as readonly string[]).includes(trait)).map((trait) => TRAIT_VOICES[trait]);
}

/** An answer in this person's own manner: the first trait opens, the second lets it drop. */
export function inTheirVoice(rng: Rng, survivor: SurvivorState, answer: string): string {
  const [opening, closing] = voices(survivor);
  const parts = [answer];
  if (opening && rng.chance(OPENER_CHANCE)) parts.unshift(rng.pick(opening.openers));
  const closer = closing ?? opening;
  if (closer && rng.chance(CLOSER_CHANCE)) parts.push(rng.pick(closer.closers));
  return parts.join(' ');
}

export function greeting(ctx: SimContext, rng: Rng, survivor: SurvivorState): string {
  const voice = rng.pick(voices(survivor));
  const line = rng.pick(survivor.trust >= WARM_TRUST ? voice.greetWarm : voice.greetCold);
  return ctx.state.player.sanity <= WE_VOICE_SANITY && rng.chance(0.6) ? `${rng.pick(PLAYER_LOOKS_WRONG)} ${line}` : line;
}

export function farewell(rng: Rng, survivor: SurvivorState): string {
  return rng.pick(rng.pick(voices(survivor)).farewells);
}

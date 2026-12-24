/** Shows a written card to the player. */
import type { StoryCard } from '../../content/text/storyText';
import type { SimContext } from '../context';
import { announce } from './effects';
import { Slots, capitalise, fill, worldSlots } from './phrases';

/** Shows a card with its slots filled. The world slots are always to hand. */
export function showCard(ctx: SimContext, id: string, card: StoryCard, extra: Slots = {}): void {
  const slots = { ...worldSlots(ctx), ...extra };
  announce(ctx, id, capitalise(fill(card.title, slots)), fill(card.text, slots));
}

/** What the storyteller has to choose from, and how an incident is told. */
import { INCIDENT_TEXT, IncidentTextId } from '../../../content/text/incidentText';
import type { StoryCard } from '../../../content/text/storyText';
import type { SimContext } from '../../context';
import type { JournalEntry } from '../../types';
import { announce } from '../effects';
import { writeJournal } from '../journal';
import { Slots, capitalise, fill, worldSlots } from '../phrases';

export interface Incident {
  id: IncidentTextId;
  /** Quiet beats fill calm stretches; pressure answers too long a calm; people keep the household alive. */
  mood: 'eerie' | 'quiet' | 'pressure' | 'people';
  /** May happen before the player has reached the house. Only small, harmless things should. */
  mayPrecedeHouse?: true;
  /** Relative likelihood just now; 0 when it does not fit the circumstances. */
  weight: (ctx: SimContext) => number;
  /** Makes it happen. Returns false if it could not after all, and nothing was changed. */
  run: (ctx: SimContext) => boolean;
}

/** How often an incident has been told in this game. */
export function timesTold(ctx: SimContext, id: string): number {
  return ctx.state.storyteller.history.filter((entry) => entry.startsWith(`${id}#`)).length;
}

/**
 * Tells an incident: picks a telling not yet used in this game if any is left,
 * remembers it, shows the card, and optionally keeps it in the journal.
 */
export function tell(ctx: SimContext, id: IncidentTextId, slots: Slots = {}, journalKind?: JournalEntry['kind']): void {
  const tellings: readonly StoryCard[] = INCIDENT_TEXT[id];
  const { history } = ctx.state.storyteller;
  const indices = tellings.map((_, index) => index);
  const unused = indices.filter((index) => !history.includes(`${id}#${index}`));
  const index = ctx.rng.pick(unused.length > 0 ? unused : indices);
  const card = tellings[index]!;
  const allSlots = { ...worldSlots(ctx), ...slots };
  const title = capitalise(fill(card.title, allSlots));
  const text = fill(card.text, allSlots);
  history.push(`${id}#${index}`);
  if (journalKind) writeJournal(ctx, journalKind, title, text);
  announce(ctx, id, title, text);
}

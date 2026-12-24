/**
 * The journal: the game's memory of this particular playthrough, in the player's
 * own voice. As sanity fails, another voice begins to finish his entries.
 */
import { Rng, hashString, mixSeeds } from '../../core/rng';
import { WE_LINES } from '../../content/text/weVoice';
import type { SimContext } from '../context';
import type { JournalEntry } from '../types';
import { WE_VOICE_SANITY } from './tuning';

const WE_VOICE_CHANCE = 0.55;

/** Writes an entry and announces it. The text must already be finished prose. */
export function writeJournal(ctx: SimContext, kind: JournalEntry['kind'], title: string, text: string): JournalEntry {
  const { state } = ctx;
  const id = state.journal.length;
  const entry: JournalEntry = {
    id, minute: Math.floor(state.clockMinutes), kind, title, text: withOtherVoice(ctx, id, text),
  };
  state.journal.push(entry);
  ctx.events.emit('journalWritten', { entryId: id });
  return entry;
}

/** At low sanity some entries end with a line their author did not mean to write. */
function withOtherVoice(ctx: SimContext, entryId: number, text: string): string {
  if (ctx.state.player.sanity > WE_VOICE_SANITY) return text;
  const rng = new Rng(mixSeeds(hashString(ctx.state.seed), entryId));
  return rng.chance(WE_VOICE_CHANCE) ? `${text}\n\n${rng.pick(WE_LINES)}` : text;
}

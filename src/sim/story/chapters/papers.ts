/** Papers that change hands, or turn up with something else, instead of being lain in wait for the player at some other place. */
import type { SimContext } from '../../context';
import { showCard } from '../cards';
import { flagSet } from '../flags';
import { writeJournal } from '../journal';
import { Slots, fill } from '../phrases';
import type { GroundId } from './layout';
import { tellingOf } from './telling';

/** Shows a paper of a chapter's and keeps it in the journal, as if it had been found. Once is enough, whoever else may have had it to give. */
export function handOver(ctx: SimContext, ground: GroundId, paper: number, slots: Slots): void {
  const { id, papers } = tellingOf(ctx, ground);
  const handedOver = `paperHanded:${id}:${paper}`;
  if (flagSet(ctx.state, handedOver)) return;
  ctx.state.flags[handedOver] = true;
  const { title, text } = papers[paper]!;
  writeJournal(ctx, 'lore', fill(title, slots), fill(text, slots));
  showCard(ctx, `paper:${ground}:${paper}`, { title, text }, slots);
}

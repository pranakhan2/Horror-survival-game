/** The order of the ring stones: how it is described, and what happens when it is known. */
import { STONES_QUEST } from '../../content/text/storyText';
import { glyphName } from '../../content/text/runes';
import type { SimContext } from '../context';
import { FLAGS, flagSet } from './flags';
import { storyQuest } from './fragments';
import { capitalise, fill, worldSlots } from './phrases';
import { compassDirection, devicesOfKind, siteById } from './places';
import { findQuest, objective, startQuest } from './quests/engine';

/** "First the Reed, on the north side; then the Eye, on the east side; ..." Always the true order. */
export function describeRuneOrder(ctx: SimContext): string {
  const ring = siteById(ctx, ctx.island.landmarks.standingStones);
  const stones = devicesOfKind(ctx, 'rune_stone');
  const parts = ctx.island.runeOrder.map((glyph, index) => {
    const stone = stones.find((s) => s.glyph === glyph);
    const side = stone ? `, on the ${compassDirection(ring.centre, stone.tile)} side` : '';
    const lead = index === 0 ? 'first' : index === ctx.island.runeOrder.length - 1 ? 'and last' : 'then';
    return `${lead} ${glyphName(glyph)}${side}`;
  });
  return capitalise(parts.join('; '));
}

/** The player now knows the order: keep it where it can be looked up. */
export function learnRuneOrder(ctx: SimContext): void {
  if (flagSet(ctx.state, FLAGS.runeOrderKnown)) return;
  ctx.state.flags[FLAGS.runeOrderKnown] = true;
  startStonesQuest(ctx);
}

/** The puzzle becomes a quest once the ring has been seen, or its order learned. */
export function startStonesQuest(ctx: SimContext): void {
  if (findQuest(ctx, 'main:stones') || flagSet(ctx.state, FLAGS.stonesBoon)) return;
  const slots = worldSlots(ctx);
  const stones = devicesOfKind(ctx, 'rune_stone');
  if (stones.length === 0) return;
  startQuest(ctx, storyQuest('main:stones', {
    title: STONES_QUEST.title, description: fill(STONES_QUEST.description, slots), done: STONES_QUEST.done,
    markerSiteId: ctx.island.landmarks.standingStones,
    // Every stone is marked activated together when the order comes right, so any one will serve.
    objectives: [objective('use_device', STONES_QUEST.objective, { targetId: stones[0]!.id })],
  }));
}

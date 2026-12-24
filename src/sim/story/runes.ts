/**
 * The stone circle. Its five signs must be touched in order; the order is learned one
 * sign at a time, the first from the uncle's desk and one more in each chapter.
 */
import { RUNE_CLUE, RUNE_ORDER_COMPLETE, STONES_QUEST } from '../../content/text/storyText';
import { glyphName } from '../../content/text/runes';
import type { SimContext } from '../context';
import { FLAGS, flagFor, flagSet } from './flags';
import { writeJournal } from './journal';
import { Slots, capitalise, fill, worldSlots } from './phrases';
import { compassDirection, devicesOfKind, siteById } from './places';
import { findQuest, objective, setStepProgress, startQuest } from './quests/engine';
import { storyQuest } from './quests/storyQuest';

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth'] as const;

/** Slots describing the sign at a position in the order: {ordinal} {glyph} {Glyph} {side} {sideAside}. */
export function runeSlots(ctx: SimContext, position: number): Slots {
  const glyph = ctx.island.runeOrder[position] ?? 0;
  const stone = devicesOfKind(ctx, 'rune_stone').find((candidate) => candidate.glyph === glyph);
  const ring = siteById(ctx, ctx.island.landmarks.standingStones);
  const side = stone ? `on the ${compassDirection(ring.centre, stone.tile)} side` : '';
  const name = glyphName(glyph);
  return {
    ordinal: ORDINALS[position] ?? 'next', glyph: name, Glyph: capitalise(name),
    side: side && `, ${side}`, sideAside: side && ` (it stands ${side} of the ring)`,
  };
}

/** "First the Reed, on the north side. Second the Eye, ..." Always the true order. */
export function describeRuneOrder(ctx: SimContext): string {
  return ctx.island.runeOrder.map((_, position) => {
    const { ordinal, glyph, side } = runeSlots(ctx, position) as Record<'ordinal' | 'glyph' | 'side', string>;
    return `${capitalise(ordinal)}, ${glyph}${side}`;
  }).join('. ');
}

export function runeCluesKnown(ctx: SimContext): number {
  return ctx.island.runeOrder.filter((_, position) => flagSet(ctx.state, flagFor.runeClue(position))).length;
}

/** The player learns which stone comes at one position. The last clue sets out the whole order. */
export function learnRuneClue(ctx: SimContext, position: number): void {
  const total = ctx.island.runeOrder.length;
  const flag = flagFor.runeClue(position);
  if (position >= total || flagSet(ctx.state, flag)) return;
  ctx.state.flags[flag] = true;
  const found = runeCluesKnown(ctx);
  const slots = { ...worldSlots(ctx), ...runeSlots(ctx, position), found: String(found), total: String(total) };
  writeJournal(ctx, 'lore', fill(RUNE_CLUE.title, slots), fill(RUNE_CLUE.text, slots));
  ctx.events.emit('log', { text: fill(RUNE_CLUE.log, slots), tone: 'story' });
  if (found === total) {
    ctx.state.flags[FLAGS.runeOrderKnown] = true;
    writeJournal(ctx, 'lore', RUNE_ORDER_COMPLETE.title, fill(RUNE_ORDER_COMPLETE.text, { ...slots, order: describeRuneOrder(ctx) }));
  }
  const quest = findQuest(ctx, 'main:stones');
  if (quest) setStepProgress(ctx, quest, 'clues', found);
}

/** The puzzle becomes a quest once the ring has been seen, or the desk has explained it. */
export function startStonesQuest(ctx: SimContext): void {
  if (findQuest(ctx, 'main:stones') || flagSet(ctx.state, FLAGS.stonesBoon)) return;
  const slots = worldSlots(ctx);
  const [stone] = devicesOfKind(ctx, 'rune_stone');
  if (!stone) return;
  const quest = startQuest(ctx, storyQuest('main:stones', {
    title: STONES_QUEST.title, description: fill(STONES_QUEST.description, slots), done: STONES_QUEST.done,
    steps: [
      { id: 'clues', siteId: null, objective: objective('search_container', STONES_QUEST.objectives[0], { count: ctx.island.runeOrder.length }) },
      // Every stone is marked activated together when the order comes right, so any one will serve.
      { id: 'touch', siteId: ctx.island.landmarks.standingStones, objective: objective('use_device', fill(STONES_QUEST.objectives[1], slots), { targetId: stone.id }) },
    ],
  }));
  setStepProgress(ctx, quest, 'clues', runeCluesKnown(ctx));
}

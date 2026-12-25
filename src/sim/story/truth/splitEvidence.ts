/** The facts that are divided between two chapters: the words of each half, and what happens when the second is laid by the first. */
import { SPLIT_BELIEF, SPLIT_BETWEEN, SPLIT_EVIDENCE, SplitEvidence, SplitTopic, halfMark, halfSlot } from '../../../content/story/splitEvidence';
import type { SimContext } from '../../context';
import { showCard } from '../cards';
import { dealOf } from '../deal';
import { writeJournal } from '../journal';
import { Slots, fill } from '../phrases';
import { hasMark, setMark } from '../scenes/marks';
import { evidenceSlots, learnNext } from './evidence';

const SPLIT_TOPICS = Object.keys(SPLIT_BETWEEN) as SplitTopic[];

function dealtHalves(ctx: SimContext, topic: SplitTopic): SplitEvidence {
  return SPLIT_EVIDENCE[topic][dealOf(ctx).truth[topic]]!;
}

/** The words of every half, for the chapters' texts. */
export function splitSlots(ctx: SimContext): Slots {
  const words = evidenceSlots(ctx);
  const slots: Slots = {};
  for (const topic of SPLIT_TOPICS) {
    const { halves } = dealtHalves(ctx, topic);
    for (const chapter of SPLIT_BETWEEN[topic]) {
      const half = halves[chapter]!;
      slots[halfSlot(topic, chapter, 'title')] = fill(half.title, words);
      slots[halfSlot(topic, chapter, 'text')] = fill(half.text, words);
    }
  }
  return slots;
}

/** Whenever the player has come by the second half of something, he sees what the first one meant. */
export function putHalvesTogether(ctx: SimContext): void {
  for (const topic of SPLIT_TOPICS) {
    const joined = `joined:${topic}`;
    if (hasMark(ctx, joined) || !SPLIT_BETWEEN[topic].every((chapter) => hasMark(ctx, halfMark(topic, chapter)))) continue;
    setMark(ctx, joined);
    const { together } = dealtHalves(ctx, topic);
    const slots = evidenceSlots(ctx);
    showCard(ctx, `together:${topic}`, together, slots);
    writeJournal(ctx, 'lore', fill(together.title, slots), fill(together.text, slots));
    learnNext(ctx, SPLIT_BELIEF[topic]);
  }
}

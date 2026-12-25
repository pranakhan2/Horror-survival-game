/**
 * What the player has reason to believe. Kept as one page of the journal that is written
 * again whenever something new is found, each belief with what it rests on.
 */
import { TRUTH_TOPICS, TruthTopic } from '../../../content/story/sceneTypes';
import { BELIEF_PAGE_OPENING, BELIEF_PAGE_TITLE, BETWEEN_TWO, CONCLUSIONS, Evidence, MotiveId, TOPIC_HEADINGS } from '../../../content/story/truthText';
import type { SimContext } from '../../context';
import { dealOf } from '../deal';
import { flagNumber } from '../flags';
import { writeJournal } from '../journal';
import { fill } from '../phrases';
import { evidenceFound, evidenceSlots, evidenceWords } from './evidence';

const PAGE_FLAG = 'story.beliefPage';
const WEIGHT = { whisper: 1, plain: 2 } as const;
/** How much has to point one way before it is written down as a belief. A person's name wants more than one witness. */
const ENOUGH: Record<TruthTopic, number> = { betrayer: 3, heir: 3, spoiling: 2, want: 2, fate: 2, hope: 2 };

/** The answers the evidence points to on a subject, and how strongly. */
function standings(ctx: SimContext, topic: TruthTopic): { answer: string; strength: number }[] {
  const strengths = new Map<string, number>();
  const { truth } = dealOf(ctx);
  let isSuspectCleared = false;
  for (const piece of evidenceFound(ctx)) {
    if (piece.topic !== topic) continue;
    if (piece.value === truth.herring && !piece.isFalse) isSuspectCleared = true;
    else strengths.set(answerOf(piece), (strengths.get(answerOf(piece)) ?? 0) + WEIGHT[piece.weight]);
  }
  if (isSuspectCleared) strengths.delete('suspect');
  return [...strengths].map(([answer, strength]) => ({ answer, strength })).sort((a, b) => b.strength - a.strength);
}

function answerOf(piece: Evidence): string {
  if (piece.topic !== 'betrayer') return piece.value;
  return piece.isFalse ? 'suspect' : 'betrayer';
}

/** The answer the player would give, or null while the evidence is thin or divided. */
export function beliefOn(ctx: SimContext, topic: TruthTopic): string | null {
  const [first, second] = standings(ctx, topic);
  return first && first.strength >= ENOUGH[topic] && first.strength > (second?.strength ?? 0) ? first.answer : null;
}

/** Whether the player has worked out the true answer. */
export function isBelieved(ctx: SimContext, topic: TruthTopic): boolean {
  const belief = beliefOn(ctx, topic);
  return belief !== null && belief !== 'suspect' && belief !== 'rumour';
}

export function rewriteBeliefs(ctx: SimContext): void {
  const text = beliefPage(ctx);
  const entry = ctx.state.journal[flagNumber(ctx.state, PAGE_FLAG, -1)];
  if (!entry) {
    ctx.state.flags[PAGE_FLAG] = writeJournal(ctx, 'lore', BELIEF_PAGE_TITLE, text).id;
    return;
  }
  entry.text = text;
  entry.minute = Math.floor(ctx.state.clockMinutes);
  ctx.events.emit('journalWritten', { entryId: entry.id });
}

function beliefPage(ctx: SimContext): string {
  const parts = TRUTH_TOPICS.flatMap((topic) => {
    const found = evidenceFound(ctx).filter((piece) => piece.topic === topic);
    if (found.length === 0) return [];
    const rests = found.map((piece) => {
      const { title, shows } = evidenceWords(ctx, piece);
      return `- ${title}: ${shows}.`;
    });
    return [`${TOPIC_HEADINGS[topic].heading.toUpperCase()}\n${beliefStatement(ctx, topic)}\n${rests.join('\n')}`];
  });
  return [BELIEF_PAGE_OPENING, ...parts].join('\n\n');
}

/** What the player would say he believes on a subject, in a sentence or two; or that he is not sure. */
export function beliefStatement(ctx: SimContext, topic: TruthTopic): string {
  const belief = beliefOn(ctx, topic);
  const slots = evidenceSlots(ctx);
  if (belief === null || belief === 'rumour') {
    const isDivided = topic === 'betrayer' && standings(ctx, topic).length > 1 && standings(ctx, topic)[0]!.strength >= ENOUGH.betrayer;
    return isDivided ? fill(BETWEEN_TWO, { one: slots.betrayer!, other: slots.suspect! }) : TOPIC_HEADINGS[topic].unsure;
  }
  if (topic === 'betrayer') return fill(belief === 'suspect' ? CONCLUSIONS.suspect : CONCLUSIONS.betrayer[dealOf(ctx).truth.motive as MotiveId], slots);
  if (topic === 'heir') return fill(CONCLUSIONS.heir, slots);
  return (CONCLUSIONS[topic] as Record<string, string>)[belief]!;
}

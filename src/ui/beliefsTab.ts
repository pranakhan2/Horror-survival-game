/**
 * The journal's page "What I believe": one entry for each question the player has come upon
 * evidence for, saying what he makes of it, how sure he is, and what it rests on.
 *
 * It shows only what the player could say for himself. Nothing here may be read from the
 * truth that the game was dealt, or the page would give it away.
 */
import { BELIEF_PAGE_TITLE, type Evidence, TOPIC_HEADINGS } from '../content/story/truthText';
import { TRUTH_TOPICS, type TruthTopic } from '../content/story/sceneTypes';
import type { SimContext } from '../sim/context';
import { hasMark } from '../sim/story/scenes/marks';
import { beliefOn } from '../sim/story/truth/beliefs';
import { evidenceFound, evidenceWords } from '../sim/story/truth/evidence';
import type { JournalMark, StoryJournalEntry, StoryJournalTab } from './storyPort';

/** The answer that false rumours share. The story never counts it as a belief. */
const RUMOUR = 'rumour';
/** What has to have happened for a belief to be certain, and how the page puts it. */
const PROOFS: Partial<Record<TruthTopic, { mark: string; words: string }>> = {
  betrayer: { mark: 'betrayer_confronted', words: 'Confirmed. I asked, and was told.' },
  spoiling: { mark: 'rite_ready', words: 'Confirmed. I have put it right at the desk.' },
  fate: { mark: 'named_the_hierophant', words: 'Confirmed. I told it, and it went.' },
};
const EMPTY_TEXT = 'Nothing yet. What you read, find and are told will be put together here.';

/** Returns a function giving the tab. It is asked for every frame, so the page is made again only when something has changed. */
export function createBeliefsTab(context: SimContext): () => StoryJournalTab {
  let version = '';
  let tab: StoryJournalTab | null = null;
  return () => {
    const found = evidenceFound(context);
    const current = [found.length, ...Object.values(PROOFS).map(({ mark }) => hasMark(context, mark))].join();
    if (tab === null || current !== version) {
      version = current;
      tab = beliefsTab(context, found);
    }
    return tab;
  };
}

function beliefsTab(context: SimContext, found: readonly Evidence[]): StoryJournalTab {
  const page = context.state.journal.find(({ title }) => title === BELIEF_PAGE_TITLE);
  return {
    id: 'beliefs', label: BELIEF_PAGE_TITLE, emptyText: EMPTY_TEXT, replacesEntryId: page?.id,
    groups: [{ entries: TRUTH_TOPICS.flatMap((topic) => {
      const pieces = found.filter((piece) => piece.topic === topic);
      return pieces.length > 0 ? [beliefEntry(context, topic, pieces, page?.text ?? '')] : [];
    }) }],
  };
}

function beliefEntry(context: SimContext, topic: TruthTopic, pieces: readonly Evidence[], page: string): StoryJournalEntry {
  const answer = beliefOn(context, topic);
  const belief = answer === RUMOUR ? null : answer;
  const { heading, unsure } = TOPIC_HEADINGS[topic];
  const mark = certainty(context, topic, belief);
  return {
    key: `${topic}:${pieces.length}:${mark.label}`,
    title: statementOn(page, heading) ?? unsure, subtitle: heading, text: '', mark,
    evidence: pieces.map((piece) => {
      const { title, shows } = evidenceWords(context, piece);
      return { key: `evidence:${piece.id}`, title, text: sentence(shows), mark: standing(topic, piece, belief, pieces) };
    }),
  };
}

function certainty(context: SimContext, topic: TruthTopic, belief: string | null): JournalMark {
  const proof = PROOFS[topic];
  if (proof && hasMark(context, proof.mark)) return { label: proof.words, tone: 'confirmed' };
  return belief === null ? { label: 'Not sure yet', tone: 'open' } : { label: 'I believe this, but have no proof', tone: 'open' };
}

/** How a piece stands beside what is believed: explained away, at odds with it, or neither. */
function standing(topic: TruthTopic, piece: Evidence, belief: string | null, pieces: readonly Evidence[]): JournalMark | undefined {
  if (topic === 'betrayer') {
    const isExplained = piece.isFalse && pieces.some((other) => !other.isFalse && other.value === piece.value);
    if (isExplained) return { label: 'Disproved', tone: 'disproved' };
    const isDefence = !piece.isFalse && pieces.some((other) => other.isFalse && other.value === piece.value);
    if (belief === null || isDefence) return undefined;
    return (belief === 'suspect') === (piece.isFalse === true) ? undefined : { label: 'Does not fit', tone: 'open' };
  }
  return belief === null || piece.value === belief ? undefined : { label: 'Does not fit', tone: 'open' };
}

/** The story writes its conclusions on a page of its own, under a heading in capitals: this finds the line beneath one. */
function statementOn(page: string, heading: string): string | undefined {
  const lines = page.split('\n');
  const at = lines.indexOf(heading.toUpperCase());
  return at < 0 ? undefined : lines[at + 1];
}

function sentence(words: string): string {
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}.`;
}

/**
 * What this playthrough was dealt: the truth of the island, who plays which part, which
 * version of each chapter is told and which small encounters lie in wait. Settled once,
 * at a new game, from the seed, and kept with the save as plain data in one story flag.
 */
import type { ChapterId } from '../../content/text/chapterText';
import type { RoleId } from '../../content/story/sceneTypes';
import type { FateId, HerringId, HopeId, MotiveId, SpoilingId, WantId } from '../../content/story/truthText';
import type { SimContext } from '../context';
import type { GameState } from '../types';

export interface IslandTruth {
  /** Who told the Order what the uncle meant to do, and why. */
  betrayerId: number;
  motive: MotiveId;
  /** Who is of the blood and hides it. */
  heirId: number;
  /** How the uncle spoiled the rite. */
  spoiling: SpoilingId;
  /** What the Hierophant wanted, and what became of him. */
  want: WantId;
  fate: FateId;
  /** What the uncle meant his nephew to do. */
  hope: HopeId;
  /** Somebody innocent who looks guilty, and of what. */
  suspectId: number;
  herring: HerringId;
}

/** Where a piece of evidence is to be come by: an interactable id, or a survivor id. */
export interface PlacedEvidence {
  id: string;
  by: 'note' | 'curio' | 'person';
  at: number;
}

export interface StoryDeal {
  truth: IslandTruth;
  cast: Partial<Record<RoleId, number>>;
  chapters: Record<ChapterId | 'radio', string>;
  encounters: string[];
  evidence: PlacedEvidence[];
}

const DEAL_FLAG = 'story.deal';
/** Reading the flag means parsing it; the last answer is kept beside the text it came from. */
const parsed = new WeakMap<GameState, { text: string; deal: StoryDeal }>();

export function rememberDeal(ctx: SimContext, deal: StoryDeal): void {
  ctx.state.flags[DEAL_FLAG] = JSON.stringify(deal);
}

export function hasDeal(ctx: SimContext): boolean {
  return typeof ctx.state.flags[DEAL_FLAG] === 'string';
}

/** What this game was dealt. */
export function dealOf(ctx: SimContext): StoryDeal {
  const text = ctx.state.flags[DEAL_FLAG];
  if (typeof text !== 'string') throw new Error('The story has not been dealt for this game');
  const known = parsed.get(ctx.state);
  if (known?.text === text) return known.deal;
  const deal = JSON.parse(text) as StoryDeal;
  parsed.set(ctx.state, { text, deal });
  return deal;
}

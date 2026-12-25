/** The puzzle card's side of a puzzle: what there is to go on, a whole answer entered at once, and what is kept of a wrong try. */
import { describe, expect, it } from 'vitest';
import { VARIANTS } from '../src/content/story/chapters/index';
import type { ChapterVariant } from '../src/content/story/chapters/variantTypes';
import { NUDGE_TITLE } from '../src/content/text/chapterText';
import { debugJumpTo, debugSetChapterVariant } from '../src/sim/story/index';
import { openClaim, solutionOf } from '../src/sim/story/chapters/examine';
import { chapterQuest } from '../src/sim/story/chapters/progress';
import { asWritten, puzzlesOf, versionOf } from '../src/sim/story/chapters/puzzles';
import { openStep } from '../src/sim/story/quests/engine';
import type { CurioClaim } from '../src/sim/story/chapters/curioClaims';
import { enterAnswer, puzzleAtHand } from '../src/ui/puzzleAtHand';
import { costInWords } from '../src/ui/panels/puzzleReplyCard';
import type { DeviceSpot } from '../src/world/types';
import { type StoryGame, enterHome, makeStoryIsland, startStoryGameOn, useThing } from './helpers/storyIsland';
import { arrange, playQuest, skipFirstFight } from './helpers/storyPlay';

const PUZZLED = VARIANTS.filter(({ chapter }) => chapter !== 'radio').flatMap((variant) => puzzlesOf(variant).map(({ id }) => [variant, id] as const));

/** Plays a telling as far as one of its puzzles, and puts the player's hand on it. */
function goTo(variant: ChapterVariant, stepId: string): { game: StoryGame; claim: CurioClaim } {
  const game = startStoryGameOn(makeStoryIsland('puzzle-card'), 'puzzle-card');
  skipFirstFight(game);
  enterHome(game);
  expect(debugSetChapterVariant(game.ctx, variant.id).ok).toBe(true);
  expect(debugJumpTo(game.ctx, `${variant.chapter}_started` as Parameters<typeof debugJumpTo>[1]).ok).toBe(true);
  const quest = chapterQuest(game.ctx, variant.chapter)!;
  playQuest(game, quest, () => {}, () => openStep(game.ctx, quest, stepId) !== undefined);
  const curio = game.ctx.island.interactables[openStep(game.ctx, quest, stepId)!.targetId!] as DeviceSpot;
  const claim = openClaim(game.ctx, curio)!;
  arrange(game, claim.step.when);
  useThing(game, curio.id);
  return { game, claim };
}

function trapOf({ ctx }: StoryGame, variant: ChapterVariant, { step }: CurioClaim, solution: readonly number[]): number[] {
  return asWritten(step.puzzle!, versionOf(ctx.island.seed, variant.id, step.id, step.puzzle!), solution);
}

describe('a puzzle in the hand', () => {
  it('comes with both of the things it is worked out from, by the time it is reached', () => {
    for (const [variant, stepId] of PUZZLED) {
      const { game } = goTo(variant, stepId);
      const puzzle = puzzleAtHand(game.ctx);
      expect(puzzle?.sources.map(({ text }) => text !== null), `${variant.id}/${stepId}`).toEqual([true, true]);
      expect(`${puzzle!.scene}${puzzle!.sources.map(({ text }) => text).join('')}`).not.toMatch(/\{\w+\}/);
    }
  }, 60000);

  it('keeps the reply to a wrong try, and says what it cost and which hint has been reached', () => {
    const [variant, stepId] = PUZZLED.find(([{ steps }, id]) => steps.some((step) => step.id === id && step.do === 'examine' && step.puzzle?.penalty !== undefined))!;
    const { game, claim } = goTo(variant, stepId);
    const solution = solutionOf(game.ctx, claim);
    const trap = trapOf(game, variant, claim, solution);
    const first = enterAnswer(game.ctx, trap);
    if (!first.ok || first.isSolved) throw new Error('It ought to have been wrong.');
    expect(first).toMatchObject({ hintsReached: 1, minutesLost: 10 });
    expect(first.sanityLost).toBeGreaterThan(0);
    expect(first.newHint).not.toBeNull();
    expect(first.lastTry.response).not.toContain(first.newHint!);

    const page = (): string => game.state.journal.find(({ title }) => title === NUDGE_TITLE.replace('{title}', claim.step.scene.title))!.text;
    expect(page()).toContain(first.lastTry.response);
    expect(puzzleAtHand(game.ctx)).toMatchObject({ lastTry: first.lastTry, hints: [first.newHint], entered: [] });

    const second = enterAnswer(game.ctx, trap);
    expect(second).toMatchObject({ isSolved: false, newHint: null, hintsReached: 1 });
    expect(page().split(first.lastTry.response)).toHaveLength(2);
    expect(enterAnswer(game.ctx, trap)).toMatchObject({ hintsReached: 2 });
    expect(puzzleAtHand(game.ctx)!.hints).toHaveLength(2);

    expect(enterAnswer(game.ctx, solution)).toEqual({ ok: true, isSolved: true });
    expect(puzzleAtHand(game.ctx)?.lastTry ?? null).toBeNull();
  });

  it('is nothing at all when there is none', () => {
    const { ctx } = startStoryGameOn(makeStoryIsland('puzzle-card'), 'puzzle-card');
    expect(puzzleAtHand(ctx)).toBeNull();
    expect(enterAnswer(ctx, [0, 1, 2]).ok).toBe(false);
  });

  it('has its cost told plainly', () => {
    expect(costInWords({ minutesLost: 10, sanityLost: 3 })).toBe('It cost you 10 minutes and a little sanity.');
    expect(costInWords({ minutesLost: 10, sanityLost: 0 })).toBe('It cost you 10 minutes.');
  });
});

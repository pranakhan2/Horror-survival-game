/** Every telling of every chapter, played through by the scripted player, with every answer to be found before it is wanted. */
import { describe, expect, it } from 'vitest';
import { VARIANTS } from '../src/content/story/chapters/index';
import type { ChapterVariant } from '../src/content/story/chapters/variantTypes';
import { CHAPTER_IDS, ChapterId } from '../src/content/text/chapterText';
import {
  availableStoryChoices, chooseStoryChoice, currentObjective, debugCompleteObjective, debugJumpTo, debugSetChapterVariant,
} from '../src/sim/story/index';
import { chapterLayouts, radioGround } from '../src/sim/story/chapters/layout';
import { claimedCurios } from '../src/sim/story/chapters/curioClaims';
import { openClaim, solutionOf } from '../src/sim/story/chapters/examine';
import { asTold } from '../src/sim/story/chapters/puzzles';
import { chapterQuest } from '../src/sim/story/chapters/progress';
import { startRadioQuest } from '../src/sim/story/ferry';
import { currentStepId, questTrack } from '../src/sim/story/quests/engine';
import { doorsBefore } from '../src/sim/story/rooms';
import { isInnerDoorOpen } from '../src/sim/queries';
import type { QuestState } from '../src/sim/types';
import type { DeviceSpot, IslandData } from '../src/world/types';
import { generateIsland } from '../src/worldgen/index';
import { allWriting, brokenLines, enterHome, give, makeStoryIsland, startStoryGameOn, StoryGame, useThing } from './helpers/storyIsland';
import { arrange, playQuest, skipFirstFight } from './helpers/storyPlay';

/** Begins a telling at its own chapter, as a player would find it. */
function begin(variant: ChapterVariant, island: IslandData, seed: string): { game: StoryGame; quest: QuestState } {
  const game = startStoryGameOn(island, seed);
  skipFirstFight(game);
  expect(debugSetChapterVariant(game.ctx, variant.id).ok).toBe(true);
  enterHome(game);
  if (variant.chapter === 'radio') {
    debugJumpTo(game.ctx, 'study_read');
    give(game, { item: 'ritual_fragment', quantity: 2 });
    startRadioQuest(game.ctx);
  } else debugJumpTo(game.ctx, `${variant.chapter as ChapterId}_started`);
  return { game, quest: chapterQuest(game.ctx, variant.chapter)! };
}

/** Whatever has to be got at next must not lie behind a door that is still shut. */
function expectWayOpen(game: StoryGame, quest: QuestState): void {
  const target = game.ctx.island.interactables[currentObjective(quest)?.targetId ?? -1];
  if (!target || !['use_device', 'search_container'].includes(currentObjective(quest)!.kind)) return;
  const shut = doorsBefore(game.ctx.island, target).filter(({ id }) => !isInnerDoorOpen(game.ctx.state, id));
  expect(shut, currentObjective(quest)!.description).toEqual([]);
}

function playThrough(variant: ChapterVariant, island: IslandData, seed: string, guardianWay?: 'spare'): StoryGame {
  const { game, quest } = begin(variant, island, seed);
  game.guardianWay = guardianWay;
  const steps = quest.objectives.length;
  game.ctx.events.on('questAdvanced', () => { if (quest.status === 'active') expectWayOpen(game, quest); });
  playQuest(game, quest);
  expect(steps, `${variant.id} is long enough`).toBeGreaterThanOrEqual(7);
  expect(brokenLines(allWriting(game)), variant.id).toEqual([]);
  return game;
}

describe('every telling', () => {
  it.each(VARIANTS.map((variant) => [variant.id, variant] as const))('%s can be played to its end, fighting or not', (_, variant) => {
    for (let i = 0; i < 4; i++) {
      const seed = `${variant.id}-${i}`;
      playThrough(variant, makeStoryIsland(seed), seed, i % 2 === 0 ? 'spare' : undefined);
    }
  });

  it.each(VARIANTS.map((variant) => [variant.id, variant] as const))('%s can be played on generated islands, through doors that open in time', (_, variant) => {
    for (const seed of ['rooms-1', 'rooms-2', 'rooms-3']) playThrough(variant, islandFor(seed), seed);
  }, 60_000);

  it.each(VARIANTS.map((variant) => [variant.id, variant] as const))('%s finds a curio of its own for every step that wants one', (_, variant) => {
    for (const seed of ['rooms-1', 'rooms-2', 'rooms-3']) {
      const { game } = begin(variant, islandFor(seed), seed);
      const claims = [...claimedCurios(game.ctx).values()].filter(({ ground }) => ground === variant.chapter);
      expect(claims.map(({ step }) => step.id)).toEqual(variant.steps.filter((step) => step.do === 'examine').map(({ id }) => id));
      expect(claims.filter(({ step, curio }) => !step.looks.includes(curio.look!)).length, `${variant.id} on ${seed}: things that do not suit`).toBeLessThanOrEqual(1);
    }
  });
});

describe('every puzzle', () => {
  const puzzled = VARIANTS.flatMap((variant) => variant.steps.flatMap((step) => (step.do === 'examine' && step.puzzle ? [[`${variant.id}/${step.id}`, variant, step.id] as const] : [])));

  it.each(puzzled)('%s can be answered from what has been read by then, is forgiving, and in the end gives a nudge', (_, variant, stepId) => {
    for (let i = 0; i < 3; i++) {
      const seed = `${variant.id}-puzzle-${i}`;
      const { game, quest } = begin(variant, makeStoryIsland(seed), seed);
      for (let turn = 0; turn < 40 && currentStepId(game.ctx, quest) !== stepId; turn++) debugCompleteObjective(game.ctx, quest.id);
      const curio = game.ctx.island.interactables[currentObjective(quest)!.targetId!] as DeviceSpot;
      const claim = openClaim(game.ctx, curio)!;
      arrange(game, claim.step.when);
      useThing(game, curio.id);
      const puzzle = claim.step.puzzle!;
      const solution = solutionOf(game.ctx, claim);
      expect(new Set(puzzle.options).size).toBe(puzzle.options.length);
      const known = allWriting(game).join('\n').toLowerCase();
      for (const option of solution) expect(known, `${variant.id}/${stepId}: ${asTold(puzzle, option)}`).toContain(asTold(puzzle, option).toLowerCase());
      const enter = (options: readonly number[]): void => {
        for (const option of options) chooseStoryChoice(game.ctx, availableStoryChoices(game.ctx).find(({ id }) => id.startsWith('puzzle:') && id.endsWith(`:${option}`))!.id);
      };
      const wrong = solution.map((option) => (option + 1) % puzzle.options.length);
      for (let tries = 0; tries < 3; tries++) enter(wrong);
      expect(currentStepId(game.ctx, quest)).toBe(stepId);
      const nudge = game.state.journal.at(-1)!.text.toLowerCase();
      for (const option of solution) expect(nudge).toContain(asTold(puzzle, option).toLowerCase());
      enter(solution);
      expect(currentStepId(game.ctx, quest)).not.toBe(stepId);
    }
  });
});

const known = new Map<string, IslandData>();
function islandFor(seed: string): IslandData {
  const island = known.get(seed) ?? generateIsland(seed);
  known.set(seed, island);
  return island;
}

it('lays the chapters and the mast out on one ground each', () => {
  const island = islandFor('rooms-1');
  expect(chapterLayouts(island).map(({ id }) => id)).toEqual([...CHAPTER_IDS]);
  const papers = [...chapterLayouts(island), radioGround(island)].flatMap(({ notes }) => notes.map(({ id }) => id));
  expect(new Set(papers).size).toBe(papers.length);
  const { quest, game } = begin(VARIANTS.find(({ chapter }) => chapter === 'radio')!, island, 'rooms-1');
  expect(questTrack(game.ctx, quest).length).toBe(quest.objectives.length);
});

/** Every telling of every chapter, played through by the scripted player, with every answer to be found before it is wanted. */
import { describe, expect, it } from 'vitest';
import { VARIANTS } from '../src/content/story/chapters/index';
import { AFTERWORDS, LONG_AFTERWARDS } from '../src/content/story/chapters/afterwards';
import type { ChapterVariant, Puzzle, PuzzleVersion } from '../src/content/story/chapters/variantTypes';
import { CHAPTER_IDS, ChapterId, NUDGE_TITLE } from '../src/content/text/chapterText';
import {
  availableStoryChoices, chooseStoryChoice, debugJumpTo, debugSetChapterVariant, enterAnswer, getDialogue, openStepsOf, puzzleAtHand,
} from '../src/sim/story/index';
import { Ground, chapterLayouts, radioGround } from '../src/sim/story/chapters/layout';
import { CurioClaim, chapterClaims } from '../src/sim/story/chapters/curioClaims';
import { openClaim, solutionOf } from '../src/sim/story/chapters/examine';
import { answerTo, asTold, asWritten, puzzlesOf, reasoningOf, versionOf } from '../src/sim/story/chapters/puzzles';
import { chapterQuest } from '../src/sim/story/chapters/progress';
import { longAfterwards, marksLeftBy, seeWhatCameOfIt } from '../src/sim/story/chapters/afterwards';
import { chapterSlots } from '../src/sim/story/chapters/steps';
import { startRadioQuest } from '../src/sim/story/ferry';
import { fill, listInProse } from '../src/sim/story/phrases';
import { openStep, openSteps, questTrack } from '../src/sim/story/quests/engine';
import { WRONG_TRIES_BEFORE_HINTS } from '../src/sim/story/tuning';
import type { QuestState } from '../src/sim/types';
import type { DeviceSpot, IslandData } from '../src/world/types';
import { generateIsland } from '../src/worldgen/index';
import { allWriting, brokenLines, enterHome, give, makeStoryIsland, startStoryGameOn, StoryGame, useThing, walkTo } from './helpers/storyIsland';
import { arrange, canWalkTo, playQuest, skipFirstFight, spotOf } from './helpers/storyPlay';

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

function playThrough(variant: ChapterVariant, island: IslandData, seed: string, guardianWay?: 'spare', onFoot = false): StoryGame {
  const { game, quest } = begin(variant, island, seed);
  game.guardianWay = guardianWay;
  const steps = quest.objectives.length;
  playQuest(game, quest, (step) => {
    const spot = spotOf(game, step);
    if (spot && onFoot) expect(canWalkTo(game, spot), `${seed}: ${step.description}`).toBe(true);
  });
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

  it.each(VARIANTS.map((variant) => [variant.id, variant] as const))('%s can be walked by a person on generated islands, through doors that open in time', (_, variant) => {
    for (const seed of ['rooms-1', 'rooms-2', 'rooms-3', 'rooms-4', 'rooms-5', 'rooms-6']) playThrough(variant, islandFor(seed), seed, undefined, true);
  }, 60_000);

  it.each(VARIANTS.map((variant) => [variant.id, variant] as const))('%s finds a curio of its own for every step that wants one', (_, variant) => {
    for (const seed of ['rooms-1', 'rooms-2', 'rooms-3']) {
      const { game } = begin(variant, islandFor(seed), seed);
      const claims = chapterClaims(game.ctx).filter(({ ground }) => ground === variant.chapter);
      expect(claims.map(({ step }) => step.id).sort()).toEqual(variant.steps.filter((step) => step.do === 'examine').map(({ id }) => id).sort());
      expect(claims.filter(({ step, curio }) => !step.looks.includes(curio.look!)).length, `${variant.id} on ${seed}: things that do not suit`).toBeLessThanOrEqual(1);
    }
  });
});

describe('the parts of a chapter', () => {
  it.each(VARIANTS.map((variant) => [variant.id, variant] as const))('%s may be gone through in any order that its parts allow', (_, variant) => {
    // The journal's own order is what every other test goes by. This is the other way about.
    const seed = `${variant.id}-order`;
    const { game, quest } = begin(variant, makeStoryIsland(seed), seed);
    let mostAtOnce = 0;
    playQuest(game, quest, () => { mostAtOnce = Math.max(mostAtOnce, openSteps(game.ctx, quest).length); }, undefined, 'last');
    expect(quest.status).toBe('completed');
    if (variant.chapter !== 'radio') expect(mostAtOnce).toBeGreaterThan(2);
    expect(brokenLines(allWriting(game))).toEqual([]);
  });
});

describe('one conversation', () => {
  it('serves for everything it was wanted for, and is not gone through again', () => {
    let twice = 0;
    for (const variant of VARIANTS.filter(({ chapter }) => chapter !== 'radio')) {
      const seed = `${variant.id}-talk`;
      const { game, quest } = begin(variant, makeStoryIsland(seed), seed);
      const { ctx, state } = game;
      const asks = (id: number): number => openSteps(ctx, quest).filter(({ step }) => step.kind === 'talk_to' && step.targetId === id).length;
      const callOn = (id: number): string[] => {
        const pages = state.journal.length;
        walkTo(game, state.survivors.find((survivor) => survivor.id === id)!.tile);
        getDialogue(ctx, id);
        return state.journal.slice(pages).map(({ title, text }) => `${title}\n${text}`);
      };
      playQuest(game, quest, () => {}, () => {
        const person = state.survivors.find(({ id }) => asks(id) > 1);
        if (!person) return false;
        twice++;
        const wanted = openSteps(ctx, quest).filter(({ step }) => step.targetId === person.id && step.kind === 'talk_to');
        const heard = callOn(person.id);
        expect(heard.length).toBeGreaterThanOrEqual(wanted.length);
        for (const { step } of wanted) expect(step.done, `${variant.id}: ${step.description}`).toBe(true);
        const again = callOn(person.id);
        expect(again.filter((page) => heard.includes(page)), variant.id).toEqual([]);
        return true;
      }, 'last');
    }
    expect(twice, 'it did come up').toBeGreaterThan(0);
  });

  it('is not repeated in a game saved when only the first of the steps was ticked', () => {
    const variant = VARIANTS[0]!;
    const { game, quest } = begin(variant, makeStoryIsland('old-talk'), 'old-talk');
    playQuest(game, quest, () => {}, () => openSteps(game.ctx, quest).some(({ step }) => step.kind === 'talk_to'));
    const { step } = openSteps(game.ctx, quest).find((open) => open.step.kind === 'talk_to')!;
    getDialogue(game.ctx, step.targetId!);
    Object.assign(step, { progress: 0, done: false });
    const pages = game.state.journal.length;
    getDialogue(game.ctx, step.targetId!);
    expect(step.done).toBe(true);
    expect(game.state.journal.slice(pages).filter(({ kind }) => kind === 'lore')).toEqual([]);
  });
});

describe('what the interface may ask of a puzzle', () => {
  it('shows only what has been come by, and changes nothing by being asked', () => {
    const variant = VARIANTS.find((candidate) => puzzlesOf(candidate).length > 0)!;
    const [step] = puzzlesOf(variant);
    const { game } = goToPuzzle(variant, step!.id, 'asked-of');
    const before = JSON.stringify(game.state);
    const puzzle = puzzleAtHand(game.ctx)!;
    expect(JSON.stringify(game.state)).toBe(before);
    expect(puzzle).toMatchObject({ costsSanity: true, hints: [], lastTry: null, entered: [] });
    expect(puzzle.sources.map(({ text }) => text !== null)).toEqual([true, true]);
    game.state.journal = [];
    expect(puzzleAtHand(game.ctx)!.sources[0]).toMatchObject({ kind: 'written', text: null });
  });

  it('takes a whole answer, and keeps what came of a wrong one', () => {
    const variant = VARIANTS.find((candidate) => puzzlesOf(candidate).length > 0)!;
    const [step] = puzzlesOf(variant);
    const { game, claim } = goToPuzzle(variant, step!.id, 'entered-whole');
    const solution = solutionOf(game.ctx, claim);
    const mistake = [...solution].reverse();
    expect(enterAnswer(game.ctx, solution.slice(1)).ok).toBe(false);
    const reply = enterAnswer(game.ctx, mistake);
    if (!reply.ok || reply.isSolved) throw new Error('It ought to have been wrong.');
    expect(reply).toMatchObject({ hintsReached: 1, minutesLost: 10 });
    expect(reply.sanityLost).toBeGreaterThan(0);
    expect(puzzleAtHand(game.ctx)).toMatchObject({ lastTry: reply.lastTry, hints: [reply.newHint] });
    expect(game.state.journal.filter(({ text }) => text.includes(reply.lastTry.response))).toHaveLength(1);
    expect(enterAnswer(game.ctx, solution)).toEqual({ ok: true, isSolved: true });
    expect(puzzleAtHand(game.ctx)).toBeNull();
  });

  it('gives every open step of a chapter with its place, the nearest first', () => {
    const variant = VARIANTS[0]!;
    const { game, quest } = begin(variant, makeStoryIsland('open-steps'), 'open-steps');
    const steps = openStepsOf(game.ctx, quest);
    expect(new Set(steps.map(({ objective }) => objective))).toEqual(new Set(openSteps(game.ctx, quest).map(({ step }) => step)));
    expect(steps.every(({ place }) => place !== null)).toBe(true);
    expect(steps.map(({ distance }) => distance)).toEqual(steps.map(({ distance }) => distance).sort((a, b) => a - b));
  });
});

describe('every choice', () => {
  const choices = VARIANTS.flatMap((variant) => [
    ...variant.steps.flatMap((step) => (step.do === 'examine' && step.answers ? [[`${variant.id}/${step.id}`, step.answers] as const] : [])),
    ...(variant.guardian ? [[`${variant.id}/guardian`, variant.guardian.answers] as const] : []),
  ]);
  const everything = JSON.stringify(VARIANTS);
  const isReadLater = (mark: string): boolean => [`{"is":"marked","mark":"${mark}"`, `{"is":"unmarked","mark":"${mark}"`].some((condition) => everything.includes(condition));
  const comesBack = (mark: string): boolean => AFTERWORDS[mark] !== undefined || LONG_AFTERWARDS[mark] !== undefined || isReadLater(mark);

  it('comes back later, and in a way of its own for each answer', () => {
    for (const [where, answers] of choices) {
      const left = answers.map(({ effects }) => (effects ?? []).flatMap((effect) => (effect.does === 'mark' ? [effect.mark] : [])));
      expect(new Set(left.map((marks) => marks.join())).size, `${where}: two answers come to the same thing`).toBe(answers.length);
      expect(left.flat().filter((mark) => !comesBack(mark)), where).toEqual([]);
    }
  });

  it('is what the afterwords are about', () => {
    const left = new Set(VARIANTS.flatMap(marksLeftBy));
    expect([...Object.keys(AFTERWORDS), ...Object.keys(LONG_AFTERWARDS)].filter((mark) => !left.has(mark))).toEqual([]);
  });

  it.each(VARIANTS.map((variant) => [variant.id, variant] as const))('in %s is written up some mornings after, and only once', (_, variant) => {
    const seed = `${variant.id}-after`;
    const game = playThrough(variant, makeStoryIsland(seed), seed, 'spare');
    const expected = marksLeftBy(variant).filter((mark) => AFTERWORDS[mark] && game.state.flags[`mark:${mark}`] === true);
    const pages = (): string[] => game.state.journal.map(({ title }) => title);
    expect(expected.filter((mark) => pages().includes(AFTERWORDS[mark]!.title))).toEqual([]);
    // The chapters before this one have things to come back too.
    for (let morning = 0; morning < 30; morning++) seeWhatCameOfIt(game.ctx);
    for (const mark of expected) expect(pages().filter((title) => title === AFTERWORDS[mark]!.title), mark).toHaveLength(1);
    expect(brokenLines(allWriting(game))).toEqual([]);
    const closing = marksLeftBy(variant).find((mark) => LONG_AFTERWARDS[mark] && game.state.flags[`mark:${mark}`] === true);
    expect(closing === undefined).toBe(variant.chapter === 'radio');
    if (closing) expect(longAfterwards(game.ctx)).toContain(LONG_AFTERWARDS[closing]);
  });
});

describe('every puzzle', () => {
  const puzzled = VARIANTS.flatMap((variant) => puzzlesOf(variant).map((step) => [`${variant.id}/${step.id}`, variant, step] as const));

  it.each(puzzled)('%s is reasoned out in more than one way, from what has been come by when it is reached', (_, variant, step) => {
    const isWoven = step.thread !== undefined;
    expect(step.puzzle.versions.length).toBeGreaterThanOrEqual(isWoven ? 1 : 2);
    expect(new Set(step.puzzle.versions.map(({ flaw }) => flaw)).size).toBe(step.puzzle.versions.length);
    for (const version of step.puzzle.versions) {
      const seed = seedDealing(variant, step, version);
      const { game, claim } = goToPuzzle(variant, step.id, seed);
      const { ctx } = game;
      const reasoning = reasoningOf(ctx.island.seed, variant.id, step);
      const known = allWriting(game).join('\n');
      const names = chapterSlots(ctx, groundOf(ctx.island, variant));
      for (const source of [reasoning.written, reasoning.seen, reasoning.heard?.text]) {
        if (source) expect(known.toLowerCase(), `${seed}: ${source.slice(0, 60)}`).toContain(fill(source, names).toLowerCase());
      }
      expect(reasoning.seen ?? reasoning.heard, 'something besides the paper').toBeDefined();
      const solution = solutionOf(ctx, claim);
      expect(ordersThatFit(step.puzzle, reasoning, seed, variant.id, step.id)).toEqual([solution]);
    }
  });

  it.each(puzzled)('%s answers the obvious mistake with a clue, gives way in three stages, and is never shut', (_, variant, step) => {
    for (const version of step.puzzle.versions) {
      const seed = seedDealing(variant, step, version);
      const { game, claim, quest } = goToPuzzle(variant, step.id, seed);
      const { ctx } = game;
      const { puzzle } = step;
      expect(new Set(puzzle.options).size).toBe(puzzle.options.length);
      const reasoning = reasoningOf(ctx.island.seed, variant.id, step);
      const names = chapterSlots(ctx, groundOf(ctx.island, variant));
      const solution = solutionOf(ctx, claim);
      const mistake = asWritten(puzzle, reasoning, solution);
      expect(mistake).not.toEqual(solution);
      for (const text of [reasoning.trap, ...reasoning.hints]) expect(text).not.toMatch(/\{(said|true|odd|right|used)/i);
      const page = (): string => game.state.journal.find(({ title }) => title === fill(NUDGE_TITLE, { title: fill(step.scene.title, names) }))?.text ?? '';
      const before = game.state.clockMinutes;
      const calmBefore = game.state.player.sanity;
      const stages = [reasoning.hints[0], reasoning.hints[1], puzzle.nudge].map((hint) => fill(hint, names));
      for (let tries = 1; tries <= WRONG_TRIES_BEFORE_HINTS[2]; tries++) {
        enter(game, mistake);
        expect(game.incidents.at(-1)!.text.startsWith(fill(reasoning.trap, names))).toBe(true);
        const stage = WRONG_TRIES_BEFORE_HINTS.filter((patience) => patience <= tries).length;
        stages.forEach((hint, index) => expect(page().includes(hint), `hint ${index + 1} after ${tries}`).toBe(index < stage));
        const reply = fill(reasoning.trap, names);
        expect(page().startsWith('I tried this: '), 'the reply heads the page').toBe(true);
        expect(page().split(reply), 'and is there once').toHaveLength(2);
        const newHint = WRONG_TRIES_BEFORE_HINTS.some((patience) => patience === tries) ? stages[stage - 1]! : null;
        if (newHint) expect(page().slice(page().indexOf(reply) + reply.length).trimStart().startsWith(newHint)).toBe(true);
      }
      expect(game.state.clockMinutes).toBeGreaterThan(before);
      expect(game.state.player.sanity, 'it costs a little calm').toBeLessThan(calmBefore);
      for (const option of solution) expect(page().toLowerCase()).toContain(asTold(puzzle, option).toLowerCase());
      expect(openStep(ctx, quest, step.id)).toBeDefined();
      enter(game, solution);
      expect(openStep(ctx, quest, step.id)).toBeUndefined();
    }
  });
});

type PuzzleStep = ReturnType<typeof puzzlesOf>[number];

const groundOf = (island: IslandData, { chapter }: ChapterVariant): Ground => chapterLayouts(island).find(({ id }) => id === chapter) ?? radioGround(island);

/** A game in which a puzzle is to be reasoned out in one particular way. */
function seedDealing(variant: ChapterVariant, step: PuzzleStep, version: PuzzleVersion): string {
  for (let number = 0; number < 200; number++) {
    const seed = `${variant.id}-puzzle-${number}`;
    if (versionOf(makeStoryIsland(seed).seed, variant.id, step.id, step.puzzle) === version) return seed;
  }
  throw new Error(`${variant.id}/${step.id} is never reasoned out by way of ${version.flaw}`);
}

/** Does whatever comes before a puzzle in the order the journal suggests, and then looks at the thing itself. */
function goToPuzzle(variant: ChapterVariant, stepId: string, seed: string): { game: StoryGame; quest: QuestState; claim: CurioClaim } {
  const { game, quest } = begin(variant, makeStoryIsland(seed), seed);
  playQuest(game, quest, () => {}, () => openStep(game.ctx, quest, stepId) !== undefined);
  const curio = game.ctx.island.interactables[openStep(game.ctx, quest, stepId)!.targetId!] as DeviceSpot;
  const claim = openClaim(game.ctx, curio)!;
  expect(claim.step.id).toBe(stepId);
  arrange(game, claim.step.when);
  useThing(game, curio.id);
  return { game, quest, claim };
}

function enter(game: StoryGame, options: readonly number[]): void {
  for (const option of options) chooseStoryChoice(game.ctx, availableStoryChoices(game.ctx).find(({ id }) => id.startsWith('puzzle:') && id.endsWith(`:${option}`))!.id);
}

/**
 * Every order that agrees with both the paper and whatever sets it right, found as a careful player would find it: from which
 * things the second source names, and never from the answer. There had better be exactly one.
 */
function ordersThatFit(puzzle: Puzzle, version: PuzzleVersion, seed: string, variantId: string, stepId: string): number[][] {
  const evidence = [version.seen, version.heard?.text].join(' ').toLowerCase();
  const isNamed = (option: number): boolean => new RegExp(`(^|[^a-z])${asTold(puzzle, option).toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(evidence);
  const written = asWritten(puzzle, version, answerTo(makeStoryIsland(seed).seed, variantId, stepId, puzzle));
  const named = puzzle.options.map((_, option) => option).filter(isNamed);
  switch (version.flaw) {
    case 'swapped':
      if (/\d{4}, by/.test(version.written)) return [byTheRightTime(version.written, evidence, written)];
      if (named.length === 1) return [atItsMonth(evidence, named[0]!, written)];
      // Just the two that have changed places are spoken of, and they stand side by side.
      expect(named).toHaveLength(2);
      return written.slice(1).flatMap((option, index) => (named.includes(option) && named.includes(written[index]!)
        ? [written.map((other, position) => (position === index ? option : position === index + 1 ? written[index]! : other))] : []));
    case 'backwards':
      expect(named.every((option) => option === written.at(-1) || option === written[0])).toBe(true);
      expect(named.length).toBeLessThanOrEqual(1);
      return [[...written].reverse()];
    case 'late':
      expect(named).toHaveLength(1);
      return written.flatMap((option, index) => (option === named[0] ? [[...written.slice(index), ...written.slice(0, index)]] : []));
    case 'stranger': {
      const belonging = combinations(puzzle.options.map((_, option) => option), written.length)
        .find((options) => evidence.includes(listInProse(options.map((option) => asTold(puzzle, option))).toLowerCase()));
      if (belonging) {
        const [pushedOut, ...others] = belonging.filter((option) => !written.includes(option));
        expect(others).toEqual([]);
        return [written.map((option) => (belonging.includes(option) ? option : pushedOut!))];
      }
      const unused = puzzle.options.map((_, option) => option).filter((option) => !written.includes(option));
      const missing = unused.length === 1 ? unused[0] : unused.find((option) => named.includes(option));
      expect(missing).toBeDefined();
      return written.filter(isNamed).map((stranger) => written.map((option) => (option === stranger ? missing! : option)));
    }
    case 'scattered': {
      const rules = [...version.rules!.written, ...version.rules!.other];
      const places = written.map((_, index) => index + 1);
      const orders = orderings(places).filter((order) => rules.every(([first, second]) => order.indexOf(first) < order.indexOf(second)));
      return orders.map((order) => order.map((place) => written[version.names!.indexOf(place)]!));
    }
  }
}

/** Farrow's watch was eleven minutes fast, and the ship's clock was right. */
function byTheRightTime(written: string, evidence: string, options: readonly number[]): number[] {
  expect(evidence).toContain('eleven minutes fast');
  const times = [...written.matchAll(/(\d\d)(\d\d), by (the ship's clock|Lt\. F\.'s watch):/g)]
    .map(([, hours, minutes, clock]) => Number(hours) * 60 + Number(minutes) - (clock!.startsWith('Lt') ? 11 : 0));
  return options.map((option, index) => ({ option, time: times[index]! })).sort((a, b) => a.time - b.time).map(({ option }) => option);
}

/** Somebody knows the month in which one of the things was asked, and it's not the month that the paper gives. */
function atItsMonth(evidence: string, option: number, written: readonly number[]): number[] {
  const place = ['june', 'july', 'august', 'september'].findIndex((month) => evidence.includes(month));
  return written.map((other, position) => (position === place ? option : other === option ? written[place]! : other));
}

function combinations(items: readonly number[], howMany: number): number[][] {
  if (howMany === 0) return [[]];
  return items.flatMap((item, index) => combinations(items.slice(index + 1), howMany - 1).map((rest) => [item, ...rest]));
}

function orderings(items: readonly number[]): number[][] {
  if (items.length === 0) return [[]];
  return items.flatMap((item) => orderings(items.filter((other) => other !== item)).map((rest) => [item, ...rest]));
}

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

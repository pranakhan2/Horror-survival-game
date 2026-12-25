/** What one part of the story does to another: halves of the truth, aftermaths, follow-ups, and what the interface may ask. */
import { describe, expect, it } from 'vitest';
import { NAMED_AFTERWARDS, REMEMBERED } from '../src/content/story/aftermath';
import { makeNoise } from '../src/sim/gameplay/noise';
import { noticesPlayer } from '../src/sim/gameplay/monsterSenses';
import { spawnMonster } from '../src/sim/gameplay/monsters';
import { PLAYER_START, createTestGame } from './helpers/gameplayFixture';
import { VARIANTS } from '../src/content/story/chapters/index';
import { ENCOUNTERS, encounterById } from '../src/content/story/encounters/index';
import { ROLE_ARCS } from '../src/content/story/roles/index';
import { ROLE_IDS } from '../src/content/story/sceneTypes';
import { SPLIT_BETWEEN, SplitTopic, halfMark } from '../src/content/story/splitEvidence';
import { FATE_IDS } from '../src/content/story/truthText';
import {
  availableStoryChoices, beliefStatement, chooseStoryChoice, currentObjective, debugCompleteObjective, debugJumpTo, isCurioLookedAt, sceneWaiting, favourWaiting, chooseDialogueOption, getDialogue,
} from '../src/sim/story/index';
import { chapterQuest } from '../src/sim/story/chapters/progress';
import { dealOf, rememberDeal } from '../src/sim/story/deal';
import { devicesOfKind } from '../src/sim/story/places';
import { currentStepId } from '../src/sim/story/quests/engine';
import { hasMark, setMark } from '../src/sim/story/scenes/marks';
import { nextScene } from '../src/sim/story/scenes/roleScenes';
import { holderOf, isAbout } from '../src/sim/story/scenes/sceneSlots';
import { learnNext } from '../src/sim/story/truth/evidence';
import { splitSlots } from '../src/sim/story/truth/splitEvidence';
import {
  allWriting, brokenLines, enterHome, give, goToSite, passTime, settleIn, startStoryGame, StoryGame, useDevice, useThing, walkTo,
} from './helpers/storyIsland';
import { skipFirstFight } from './helpers/storyPlay';

const CHAPTER_PLACES = ['lighthouse', 'church', 'shipwreck', 'marsh_shrine'];

/** Completes a chapter's steps by decree until it comes to the one named. */
function bringTo(game: StoryGame, chapter: 'light' | 'wreck', stepId: string): void {
  debugJumpTo(game.ctx, `${chapter}_started`);
  const quest = chapterQuest(game.ctx, chapter)!;
  for (let i = 0; i < 80 && currentStepId(game.ctx, quest) !== stepId; i++) debugCompleteObjective(game.ctx, quest.id);
  expect(currentStepId(game.ctx, quest)).toBe(stepId);
}

describe('a truth in two halves', () => {
  it.each(Object.keys(SPLIT_BETWEEN) as SplitTopic[])('%s is understood when the second half is found, in either order', (topic) => {
    for (const order of [[0, 1], [1, 0]] as const) {
      const game = startStoryGame(`halves-${topic}`);
      settleIn(game);
      skipFirstFight(game);
      const [first, second] = order.map((index) => SPLIT_BETWEEN[topic][index]!) as [never, never];
      setMark(game.ctx, halfMark(topic, first));
      passTime(game, 5);
      expect(hasMark(game.ctx, `joined:${topic}`)).toBe(false);
      setMark(game.ctx, halfMark(topic, second));
      passTime(game, 5);
      expect(hasMark(game.ctx, `joined:${topic}`)).toBe(true);
      expect(brokenLines([...allWriting(game), ...Object.values(splitSlots(game.ctx)).map(String)])).toEqual([]);
    }
  });

  it('has its two halves in the two chapters, in every telling of them', () => {
    for (const [topic, chapters] of Object.entries(SPLIT_BETWEEN)) {
      for (const chapter of chapters) {
        for (const variant of VARIANTS.filter((candidate) => candidate.chapter === chapter)) {
          expect(variant.steps.map(({ id }) => id), variant.id).toContain(`${chapter}_${topic}`);
        }
      }
    }
  });
});

describe('a chapter', () => {
  it('has no two steps of the same name, however its threads are woven', () => {
    for (const { id, steps } of VARIANTS) expect(new Set(steps.map((step) => step.id)).size, id).toBe(steps.length);
  });

  it('has to be lived through to its end before the last act opens', () => {
    const game = startStoryGame('living-it-through');
    bringTo(game, 'light', 'piece');
    const quest = chapterQuest(game.ctx, 'light')!;
    const piece = currentObjective(quest)!.targetId!;
    game.state.interactables[piece] = { ...game.state.interactables[piece], opened: true } as never;
    give(game, { item: 'ritual_fragment', quantity: 4 });
    debugCompleteObjective(game.ctx, quest.id);
    passTime(game, 5);
    expect(quest.status).toBe('active');
    expect(game.state.storyteller.mainStoryStage).toBe('gathering');
    for (let i = 0; i < 40 && quest.status === 'active'; i++) debugCompleteObjective(game.ctx, quest.id);
    passTime(game, 5);
    expect(game.state.storyteller.mainStoryStage).toBe('the_choice');
  });

  it('goes on without somebody who has left the island for good', () => {
    const game = startStoryGame('gone-for-good');
    debugJumpTo(game.ctx, 'light_started');
    const quest = chapterQuest(game.ctx, 'light')!;
    for (let i = 0; i < 80 && currentObjective(quest)?.kind !== 'talk_to'; i++) debugCompleteObjective(game.ctx, quest.id);
    const step = currentStepId(game.ctx, quest);
    const person = game.state.survivors.find(({ id }) => id === currentObjective(quest)!.targetId)!;
    person.tile = { x: -1, y: -1 };
    passTime(game, 5);
    expect(currentStepId(game.ctx, quest)).not.toBe(step);
  });
});

describe('the debug tools', () => {
  it('join the seal whatever is in the pack, or say that they could not', () => {
    const game = startStoryGame('full-pack');
    settleIn(game);
    for (let i = 0; i < 60; i++) game.state.player.inventory.push({ item: 'scrap_metal', quantity: 1 });
    const result = debugJumpTo(game.ctx, 'seal_assembled');
    expect(result.ok).toBe(game.state.flags.seal_assembled === true);
  });

  it('never leave a guardian standing there without the card that says what it is', () => {
    const game = startStoryGame('guardian-card');
    const cards: string[] = [];
    game.ctx.events.on('incident', ({ id }) => cards.push(id));
    bringTo(game, 'wreck', 'guardian');
    expect(availableStoryChoices(game.ctx).filter(({ id }) => id.startsWith('guardian:')).length > 0).toBe(cards.includes('guardian:wreck'));
    goToSite(game, game.ctx.island.sites.find(({ kind }) => kind === 'shipwreck')!.id);
    passTime(game, 5);
    if (availableStoryChoices(game.ctx).some(({ id }) => id.startsWith('guardian:'))) expect(cards).toContain('guardian:wreck');
  });
});

describe('the parts people play', () => {
  it('each have five or six scenes, with one that takes the player to the place of a chapter', () => {
    for (const role of ROLE_IDS) {
      const { scenes } = ROLE_ARCS[role];
      expect(scenes.length, role).toBeGreaterThanOrEqual(5);
      expect(scenes.some(({ errand }) => errand && 'go' in errand && CHAPTER_PLACES.includes(errand.go)), role).toBe(true);
    }
  });
});

describe('encounters that have a sequel', () => {
  const LATER = ENCOUNTERS.filter(({ follows }) => follows !== undefined);

  it('are dealt with their first part, and only so', () => {
    expect(LATER.length).toBeGreaterThanOrEqual(8);
    for (let i = 0; i < 40; i++) {
      const { encounters } = dealOf(startStoryGame(`sequel-${i}`).ctx);
      for (const id of encounters) {
        const { follows } = encounterById(id);
        if (follows !== undefined) expect(encounters).toContain(follows);
      }
    }
  });

  it('can each be come to by some answer to the first part', () => {
    for (const { id, follows, when } of LATER) {
      const wanted = (when ?? []).flatMap((condition) => (condition.is === 'marked' ? [condition.mark] : []));
      const left = encounterById(follows!).answers.flatMap(({ effects }) => (effects ?? []).flatMap((effect) => (effect.does === 'mark' ? [effect.mark] : [])));
      expect(left, id).toEqual(expect.arrayContaining(wanted));
    }
  });

  it('wait until the first part has been met', () => {
    const game = startStoryGame('sequel-waits');
    settleIn(game);
    skipFirstFight(game);
    rememberDeal(game.ctx, { ...dealOf(game.ctx), encounters: ['the_groom'] });
    setMark(game.ctx, 'danced_with_bride');
    const met: string[] = [];
    game.ctx.events.on('incident', ({ id }) => { if (id.startsWith('encounter:')) met.push(id); });
    const dock = game.ctx.island.sites[game.ctx.island.landmarks.ferryDock]!;
    const waitAtTheDock = (): void => { game.state.monsters.length = 0; walkTo(game, dock.centre); passTime(game, 240); };
    waitAtTheDock();
    expect(met).toEqual([]);
    game.state.flags['encounterMet:bride'] = true;
    waitAtTheDock();
    expect(met).toContain('encounter:the_groom');
  });
});

describe('the last pages', () => {
  it('say what came of telling it his name, for each thing that may have become of him', () => {
    for (const fate of FATE_IDS) {
      const lastPage = (isNamed: boolean): string => {
        const game = startStoryGame(`named-${fate}`);
        rememberDeal(game.ctx, { ...dealOf(game.ctx), truth: { ...dealOf(game.ctx).truth, fate } });
        enterHome(game);
        for (let i = 0; i < 4; i++) learnNext(game.ctx, 'fate');
        debugJumpTo(game.ctx, 'seal_assembled');
        useDevice(game, 'ritual_altar');
        give(game, { item: 'salt_ward', quantity: 1 });
        if (isNamed) expect(chooseStoryChoice(game.ctx, 'name_it').ok).toBe(true);
        expect(chooseStoryChoice(game.ctx, 'perform_ritual')).toEqual({ ok: true });
        return game.state.journal.at(-1)!.text;
      };
      const opening = NAMED_AFTERWARDS[fate].slice(0, 40);
      expect(lastPage(true)).toContain(opening);
      expect(lastPage(false)).not.toContain(opening);
    }
  });

  it('remember only things that can be done', () => {
    const everything = JSON.stringify([ENCOUNTERS, VARIANTS, ROLE_ARCS]);
    for (const { unless } of REMEMBERED) if (unless) expect(everything).toContain(`"mark":"${unless}"`);
  });
});

describe('what stands in the gate', () => {
  it('waits to be spoken to, however near he comes and whatever noise is made', () => {
    const { context } = createTestGame();
    const it = spawnMonster(context, 'unraveled', { x: PLAYER_START.x + 2, y: PLAYER_START.y }, { mood: 'dormant' });
    expect(noticesPlayer(context, it)).toBe(false);
    makeNoise(context, context.state.player.tile, 20);
    expect(it.mood).toBe('dormant');
  });
});

describe('what the interface may ask', () => {
  it('has a statement for a belief, before and after it is formed', () => {
    const game = startStoryGame('statements');
    settleIn(game);
    const before = beliefStatement(game.ctx, 'fate');
    for (let i = 0; i < 4; i++) learnNext(game.ctx, 'fate');
    expect(beliefStatement(game.ctx, 'fate')).not.toBe(before);
    expect(brokenLines([before, beliefStatement(game.ctx, 'fate')])).toEqual([]);
  });

  it('knows whether a curio has been looked at', () => {
    const game = startStoryGame('looked');
    settleIn(game);
    const curio = devicesOfKind(game.ctx, 'curio')[0]!;
    expect(isCurioLookedAt(game.ctx, curio)).toBe(false);
    useThing(game, curio.id);
    expect(isCurioLookedAt(game.ctx, curio)).toBe(true);
  });

  it('knows what scene is waiting, and nothing of one that is not', () => {
    const game = startStoryGame('waiting');
    settleIn(game);
    const heir = holderOf(game.ctx, 'heir')!;
    heir.trust = 0;
    expect(sceneWaiting(game.ctx, heir.id)).toMatchObject({ sceneId: nextScene(game.ctx, heir)!.id, isTrusted: false });
    heir.trust = 95;
    expect(sceneWaiting(game.ctx, heir.id)?.isTrusted).toBe(true);
    expect(sceneWaiting(game.ctx, -5)).toBeNull();
  });

  it('knows who has a favour to ask, without anybody having been called on', () => {
    let waiting = 0;
    for (const seed of ['favours-1', 'favours-2', 'favours-3']) {
      const game = startStoryGame(seed);
      settleIn(game);
      passTime(game, 2 * 1440);
      for (const { id } of game.state.survivors.filter(isAbout)) {
        const before = JSON.stringify(game.state);
        const isWaiting = favourWaiting(game.ctx, id);
        expect(JSON.stringify(game.state)).toBe(before);
        const wasWaiting = getDialogue(game.ctx, id).options.some((option) => option.id === 'need');
        expect(isWaiting, `${seed}: ${id}`).toBe(wasWaiting);
        if (!isWaiting) continue;
        waiting++;
        chooseDialogueOption(game.ctx, id, 'need');
        expect(game.ctx.state.flags[`offer:${id}`], 'something is asked').toBeDefined();
      }
      expect(favourWaiting(game.ctx, -5)).toBe(false);
    }
    expect(waiting).toBeGreaterThan(0);
  });
});

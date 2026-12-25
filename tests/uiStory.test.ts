/** Where the interface meets the story: the page of beliefs, and scenes matched to the choices that answer them. */
import { describe, expect, it } from 'vitest';
import type { Game } from '../src/game/game';
import { createStoryPort } from '../src/game/storyPortAdapter';
import { availableStoryChoices, openStepsOf, debugCompleteObjective, debugJumpTo, debugTriggerEncounter } from '../src/sim/story';
import { ENCOUNTERS } from '../src/content/story/encounters/index';
import { BELIEF_PAGE_TITLE } from '../src/content/story/truthText';
import { dealOf } from '../src/sim/story/deal';
import { setMark } from '../src/sim/story/scenes/marks';
import { evidenceById, noteEvidence } from '../src/sim/story/truth/evidence';
import { createBeliefsTab } from '../src/ui/beliefsTab';
import { morningLine } from '../src/ui/oldChoices';
import { stepToShow } from '../src/ui/openSteps';
import { waitingToSay } from '../src/ui/waiting';
import { pendingScene } from '../src/ui/pendingScene';
import { isLongQuest, knownMovements } from '../src/ui/questMovements';
import type { QuestState } from '../src/sim/types';
import { StoryDecisions, belongsTo, isAskingScene, isFinalChoice, isPassingScene, isPuzzle, isPuzzleProgress } from '../src/ui/storyDecisions';
import type { StoryChoice } from '../src/sim/story';
import { type StoryGame, startStoryGame } from './helpers/storyIsland';

const choice = (id: string): StoryChoice => ({ id, label: id, description: '' });

describe('the page of beliefs', () => {
  const find = ({ ctx }: StoryGame, id: string): void => noteEvidence(ctx, evidenceById(id));

  it('has nothing on it at first, and costs nothing to ask for again', () => {
    const tab = createBeliefsTab(startStoryGame('beliefs').ctx);
    expect(tab().groups[0]!.entries).toEqual([]);
    expect(tab()).toBe(tab());
  });

  it('gives each question a plain answer with what it rests on, in place of the ordinary entry', () => {
    const game = startStoryGame('beliefs');
    const tab = createBeliefsTab(game.ctx);
    const { betrayerId, motive } = dealOf(game.ctx).truth;
    find(game, `${motive}_note`);
    const [unsure] = tab().groups[0]!.entries;
    expect(unsure).toMatchObject({ title: 'Somebody did. I cannot say who yet.', mark: { label: 'Not sure yet' } });
    expect(unsure!.evidence).toHaveLength(1);

    find(game, `${motive}_curio`);
    const [sure] = tab().groups[0]!.entries;
    const name = game.state.survivors.find(({ id }) => id === betrayerId)!.name.split(' ')[0]!;
    expect(sure!.title).toContain(name);
    expect(sure!.key).not.toBe(unsure!.key);
    expect(game.state.journal[tab().replacesEntryId!]!.title).toBe(BELIEF_PAGE_TITLE);

    setMark(game.ctx, 'betrayer_confronted');
    expect(tab().groups[0]!.entries[0]!.mark!.tone).toBe('confirmed');
  });

  it('strikes out what has been explained away', () => {
    const game = startStoryGame('beliefs');
    const { herring } = dealOf(game.ctx).truth;
    find(game, `${herring}_note`);
    const pieces = (): (string | undefined)[] => createBeliefsTab(game.ctx)().groups[0]!.entries[0]!.evidence!.map(({ mark }) => mark?.tone);
    expect(pieces()).toEqual([undefined]);
    find(game, `${herring}_clear`);
    expect(pieces()).toEqual(['disproved', undefined]);
  });
});

describe('accusations', () => {
  it('are asked about first, and so is what is done about a true one', () => {
    const { ctx, state } = startStoryGame('beliefs');
    const story = createStoryPort({ context: ctx } as unknown as Game);
    const { id } = state.survivors[0]!;
    expect(story.confirmationFor(id, { id: 'gifts', label: 'Give something' })).toBeNull();
    expect(story.confirmationFor(id, { id: 'accuse', label: 'Ask' })).not.toBeNull();
    expect(story.confirmationFor(id, { id: 'judge:sorry', label: 'I am sorry' })).toBeNull();
    setMark(ctx, 'betrayer_confronted');
    expect(story.confirmationFor(id, { id: 'accuse', label: 'Say what is to be done' })).toBeNull();
    expect(story.confirmationFor(id, { id: 'judge:exile', label: 'Go' })).not.toBeNull();
  });
});

describe('scenes and their answers', () => {
  it('go together by their ids', () => {
    expect(belongsTo('encounter:milk_float', [choice('encounter:milk_float:read')])).toBe(true);
    expect(belongsTo('encounter:milk_float', [choice('encounter:procession:hide')])).toBe(false);
    expect(belongsTo('examine:chapel:bells', [choice('puzzle:bells:0.0:1')])).toBe(true);
    expect(isAskingScene('homecoming')).toBe(false);
    expect(isAskingScene('encounter_after:milk_float')).toBe(false);
    expect([isPassingScene('guardian:chapel'), isPassingScene('examine:chapel:bells')]).toEqual([true, false]);
    expect([isPuzzleProgress('puzzle_step'), isPuzzleProgress('puzzle_wrong'), isPuzzleProgress('examine:chapel:bells')]).toEqual([true, true, false]);
    expect([isPuzzle([choice('puzzle:bells:0.0:1')]), isPuzzle([])]).toEqual([true, false]);
    expect([isFinalChoice('gate:stay_behind'), isFinalChoice('assemble_seal')]).toEqual([true, false]);
  });

  it('are put to the player once, and again only when the scene is told again', () => {
    const decisions = new StoryDecisions();
    const choices = [choice('encounter:milk_float:read')];
    const scene = { id: 'encounter:milk_float', title: 'The milk', text: 'A handcart.' };
    decisions.remember(scene, choices);
    expect(decisions.sceneFor(choices)).toBe(scene);
    expect([decisions.takeOffer(choices), decisions.takeOffer(choices), decisions.takeOffer([])]).toEqual([true, false, false]);
    decisions.remember(scene, choices);
    expect(decisions.takeOffer(choices)).toBe(true);
  });

  it('match for every encounter there is, with no more than six answers', () => {
    for (const { id } of ENCOUNTERS) {
      const { ctx } = startStoryGame('beliefs');
      const cards: { id: string; title: string; text: string }[] = [];
      ctx.events.on('incident', (card) => cards.push(card));
      expect(debugTriggerEncounter(ctx, id).ok).toBe(true);
      const choices = availableStoryChoices(ctx);
      expect(belongsTo(`encounter:${id}`, choices), id).toBe(true);
      const announced = cards.at(-1)!;
      expect(pendingScene(ctx), id).toEqual({ id: announced.id, title: announced.title, text: announced.text });
      expect(choices.length, id).toBeLessThanOrEqual(6);
    }
  });
});

describe('a long chapter in the journal', () => {
  const chapter = (): { quest: QuestState; game: StoryGame } => {
    const game = startStoryGame('beliefs');
    expect(debugJumpTo(game.ctx, 'light_started').ok).toBe(true);
    return { game, quest: game.state.quests.find(({ templateId }) => templateId === 'chapter:light')! };
  };

  it('begins with nothing but its first step', () => {
    const { game, quest } = chapter();
    expect(isLongQuest(quest)).toBe(true);
    const movements = knownMovements(quest, game.ctx.island);
    expect(movements.map(({ heading, objectives }) => [heading, objectives.length])).toEqual([['Finding out more', 1]]);
  });

  it('goes through its parts in order, and never tells of a step to come', () => {
    const { game, quest } = chapter();
    const headings: string[] = [];
    while (quest.status === 'active') {
      const movements = knownMovements(quest, game.ctx.island);
      const shown = movements.flatMap(({ objectives }) => objectives);
      expect(shown.every(({ hidden }) => !hidden)).toBe(true);
      // Several things may be open at once, but only ever in one part of the chapter.
      expect(movements.filter(({ objectives }) => objectives.some(({ done }) => !done)).length).toBeLessThanOrEqual(1);
      const { heading } = movements.at(-1)!;
      if (heading !== headings.at(-1)) headings.push(heading!);
      expect(debugCompleteObjective(game.ctx, quest.id).ok).toBe(true);
    }
    expect(headings).toEqual(['Finding out more', game.ctx.island.sites[game.ctx.island.landmarks.lighthouse]!.name, 'What came of it']);
  });

  it('leaves a short quest in one piece', () => {
    const { game } = chapter();
    const short = game.state.quests.find((quest) => !isLongQuest(quest) && quest.status === 'completed')!;
    expect(knownMovements(short, game.ctx.island)).toHaveLength(1);
  });
});

describe('the steps that can be got on with', () => {
  it('are put nearest first, and the one shown does not change for a trifle', () => {
    const game = startStoryGame('beliefs');
    debugJumpTo(game.ctx, 'light_started');
    const quest = game.state.quests.find(({ templateId }) => templateId === 'chapter:light')!;
    debugCompleteObjective(game.ctx, quest.id);
    const steps = openStepsOf(game.ctx, quest);
    expect(steps.length).toBeGreaterThan(1);
    expect(steps.map(({ distance }) => distance)).toEqual(steps.map(({ distance }) => distance).sort((a, b) => a - b));
    const [first, second] = [{ ...steps[0]!, distance: 10 }, { ...steps[1]!, distance: 12 }];
    expect(stepToShow([first, second], second.objective)).toBe(second);
    expect(stepToShow([first, { ...second, distance: 40 }], second.objective)).toBe(first);
    expect(stepToShow([], second.objective)).toBeUndefined();
  });
});

describe('what comes back to the player', () => {
  it('is told in a line on waking', () => {
    expect(morningLine(['The bolt'])).toBe('Something you did earlier has come back to you. It is in your journal, under "The bolt".');
    expect(morningLine(['The bolt', 'Pears'])).toContain('under "The bolt" and "Pears".');
  });

  it('is never said of strangers', () => {
    const { ctx, state } = startStoryGame('beliefs');
    const stranger = state.survivors[0]!;
    stranger.status = 'stranger';
    expect(waitingToSay(ctx, stranger.id)).toEqual([]);
  });
});

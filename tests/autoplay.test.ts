/** The automated player: its clock, its books, its patience, and one short real game. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_HUMAN_TIME, countWords, extraWalkingSeconds, humanTimeWith, readingSeconds } from '../src/autoplay/humanTime';
import { playThrough } from '../src/autoplay/playthrough';
import { PlayRecorder, addTallies, emptyTally, estimatedSeconds } from '../src/autoplay/recorder';
import { describeSpread, markdownReport, reproduce, spreadOf } from '../src/autoplay/report';
import { AutoPlayer } from '../src/autoplay/hands';
import { Knowledge } from '../src/autoplay/knowledge';
import { PROFILES } from '../src/autoplay/profiles';
import { stepsInOrder } from '../src/autoplay/rounds';
import { lightenPack } from '../src/autoplay/survival';
import { StuckDetector } from '../src/autoplay/stuckDetector';
import { Game } from '../src/game/game';
import { addItem } from '../src/sim/inventory';
import { flagFor } from '../src/sim/story/flags';
import type { QuestState } from '../src/sim/types';

describe('the time model', () => {
  it('counts words, not dashes', () => {
    expect(countWords('The fog came in - slowly - at four.')).toBe(7);
    expect(countWords('')).toBe(0);
  });

  it('turns words into seconds of reading, with a moment for the card', () => {
    const model = humanTimeWith({ readingWordsPerMinute: 120, secondsPerCard: 2 });
    expect(readingSeconds('one two three four five six', model)).toBeCloseTo(3 + 2);
  });

  it('adds only the part of a walk that was out of the way', () => {
    expect(extraWalkingSeconds(100, humanTimeWith({ walkingInefficiency: 1.25 }))).toBeCloseTo(25);
  });

  it('refuses constants it does not know, or that make no sense', () => {
    expect(() => humanTimeWith({ wordsPerFortnight: 1 })).toThrow(/wordsPerFortnight/);
    expect(() => humanTimeWith({ secondsPerCard: -1 })).toThrow();
    expect(() => humanTimeWith({ readingWordsPerMinute: 0 })).toThrow();
  });
});

describe('the books', () => {
  it('charges time to whatever the player is busy with, and loses none of it', () => {
    const game = Game.startNew('books', 'wanderer');
    const recorder = new PlayRecorder(game, DEFAULT_HUMAN_TIME);
    recorder.setFocus('act_one');
    game.update(0.1);
    recorder.charge('menus', 10);
    recorder.setFocus('side:people');
    recorder.setWaitingFor('rope');
    game.update(0.1);
    recorder.charge('fighting', 5);
    recorder.setWaitingFor(null);

    expect(recorder.tally('act_one').overhead.menus).toBe(10);
    expect(recorder.tally('act_one').overhead.fighting).toBe(0);
    expect(recorder.tally('side:people').overhead.fighting).toBe(5);
    expect(recorder.tally('side:people').waitingOn.rope).toBeCloseTo(5.1);
    const total = addTallies(recorder.segments.values());
    expect(total.simulatedSeconds).toBeCloseTo(game.state.playSeconds);
    expect(estimatedSeconds(total)).toBeCloseTo(recorder.estimatedSeconds);
  });

  it('reads the same words only once', () => {
    const recorder = new PlayRecorder(Game.startNew('books', 'wanderer'), DEFAULT_HUMAN_TIME);
    recorder.read('Something is written here at some length.');
    const first = recorder.tally().overhead.reading;
    recorder.read('Something is written here at some length.');
    expect(recorder.tally().overhead.reading - first).toBeCloseTo(DEFAULT_HUMAN_TIME.secondsPerCard);
  });

  it('charges something met on the way to its own account, and then goes back', () => {
    const recorder = new PlayRecorder(Game.startNew('books', 'wanderer'), DEFAULT_HUMAN_TIME);
    recorder.setFocus('chapter:light');
    recorder.during('side:encounters', 'encounter:barber', () => recorder.charge('thinking', 8));
    recorder.charge('thinking', 1);
    expect(recorder.currentFocus).toBe('chapter:light');
    expect(recorder.tally('side:encounters').overhead.thinking).toBe(8);
    expect(recorder.tally('chapter:light').overhead.thinking).toBe(1);
    expect(recorder.details.get('encounter:barber')).toBeCloseTo(8);
  });

  it('adds tallies up field by field', () => {
    const one = { ...emptyTally(), fightsWon: 2, itemsUsed: { bandage: 1 } };
    const two = { ...emptyTally(), fightsWon: 1, itemsUsed: { bandage: 2, whiskey: 1 } };
    const sum = addTallies([one, two]);
    expect(sum.fightsWon).toBe(3);
    expect(sum.itemsUsed).toEqual({ bandage: 3, whiskey: 1 });
  });
});

describe('what he knows', () => {
  it('remembers a box that something of the story was left in, and forgets one that was emptied of it', () => {
    const game = Game.startNew('books', 'wanderer');
    const knowledge = new Knowledge(game, new PlayRecorder(game, DEFAULT_HUMAN_TIME));
    const box = game.island.interactables.find((thing) => thing.type === 'container')!;
    if (box.type !== 'container') throw new Error('not a container');
    expect(knowledge.hasLeftSomethingIn(box)).toBe(false);
    game.state.interactables[box.id] = { opened: true, contents: [{ item: 'whiskey', quantity: 1 }, { item: 'journal_page', quantity: 1 }] };
    expect(knowledge.hasLeftSomethingIn(box)).toBe(true);
    game.state.interactables[box.id] = { opened: true, contents: [{ item: 'whiskey', quantity: 1 }] };
    expect(knowledge.hasLeftSomethingIn(box)).toBe(false);
  });
});

function playerOf(seed: string): AutoPlayer {
  return new AutoPlayer(Game.startNew(seed, 'wanderer'), {
    profile: PROFILES.typical, ending: 'escaped', timeModel: DEFAULT_HUMAN_TIME, final: 'plain', guardians: 'as_he_is', calls: 'when_shown', stepSeconds: 0.1, maxHours: 1, until: null,
  });
}

describe('several things to do at once', () => {
  it('goes to the nearest first, finishes what he has begun, and looks last for what might be anywhere', () => {
    const player = playerOf('rounds');
    const { state, island } = player;
    const byDistance = [...island.sites].sort((a, b) => player.distanceTo(a.centre) - player.distanceTo(b.centre));
    const [near, far] = [byDistance[1]!, byDistance.at(-1)!];
    const step = (description: string) => ({ kind: 'reach_site' as const, description, targetId: 0, count: 1, progress: 0, done: false, hidden: false });
    const quest: QuestState = {
      id: 900, templateId: 'chapter:light', title: 'A round', description: '', status: 'active', isMainStory: true, giverSurvivorId: null, markerSiteId: null, deadlineMinute: null,
      reward: { items: [], trust: 0, sanity: 0 }, objectives: [step('anywhere'), step('far'), step('near')],
    };
    state.quests.push(quest);
    state.flags[flagFor.questTrack(quest.id)] = JSON.stringify([{ id: 'anywhere', siteId: null }, { id: 'far', siteId: far.id }, { id: 'near', siteId: near.id }]);
    expect(stepsInOrder(player, quest).map(({ id }) => id)).toEqual(['near', 'far', 'anywhere']);
    player.stepsBegun.set(quest.id, 'far');
    expect(stepsInOrder(player, quest).map(({ id }) => id)).toEqual(['far', 'near', 'anywhere']);
  });
});

describe('a full pack', () => {
  it('is lightened of anything sooner than of the makings of the radio, so long as he has no more of them than it takes', () => {
    const player = playerOf('pack');
    const { inventory } = player.state.player;
    inventory.length = 0;
    for (const item of ['electronics', 'nails'] as const) addItem(inventory, item, 5, () => 30);
    lightenPack(player, player.freeSlots + 1);
    expect(player.inPack('electronics')).toBe(5);
    expect(player.inPack('nails')).toBe(0);
  });
});

describe('the stuck detector', () => {
  const start = { playSeconds: 0, clockMinutes: 0 };
  const limits = { playSeconds: 100, gameMinutes: 1000, refusals: 3, decisions: 5 };

  it('gives up when nothing new has happened for long enough, and forgives on news', () => {
    const detector = new StuckDetector(start, limits);
    expect(detector.verdict({ playSeconds: 99, clockMinutes: 0 })).toBeNull();
    detector.noteProgress('opening a container', { playSeconds: 99, clockMinutes: 0 });
    expect(detector.verdict({ playSeconds: 150, clockMinutes: 0 })).toBeNull();
    const verdict = detector.verdict({ playSeconds: 250, clockMinutes: 0 });
    expect(verdict?.kind).toBe('no_progress');
    expect(verdict?.reason).toContain('opening a container');
  });

  it('gives up on an intent that is refused again and again, and says which', () => {
    const detector = new StuckDetector(start, limits);
    for (let i = 0; i < 3; i++) detector.noteRefusal('sleep', 'Something is outside.');
    const verdict = detector.verdict(start);
    expect(verdict?.kind).toBe('refused');
    expect(verdict?.reason).toContain('Something is outside.');
  });

  it('gives up on going round in circles', () => {
    const detector = new StuckDetector(start, limits);
    for (let i = 0; i < 6; i++) detector.noteDecision();
    expect(detector.verdict(start)?.kind).toBe('dithering');
  });
});

describe('the report', () => {
  it('finds the middle and the ends', () => {
    expect(spreadOf([3, 1, 2])).toEqual({ median: 2, least: 1, most: 3 });
    expect(spreadOf([1, 2, 3, 10])?.median).toBe(2.5);
    expect(describeSpread(spreadOf([]))).toBe('n/a');
  });
});

describe('a real game', () => {
  it('writes down how to play itself again, and what it was dealt', () => {
    const result = playThrough({ seed: 'play-2', profile: 'direct', difficulty: 'islander', ending: 'ritual_undone', until: 'house_reached', final: 'name_it', guardians: 'fight', calls: 'on_the_chance' });
    expect(reproduce(result)).toBe('npm run playthrough -- --seed play-2 --profile direct --difficulty islander --ending ritual_undone --final name_it --guardians fight --calls on_the_chance');
    expect(Object.keys(result.story.tellings).sort()).toEqual(['chapel', 'light', 'marsh', 'radio', 'wreck']);
    const report = markdownReport({ command: 'a test', timeModel: DEFAULT_HUMAN_TIME, batches: [{ title: 'one', results: [result] }], sensitivity: [] });
    expect(report).toContain(result.story.tellings.light!);
    expect(report).not.toMatch(/undefined|NaN/);
  });

  const play = () => playThrough({ seed: 'play-1', profile: 'direct', difficulty: 'wanderer', ending: 'ritual_undone', until: 'house_reached' });

  it('walks from the ferry to the house by the ordinary controls, the same way every time', () => {
    const first = play();
    expect(first.outcome).toEqual({ type: 'checkpoint' });
    expect(first.milestones.house_reached).toBeDefined();
    expect(first.total.tilesWalked).toBeGreaterThan(50);
    const second = play();
    expect({ ...second, wallSeconds: 0 }).toEqual({ ...first, wallSeconds: 0 });
  });
});

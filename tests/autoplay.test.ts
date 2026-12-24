/** The automated player: its clock, its books, its patience, and one short real game. */
import { describe, expect, it } from 'vitest';
import { DEFAULT_HUMAN_TIME, countWords, extraWalkingSeconds, humanTimeWith, readingSeconds } from '../src/autoplay/humanTime';
import { playThrough } from '../src/autoplay/playthrough';
import { PlayRecorder, addTallies, emptyTally, estimatedSeconds } from '../src/autoplay/recorder';
import { describeSpread, spreadOf } from '../src/autoplay/report';
import { StuckDetector } from '../src/autoplay/stuckDetector';
import { Game } from '../src/game/game';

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

  it('adds tallies up field by field', () => {
    const one = { ...emptyTally(), fightsWon: 2, itemsUsed: { bandage: 1 } };
    const two = { ...emptyTally(), fightsWon: 1, itemsUsed: { bandage: 2, whiskey: 1 } };
    const sum = addTallies([one, two]);
    expect(sum.fightsWon).toBe(3);
    expect(sum.itemsUsed).toEqual({ bandage: 3, whiskey: 1 });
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

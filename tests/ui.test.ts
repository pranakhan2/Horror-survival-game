/** The parts of the interface that are plain functions: words, times, seeds and choices of what to show. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FrameMeter } from '../src/app/frameMeter';
import { SLOT_COUNT, clearSlot, listSlots, readSlot, renameSlot, storeInSlot } from '../src/app/saveSlots';
import { suggestSeed, tidySeed } from '../src/app/seedNames';
import { quickConsumables } from '../src/ui/hud/quickSlots';
import { skyProgress } from '../src/ui/hud/clock';
import { clockTime, dayAndTime, percent, playTime, stackInWords, stageInWords } from '../src/ui/wording';

describe('wording', () => {
  it('writes times of day with leading zeros and no fractions', () => {
    expect(clockTime(0)).toBe('00:00');
    expect(clockTime(9 * 60 + 5.9)).toBe('09:05');
  });

  it('writes time played in hours and minutes', () => {
    expect(playTime(59)).toBe('0:00');
    expect(playTime(3 * 3600 + 7 * 60 + 30)).toBe('3:07');
    expect(playTime(20 * 3600)).toBe('20:00');
  });

  it('still says something of a story stage it does not know', () => expect(stageInWords('the_deep_road')).toBe('the deep road'));

  it('counts days from one', () => {
    expect(dayAndTime(16 * 60)).toBe('Day 1, 16:00');
    expect(dayAndTime(24 * 60 + 30)).toBe('Day 2, 00:30');
  });

  it('names a quantity only when there is more than one', () => {
    expect(stackInWords({ item: 'salt', quantity: 1 })).toBe('Salt');
    expect(stackInWords({ item: 'salt', quantity: 3 })).toBe('Salt ×3');
  });

  it('rounds chances to whole percentages', () => expect(percent(0.784)).toBe('78%'));
});

describe('seeds', () => {
  it('suggests two words that survive tidying unchanged', () => {
    const seed = suggestSeed();
    expect(seed).toMatch(/^[a-z]+-[a-z]+$/);
    expect(tidySeed(seed)).toBe(seed);
  });

  it('treats differences of case and spacing as the same island', () => {
    expect(tidySeed('  Grey   Harbor ')).toBe('grey-harbor');
  });
});

describe('the sky dial', () => {
  it('runs forwards through every day and every night', () => {
    let previous = skyProgress(0);
    for (let minute = 10; minute < 24 * 60; minute += 10) {
      const now = skyProgress(minute);
      expect(now.progress).toBeGreaterThanOrEqual(0);
      expect(now.progress).toBeLessThanOrEqual(1);
      if (now.isDay === previous.isDay) expect(now.progress).toBeGreaterThan(previous.progress);
      previous = now;
    }
    expect(skyProgress(12 * 60).isDay).toBe(true);
    expect(skyProgress(0).isDay).toBe(false);
  });
});

describe('quick slots', () => {
  it('offers each usable thing once, and nothing that cannot be used', () => {
    const offered = quickConsumables({ inventory: [
      { item: 'scrap_wood', quantity: 5 }, { item: 'bandage', quantity: 2 }, { item: 'bandage', quantity: 5 }, { item: 'canned_food', quantity: 1 },
    ] });
    expect([...offered].sort()).toEqual(['bandage', 'canned_food']);
  });
});

describe('kept games', () => {
  const storage = new Map<string, string>();
  let isFull = false;
  const game = {
    state: {
      playSeconds: 5400, clockMinutes: 2000, flags: { 'debug.used': true },
      storyteller: { mainStoryStage: 'gathering' as const },
    },
    save: () => 'the whole game',
  };

  beforeEach(() => {
    storage.clear();
    isFull = false;
    vi.stubGlobal('window', { localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => { if (isFull) throw new Error('full'); storage.set(key, value); },
      removeItem: (key: string) => storage.delete(key),
    } });
  });

  it('starts with every slot empty', () => expect(listSlots()).toEqual(Array(SLOT_COUNT).fill(null)));

  it('keeps a game with what a list needs to say about it', () => {
    expect(storeInSlot(2, game, 'The chapel')).toBe(true);
    expect(readSlot(2)).toBe('the whole game');
    expect(listSlots()[2]).toMatchObject({ name: 'The chapel', summary: { playSeconds: 5400, storyStage: 'gathering', usedDebug: true } });
  });

  it('renames, but never to nothing', () => {
    storeInSlot(0, game, 'The chapel');
    renameSlot(0, ' Before the crypt ');
    renameSlot(0, '   ');
    expect(listSlots()[0]?.name).toBe('Before the crypt');
  });

  it('says so when the browser has no room, and forgets a cleared slot', () => {
    storeInSlot(1, game, 'The chapel');
    isFull = true;
    expect(storeInSlot(3, game, 'The quarry')).toBe(false);
    expect(listSlots()[3]).toBeNull();
    clearSlot(1);
    expect(readSlot(1)).toBeNull();
  });
});

describe('the frame meter', () => {
  it('averages over a second', () => {
    const meter = new FrameMeter();
    for (let frame = 0; frame < 50; frame++) meter.record(20, 6);
    expect(meter.framesPerSecond).toBeCloseTo(50);
    expect(meter.workMilliseconds).toBeCloseTo(6);
  });
});

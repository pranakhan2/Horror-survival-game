/** The parts of the interface that are plain functions: words, times, seeds and choices of what to show. */
import { describe, expect, it } from 'vitest';
import { suggestSeed, tidySeed } from '../src/app/seedNames';
import { quickConsumables } from '../src/ui/hud/quickSlots';
import { skyProgress } from '../src/ui/hud/clock';
import { clockTime, dayAndTime, percent, stackInWords } from '../src/ui/wording';

describe('wording', () => {
  it('writes times of day with leading zeros and no fractions', () => {
    expect(clockTime(0)).toBe('00:00');
    expect(clockTime(9 * 60 + 5.9)).toBe('09:05');
  });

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

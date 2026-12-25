/** The parts of the interface that are plain functions: words, times, seeds and choices of what to show. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ITEMS } from '../src/content/items';
import { dressScene } from '../src/app/sceneDressing';
import { FrameMeter } from '../src/app/frameMeter';
import { SLOT_COUNT, clearSlot, listSlots, readSlot, renameSlot, storeInSlot } from '../src/app/saveSlots';
import { suggestSeed, tidySeed } from '../src/app/seedNames';
import type { Game } from '../src/game/game';
import type { WorldView } from '../src/render/api';
import { effectInWords, lightStatus, useAndTell } from '../src/ui/itemActions';
import { quickUseItems } from '../src/ui/quickUse';
import { skyProgress } from '../src/ui/hud/clock';
import { clockTime, dayAndTime, percent, playTime, stackInWords, stageInWords } from '../src/ui/wording';
import { isDoorRefusal, shutDoorInWords } from '../src/ui/innerDoorWords';
import { INNER_DOOR, createTestGame, createTwoRoomIsland, placePlayer } from './helpers/gameplayFixture';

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
    const offered = quickUseItems([
      { item: 'scrap_wood', quantity: 5 }, { item: 'bandage', quantity: 2 }, { item: 'bandage', quantity: 5 }, { item: 'canned_food', quantity: 1 },
    ]);
    expect([...offered].sort()).toEqual(['bandage', 'canned_food']);
  });

  it('gives what the player chose its place first, even when none are left', () => {
    const inventory = [{ item: 'bandage', quantity: 2 }, { item: 'painkillers', quantity: 1 }, { item: 'canned_food', quantity: 1 }] as const;
    expect(quickUseItems(inventory, ['whiskey', 'canned_food'])).toEqual(['whiskey', 'canned_food', 'bandage']);
  });

  it('promises just what an item then gives, talents and difficulty included', () => {
    const { context } = createTestGame('test', undefined, 'wanderer', 'army_medic');
    const { player } = context.state;
    Object.assign(player, { health: 20, sanity: 20, inventory: [{ item: 'bandage', quantity: 1 }] });
    const promised = effectInWords(context.state, 'bandage');
    useAndTell({ game: { context, state: context.state } as Game, attempt: ({ ok }) => ok, notify: (line) => { expect(line).toContain(promised); } }, 'bandage');
    expect(promised).toBe(`+${player.health - 20} health`);
    expect.assertions(2);
  });

  it('says in words what state the light is in', () => {
    const lamp = { equippedLight: 'flashlight', lightOn: true, lightFuelMinutes: ITEMS.flashlight.light!.fuel!.minutesPerUnit * 0.62, inventory: [] } as const;
    expect(lightStatus({ ...lamp, inventory: [] })).toBe('On, 62% left');
    expect(lightStatus({ ...lamp, inventory: [], lightOn: false, lightFuelMinutes: 0 })).toBe('Off, no batteries');
    expect(lightStatus({ ...lamp, inventory: [{ item: 'batteries', quantity: 1 }], lightOn: false, lightFuelMinutes: 0 })).toBe('Off, spare ready');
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

describe('inner doors in words', () => {
  const beside = (door: Parameters<typeof createTwoRoomIsland>[0]) => {
    const game = createTestGame('doors', createTwoRoomIsland(door));
    placePlayer(game, INNER_DOOR.x, INNER_DOOR.y + 1);
    return game;
  };

  it('names each kind of door and says what it needs', () => {
    expect(shutDoorInWords(beside({}).context, INNER_DOOR)?.name).toBe('Door');
    expect(shutDoorInWords(beside({ storyLocked: true }).context, INNER_DOOR)?.name).toBe('Sealed door');
    const locked = beside({ keyItem: 'cellar_key' });
    expect(shutDoorInWords(locked.context, INNER_DOOR)).toMatchObject({ name: 'Locked door', detail: expect.stringContaining('cellar key') });
    locked.context.state.player.inventory.push({ item: 'cellar_key', quantity: 1 });
    expect(shutDoorInWords(locked.context, INNER_DOOR)?.detail).toContain('You can open it');
  });

  it('says nothing of a door seen only from outside, and knows a refusal when it hears one', () => {
    const game = beside({ keyItem: 'cellar_key' });
    const { detail } = shutDoorInWords(game.context, INNER_DOOR)!;
    expect(isDoorRefusal(game.context, 'The door is locked.')).toBe(true);
    expect(detail).toContain('The door is locked.');
    placePlayer(game, INNER_DOOR.x, INNER_DOOR.y + 8);
    expect(shutDoorInWords(game.context, INNER_DOOR)).toBeNull();
    expect(isDoorRefusal(game.context, 'The door is locked.')).toBe(false);
  });
});

describe('a view that has just been built', () => {
  it('shows every inner door that the saved game had open', () => {
    const { context } = createTestGame('doors', createTwoRoomIsland({}));
    context.state.openInnerDoors.push(0);
    const setInnerDoorOpen = vi.fn();
    const view = new Proxy({}, { get: (_, name) => (name === 'setInnerDoorOpen' ? setInnerDoorOpen : () => undefined) }) as WorldView;
    dressScene(view, { state: context.state, island: context.island } as Game);
    expect(setInnerDoorOpen.mock.calls).toEqual([[0]]);
  });
});

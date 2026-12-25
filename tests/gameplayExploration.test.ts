/** Walking, discovering places, locked doors and searching containers. */
import { describe, expect, it } from 'vitest';
import { chebyshevDistance, tileIndex } from '../src/core/grid';
import { countItem } from '../src/sim/inventory';
import { PLAYER_INVENTORY_SLOTS } from '../src/sim/types';
import { TERRAIN_MOVE_COST, Terrain } from '../src/world/types';
import {
  interactWith, putIntoContainer, setPlayerDestination, spawnMonster, stopPlayer, submitLockCode, takeAllFromContainer, takeFromContainer,
} from '../src/sim/gameplay';
import {
  FIXTURE_SIZE, HOME_BUILDING_ID, SAFE_CODE, SHED_BUILDING_ID, SPOTS, TestGame, createTestGame, eventsNamed, logText, placePlayer, runFor, secondsToWalk,
} from './helpers/gameplayFixture';

const INSIDE_HOME = { x: 33, y: 33 };
const INSIDE_SHED = { x: 13, y: 33 };

function carry(game: TestGame, item: Parameters<typeof countItem>[1], quantity = 1): void {
  game.context.state.player.inventory.push({ item, quantity });
}

function leaveBehind(game: TestGame, item: Parameters<typeof countItem>[1]): void {
  const { player } = game.context.state;
  player.inventory = player.inventory.filter((stack) => stack.item !== item);
}

describe('walking', () => {
  it('walks to a tapped tile at road speed, announcing every tile', () => {
    const game = createTestGame();
    expect(setPlayerDestination(game.context, { x: 20, y: 28 })).toEqual({ ok: true });
    runFor(game, secondsToWalk(3));
    expect(game.context.state.player.tile).toEqual({ x: 20, y: 23 });
    runFor(game, secondsToWalk(5));
    expect(game.context.state.player.tile).toEqual({ x: 20, y: 28 });
    expect(eventsNamed(game, 'playerArrived')).toHaveLength(8);
  });

  it('covers the same ground in one long frame as in many short ones', () => {
    const game = createTestGame();
    setPlayerDestination(game.context, { x: 20, y: 28 });
    game.context.state.player.facing = 1;
    runFor(game, secondsToWalk(8), secondsToWalk(8));
    expect(game.context.state.player.tile).toEqual({ x: 20, y: 28 });
    expect(game.context.state.player.facing).toBeCloseTo(0);
  });

  it('is slower through marsh', () => {
    const game = createTestGame();
    placePlayer(game, 6, 6);
    setPlayerDestination(game.context, { x: 6, y: 9 });
    runFor(game, secondsToWalk(TERRAIN_MOVE_COST[Terrain.Marsh]!));
    expect(game.context.state.player.tile).toEqual({ x: 6, y: 7 });
  });

  it('walks beside a blocked tile when that is what was tapped', () => {
    const game = createTestGame();
    expect(setPlayerDestination(game.context, { x: 24, y: 20 }).ok).toBe(true);
    runFor(game, 4);
    expect(chebyshevDistance(game.context.state.player.tile, { x: 24, y: 20 })).toBe(1);
  });

  it('changes direction mid-step without leaving the path it is on', () => {
    const game = createTestGame();
    setPlayerDestination(game.context, { x: 28, y: 28 });
    runFor(game, 0.2);
    const { player } = game.context.state;
    const [currentStep] = player.path;
    const { progress } = player;
    expect(progress).toBeGreaterThan(0);
    setPlayerDestination(game.context, { x: 12, y: 20 });
    expect(player.path[0]).toEqual(currentStep);
    expect(player.progress).toBe(progress);
    runFor(game, 6);
    expect(player.tile).toEqual({ x: 12, y: 20 });
  });

  it('stops when told to', () => {
    const game = createTestGame();
    interactWith(game.context, SPOTS.pickableChest);
    runFor(game, 0.5);
    stopPlayer(game.context);
    runFor(game, 3);
    expect(chebyshevDistance(game.context.state.player.tile, { x: 20, y: 20 })).toBeLessThanOrEqual(2);
    expect(eventsNamed(game, 'interactableUsed')).toHaveLength(0);
  });

  it('refuses to wander off mid-fight', () => {
    const game = createTestGame();
    spawnMonster(game.context, 'fogwalker', { x: 22, y: 20 }, { mood: 'stalking' });
    runFor(game, 0.2);
    expect(setPlayerDestination(game.context, { x: 10, y: 20 }).ok).toBe(false);
  });
});

describe('discovery', () => {
  it('names a site once, on first coming within its bounds', () => {
    const game = createTestGame();
    runFor(game, 0.1);
    expect(eventsNamed(game, 'siteDiscovered')).toEqual([{ siteId: 0 }]);
    setPlayerDestination(game.context, { x: 32, y: 14 });
    runFor(game, secondsToWalk(16));
    setPlayerDestination(game.context, { x: 20, y: 20 });
    runFor(game, secondsToWalk(16));
    expect(eventsNamed(game, 'siteDiscovered')).toEqual([{ siteId: 0 }, { siteId: 1 }]);
    expect(logText(game)).toContain('Harrow\'s Rest');
  });

  it('uncovers the map around the player only', () => {
    const { context: { state } } = createTestGame();
    expect(state.explored[tileIndex(FIXTURE_SIZE, 25, 20)]).toBe(1);
    expect(state.explored[tileIndex(FIXTURE_SIZE, 50, 50)]).toBe(0);
  });
});

describe('locked doors', () => {
  it('opens with the right key, then carries on inside', () => {
    const game = createTestGame();
    setPlayerDestination(game.context, INSIDE_HOME);
    runFor(game, secondsToWalk(35));
    const { state } = game.context;
    expect(state.unlockedBuildings).toEqual([HOME_BUILDING_ID]);
    expect(state.player.tile).toEqual(INSIDE_HOME);
    expect(eventsNamed(game, 'doorUnlocked')).toEqual([{ buildingId: HOME_BUILDING_ID }]);
    expect(eventsNamed(game, 'buildingEntered')).toEqual([{ buildingId: HOME_BUILDING_ID }]);
    setPlayerDestination(game.context, { x: 34, y: 42 });
    runFor(game, secondsToWalk(12));
    expect(eventsNamed(game, 'buildingLeft')).toEqual([{ buildingId: HOME_BUILDING_ID }]);
  });

  it('stays shut without key or tools', () => {
    const game = createTestGame();
    setPlayerDestination(game.context, INSIDE_SHED);
    runFor(game, secondsToWalk(32));
    const { state } = game.context;
    expect(state.unlockedBuildings).toEqual([]);
    expect(chebyshevDistance(state.player.tile, { x: 13, y: 35 })).toBe(1);
    expect(logText(game)).toContain('The door is locked.');
  });

  it('gives to a crowbar, taking time and making noise', () => {
    const game = createTestGame();
    carry(game, 'crowbar');
    const listener = spawnMonster(game.context, 'fogwalker', { x: 13, y: 48 }, { mood: 'roaming' });
    listener.thinkTimer = 1000;
    placePlayer(game, 13, 37);
    const before = game.context.state.clockMinutes;
    setPlayerDestination(game.context, INSIDE_SHED);
    runFor(game, 0.5);
    expect(game.context.state.unlockedBuildings).toEqual([SHED_BUILDING_ID]);
    expect(game.context.state.clockMinutes - before).toBeGreaterThan(5);
    expect(listener.mood).toBe('stalking');
  });

  it('gives to lockpicks quietly, in preference to the crowbar', () => {
    const game = createTestGame();
    carry(game, 'crowbar');
    carry(game, 'lockpick_set');
    const listener = spawnMonster(game.context, 'fogwalker', { x: 13, y: 48 }, { mood: 'roaming' });
    listener.thinkTimer = 1000;
    placePlayer(game, 13, 36);
    setPlayerDestination(game.context, INSIDE_SHED);
    runFor(game, 2);
    expect(game.context.state.player.tile).toEqual(INSIDE_SHED);
    expect(listener.mood).toBe('roaming');
  });

  it('is dealt with on the way to something inside', () => {
    const game = createTestGame();
    carry(game, 'cellar_key');
    interactWith(game.context, SPOTS.shedChest);
    runFor(game, secondsToWalk(32));
    expect(eventsNamed(game, 'containerOpened')).toEqual([{ interactableId: SPOTS.shedChest }]);
  });
});

describe('containers', () => {
  function openCrate(seed?: string): TestGame {
    const game = createTestGame(seed);
    interactWith(game.context, SPOTS.openCrate);
    runFor(game, 3);
    return game;
  }
  const contentsOf = (game: TestGame, id: number) => game.context.state.interactables[id]?.contents;

  it('are used on arrival and always hold what was promised', () => {
    const game = openCrate();
    expect(eventsNamed(game, 'interactableUsed')).toEqual([{ interactableId: SPOTS.openCrate }]);
    expect(eventsNamed(game, 'containerOpened')).toHaveLength(1);
    expect(contentsOf(game, SPOTS.openCrate)).toContainEqual({ item: 'rope', quantity: 1 });
  });

  it('hold the same things for the same seed, whatever happened before', () => {
    const first = openCrate('same');
    const second = createTestGame('same');
    for (let i = 0; i < 50; i++) second.context.rng.next();
    interactWith(second.context, SPOTS.openCrate);
    runFor(second, 3);
    expect(contentsOf(second, SPOTS.openCrate)).toEqual(contentsOf(first, SPOTS.openCrate));
    const variety = new Set(['a', 'b', 'c', 'd', 'e'].map((seed) => JSON.stringify(contentsOf(openCrate(seed), SPOTS.openCrate))));
    expect(variety.size).toBeGreaterThan(1);
  });

  it('do not refill', () => {
    const game = openCrate();
    expect(takeAllFromContainer(game.context, SPOTS.openCrate).ok).toBe(true);
    interactWith(game.context, SPOTS.openCrate);
    expect(contentsOf(game, SPOTS.openCrate)).toEqual([]);
    expect(countItem(game.context.state.player.inventory, 'rope')).toBe(1);
  });

  it('give up single stacks and accept items back', () => {
    const game = openCrate();
    expect(takeFromContainer(game.context, SPOTS.openCrate, 0).ok).toBe(true);
    expect(countItem(game.context.state.player.inventory, 'rope')).toBe(1);
    expect(putIntoContainer(game.context, SPOTS.openCrate, 'rope').ok).toBe(true);
    expect(countItem(game.context.state.player.inventory, 'rope')).toBe(0);
    expect(takeFromContainer(game.context, SPOTS.openCrate, 99).ok).toBe(false);
  });

  it('keep what does not fit in a full pack', () => {
    const game = openCrate();
    const { inventory } = game.context.state.player;
    while (inventory.length < PLAYER_INVENTORY_SLOTS) inventory.push({ item: 'toolbox', quantity: 1 });
    expect(takeAllFromContainer(game.context, SPOTS.openCrate).ok).toBe(false);
    expect(contentsOf(game, SPOTS.openCrate)).toContainEqual({ item: 'rope', quantity: 1 });
    expect(inventory).toHaveLength(PLAYER_INVENTORY_SLOTS);
  });

  it('cannot be reached into from across the island', () => {
    const game = openCrate();
    placePlayer(game, 50, 50);
    expect(takeAllFromContainer(game.context, SPOTS.openCrate).ok).toBe(false);
  });

  it('with a combination ask for it, and open only to the right one', () => {
    const game = createTestGame();
    expect(submitLockCode(game.context, SPOTS.codeSafe, SAFE_CODE).ok).toBe(false); // too far away
    interactWith(game.context, SPOTS.codeSafe);
    runFor(game, 4);
    expect(eventsNamed(game, 'codeLockPrompt')).toEqual([{ interactableId: SPOTS.codeSafe }]);
    expect(submitLockCode(game.context, SPOTS.codeSafe, '0000').ok).toBe(false);
    expect(eventsNamed(game, 'containerOpened')).toHaveLength(0);
    expect(submitLockCode(game.context, SPOTS.codeSafe, SAFE_CODE).ok).toBe(true);
    expect(eventsNamed(game, 'containerOpened')).toHaveLength(1);
  });

  it.each([
    [SPOTS.pickableChest, 'lockpick_set'], [SPOTS.pickableChest, 'crowbar'], [SPOTS.keyLocker, 'church_key'],
  ] as const)('locked spot %i opens only with %s', (spot, item) => {
    const game = createTestGame();
    interactWith(game.context, spot);
    runFor(game, secondsToWalk(14));
    expect(eventsNamed(game, 'containerOpened')).toHaveLength(0);
    carry(game, item);
    interactWith(game.context, spot);
    expect(eventsNamed(game, 'containerOpened')).toHaveLength(1);
  });

  it('leaves notes to the story system beyond announcing them', () => {
    const game = createTestGame();
    interactWith(game.context, SPOTS.note);
    runFor(game, 3);
    expect(eventsNamed(game, 'interactableUsed')).toEqual([{ interactableId: SPOTS.note }]);
    expect(game.context.state.interactables[SPOTS.note]).toBeUndefined();
  });
});

it('a missing key keeps even the family home shut', () => {
  const game = createTestGame();
  leaveBehind(game, 'family_home_key');
  setPlayerDestination(game.context, INSIDE_HOME);
  runFor(game, secondsToWalk(35));
  expect(game.context.state.unlockedBuildings).toEqual([]);
});

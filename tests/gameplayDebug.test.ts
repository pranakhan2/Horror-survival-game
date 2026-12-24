/** The debug tools do what they say, and leave their mark on the save. */
import { describe, expect, it } from 'vitest';
import { distance } from '../src/core/grid';
import { countItem } from '../src/sim/inventory';
import { minuteOfDay } from '../src/sim/queries';
import { MINUTES_PER_DAY } from '../src/sim/types';
import {
  DEBUG_OPTIONS, DEBUG_USED_FLAG, DebugOption, changeSanity, combatAttack, combatMove, craft, debugAdvanceTime, debugEndCombat, debugGiveItem,
  debugGiveStarterKit, debugGrantExperience, debugGrantPerkPoint, debugKillNearbyMonsters, debugOptions, debugRevealMap, debugSetClock,
  debugSetHealth, debugSetLevel, debugSetOption, debugSetSanity, debugSpawnMonster, debugTeleport, debugUnlockAll, deserialiseGameState,
  hurtPlayer, isPlayerTurn, serialiseGameState, spawnMonster, startCombat, stepCombat, endTurn,
} from '../src/sim/gameplay';
import { FIXTURE_SIZE, TestGame, addFollower, createTestGame, eventsNamed, monsterRef, placePlayer, runFor } from './helpers/gameplayFixture';

const carried = (game: TestGame, item: Parameters<typeof countItem>[1]): number => countItem(game.context.state.player.inventory, item);

function fight(x = 21): { game: TestGame; ids: number[] } {
  const game = createTestGame();
  const ids = [19, 20, 21].map((y) => spawnMonster(game.context, 'fogwalker', { x, y }).id);
  startCombat(game.context, ids);
  return { game, ids };
}

describe('the mark on the save', () => {
  it('is absent from an honest game, and survives saving once made', () => {
    const { context } = createTestGame();
    debugOptions(context);
    expect(context.state.flags[DEBUG_USED_FLAG]).toBeUndefined();
    debugGrantPerkPoint(context);
    expect(deserialiseGameState(serialiseGameState(context.state), FIXTURE_SIZE).flags['debug.used']).toBe(true);
  });

  it.each<[string, (game: TestGame) => unknown]>([
    ['give', ({ context }) => debugGiveItem(context, 'rope', 1)], ['kit', ({ context }) => debugGiveStarterKit(context, 'early')],
    ['health', ({ context }) => debugSetHealth(context, 50)], ['sanity', ({ context }) => debugSetSanity(context, 50)],
    ['experience', ({ context }) => debugGrantExperience(context, 5)], ['level', ({ context }) => debugSetLevel(context, 2)],
    ['teleport', ({ context }) => debugTeleport(context, { x: 5, y: 50 })], ['map', ({ context }) => debugRevealMap(context)],
    ['clock', ({ context }) => debugSetClock(context, 60)], ['time', ({ context }) => debugAdvanceTime(context, 1)],
    ['spawn', ({ context }) => debugSpawnMonster(context, 'thrall', 9)], ['kill', ({ context }) => debugKillNearbyMonsters(context, 5)],
    ['unlock', ({ context }) => debugUnlockAll(context)], ['option', ({ context }) => debugSetOption(context, 'unseen', true)],
  ])('is made by %s', (_name, use) => {
    const game = createTestGame();
    use(game);
    expect(game.context.state.flags[DEBUG_USED_FLAG]).toBe(true);
  });
});

describe('things and the player', () => {
  it('gives items, and puts what will not fit in the stash', () => {
    const game = createTestGame();
    expect(debugGiveItem(game.context, 'nails', 10).ok).toBe(true);
    expect(carried(game, 'nails')).toBe(10);
    expect(debugGiveItem(game.context, 'rope', 0).ok).toBe(false);
    for (const tier of ['early', 'mid', 'late'] as const) expect(debugGiveStarterKit(game.context, tier).ok).toBe(true);
    const { player, base } = game.context.state;
    expect(countItem([...player.inventory, ...base.stash], 'hunting_rifle')).toBe(1);
    expect(player.inventory.length).toBeLessThanOrEqual(20);
  });

  it('sets health and sanity within their bounds', () => {
    const { context } = createTestGame();
    debugSetHealth(context, 37);
    debugSetSanity(context, 500);
    expect(context.state.player).toMatchObject({ health: 37, sanity: 100 });
  });

  it('grants experience and perk points, and sets levels both ways', () => {
    const { context } = createTestGame();
    const { player } = context.state;
    debugGrantExperience(context, 340);
    expect(player).toMatchObject({ level: 3, unspentPerkPoints: 2 });
    debugGrantPerkPoint(context);
    expect(player.unspentPerkPoints).toBe(3);
    debugSetLevel(context, 9);
    expect(player).toMatchObject({ level: 9, unspentPerkPoints: 8 });
    debugSetLevel(context, 1);
    expect(player).toMatchObject({ level: 1, experience: 0, unspentPerkPoints: 0 });
  });
});

describe('place and time', () => {
  it('teleports to free ground with the follower, out of a fight and out of a walk', () => {
    const { game } = fight();
    const follower = addFollower(game);
    expect(debugTeleport(game.context, { x: 40, y: 15 }).ok).toBe(true); // inside the wall
    const { state } = game.context;
    expect(state.combat).toBeNull();
    expect(state.player.path).toEqual([]);
    expect(distance(state.player.tile, { x: 40, y: 15 })).toBeLessThanOrEqual(1);
    expect(distance(follower.tile, state.player.tile)).toBeLessThan(2);
    expect(debugTeleport(game.context, { x: -4, y: 0 }).ok).toBe(false);
  });

  it('reveals the map', () => {
    const game = createTestGame();
    debugRevealMap(game.context);
    expect(game.context.state.explored.every((tile) => tile === 1)).toBe(true);
    expect(game.context.state.discoveredSites).toHaveLength(game.context.island.sites.length);
  });

  it('moves the clock on, past dawn and dusk', () => {
    const game = createTestGame();
    const before = game.context.state.clockMinutes;
    debugSetClock(game.context, 60);
    expect(minuteOfDay(game.context.state)).toBeCloseTo(60);
    expect(game.context.state.clockMinutes).toBeGreaterThan(before);
    expect(eventsNamed(game, 'nightFell')).toHaveLength(1);
    debugAdvanceTime(game.context, 2 * MINUTES_PER_DAY);
    expect(eventsNamed(game, 'dayBegan')).toHaveLength(2);
    expect(debugSetClock(game.context, 5000).ok).toBe(false);
  });

  it('unlocks everything', () => {
    const { context } = createTestGame();
    debugUnlockAll(context);
    expect(context.state.unlockedBuildings).toEqual([0, 1]);
    expect(context.state.interactables[1]?.unlocked).toBe(true);
  });
});

describe('monsters and fights', () => {
  it('spawns at a distance and kills within one', () => {
    const game = createTestGame();
    debugSpawnMonster(game.context, 'thrall', 8);
    const [monster] = game.context.state.monsters;
    expect(distance(monster!.tile, game.context.state.player.tile)).toBeCloseTo(8, -0.5);
    debugKillNearbyMonsters(game.context, 3);
    expect(monster!.mood).not.toBe('dead');
    debugKillNearbyMonsters(game.context, 12);
    expect(monster!.mood).toBe('dead');
  });

  it.each(['victory', 'fled', 'defeat'] as const)('ends a fight in %s', (outcome) => {
    const { game } = fight();
    expect(debugEndCombat(game.context, outcome).ok).toBe(true);
    expect(game.context.state.combat).toBeNull();
    expect(eventsNamed(game, 'combatEnded')).toEqual([{ outcome }]);
    expect(eventsNamed(game, 'playerCollapsed')).toHaveLength(outcome === 'defeat' ? 1 : 0);
    expect(debugEndCombat(game.context, outcome).ok).toBe(false);
  });

  it('leaves the turn order whole after killing whoever was acting', () => {
    const { game } = fight();
    const far = spawnMonster(game.context, 'tide_horror', { x: 32, y: 20 });
    startCombat(game.context, [far.id]);
    endTurn(game.context);
    debugKillNearbyMonsters(game.context, 5);
    for (let step = 0; step < 50 && !isPlayerTurn(game.context); step++) stepCombat(game.context);
    expect(isPlayerTurn(game.context)).toBe(true);
    expect(game.context.state.combat!.order).toEqual([{ type: 'player' }, monsterRef(far)]);
  });
});

describe('options', () => {
  function withOption(option: DebugOption, game = createTestGame()): TestGame {
    debugSetOption(game.context, option, true);
    return game;
  }

  it('are off until set, and can be turned off again', () => {
    const { context } = createTestGame();
    expect(Object.values(debugOptions(context))).toEqual(DEBUG_OPTIONS.map(() => false));
    debugSetOption(context, 'unseen', true);
    expect(debugOptions(context).unseen).toBe(true);
    debugSetOption(context, 'unseen', false);
    expect(debugOptions(context).unseen).toBe(false);
  });

  it('invulnerable and steadyMind', () => {
    const { context } = withOption('steadyMind', withOption('invulnerable'));
    hurtPlayer(context, 60);
    changeSanity(context, -60);
    expect(context.state.player).toMatchObject({ health: 100, sanity: 100 });
  });

  it('unseen', () => {
    const game = withOption('unseen');
    const passer = spawnMonster(game.context, 'thrall', { x: 24, y: 21 });
    const hunter = spawnMonster(game.context, 'thrall', { x: 20, y: 24 }, { mood: 'stalking' });
    runFor(game, 3);
    expect(game.context.state.combat).toBeNull();
    expect([passer.mood, hunter.mood]).not.toContain('stalking');
  });

  it('freeCrafting', () => {
    const game = withOption('freeCrafting');
    const before = [...game.context.state.player.inventory];
    expect(craft(game.context, 'lockpick_set').ok).toBe(true);
    expect(game.context.state.player.inventory).toEqual(expect.arrayContaining(before));
  });

  it('freeActions', () => {
    const { game, ids } = fight();
    withOption('freeActions', game);
    for (let blow = 0; blow < 5; blow++) combatAttack(game.context, { type: 'monster', id: ids[1]! });
    combatMove(game.context, { x: 20, y: 19 });
    expect(isPlayerTurn(game.context)).toBe(true);
    expect(game.context.state.combat!.actionPointsLeft).toBe(6);
  });

  it('do nothing to an ordinary game', () => {
    const game = createTestGame();
    placePlayer(game, 20, 20);
    hurtPlayer(game.context, 10);
    expect(game.context.state.player.health).toBe(90);
  });
});

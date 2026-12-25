/** The clock, carried lights, sanity, endings and saving. */
import { describe, expect, it } from 'vitest';
import { countItem } from '../src/sim/inventory';
import { DAWN_MINUTE, DUSK_MINUTE, MINUTES_PER_DAY } from '../src/sim/types';
import { WHISPERS } from '../src/sim/gameplay/narration';
import {
  deserialiseGameState, equipLight, gameplaySystem, playerLightRadius, sanityChangePerMinute, serialiseGameState, setPlayerDestination,
  spawnMonster, toggleLight,
} from '../src/sim/gameplay';
import { FIXTURE_SIZE, TestGame, createTestGame, eventsNamed, logText, placePlayer, runFor, secondsToWalk } from './helpers/gameplayFixture';

function makeItNight(game: TestGame): void {
  game.context.state.clockMinutes = DUSK_MINUTE + 60;
  runFor(game, 0.1);
}

describe('the clock', () => {
  it('passes half a game minute each second, and counts the seconds played', () => {
    const game = createTestGame();
    const before = game.context.state.clockMinutes;
    runFor(game, 10);
    expect(game.context.state.clockMinutes - before).toBeCloseTo(5);
    expect(game.context.state.playSeconds).toBeCloseTo(10);
  });

  it('announces dusk once', () => {
    const game = createTestGame();
    game.context.state.clockMinutes = DUSK_MINUTE - 1;
    runFor(game, 3);
    expect(eventsNamed(game, 'nightFell')).toEqual([{ day: 1 }]);
  });

  it('announces every dawn and dusk that a jump passes over, in order', () => {
    const game = createTestGame();
    runFor(game, 0.1);
    game.context.state.clockMinutes = 2 * MINUTES_PER_DAY + DAWN_MINUTE + 5;
    runFor(game, 0.1);
    expect(game.recorded.filter(({ name }) => name === 'dayBegan' || name === 'nightFell')).toEqual([
      { name: 'nightFell', payload: { day: 1 } }, { name: 'dayBegan', payload: { day: 2 } },
      { name: 'nightFell', payload: { day: 2 } }, { name: 'dayBegan', payload: { day: 3 } },
    ]);
  });

  it('lets corpses lie through one dawn and no longer', () => {
    const game = createTestGame();
    const corpse = spawnMonster(game.context, 'fogwalker', { x: 50, y: 50 }, { mood: 'dead' });
    game.context.state.clockMinutes = MINUTES_PER_DAY + DAWN_MINUTE + 1;
    runFor(game, 0.1);
    expect(game.context.state.monsters).toContain(corpse);
    game.context.state.clockMinutes += MINUTES_PER_DAY;
    runFor(game, 0.1);
    expect(game.context.state.monsters).not.toContain(corpse);
  });
});

describe('carried lights', () => {
  it('shine only when on', () => {
    const game = createTestGame();
    expect(playerLightRadius(game.context.state)).toBe(0);
    expect(toggleLight(game.context).ok).toBe(true);
    expect(playerLightRadius(game.context.state)).toBeGreaterThan(0);
  });

  it('take the next batteries by themselves, then gutter out', () => {
    const game = createTestGame();
    const { player } = game.context.state;
    toggleLight(game.context);
    player.lightFuelMinutes = 0.5;
    runFor(game, 2);
    expect(player.lightOn).toBe(true);
    expect(countItem(player.inventory, 'batteries')).toBe(1);
    player.inventory = player.inventory.filter((stack) => stack.item !== 'batteries');
    player.lightFuelMinutes = 0.5;
    runFor(game, 2);
    expect(player.lightOn).toBe(false);
    expect(logText(game)).toContain('gutters');
    expect(toggleLight(game.context).ok).toBe(false);
  });

  it('remember their fuel when swapped', () => {
    const game = createTestGame();
    const { player } = game.context.state;
    player.inventory.push({ item: 'oil_lantern', quantity: 1 }, { item: 'lamp_oil', quantity: 1 });
    player.lightFuelMinutes = 42;
    equipLight(game.context, 'oil_lantern');
    expect(player.lightFuelMinutes).toBe(0);
    equipLight(game.context, 'flashlight');
    expect(player.lightFuelMinutes).toBe(42);
  });

  it('a torch burns itself away', () => {
    const game = createTestGame();
    const { player } = game.context.state;
    player.inventory.push({ item: 'torch', quantity: 1 });
    equipLight(game.context, 'torch');
    toggleLight(game.context);
    expect(countItem(player.inventory, 'torch')).toBe(1);
    player.lightFuelMinutes = 0.5;
    runFor(game, 2);
    expect(countItem(player.inventory, 'torch')).toBe(0);
    expect(player).toMatchObject({ equippedLight: null, lightOn: false });
  });
});

describe('real time', () => {
  it('a set of batteries lasts for some 5800 tiles on foot', () => {
    const game = createTestGame();
    makeItNight(game);
    toggleLight(game.context);
    runFor(game, secondsToWalk(5400), 1);
    expect(countItem(game.context.state.player.inventory, 'batteries')).toBe(2); // still on the set that came loaded
    runFor(game, secondsToWalk(800), 1);
    expect(countItem(game.context.state.player.inventory, 'batteries')).toBe(1);
  });
});

describe('sanity', () => {
  it('drains in outdoor darkness and holds steady with a light', () => {
    const game = createTestGame();
    makeItNight(game);
    expect(sanityChangePerMinute(game.context)).toBeLessThan(0);
    toggleLight(game.context);
    expect(sanityChangePerMinute(game.context)).toBe(0);
  });

  it('survives a whole night outdoors: above 50 with a light, still above collapse without', () => {
    for (const [hasLight, minimum] of [[true, 90], [false, 35]] as const) {
      const game = createTestGame();
      makeItNight(game);
      if (hasLight) toggleLight(game.context);
      runFor(game, 9 * 60 * 2, 1);
      expect(game.context.state.player.sanity).toBeGreaterThan(minimum);
    }
  });

  it('returns by day, and faster at home', () => {
    const game = createTestGame();
    const outdoors = sanityChangePerMinute(game.context);
    expect(outdoors).toBeGreaterThan(0);
    game.context.state.base.established = true;
    placePlayer(game, 33, 33);
    expect(sanityChangePerMinute(game.context)).toBeGreaterThan(outdoors);
  });

  it('suffers near a stalking monster and at the ritual site', () => {
    const game = createTestGame();
    const calm = sanityChangePerMinute(game.context);
    const monster = spawnMonster(game.context, 'whisperer', { x: 25, y: 20 }, { mood: 'roaming' });
    expect(sanityChangePerMinute(game.context)).toBe(calm);
    monster.mood = 'stalking';
    expect(sanityChangePerMinute(game.context)).toBeLessThan(calm);
    placePlayer(game, 57, 57);
    expect(sanityChangePerMinute(game.context)).toBeLessThan(0);
  });

  it('brings whispers and figments when low, and figments never start a fight', () => {
    const game = createTestGame();
    for (let second = 0; second < 300; second++) {
      game.context.state.player.sanity = 25;
      runFor(game, 1, 0.5);
    }
    const lines = eventsNamed(game, 'log').map((line) => line.text);
    expect(lines.some((line) => WHISPERS.includes(line))).toBe(true);
    expect(eventsNamed(game, 'monsterSpawned').length).toBeGreaterThan(0);
    expect(eventsNamed(game, 'hallucinationDispelled').length).toBeGreaterThan(0);
    expect(game.context.state.monsters.length).toBeLessThanOrEqual(2);
    expect(eventsNamed(game, 'combatStarted')).toHaveLength(0);
  });
});

describe('endings', () => {
  it.each([['health', 'died'], ['sanity', 'lost_mind']] as const)('no %s left means %s, once, when collapse is final', (field, ending) => {
    const game = createTestGame('test', undefined, 'harrowed');
    game.context.state.player[field] = 0;
    runFor(game, 1);
    expect(game.context.state.ending).toBe(ending);
    expect(eventsNamed(game, 'gameEnded')).toEqual([{ ending }]);
    expect(setPlayerDestination(game.context, { x: 1, y: 1 }).ok).toBe(false);
  });
});

describe('saving', () => {
  it('survives the round trip and carries on identically', () => {
    const game = createTestGame();
    for (let i = 0; i < 4; i++) spawnMonster(game.context, 'thrall', { x: 45 + i, y: 45 });
    setPlayerDestination(game.context, { x: 30, y: 27 });
    runFor(game, 1.3);
    const restored = createTestGame();
    restored.context.state = deserialiseGameState(serialiseGameState(game.context.state), FIXTURE_SIZE);
    restored.context.rng.state = restored.context.state.rngState;
    expect(restored.context.state).toEqual(game.context.state);
    expect(restored.context.state.explored).toBeInstanceOf(Uint8Array);
    for (const each of [game, restored]) gameplaySystem.update?.(each.context, 5);
    expect(restored.context.state).toEqual(game.context.state);
  });

  it('refuses text that is not a save it understands', () => {
    const { context } = createTestGame();
    expect(() => deserialiseGameState('{oh')).toThrow(/damaged/);
    expect(() => deserialiseGameState('null')).toThrow();
    expect(() => deserialiseGameState('{"version":1}')).toThrow(/another version/);
    expect(() => deserialiseGameState('{"version":4}')).toThrow(/incomplete/);
    const saved = serialiseGameState(context.state);
    expect(() => deserialiseGameState(saved)).toThrow(/smaller island/); // the fixture is not a full-sized map
    expect(() => deserialiseGameState(saved.replace('"explored":"', '"explored":"*'), FIXTURE_SIZE)).toThrow(/damaged/);
    expect(deserialiseGameState(saved.replace(/"playSeconds":[^,]*,/, ''), FIXTURE_SIZE).playSeconds).toBe(0);
  });
});

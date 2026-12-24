/** Difficulty: what each level changes, changing it mid-game, and collapse as a setback or an end. */
import { describe, expect, it } from 'vitest';
import { distance } from '../src/core/grid';
import { Rng } from '../src/core/rng';
import { rollLoot } from '../src/content/lootTables';
import { DIFFICULTY_LEVELS, DIFFICULTY_SETTINGS, DifficultyLevel } from '../src/sim/difficulty';
import { buildingAtTile } from '../src/sim/queries';
import {
  changeSanity, combatAttack, createEmptyGameState, deserialiseGameState, endTurn, fleeChance, interactWith, isPlayerTurn, makeNoise,
  sanityChangePerMinute, serialiseGameState, setDifficulty, setPlayerDestination, spawnMonster, startCombat, stepCombat, useItem,
} from '../src/sim/gameplay';
import { noticeRange } from '../src/sim/gameplay/monsterSenses';
import type { MonsterSpawn } from '../src/world/types';
import { FIXTURE_SIZE,
  HOME_BUILDING_ID, PLAYER_START, SPOTS, TestGame, addFollower, createFixtureIsland, createTestGame, eventsNamed, logText, monsterRef,
  placePlayer, runFor,
} from './helpers/gameplayFixture';

const gameAt = (level: DifficultyLevel, seed = 'test'): TestGame => createTestGame(seed, undefined, level);

/** Measures something on each level, gentlest first. */
function acrossLevels(measure: (game: TestGame) => number): number[] {
  return DIFFICULTY_LEVELS.map((level) => measure(gameAt(level)));
}

function expectRising(values: number[]): void {
  expect(values[1], String(values)).toBeGreaterThan(values[0]!);
  expect(values[2], String(values)).toBeGreaterThan(values[1]!);
}

describe('the chosen level', () => {
  it('is the gentle one unless asked, for new games and for old saves', () => {
    const state = createEmptyGameState('new', createFixtureIsland());
    expect(state.difficulty).toBe('wanderer');
    expect(createEmptyGameState('new', createFixtureIsland(), 'harrowed').difficulty).toBe('harrowed');
    const oldSave = serialiseGameState(state).replace('"difficulty":"wanderer",', '');
    expect(oldSave).not.toContain('difficulty');
    expect(deserialiseGameState(oldSave).difficulty).toBe('wanderer');
    expect(deserialiseGameState(serialiseGameState({ ...state, difficulty: 'harrowed' }), FIXTURE_SIZE).difficulty).toBe('harrowed');
  });

  it('can be changed mid-game, at once, with a line in the log', () => {
    const game = gameAt('wanderer');
    const monster = spawnMonster(game.context, 'fogwalker', { x: 40, y: 40 }, { mood: 'roaming' });
    const before = noticeRange(game.context, monster);
    setDifficulty(game.context, 'harrowed');
    expect(noticeRange(game.context, monster)).toBeGreaterThan(before);
    expect(logText(game)).toContain('Harrowed');
    setDifficulty(game.context, 'harrowed');
    expect(eventsNamed(game, 'log')).toHaveLength(1);
  });
});

describe('each multiplier', () => {
  it('damageTaken: the same blow costs the player and their follower more', () => {
    for (const victim of ['player', 'follower'] as const) {
      expectRising(acrossLevels((game) => {
        const { state, rng } = game.context;
        const monster = spawnMonster(game.context, 'tide_horror', { x: 21, y: 20 });
        if (victim === 'follower') {
          addFollower(game, { tile: { x: 22, y: 20 }, health: 500, maxHealth: 500 });
        }
        startCombat(game.context, [monster.id]);
        if (victim === 'follower') placePlayer(game, 14, 20);
        rng.chance = () => true;
        rng.int = (_min, max) => max;
        endTurn(game.context);
        const ofMonster = () => eventsNamed(game, 'attackResolved').find(({ attacker }) => attacker.type === 'monster');
        while (!ofMonster() && stepCombat(game.context));
        expect(ofMonster()!.target.type).toBe(victim === 'player' ? 'player' : 'survivor');
        if (victim === 'player') expect(state.player.health).toBe(100 - ofMonster()!.damage);
        return ofMonster()!.damage;
      }));
    }
  });

  it('damageDealt: the player hits harder on gentler levels', () => {
    expectRising(acrossLevels((game) => {
      const monster = spawnMonster(game.context, 'tide_horror', { x: 21, y: 20 });
      startCombat(game.context, [monster.id]);
      game.context.rng.chance = () => true;
      game.context.rng.int = (_min, max) => max;
      combatAttack(game.context, monsterRef(monster));
      return -eventsNamed(game, 'attackResolved')[0]!.damage;
    }));
  });

  it('sanityLoss: shocks and slow strain both bite harder', () => {
    expectRising(acrossLevels((game) => {
      changeSanity(game.context, -10);
      return 100 - game.context.state.player.sanity;
    }));
    expectRising(acrossLevels((game) => {
      game.context.state.clockMinutes = 22 * 60;
      return -sanityChangePerMinute(game.context);
    }));
  });

  it('recovery: items and daylight restore more on gentler levels', () => {
    expectRising(acrossLevels((game) => {
      game.context.state.player.health = 20;
      useItem(game.context, 'bandage');
      return -game.context.state.player.health;
    }));
    expectRising(acrossLevels((game) => -sanityChangePerMinute(game.context)));
  });

  it('monsterAwareness: they see, hear and join in from farther away', () => {
    expectRising(acrossLevels((game) => noticeRange(game.context, spawnMonster(game.context, 'thrall', { x: 40, y: 40 }))));
    const wokenBy = (level: DifficultyLevel): boolean => {
      const game = gameAt(level);
      const listener = spawnMonster(game.context, 'fogwalker', { x: 20, y: 29 });
      makeNoise(game.context, PLAYER_START, 10);
      return listener.mood === 'stalking';
    };
    expect([wokenBy('wanderer'), wokenBy('islander')]).toEqual([false, true]);
    expectRising(acrossLevels((game) => {
      const target = spawnMonster(game.context, 'fogwalker', { x: 22, y: 20 });
      spawnMonster(game.context, 'fogwalker', { x: 20, y: 27 }, { mood: 'roaming' }); // 7 tiles away
      spawnMonster(game.context, 'fogwalker', { x: 11, y: 20 }, { mood: 'roaming' }); // 9 tiles away
      startCombat(game.context, [target.id]);
      return eventsNamed(game, 'combatStarted')[0]!.enemies.length;
    }));
  });

  it('lootAbundance: gentler levels find more, the same each time', () => {
    const averageStacks = (abundance: number): number => {
      const rng = new Rng('abundance');
      let total = 0;
      for (let i = 0; i < 1000; i++) total += rollLoot('bedroom', 0.3, rng, abundance).length;
      return total;
    };
    expectRising(DIFFICULTY_LEVELS.map((level) => -averageStacks(DIFFICULTY_SETTINGS[level].lootAbundance)));
    const searched = (): unknown => {
      const game = gameAt('wanderer', 'loot');
      interactWith(game.context, SPOTS.openCrate);
      runFor(game, 2);
      return game.context.state.interactables[SPOTS.openCrate];
    };
    expect(searched()).toBeDefined();
    expect(searched()).toEqual(searched());
  });

  it('fleeBonus: running is easier on gentler levels, and never beyond certain', () => {
    const chances = acrossLevels((game) => {
      const monster = spawnMonster(game.context, 'fogwalker', { x: 21, y: 20 });
      startCombat(game.context, [monster.id]);
      return -fleeChance(game.context);
    });
    expectRising(chances);
    expect(Math.min(...chances)).toBeGreaterThanOrEqual(-1);
  });
});

describe('monster population', () => {
  /** Ten monsters on the first walk, ten in the far corners, and the Unravelled standing on the road itself. */
  function crowdedIsland() {
    const island = createFixtureIsland();
    const near: MonsterSpawn[] = Array.from({ length: 10 }, (_, i) => ({ kind: 'fogwalker', tile: { x: 21 + i, y: 19 }, siteId: null }));
    const far: MonsterSpawn[] = Array.from({ length: 10 }, (_, i) => ({ kind: 'thrall', tile: { x: 50 + i, y: 60 }, siteId: null }));
    island.monsterSpawns = [...near, { kind: 'unraveled', tile: { x: 24, y: 18 }, siteId: 2 }, ...far];
    return island;
  }
  const monstersAt = (level: DifficultyLevel) => createTestGame('crowd', crowdedIsland(), level).context.state.monsters;

  it('thins by level, the same way every time', () => {
    expect(DIFFICULTY_LEVELS.map((level) => monstersAt(level).length)).toEqual([13, 18, 21]);
    expect(monstersAt('wanderer')).toEqual(monstersAt('wanderer'));
  });

  it('empties the first walk before anywhere else, and never spares the Unravelled', () => {
    const monsters = monstersAt('wanderer');
    expect(monsters.filter((monster) => monster.kind === 'unraveled')).toHaveLength(1);
    expect(monsters.filter((monster) => monster.kind === 'thrall')).toHaveLength(10);
    expect(monsters.filter((monster) => monster.kind === 'fogwalker')).toHaveLength(2);
  });
});

describe('collapse', () => {
  it.each([['wanderer', 'health'], ['islander', 'sanity']] as const)('as a %s is a setback when %s runs out', (level, cause) => {
    const game = gameAt(level);
    const { state } = game.context;
    placePlayer(game, 50, 50);
    const hunter = spawnMonster(game.context, 'thrall', { x: 55, y: 50 }, { mood: 'stalking' });
    const belongings = structuredClone(state.player.inventory);
    const before = state.clockMinutes;
    state.player[cause] = 0;
    runFor(game, 0.1);

    expect(state.ending).toBeNull();
    expect(eventsNamed(game, 'gameEnded')).toHaveLength(0);
    expect(eventsNamed(game, 'playerCollapsed')).toEqual([{ cause, wokeAt: PLAYER_START }]);
    expect(state.player.health).toBe(50);
    expect(state.player.sanity).toBeGreaterThan(39.9); // forty, less a moment of night air
    expect(state.player.inventory).toEqual(belongings);
    expect(state.clockMinutes - before).toBeCloseTo(6 * 60, 0);
    expect(hunter.mood).toBe('roaming');
    if (cause === 'sanity') expect(logText(game)).toContain('sea-water in your shoes');
    expect(setPlayerDestination(game.context, { x: 20, y: 25 }).ok).toBe(true);
  });

  it('ends a fight in defeat and wakes the player at home, with their follower', () => {
    const game = gameAt('wanderer');
    const { state, island } = game.context;
    state.base.established = true;
    state.flags.home_breached = true;
    const follower = addFollower(game);
    const monster = spawnMonster(game.context, 'tide_horror', { x: 21, y: 20 });
    startCombat(game.context, [monster.id]);
    for (let step = 0; step < 500 && state.combat; step++) {
      state.player.health = Math.min(state.player.health, 1);
      follower.health = follower.maxHealth;
      if (isPlayerTurn(game.context)) endTurn(game.context);
      else stepCombat(game.context);
    }
    expect(eventsNamed(game, 'combatEnded')).toEqual([{ outcome: 'defeat' }]);
    expect(eventsNamed(game, 'playerCollapsed')).toHaveLength(1);
    expect(eventsNamed(game, 'buildingEntered')).toEqual([{ buildingId: HOME_BUILDING_ID }]);
    expect(buildingAtTile(island, state.player.tile)).toBe(HOME_BUILDING_ID);
    expect(distance(follower.tile, state.player.tile)).toBeLessThan(3);
    expect(state.flags.home_breached).toBeUndefined();
    // The way out is open, and nothing is waiting to begin again.
    setPlayerDestination(game.context, { x: 34, y: 40 });
    runFor(game, 5);
    expect(state.player.tile).toEqual({ x: 34, y: 40 });
    expect(eventsNamed(game, 'playerCollapsed')).toHaveLength(1);
  });

  it.each([['health', 'died'], ['sanity', 'lost_mind']] as const)('is final when harrowed: no %s means %s', (field, ending) => {
    const game = gameAt('harrowed');
    game.context.state.player[field] = 0;
    runFor(game, 1);
    expect(game.context.state.ending).toBe(ending);
    expect(eventsNamed(game, 'playerCollapsed')).toHaveLength(0);
  });
});

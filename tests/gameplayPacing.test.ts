/** Before the family home is found nothing hunts the player; for a day after, little does. */
import { describe, expect, it } from 'vitest';
import { distance } from '../src/core/grid';
import { MONSTER_KINDS } from '../src/content/ids';
import { DIFFICULTY_LEVELS } from '../src/sim/difficulty';
import { GLIMPSE_LINES } from '../src/sim/gameplay/narration';
import { noticeRange } from '../src/sim/gameplay/monsterSenses';
import { DUSK_MINUTE, MINUTES_PER_DAY } from '../src/sim/types';
import {
  engageMonster, isOpeningGrace, isSettlingIn, makeNoise, sanityChangePerMinute, setPlayerDestination, spawnMonster, startCombat,
  stepCombat, endTurn, isPlayerTurn,
} from '../src/sim/gameplay';
import {
  TestGame, addFollower, beforeFindingHome, createFixtureIsland, createTestGame, eventsNamed, monsterRef, placePlayer, runFor,
} from './helpers/gameplayFixture';

function arriving(level: (typeof DIFFICULTY_LEVELS)[number] = 'islander'): TestGame {
  const game = createTestGame('arrival', createFixtureIsland(), level);
  beforeFindingHome(game);
  return game;
}

/** The home has just been found. */
function justFound(): TestGame {
  const game = arriving();
  game.context.state.base.established = true;
  runFor(game, 0.1);
  return game;
}

const glimpses = (game: TestGame) => eventsNamed(game, 'log').filter(({ text }) => GLIMPSE_LINES.includes(text));

describe('before the home is found', () => {
  it.each(DIFFICULTY_LEVELS)('nothing begins a fight or gives chase, as a %s', (level) => {
    const game = arriving(level);
    const monsters = MONSTER_KINDS.map((kind, index) => spawnMonster(game.context, kind, { x: 16 + index * 2, y: 27 }));
    monsters.push(spawnMonster(game.context, 'thrall', { x: 26, y: 20 }, { mood: 'stalking' }));
    for (const goal of [{ x: 22, y: 27 }, { x: 30, y: 27 }, { x: 12, y: 26 }]) {
      setPlayerDestination(game.context, goal);
      for (let second = 0; second < 8; second++) {
        runFor(game, 1);
        expect(game.context.state.monsters.every(({ mood }) => mood !== 'stalking')).toBe(true);
      }
    }
    expect(game.context.state.combat).toBeNull();
    expect(eventsNamed(game, 'monsterNoticedPlayer')).toHaveLength(0);
  });

  it('a wandering monster keeps its distance from a walking player', () => {
    const game = arriving();
    const monster = spawnMonster(game.context, 'fogwalker', { x: 32, y: 26 });
    setPlayerDestination(game.context, { x: 56, y: 27 });
    let nearest = Infinity;
    for (let tick = 0; tick < 200; tick++) {
      runFor(game, 0.1);
      nearest = Math.min(nearest, distance(monster.tile, game.context.state.player.tile));
    }
    expect(nearest).toBeGreaterThanOrEqual(7);
    expect(glimpses(game)).toHaveLength(1);
  });

  it('one that is cornered is simply gone', () => {
    const game = arriving();
    const monster = spawnMonster(game.context, 'thrall', { x: 12, y: 32 }); // shut in the shed
    game.context.state.unlockedBuildings = [1];
    placePlayer(game, 13, 35); // in the only doorway
    runFor(game, 2);
    expect(distance(monster.tile, game.context.state.player.tile)).toBeGreaterThan(10);
  });

  it('what lies in wait goes on waiting, even underfoot', () => {
    const game = arriving();
    const lurker = spawnMonster(game.context, 'mire_lurker', { x: 21, y: 21 });
    runFor(game, 5);
    expect(lurker).toMatchObject({ mood: 'dormant', tile: { x: 21, y: 21 } });
  });

  it('glimpses are spaced out', () => {
    const game = arriving();
    for (let visit = 0; visit < 5; visit++) {
      spawnMonster(game.context, 'fogwalker', { x: 26, y: 20 + visit });
      runFor(game, 6);
    }
    expect(glimpses(game)).toHaveLength(1);
  });

  it('noise brings nothing', () => {
    const game = arriving();
    const listener = spawnMonster(game.context, 'thrall', { x: 38, y: 27 });
    makeNoise(game.context, { x: 20, y: 20 }, 40);
    expect(listener.mood).toBe('roaming');
  });

  it('the player may still pick a fight, with one of them, alone', () => {
    const game = arriving();
    addFollower(game);
    const chosen = spawnMonster(game.context, 'fogwalker', { x: 26, y: 20 });
    for (const y of [18, 22]) spawnMonster(game.context, 'fogwalker', { x: 26, y }, { mood: 'stalking' });
    expect(engageMonster(game.context, chosen.id).ok).toBe(true);
    game.context.state.player.health = game.context.state.player.maxHealth = 1000;
    for (let action = 0; action < 60 && game.context.state.combat; action++) {
      if (isPlayerTurn(game.context)) endTurn(game.context);
      else stepCombat(game.context);
    }
    expect(game.context.state.combat!.order).toEqual([{ type: 'player' }, monsterRef(chosen)]);
    expect(startCombat(arriving().context).ok).toBe(false);
  });

  it('the mind wears more slowly, and sees nothing that is not there', () => {
    const drainAtNight = (game: TestGame): number => {
      game.context.state.clockMinutes = DUSK_MINUTE + 10;
      return sanityChangePerMinute(game.context);
    };
    expect(drainAtNight(arriving())).toBeCloseTo(drainAtNight(createTestGame()) / 2);
    const game = arriving();
    for (let second = 0; second < 300; second++) {
      game.context.state.player.sanity = 25;
      runFor(game, 1, 0.5);
    }
    expect(eventsNamed(game, 'monsterSpawned')).toHaveLength(0);
  });
});

describe('the first day in the house', () => {
  it('comes between the opening and the ordinary rules', () => {
    const game = arriving();
    const { state } = game.context;
    expect([isOpeningGrace(state), isSettlingIn(state)]).toEqual([true, false]);
    state.base.established = true;
    runFor(game, 0.1);
    expect([isOpeningGrace(state), isSettlingIn(state)]).toEqual([false, true]);
    state.clockMinutes += MINUTES_PER_DAY;
    expect([isOpeningGrace(state), isSettlingIn(state)]).toEqual([false, false]);
  });

  it('dulls their senses', () => {
    const rangeIn = (game: TestGame): number =>
      noticeRange(game.context, spawnMonster(game.context, 'thrall', { x: 40, y: 40 }));
    expect(rangeIn(justFound())).toBeCloseTo(rangeIn(createTestGame()) * 0.6);
  });

  it('lets one more join a fight, and no others later', () => {
    const joined = (game: TestGame): number => {
      const first = spawnMonster(game.context, 'fogwalker', { x: 23, y: 20 });
      for (const y of [17, 18, 22, 23]) spawnMonster(game.context, 'fogwalker', { x: 22, y }, { mood: 'stalking' });
      startCombat(game.context, [first.id]);
      game.context.state.player.health = game.context.state.player.maxHealth = 1000;
      for (let action = 0; action < 60 && game.context.state.combat; action++) {
        if (isPlayerTurn(game.context)) endTurn(game.context);
        else stepCombat(game.context);
      }
      return game.context.state.combat!.order.length - 1;
    };
    expect(joined(justFound())).toBe(2);
    expect(joined(createTestGame())).toBe(5);
  });
});

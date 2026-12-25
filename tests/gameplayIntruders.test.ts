/** Something that got into the family home, and was still in there when it was shut again. */
import { describe, expect, it } from 'vitest';
import { distance } from '../src/core/grid';
import { rest } from '../src/sim/story/base/rest';
import { INTRUDER_LINE, HOUSE_QUIET_LINE } from '../src/sim/gameplay/narration';
import type { MonsterState } from '../src/sim/types';
import {
  HOME_BREACHED_FLAG, debugKillNearbyMonsters, debugSetOption, homeIntruderRefusal, hurtPlayer, intrudersAtHome, isHomeSecure, isPlayerRunning,
  spawnMonster,
} from '../src/sim/gameplay';
import {
  FIXTURE_SIZE, TestGame, beforeFindingHome, createFixtureIsland, createTestGame, eventsNamed, logText, placePlayer, runFor,
} from './helpers/gameplayFixture';

const PLAYER_AT = { x: 31, y: 31 };
const FAR_ROOM = { x: 36, y: 36 };

/** The player asleep on his feet in a corner of the house, whose door stands open. */
function atHome(island = createFixtureIsland()): TestGame {
  const game = createTestGame('intruder', island);
  game.context.state.unlockedBuildings = [0];
  placePlayer(game, PLAYER_AT.x, PLAYER_AT.y);
  return game;
}

/** A house divided by a wall, with a sealed door in it. */
function dividedHome(): TestGame {
  const island = createFixtureIsland();
  for (let x = 31; x < 37; x++) if (x !== 34) island.blocked[33 * FIXTURE_SIZE + x] = island.opaque[33 * FIXTURE_SIZE + x] = 1;
  island.innerDoors.push({ id: 0, buildingId: 0, tile: { x: 34, y: 33 }, keyItem: null, storyLocked: true });
  return atHome(island);
}

function breach(game: TestGame, isOpen: boolean): void {
  if (isOpen) game.context.state.flags[HOME_BREACHED_FLAG] = true;
  else delete game.context.state.flags[HOME_BREACHED_FLAG];
}

function runUntil(game: TestGame, isDone: () => boolean, seconds = 90): void {
  for (let elapsed = 0; elapsed < seconds && !isDone(); elapsed += 0.5) runFor(game, 0.5);
}

const isInside = (game: TestGame, monster: MonsterState): boolean => intrudersAtHome(game.context).includes(monster);

describe('something shut in the house with the player', () => {
  it('having walked in through a breach, comes for him and can be fought', () => {
    const game = atHome();
    breach(game, true);
    const monster = spawnMonster(game.context, 'fogwalker', { x: 34, y: 41 }, { mood: 'stalking' });
    runUntil(game, () => isInside(game, monster));
    expect(game.context.state.combat).toBeNull();
    breach(game, false);
    expect(isHomeSecure(game.context)).toBe(false);
    expect(isPlayerRunning(game.context)).toBe(true);
    runUntil(game, () => game.context.state.combat !== null, 20);
    expect(eventsNamed(game, 'combatStarted')).toEqual([{ enemies: [monster.id] }]);
  });

  it('knows he is there without seeing him, and says so by the usual notice', () => {
    const game = atHome();
    const monster = spawnMonster(game.context, 'fogwalker', FAR_ROOM, { mood: 'roaming' });
    for (let x = 31; x < 36; x++) game.context.island.opaque[34 * FIXTURE_SIZE + x] = game.context.island.blocked[34 * FIXTURE_SIZE + x] = 1;
    runFor(game, 0.2);
    expect(eventsNamed(game, 'monsterNoticedPlayer')).toEqual([{ monsterId: monster.id }]);
    runUntil(game, () => game.context.state.combat !== null, 20);
    expect(game.context.state.combat).not.toBeNull();
  });

  it('keeps him from sleeping, with a reason, until it is dead', () => {
    const game = atHome();
    spawnMonster(game.context, 'fogwalker', FAR_ROOM, { mood: 'roaming' });
    runFor(game, 0.1);
    expect(rest(game.context, 4)).toMatchObject({ ok: false, reason: expect.stringMatching(/\w/) });
    expect(homeIntruderRefusal(game.context)).toContain('still inside');
    expect(logText(game).split('\n').filter((line) => line === INTRUDER_LINE)).toHaveLength(1);
    debugKillNearbyMonsters(game.context, 20);
    runFor(game, 0.1);
    expect(homeIntruderRefusal(game.context)).toBeNull();
    expect(isHomeSecure(game.context)).toBe(true);
    expect(logText(game)).toContain(HOUSE_QUIET_LINE);
    expect(rest(game.context, 4).ok).toBe(true);
  });

  it('is told of only where the house was meant to be shut', () => {
    const game = atHome();
    breach(game, true);
    spawnMonster(game.context, 'fogwalker', FAR_ROOM, { mood: 'roaming' });
    runFor(game, 0.1);
    expect(logText(game)).not.toContain(INTRUDER_LINE);
  });

  it('does not let in what is still outside', () => {
    const game = atHome();
    const inside = spawnMonster(game.context, 'fogwalker', FAR_ROOM, { mood: 'stalking' });
    const outside = spawnMonster(game.context, 'fogwalker', { x: 34, y: 39 }, { mood: 'stalking' });
    runUntil(game, () => game.context.state.combat !== null, 20);
    expect(game.context.state.combat!.order).toEqual([{ type: 'player' }, { type: 'monster', id: inside.id }]);
    expect(isInside(game, outside)).toBe(false);
  });
});

describe('left alone', () => {
  it.each(['roaming', 'fleeing', 'dormant'] as const)('one that is %s goes out by the door and well away, and he can sleep', (mood) => {
    const game = atHome();
    debugSetOption(game.context, 'unseen', true); // it never finds him
    const monster = spawnMonster(game.context, 'tide_horror', FAR_ROOM, { mood });
    const steps: string[] = [];
    runUntil(game, () => {
      steps.push(`${monster.tile.x},${monster.tile.y}`);
      return !isInside(game, monster);
    }, 30);
    expect(isInside(game, monster)).toBe(false);
    expect(steps.some((step) => step === '34,37')).toBe(true);
    runFor(game, 40);
    expect(distance(monster.tile, PLAYER_AT)).toBeGreaterThan(10);
    expect(rest(game.context, 4).ok).toBe(true);
  });

  it('gives up and goes when the player leaves the house', () => {
    const game = atHome();
    const monster = spawnMonster(game.context, 'fogwalker', FAR_ROOM, { mood: 'stalking' });
    placePlayer(game, 34, 60);
    runUntil(game, () => !isInside(game, monster));
    expect(isInside(game, monster)).toBe(false);
  });

  it('cannot be stuck behind a door that will not open', () => {
    const game = dividedHome();
    const monster = spawnMonster(game.context, 'fogwalker', FAR_ROOM, { mood: 'stalking' });
    const shutIn = spawnMonster(game.context, 'thrall', { x: 32, y: 32 }, { mood: 'stalking' });
    placePlayer(game, FAR_ROOM.x, 34);
    monster.mood = 'dead';
    runUntil(game, () => !isInside(game, shutIn));
    expect(isInside(game, shutIn)).toBe(false);
    expect(game.context.state.combat).toBeNull();
  });
});

describe('the house is clear', () => {
  it('when it is first found, whatever was in it', () => {
    const game = atHome();
    beforeFindingHome(game);
    const lurker = spawnMonster(game.context, 'mire_lurker', FAR_ROOM);
    game.context.state.base.established = true;
    runFor(game, 0.1);
    expect(isInside(game, lurker)).toBe(false);
  });

  it('when the player wakes there after a collapse', () => {
    const game = atHome();
    spawnMonster(game.context, 'fogwalker', FAR_ROOM, { mood: 'stalking' });
    hurtPlayer(game.context, 1000);
    runFor(game, 0.1);
    expect(eventsNamed(game, 'playerCollapsed')).toHaveLength(1);
    expect(isHomeSecure(game.context)).toBe(true);
  });

  it('of figments, which count for nothing', () => {
    const game = atHome();
    spawnMonster(game.context, 'fogwalker', FAR_ROOM, { hallucination: true });
    expect(isHomeSecure(game.context)).toBe(true);
    expect(rest(game.context, 4).ok).toBe(true);
  });
});

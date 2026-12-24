/** Fighting beside a friend in tight places: nobody may keep the player out of his own fight. */
import { describe, expect, it } from 'vitest';
import { GridPoint, distance, sameTile, tileIndex } from '../src/core/grid';
import type { MonsterState, SurvivorState } from '../src/sim/types';
import {
  attackableTargets, combatBrace, combatGuard, combatMove, endTurn, isPlayerHemmedIn, isPlayerTurn, movementOptions, reachableTiles,
  spawnMonster, startCombat, stepCombat,
} from '../src/sim/gameplay';
import { TestGame, addFollower, createTestGame, eventsNamed, logText, monsterRef, placePlayer } from './helpers/gameplayFixture';

const DOOR: GridPoint = { x: 34, y: 37 };
const BEHIND_DOOR: GridPoint = { x: 34, y: 36 };

/** The player just inside the house, a friend in the doorway, and something in the lane outside. */
function doorwayFight(seed = 'door', monsterAt: GridPoint = { x: 34, y: 38 }): { game: TestGame; friend: SurvivorState; monster: MonsterState } {
  const game = createTestGame(seed);
  const { state } = game.context;
  state.unlockedBuildings = [0];
  placePlayer(game, BEHIND_DOOR.x, BEHIND_DOOR.y);
  const friend = addFollower(game, { tile: { ...DOOR } });
  const monster = spawnMonster(game.context, 'tide_horror', monsterAt);
  startCombat(game.context, [monster.id]);
  return { game, friend, monster };
}

function letOthersAct(game: TestGame): void {
  for (let step = 0; step < 200 && stepCombat(game.context); step++);
}

function block(game: TestGame, tiles: GridPoint[]): void {
  const { island } = game.context;
  for (const { x, y } of tiles) island.blocked[tileIndex(island.size, x, y)] = 1;
}

describe('changing places', () => {
  it('lets the player take a friend\'s place in a doorway, for one point and no blow to the friend', () => {
    const { game, friend, monster } = doorwayFight();
    game.context.rng.chance = () => true;
    expect(attackableTargets(game.context)).toEqual([]);
    expect(reachableTiles(game.context)).toContainEqual(DOOR);
    expect(movementOptions(game.context).find(({ tile }) => sameTile(tile, DOOR))).toEqual({ tile: DOOR, cost: 1, provokes: false, swapsWith: friend.id });
    expect(combatMove(game.context, DOOR).ok).toBe(true);
    expect(game.context.state.player.tile).toEqual(DOOR);
    expect(friend.tile).toEqual(BEHIND_DOOR);
    expect(game.context.state.combat!.actionPointsLeft).toBe(5);
    expect(eventsNamed(game, 'attackResolved')).toHaveLength(0);
    expect(attackableTargets(game.context).map(({ target }) => target)).toEqual([monsterRef(monster)]);
    expect(logText(game)).toContain('You change places with Ada Pike.');
  });

  it('lets the player walk on past a friend in a corridor', () => {
    const { game, friend } = doorwayFight('past', { x: 34, y: 43 });
    const beyond = { x: 34, y: 39 };
    expect(reachableTiles(game.context)).toContainEqual(beyond);
    expect(combatMove(game.context, beyond).ok).toBe(true);
    expect(game.context.state.player.tile).toEqual(beyond);
    expect(friend.tile).toEqual(BEHIND_DOOR);
  });

  it('works with neighbours who are no part of the fight', () => {
    const { game, friend } = doorwayFight('neighbour');
    friend.status = 'resident';
    game.context.state.player.followerId = null;
    game.context.state.combat!.order = game.context.state.combat!.order.filter(({ type }) => type !== 'survivor');
    expect(combatMove(game.context, DOOR).ok).toBe(true);
    expect(friend.tile).toEqual(BEHIND_DOOR);
  });

  it('does not let the player change places with a monster', () => {
    const { game, monster } = doorwayFight();
    expect(reachableTiles(game.context)).not.toContainEqual(monster.tile);
  });

  it('gives everyone ground of their own when a fight begins', () => {
    const game = createTestGame();
    const friend = addFollower(game, { tile: { x: 20, y: 20 } });
    const bystander = addFollower(game, { tile: { x: 20, y: 20 }, status: 'met', name: 'Silas Coffin' });
    game.context.state.player.followerId = friend.id;
    startCombat(game.context, [spawnMonster(game.context, 'fogwalker', { x: 25, y: 20 }).id]);
    const tiles = [game.context.state.player.tile, friend.tile, bystander.tile].map(({ x, y }) => `${x},${y}`);
    expect(new Set(tiles).size).toBe(3);
  });
});

describe('a considerate follower', () => {
  it('steps out of the only doorway when the player is stuck behind him', () => {
    const { game, friend } = doorwayFight('aside', { x: 34, y: 42 });
    endTurn(game.context);
    stepCombat(game.context);
    expect(friend.tile).not.toEqual(DOOR);
  });

  it('never ends a turn as all that stands between the player and the fight', () => {
    for (let seed = 0; seed < 12; seed++) {
      const { game, friend, monster } = doorwayFight(`plug-${seed}`, { x: 33 + (seed % 3), y: 41 + (seed % 2) });
      game.context.state.player.maxHealth = game.context.state.player.health = 10_000;
      friend.health = friend.maxHealth = 10_000;
      monster.health = 10_000;
      for (let round = 0; round < 6; round++) {
        expect(isPlayerTurn(game.context)).toBe(true);
        expect(isPlayerHemmedIn(game.context)).toBe(false);
        const canTakePart = attackableTargets(game.context).length > 0
          || reachableTiles(game.context).some((tile) => distance(tile, monster.tile) < 2);
        expect(canTakePart || distance(monster.tile, game.context.state.player.tile) > 6).toBe(true);
        endTurn(game.context);
        letOthersAct(game);
      }
    }
  });

  it('waits beside a doorway rather than fill it, with the player behind and no room beyond', () => {
    const game = createTestGame('wait');
    const { state } = game.context;
    state.unlockedBuildings = [0];
    block(game, [{ x: 33, y: 38 }, { x: 35, y: 38 }]); // a passage one tile wide outside the door
    placePlayer(game, 34, 35);
    const friend = addFollower(game, { tile: { x: 33, y: 36 } });
    const monster = spawnMonster(game.context, 'tide_horror', { x: 34, y: 38 });
    startCombat(game.context, [monster.id]);
    state.combat!.turnIndex = 1;
    state.combat!.actionPointsLeft = 5;
    while (state.combat && !isPlayerTurn(game.context) && state.combat.turnIndex === 1) stepCombat(game.context);
    expect(friend.tile).not.toEqual(DOOR);
  });
});

describe('with nothing in reach', () => {
  it('says so once, and leaves guarding, bracing and running open', () => {
    const game = createTestGame('hemmed');
    placePlayer(game, 34, 34); // behind a locked door
    const monster = spawnMonster(game.context, 'fogwalker', { x: 34, y: 41 });
    startCombat(game.context, [monster.id]);
    expect(isPlayerHemmedIn(game.context)).toBe(true);
    expect(combatGuard(game.context).ok).toBe(true);
    letOthersAct(game);
    expect(combatBrace(game.context).ok).toBe(true);
    letOthersAct(game);
    expect(logText(game).match(/You cannot get at anything from here/g)).toHaveLength(1);
  });

  it('is not said when there is a way, however long', () => {
    const game = createTestGame();
    const monster = spawnMonster(game.context, 'fogwalker', { x: 34, y: 20 });
    startCombat(game.context, [monster.id]);
    expect(isPlayerHemmedIn(game.context)).toBe(false);
    expect(logText(game)).not.toContain('cannot get at');
  });
});

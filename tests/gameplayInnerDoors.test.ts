/** Doors between rooms, on a shed divided in two, and the curio in its back room. */
import { describe, expect, it } from 'vitest';
import type { ItemId } from '../src/content/ids';
import { GridPoint } from '../src/core/grid';
import { registerInnerDoorBarrier } from '../src/sim/innerDoorBarriers';
import { findWalkingPath, isWalkable } from '../src/sim/queries';
import type { InnerDoor } from '../src/world/types';
import {
  barDoor, debugOpenInnerDoor, debugUnlockAll, deserialiseGameState, findPlayerPath, hurtPlayer, innerDoorRefusal, interactWith, openInnerDoor,
  reachableTiles, serialiseGameState, setPlayerDestination, spawnMonster, startCombat,
} from '../src/sim/gameplay';
import { hasClearViewOfPlayer } from '../src/sim/gameplay/monsterSenses';
import { hasOpenLine } from '../src/sim/gameplay/sightLines';
import {
  CURIO_ID, FIXTURE_SIZE, INNER_DOOR, SPOTS, TestGame, addFollower, beforeFindingHome, createFixtureIsland, createTestGame, createTwoRoomIsland, eventsNamed, logText,
  placePlayer, runFor,
} from './helpers/gameplayFixture';

const FRONT: GridPoint = { x: 13, y: 34 };
const BACK: GridPoint = { x: 13, y: 32 };
const OUTSIDE: GridPoint = { x: 13, y: 39 };

function inShed(door: Partial<InnerDoor> = {}, at = FRONT, carrying: ItemId[] = []): TestGame {
  const game = createTestGame('doors', createTwoRoomIsland(door));
  placePlayer(game, at.x, at.y);
  game.context.state.player.inventory.push(...carrying.map((item) => ({ item, quantity: 1 })));
  return game;
}

const isOpen = (game: TestGame): boolean => game.context.state.openInnerDoors.includes(0);

describe('a closed inner door', () => {
  it('is a wall to walkers and to sight, and floor once open', () => {
    const { context } = inShed();
    expect(isWalkable(context, INNER_DOOR.x, INNER_DOOR.y)).toBe(false);
    expect(findWalkingPath(context, FRONT, BACK)).toBeNull();
    expect(hasOpenLine(context, FRONT, BACK)).toBe(false);
    openInnerDoor(context, 0);
    expect(isWalkable(context, INNER_DOOR.x, INNER_DOOR.y)).toBe(true);
    expect(findWalkingPath(context, FRONT, BACK)).toHaveLength(2);
    expect(hasOpenLine(context, FRONT, BACK)).toBe(true);
  });

  it('hides the player from monsters, which neither open it nor pass', () => {
    const game = inShed({}, BACK);
    const monster = spawnMonster(game.context, 'thrall', FRONT, { mood: 'stalking' });
    monster.thinkTimer = 60;
    expect(hasClearViewOfPlayer(game.context, monster)).toBe(false);
    runFor(game, 8);
    expect(isOpen(game)).toBe(false);
    expect(game.context.state.combat).toBeNull();
  });

  it('bounds a fight, and keeps out of it what is shut behind it', () => {
    const game = inShed();
    const shutIn = spawnMonster(game.context, 'thrall', BACK, { mood: 'stalking' });
    const foe = spawnMonster(game.context, 'fogwalker', { x: 13, y: 38 });
    startCombat(game.context, [foe.id]);
    expect(reachableTiles(game.context)).not.toContainEqual(INNER_DOOR);
    expect(game.context.state.combat!.order).not.toContainEqual({ type: 'monster', id: shutIn.id });
  });

  it('leaves what is shut behind it undisturbed before the home is found', () => {
    const game = inShed();
    beforeFindingHome(game);
    const shutIn = spawnMonster(game.context, 'thrall', BACK);
    runFor(game, 3);
    expect(shutIn.mood).toBe('roaming');
    expect(shutIn.tile.y).toBeLessThan(INNER_DOOR.y);
  });
});

describe('opening one', () => {
  it('happens on the way when it needs no key, once, with a little time and noise', () => {
    const game = inShed({}, OUTSIDE);
    const listener = spawnMonster(game.context, 'fogwalker', { x: 11, y: 32 });
    const before = game.context.state.clockMinutes;
    expect(setPlayerDestination(game.context, BACK).ok).toBe(true);
    expect(isOpen(game)).toBe(false); // not until he gets there
    for (let i = 0; i < 100 && !isOpen(game); i++) runFor(game, 0.1);
    expect(eventsNamed(game, 'innerDoorOpened')).toEqual([{ innerDoorId: 0 }]);
    expect(listener.mood).toBe('stalking');
    expect(game.context.state.clockMinutes).toBeGreaterThan(before);
  });

  it('carries on to wherever the player was going, and to whatever he meant to use', () => {
    const walking = inShed({}, OUTSIDE);
    setPlayerDestination(walking.context, BACK);
    runFor(walking, 8);
    expect(walking.context.state.player.tile).toEqual(BACK);
    const reaching = inShed({}, OUTSIDE);
    interactWith(reaching.context, SPOTS.shedChest);
    runFor(reaching, 8);
    expect(eventsNamed(reaching, 'containerOpened')).toEqual([{ interactableId: SPOTS.shedChest }]);
  });

  it('happens when the door itself is tapped', () => {
    const game = inShed();
    expect(setPlayerDestination(game.context, INNER_DOOR).ok).toBe(true);
    runFor(game, 2);
    expect(game.context.state.player.tile).toEqual(INNER_DOOR);
    expect(isOpen(game)).toBe(true);
  });

  it('works from either side', () => {
    const game = inShed({}, BACK);
    setPlayerDestination(game.context, OUTSIDE);
    runFor(game, 8);
    expect(game.context.state.player.tile).toEqual(OUTSIDE);
  });

  it.each<[ItemId, number, string]>([
    ['church_key', 0.5, 'The key turns'], ['lockpick_set', 5.5, 'patient minutes'], ['crowbar', 8.5, 'carries a long way'],
  ])('with a lock, takes a %s, and uses none up', (item, minutes, line) => {
    const game = inShed({ keyItem: 'church_key' }, FRONT, [item]);
    const before = game.context.state.clockMinutes;
    setPlayerDestination(game.context, INNER_DOOR);
    runFor(game, 0.1);
    expect(isOpen(game)).toBe(true);
    expect(game.context.state.clockMinutes - before).toBeCloseTo(minutes, 0);
    expect(logText(game)).toContain(line);
    expect(game.context.state.player.inventory.some((stack) => stack.item === item)).toBe(true);
  });

  it('without the means, walks up, says so once, and stops', () => {
    const game = inShed({ keyItem: 'church_key' }, OUTSIDE);
    for (const go of [() => setPlayerDestination(game.context, BACK), () => interactWith(game.context, SPOTS.shedChest)]) {
      game.recorded.length = 0;
      expect(go().ok).toBe(true);
      runFor(game, 8);
      expect(logText(game).match(/The door is locked/g)).toHaveLength(1);
      expect(game.context.state.player).toMatchObject({ tile: FRONT, path: [], pendingInteractableId: null });
    }
    expect(isOpen(game)).toBe(false);
  });

  it('lets a follower come after', () => {
    const game = inShed();
    const friend = addFollower(game, { tile: { x: 12, y: 34 } });
    expect(findWalkingPath(game.context, friend.tile, BACK)).toBeNull();
    setPlayerDestination(game.context, BACK);
    runFor(game, 2);
    expect(findWalkingPath(game.context, friend.tile, BACK)).not.toBeNull();
  });

  it('is no business of the barricades, which hold the outer door only', () => {
    const game = inShed({}, BACK);
    game.context.state.player.inventory.push({ item: 'scrap_wood', quantity: 10 }, { item: 'nails', quantity: 10 });
    expect(barDoor(game.context).ok).toBe(true);
    setPlayerDestination(game.context, FRONT);
    runFor(game, 2);
    expect(game.context.state.player.tile).toEqual(FRONT);
  });
});

describe('a door the story keeps', () => {
  const EVERYTHING: ItemId[] = ['church_key', 'lockpick_set', 'crowbar'];

  it('yields to nothing the player carries, and is routed round like a wall', () => {
    const game = inShed({ storyLocked: true, keyItem: 'church_key' }, FRONT, EVERYTHING);
    expect(findPlayerPath(game.context, FRONT, BACK)).toBeNull();
    setPlayerDestination(game.context, INNER_DOOR);
    runFor(game, 1);
    expect(isOpen(game)).toBe(false);
    expect(logText(game)).toContain('will not open');
  });

  it('gives the story\'s reason, and opens at its word', () => {
    const game = inShed({ storyLocked: true });
    const { state } = game.context;
    registerInnerDoorBarrier((context, id) => (context.state === state && id === 0 ? 'The bell must be rung first.' : null));
    setPlayerDestination(game.context, BACK);
    expect(logText(game)).toBe('The bell must be rung first.');
    expect(innerDoorRefusal(game.context, 0)).toBe('The bell must be rung first.');
    expect([openInnerDoor(game.context, 0), openInnerDoor(game.context, 0), openInnerDoor(game.context, 7)]).toEqual([true, false, false]);
    expect(eventsNamed(game, 'innerDoorOpened')).toHaveLength(1);
    expect(innerDoorRefusal(game.context, 0)).toBeNull();
    setPlayerDestination(game.context, BACK);
    runFor(game, 2);
    expect(state.player.tile).toEqual(BACK);
  });
});

describe('waking at home', () => {
  it('is never behind a door that will not open', () => {
    const island = createFixtureIsland();
    for (let x = 31; x < 37; x++) if (x !== 34) island.blocked[35 * FIXTURE_SIZE + x] = island.opaque[35 * FIXTURE_SIZE + x] = 1;
    island.innerDoors.push({ id: 0, buildingId: 0, tile: { x: 34, y: 35 }, keyItem: null, storyLocked: true });
    const game = createTestGame('wake', island);
    hurtPlayer(game.context, 1000);
    runFor(game, 0.1);
    expect(eventsNamed(game, 'playerCollapsed')).toHaveLength(1);
    expect(game.context.state.player.tile.y).toBeGreaterThan(35);
  });
});

describe('curios', () => {
  it('reach the story as any other device does, once the player is beside them', () => {
    const game = inShed({}, OUTSIDE);
    expect(interactWith(game.context, CURIO_ID).ok).toBe(true);
    expect(eventsNamed(game, 'interactableUsed')).toHaveLength(0);
    runFor(game, 8);
    expect(eventsNamed(game, 'interactableUsed')).toEqual([{ interactableId: CURIO_ID }]);
  });

  it('earn their experience when the story sets them working, once', () => {
    const game = inShed();
    for (let i = 0; i < 2; i++) game.context.events.emit('deviceActivated', { interactableId: CURIO_ID });
    expect(eventsNamed(game, 'experienceGained')).toHaveLength(1);
  });
});

describe('saves and debug tools', () => {
  it('keep open doors open', () => {
    const { context } = inShed();
    openInnerDoor(context, 0);
    expect(deserialiseGameState(serialiseGameState(context.state), FIXTURE_SIZE).openInnerDoors).toEqual([0]);
  });

  it('open one door, or all of them, sealed or not', () => {
    const one = inShed({ storyLocked: true });
    expect(debugOpenInnerDoor(one.context, 0).ok).toBe(true);
    expect(debugOpenInnerDoor(one.context, 0).ok).toBe(false);
    expect(debugOpenInnerDoor(one.context, 9).ok).toBe(false);
    expect(isOpen(one)).toBe(true);
    const all = inShed({ storyLocked: true });
    debugUnlockAll(all.context);
    expect(isOpen(all)).toBe(true);
  });
});

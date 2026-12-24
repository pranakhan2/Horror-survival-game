/** Barring doors, boarding windows, and what the things outside do about it. */
import { describe, expect, it } from 'vitest';
import { countItem } from '../src/sim/inventory';
import { isDoorBarred } from '../src/sim/queries';
import {
  barDoor, boardWindows, deserialiseGameState, endTurn, engageMonster, fortificationOptions, isPlayerTurn, isShelterSecure,
  removeWindowBoards, sanityChangePerMinute, serialiseGameState, setPlayerDestination, spawnMonster, stepCombat, unbarDoor,
} from '../src/sim/gameplay';
import { FIXTURE_SIZE,
  HOME_BUILDING_ID as HOUSE, TestGame, addFollower, createTestGame, eventsNamed, logText, placePlayer, runFor,
} from './helpers/gameplayFixture';

const INSIDE = { x: 34, y: 34 };

/** The player inside the house on a night when nothing else keeps monsters out, with wood and nails to spare. */
function sheltering(seed = 'test'): TestGame {
  const game = createTestGame(seed, undefined, 'islander', 'drifter');
  game.context.state.flags.home_breached = true;
  game.context.state.unlockedBuildings = [HOUSE];
  game.context.state.player.inventory.push({ item: 'scrap_wood', quantity: 10 }, { item: 'nails', quantity: 20 });
  placePlayer(game, INSIDE.x, INSIDE.y);
  return game;
}

const wood = (game: TestGame): number => countItem(game.context.state.player.inventory, 'scrap_wood');
const strength = (game: TestGame): number => game.context.state.fortifications[HOUSE]?.doorStrength ?? 0;

describe('making a shelter', () => {
  it('is possible only inside a sound building', () => {
    const game = sheltering();
    expect(fortificationOptions(game.context)).toMatchObject({ buildingId: HOUSE, doorStrength: 0, maxDoorStrength: 100, windowsBoarded: false });
    game.context.island.buildings[HOUSE]!.ruined = true;
    expect(fortificationOptions(game.context)).toBeNull();
    placePlayer(game, 20, 20);
    expect(fortificationOptions(game.context)).toBeNull();
    expect(barDoor(game.context).ok).toBe(false);
  });

  it('bars the door for wood, nails, time and noise, and gives some wood back', () => {
    const game = sheltering();
    const sleeper = spawnMonster(game.context, 'thrall', { x: 34, y: 43 }, { mood: 'roaming' });
    const { clockMinutes } = game.context.state;
    expect(barDoor(game.context).ok).toBe(true);
    expect(isShelterSecure(game.context)).toBe(true);
    expect(wood(game)).toBe(6);
    expect(game.context.state.clockMinutes).toBeGreaterThan(clockMinutes);
    expect(sleeper.path.length > 0 || sleeper.mood === 'stalking').toBe(true); // it heard the hammer
    expect(barDoor(game.context).ok).toBe(false);
    expect(unbarDoor(game.context).ok).toBe(true);
    expect(wood(game)).toBe(8);
    expect(eventsNamed(game, 'barricadeBuilt')).toEqual([{ buildingId: HOUSE, part: 'door' }]);
    expect(eventsNamed(game, 'barricadeRemoved')).toEqual([{ buildingId: HOUSE, part: 'door' }]);
  });

  it('mends a battered door for a share of the price', () => {
    const game = sheltering();
    barDoor(game.context);
    game.context.state.fortifications[HOUSE]!.doorStrength = 50;
    expect(fortificationOptions(game.context)!.doorCost).toEqual([{ item: 'scrap_wood', quantity: 2 }, { item: 'nails', quantity: 2 }]);
    expect(barDoor(game.context).ok).toBe(true);
    expect(strength(game)).toBe(100);
  });

  it('refuses without materials, with a friend outside, or with something already in', () => {
    const poor = sheltering();
    poor.context.state.player.inventory = [];
    expect(barDoor(poor.context)).toMatchObject({ ok: false, reason: 'You need 4 scrap wood and 4 nails; you have none.' });
    poor.context.state.player.inventory = [{ item: 'scrap_wood', quantity: 1 }];
    expect(barDoor(poor.context)).toMatchObject({ reason: 'You need 4 scrap wood and 4 nails; you have 1 scrap wood and no nails.' });
    poor.context.state.player.inventory = [{ item: 'scrap_wood', quantity: 9 }, { item: 'nails', quantity: 3 }];
    expect(barDoor(poor.context)).toMatchObject({ reason: 'You need 4 nails; you have only 3.' });
    const friend = sheltering();
    addFollower(friend, { tile: { x: 34, y: 45 } });
    expect(barDoor(friend.context)).toMatchObject({ ok: false, reason: expect.stringContaining('Ada Pike') });
    const guest = sheltering();
    spawnMonster(guest.context, 'fogwalker', { x: 32, y: 32 });
    expect(barDoor(guest.context).ok).toBe(false);
  });

  it('keeps the player in as well', () => {
    const game = sheltering();
    barDoor(game.context);
    expect(setPlayerDestination(game.context, { x: 34, y: 42 })).toEqual({ ok: false, reason: 'The door is barred. Unbar it first.' });
    expect(setPlayerDestination(game.context, { x: 32, y: 32 }).ok).toBe(true);
    unbarDoor(game.context);
    expect(setPlayerDestination(game.context, { x: 34, y: 42 }).ok).toBe(true);
  });

  it('steadies the mind when complete, and survives saving', () => {
    const game = sheltering();
    const before = sanityChangePerMinute(game.context);
    barDoor(game.context);
    expect(boardWindows(game.context).ok).toBe(true);
    expect(sanityChangePerMinute(game.context)).toBeGreaterThan(before);
    expect(deserialiseGameState(serialiseGameState(game.context.state), FIXTURE_SIZE).fortifications[HOUSE]).toEqual({ doorStrength: 100, windowsBoarded: true });
    expect(removeWindowBoards(game.context).ok).toBe(true);
    expect(removeWindowBoards(game.context).ok).toBe(false);
  });
});

describe('from outside', () => {
  it('boarded windows hide the player; open ones do not', () => {
    const moodAfterWatching = (windowsBoarded: boolean): string => {
      const game = sheltering();
      game.context.state.fortifications[HOUSE] = { doorStrength: 100, windowsBoarded };
      const watcher = spawnMonster(game.context, 'thrall', { x: 34, y: 28 }, { mood: 'roaming' }); // behind the back wall
      placePlayer(game, 34, 31);
      watcher.thinkTimer = 1000;
      runFor(game, 0.5);
      return watcher.mood;
    };
    expect(moodAfterWatching(false)).toBe('stalking');
    expect(moodAfterWatching(true)).toBe('roaming');
  });

  it('a stalker batters the door to pieces, and only then is there a fight', () => {
    const game = sheltering();
    game.context.state.fortifications[HOUSE] = { doorStrength: 30, windowsBoarded: false };
    placePlayer(game, 34, 36); // just behind the door
    spawnMonster(game.context, 'fogwalker', { x: 34, y: 40 }, { mood: 'stalking' });
    for (let second = 0; second < 90 && strength(game) > 0; second++) {
      expect(game.context.state.combat).toBeNull();
      runFor(game, 1);
    }
    expect(eventsNamed(game, 'barricadeBattered').length).toBeGreaterThan(1);
    expect(eventsNamed(game, 'barricadeBroken')).toEqual([{ buildingId: HOUSE }]);
    expect(logText(game)).toContain('The barricade goes all at once.');
    runFor(game, 5);
    expect(eventsNamed(game, 'combatStarted')).toHaveLength(1);
  });

  it('several of them do not get through at once, and a sound door buys real time', () => {
    const game = sheltering();
    barDoor(game.context);
    for (const x of [33, 34, 35]) spawnMonster(game.context, 'fogwalker', { x, y: 40 }, { mood: 'stalking' });
    runFor(game, 6);
    expect(isDoorBarred(game.context.state, HOUSE)).toBe(true);
    expect(game.context.state.combat).toBeNull();
  });

  it('they batter it in a fight too, for the price of an attack', () => {
    const game = sheltering();
    const { state } = game.context;
    state.player.inventory.push({ item: 'revolver', quantity: 1 }, { item: 'revolver_rounds', quantity: 6 });
    state.player.equippedWeapon = 'revolver';
    state.fortifications[HOUSE] = { doorStrength: 12, windowsBoarded: false };
    const monster = spawnMonster(game.context, 'fogwalker', { x: 34, y: 39 }, { mood: 'roaming' });
    expect(engageMonster(game.context, monster.id).ok).toBe(true); // through the window
    for (let action = 0; action < 60 && state.combat && strength(game) > 0; action++) {
      if (isPlayerTurn(game.context)) endTurn(game.context);
      else stepCombat(game.context);
    }
    expect(eventsNamed(game, 'barricadeBroken')).toHaveLength(1);
    expect(eventsNamed(game, 'attackResolved')).toHaveLength(0);
  });

  it('a Colour reaches through a window, but not through boards', () => {
    const isFought = (windowsBoarded: boolean): boolean => {
      const game = sheltering();
      game.context.state.fortifications[HOUSE] = { doorStrength: 100, windowsBoarded };
      placePlayer(game, 34, 31);
      spawnMonster(game.context, 'whisperer', { x: 34, y: 28 }, { mood: 'stalking' });
      runFor(game, 2);
      return game.context.state.combat !== null;
    };
    expect(isFought(false)).toBe(true);
    expect(isFought(true)).toBe(false);
  });
});

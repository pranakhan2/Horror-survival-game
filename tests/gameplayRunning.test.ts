/** Walking pace, and the run the player keeps for when something is after him. */
import { describe, expect, it } from 'vitest';
import { MONSTERS } from '../src/content/monsters';
import { MONSTER_KINDS, MonsterKind } from '../src/content/ids';
import { DifficultyLevel } from '../src/sim/difficulty';
import { breakAway } from '../src/sim/gameplay/combat/playerCombat';
import { OUT_OF_BREATH_LINE } from '../src/sim/gameplay/narration';
import { FLEE_HEAD_START_SECONDS, RUN_BREATH_SECONDS, RUN_LINGER_SECONDS, STALK_SPEED_MULTIPLIER, WINDED_SECONDS } from '../src/sim/gameplay/tuning';
import { MonsterState, PLAYER_RUN_SPEED, PLAYER_WALK_SPEED } from '../src/sim/types';
import {
  barDoor, debugEndCombat, deserialiseGameState, isPlayerRunning, serialiseGameState, setPlayerDestination, spawnMonster, startCombat,
} from '../src/sim/gameplay';
import {
  FIXTURE_SIZE, TestGame, beforeFindingHome, createFixtureIsland, createTestGame, eventsNamed, placePlayer, runFor,
} from './helpers/gameplayFixture';

/** The player at the west end of a long empty road, with something `gap` tiles behind him that will not give up. */
function chase(kind: MonsterKind = 'fogwalker', gap = 8, difficulty: DifficultyLevel = 'islander'): { game: TestGame; hunter: MonsterState } {
  const game = createTestGame('chase', createFixtureIsland(), difficulty);
  placePlayer(game, 1 + gap, 50);
  const hunter = spawnMonster(game.context, kind, { x: 1, y: 50 }, { mood: 'stalking' });
  setPlayerDestination(game.context, { x: 62, y: 50 });
  return { game, hunter };
}

/** Tiles covered in so many seconds along the road. */
function covered(game: TestGame, seconds: number): number {
  const { player } = game.context.state;
  const at = (): number => player.tile.x + player.progress;
  const before = at();
  runFor(game, seconds);
  return at() - before;
}

/** Keeps the player going up and down the road, so that he never arrives. */
function runOn(game: TestGame, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += 0.5) {
    const { player } = game.context.state;
    if (player.path.length < 3) setPlayerDestination(game.context, { x: player.tile.x > 30 ? 2 : 62, y: 50 });
    runFor(game, 0.5);
  }
}

describe('the player runs', () => {
  it('when something is after him, and walks otherwise', () => {
    const { game } = chase();
    expect(isPlayerRunning(game.context)).toBe(true);
    expect(covered(game, 2)).toBeCloseTo(2 * PLAYER_RUN_SPEED, 1);
    const calm = createTestGame();
    placePlayer(calm, 9, 50);
    setPlayerDestination(calm.context, { x: 62, y: 50 });
    expect(covered(calm, 2)).toBeCloseTo(2 * PLAYER_WALK_SPEED, 1);
  });

  it('for a few seconds after it gives up, without faltering', () => {
    const { game, hunter } = chase();
    runFor(game, 0.5);
    hunter.mood = 'dead';
    runFor(game, RUN_LINGER_SECONDS - 1);
    expect(isPlayerRunning(game.context)).toBe(true);
    runFor(game, 1.5);
    expect(isPlayerRunning(game.context)).toBe(false);
  });

  it('from a fight he has fled, but not from one he has won', () => {
    for (const [end, runs] of [['fled', true], ['victory', false]] as const) {
      const game = createTestGame();
      startCombat(game.context, [spawnMonster(game.context, 'thrall', { x: 23, y: 20 }).id]);
      expect(isPlayerRunning(game.context)).toBe(false);
      if (end === 'fled') breakAway(game.context);
      else debugEndCombat(game.context, end);
      game.context.state.monsters = [];
      expect(isPlayerRunning(game.context)).toBe(runs);
      runFor(game, FLEE_HEAD_START_SECONDS + 0.5);
      expect(isPlayerRunning(game.context)).toBe(false);
    }
  });

  it('from figments as well, which would otherwise be given away', () => {
    const game = createTestGame();
    spawnMonster(game.context, 'thrall', { x: 28, y: 20 }, { hallucination: true });
    expect(isPlayerRunning(game.context)).toBe(true);
  });

  it('from nothing far away, nor from behind a barred door', () => {
    const far = createTestGame();
    spawnMonster(far.context, 'thrall', { x: 45, y: 20 }, { mood: 'stalking' });
    expect(isPlayerRunning(far.context)).toBe(false);
    const barred = createTestGame();
    barred.context.state.unlockedBuildings = [1];
    placePlayer(barred, 13, 33);
    barred.context.state.player.inventory.push({ item: 'scrap_wood', quantity: 10 }, { item: 'nails', quantity: 10 });
    expect(barDoor(barred.context).ok).toBe(true);
    spawnMonster(barred.context, 'thrall', { x: 13, y: 38 }, { mood: 'stalking' });
    expect(isPlayerRunning(barred.context)).toBe(false);
  });

  it('from nothing that merely wanders by before the home is found', () => {
    const game = createTestGame();
    beforeFindingHome(game);
    spawnMonster(game.context, 'fogwalker', { x: 26, y: 20 });
    runFor(game, 3);
    expect(isPlayerRunning(game.context)).toBe(false);
  });
});

describe('running', () => {
  it('is heard where walking is not', () => {
    const moodAfterPassing = (pursued: boolean): string => {
      const { game, hunter } = chase('fogwalker', 6);
      if (!pursued) hunter.mood = 'dead';
      const indoors = spawnMonster(game.context, 'fogwalker', { x: 14, y: 47 });
      for (let x = 10; x < 60; x++) game.context.island.opaque[48 * FIXTURE_SIZE + x] = 1; // he cannot be seen from there
      indoors.thinkTimer = 1000;
      runFor(game, 2);
      return indoors.mood;
    };
    expect(moodAfterPassing(true)).toBe('stalking');
    expect(moodAfterPassing(false)).toBe('roaming');
  });

  it('cannot be kept up for ever, and comes back after a short walk', () => {
    const { game, hunter } = chase();
    const keepAfterHim = (seconds: number): void => {
      for (let elapsed = 0; elapsed < seconds; elapsed += 0.5) {
        hunter.tile = { x: game.context.state.player.tile.x, y: 60 };
        hunter.thinkTimer = 1000;
        runOn(game, 0.5);
      }
    };
    keepAfterHim(RUN_BREATH_SECONDS - 1);
    expect(isPlayerRunning(game.context)).toBe(true);
    keepAfterHim(2);
    expect(isPlayerRunning(game.context)).toBe(false);
    expect(eventsNamed(game, 'log').filter(({ text }) => text === OUT_OF_BREATH_LINE)).toHaveLength(1);
    keepAfterHim(WINDED_SECONDS);
    expect(isPlayerRunning(game.context)).toBe(true);
  });

  it('lasts longer on gentler levels, and for the fleet-footed', () => {
    const secondsUntilWinded = (level: DifficultyLevel, isFleet = false): number => {
      const game = createTestGame('breath', createFixtureIsland(), level);
      placePlayer(game, 9, 50);
      if (isFleet) game.context.state.player.perks.push('fleet_footed');
      const hunter = spawnMonster(game.context, 'thrall', { x: 9, y: 62 }, { mood: 'stalking' });
      for (let seconds = 0; seconds < 60; seconds += 0.5) {
        hunter.tile = { x: game.context.state.player.tile.x, y: 62 };
        hunter.thinkTimer = 1000;
        runOn(game, 0.5);
        if (!isPlayerRunning(game.context)) return seconds;
      }
      return Infinity;
    };
    const [gentle, normal, harsh] = (['wanderer', 'islander', 'harrowed'] as const).map((level) => secondsUntilWinded(level));
    expect(gentle).toBeGreaterThan(normal!);
    expect(normal).toBeGreaterThan(harsh!);
    expect(secondsUntilWinded('islander', true)).toBeCloseTo(normal! * 1.5, -0.5);
  });

  it('is remembered by a save', () => {
    const { game } = chase();
    runFor(game, 3);
    const restored = deserialiseGameState(serialiseGameState(game.context.state), FIXTURE_SIZE);
    restored.monsters = [];
    expect(isPlayerRunning({ ...game.context, state: restored })).toBe(true);
  });
});

describe('what each thing\'s pace means', () => {
  const pace = (kind: MonsterKind): number => MONSTERS[kind].roamSpeed * STALK_SPEED_MULTIPLIER;

  it('most can be walked away from; Acolytes and Deep Ones must be run from; ghouls very nearly keep up', () => {
    const fasterThanWalking = MONSTER_KINDS.filter((kind) => pace(kind) > PLAYER_WALK_SPEED);
    expect([...fasterThanWalking].sort()).toEqual(['gaunt_hound', 'thrall', 'tide_horror']);
    expect(Math.max(...MONSTER_KINDS.map(pace))).toBe(pace('gaunt_hound'));
    expect(pace('gaunt_hound')).toBeGreaterThan(PLAYER_RUN_SPEED * 0.9);
    expect(pace('gaunt_hound')).toBeLessThan(PLAYER_RUN_SPEED);
  });

  it.each(['fogwalker', 'thrall', 'tide_horror'] as const)('a %s that has seen the player can be lost by running', (kind) => {
    const { game, hunter } = chase(kind, 7);
    for (let second = 0; second < 40 && hunter.mood === 'stalking'; second++) runFor(game, 1);
    expect(game.context.state.combat).toBeNull();
    expect(hunter.mood).not.toBe('stalking');
  });

  it('a ghoul has him once he is out of breath', () => {
    const { game } = chase('gaunt_hound', 6);
    for (let second = 0; second < 40 && !game.context.state.combat; second++) runOn(game, 1);
    expect(game.context.state.combat).not.toBeNull();
  });
});

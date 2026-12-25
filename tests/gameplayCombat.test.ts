/** Monsters noticing and hunting the player, and the turn-based fights that follow. */
import { describe, expect, it } from 'vitest';
import { chebyshevDistance, distance, sameTile } from '../src/core/grid';
import type { ItemId } from '../src/content/ids';
import { MONSTERS } from '../src/content/monsters';
import { countItem } from '../src/sim/inventory';
import { DUSK_MINUTE, PLAYER_ACTION_POINTS } from '../src/sim/types';
import {
  attackableTargets, attemptFlee, combatAttack, combatMove, combatUseItem, currentCombatant, endTurn, engageMonster, equipWeapon,
  fleeChance, isPlayerTurn, reachableTiles, setPlayerDestination, spawnMonster, startCombat, stepCombat, toggleLight,
} from '../src/sim/gameplay';
import {
  TestGame, addFollower, createTestGame, eventsNamed, logText, monsterRef, placePlayer, runFor, secondsToWalk,
} from './helpers/gameplayFixture';

function arm(game: TestGame, weapon: ItemId, ammunition?: ItemId, rounds = 5): void {
  const { player } = game.context.state;
  player.inventory.push({ item: weapon, quantity: 1 });
  if (ammunition) player.inventory.push({ item: ammunition, quantity: rounds });
  player.equippedWeapon = weapon;
}

/** Lets everyone else act until it is the player's turn or the fight is over. */
function waitForPlayerTurn(game: TestGame): void {
  for (let step = 0; step < 500 && stepCombat(game.context); step++);
  expect(game.context.state.combat === null || isPlayerTurn(game.context)).toBe(true);
}

describe('noticing', () => {
  function noticedAt(range: number, setUp: (game: TestGame) => void = () => {}): boolean {
    const game = createTestGame();
    setUp(game);
    const monster = spawnMonster(game.context, 'fogwalker', { x: 20, y: 20 + range }, { mood: 'roaming' });
    monster.thinkTimer = 1000;
    runFor(game, 0.1);
    return monster.mood === 'stalking';
  }
  const night = (game: TestGame) => { game.context.state.clockMinutes = DUSK_MINUTE + 1; };

  it('is harder in the dark, unless the player carries a light', () => {
    expect(noticedAt(7)).toBe(true);
    expect(noticedAt(9)).toBe(false);
    expect(noticedAt(7, night)).toBe(false);
    expect(noticedAt(9, (game) => { night(game); toggleLight(game.context); })).toBe(true);
  });

  it('needs a clear view', () => {
    const game = createTestGame();
    placePlayer(game, 38, 15);
    const monster = spawnMonster(game.context, 'fogwalker', { x: 42, y: 15 }, { mood: 'roaming' });
    monster.thinkTimer = 1000;
    runFor(game, 1);
    expect(monster.mood).toBe('roaming');
  });

  it('is announced once', () => {
    const game = createTestGame();
    spawnMonster(game.context, 'fogwalker', { x: 26, y: 20 }, { mood: 'roaming' });
    runFor(game, 1);
    expect(eventsNamed(game, 'monsterNoticedPlayer')).toHaveLength(1);
  });

  it('comes late to an ambush, which then strikes first', () => {
    const game = createTestGame();
    const lurker = spawnMonster(game.context, 'mire_lurker', { x: 25, y: 23 });
    runFor(game, 2);
    expect(lurker.mood).toBe('dormant');
    setPlayerDestination(game.context, { x: 24, y: 23 });
    runFor(game, secondsToWalk(distance({ x: 20, y: 20 }, { x: 24, y: 23 })));
    expect(game.context.state.combat).not.toBeNull();
    expect(currentCombatant(game.context)).toEqual(monsterRef(lurker));
  });
});

describe('stalking', () => {
  it('ends in a fight when the monster gets close', () => {
    const game = createTestGame();
    const monster = spawnMonster(game.context, 'thrall', { x: 27, y: 20 }, { mood: 'roaming' });
    runFor(game, 6);
    expect(eventsNamed(game, 'combatStarted')).toEqual([{ enemies: [monster.id] }]);
    expect(isPlayerTurn(game.context)).toBe(true);
    expect(distance(monster.tile, game.context.state.player.tile)).toBeGreaterThan(1);
  });

  it('is given up when the player gets well away', () => {
    const game = createTestGame();
    const monster = spawnMonster(game.context, 'fogwalker', { x: 27, y: 20 }, { mood: 'stalking' });
    placePlayer(game, 50, 45);
    runFor(game, 12);
    expect(monster.mood).not.toBe('stalking');
  });

  it('stops at the threshold of the established home', () => {
    const game = createTestGame();
    const { state } = game.context;
    state.base.established = true;
    state.unlockedBuildings = [0];
    placePlayer(game, 34, 34);
    const monster = spawnMonster(game.context, 'fogwalker', { x: 34, y: 39 }, { mood: 'stalking' });
    runFor(game, 40);
    expect(state.combat).toBeNull();
    expect(game.context.island.buildingAt[monster.tile.y * 64 + monster.tile.x]).toBe(-1);
  });

  it('is not simulated far away', () => {
    const game = createTestGame();
    placePlayer(game, 2, 2);
    const monster = spawnMonster(game.context, 'gaunt_hound', { x: 60, y: 60 }, { mood: 'roaming' });
    runFor(game, 20);
    expect(monster.tile).toEqual({ x: 60, y: 60 });
  });
});

describe('starting a fight', () => {
  it('gathers those who are near and aware, but not sleepers', () => {
    const game = createTestGame();
    const first = spawnMonster(game.context, 'fogwalker', { x: 24, y: 18 }, { mood: 'roaming' });
    const second = spawnMonster(game.context, 'thrall', { x: 20, y: 26 }, { mood: 'stalking' });
    spawnMonster(game.context, 'mire_lurker', { x: 16, y: 18 });
    spawnMonster(game.context, 'fogwalker', { x: 50, y: 50 }, { mood: 'stalking' });
    expect(engageMonster(game.context, first.id).ok).toBe(true);
    expect(eventsNamed(game, 'combatStarted')).toEqual([{ enemies: [first.id, second.id] }]);
    expect(currentCombatant(game.context)).toEqual({ type: 'player' });
  });

  it('refuses when there is nothing to fight', () => {
    expect(startCombat(createTestGame().context).ok).toBe(false);
  });

  it('pauses the clock', () => {
    const game = createTestGame();
    const monster = spawnMonster(game.context, 'fogwalker', { x: 24, y: 20 });
    startCombat(game.context, [monster.id]);
    const before = game.context.state.clockMinutes;
    runFor(game, 5);
    expect(game.context.state.clockMinutes).toBe(before);
  });

  it('can be added to by the story', () => {
    const game = createTestGame();
    const first = spawnMonster(game.context, 'fogwalker', { x: 24, y: 20 });
    startCombat(game.context, [first.id]);
    const late = spawnMonster(game.context, 'thrall', { x: 30, y: 20 });
    startCombat(game.context, [late.id]);
    expect(game.context.state.combat?.order).toContainEqual(monsterRef(late));
  });
});

describe('the player\'s turn', () => {
  function fight(kind: Parameters<typeof spawnMonster>[1] = 'fogwalker', x = 21, y = 20) {
    const game = createTestGame();
    const monster = spawnMonster(game.context, kind, { x, y });
    return { game, monster, begin: () => startCombat(game.context, [monster.id]) };
  }

  it('moves a tile per action point, to any tile offered', () => {
    const { game, begin } = fight('fogwalker', 28);
    begin();
    const { player, combat } = game.context.state;
    const reachable = reachableTiles(game.context);
    expect(reachable).toContainEqual({ x: 14, y: 20 });
    expect(reachable).not.toContainEqual({ x: 13, y: 20 });
    expect(combatMove(game.context, { x: 13, y: 20 }).ok).toBe(false);
    expect(combatMove(game.context, { x: 18, y: 18 }).ok).toBe(true);
    expect(player.tile).toEqual({ x: 18, y: 18 });
    expect(combat!.actionPointsLeft).toBe(PLAYER_ACTION_POINTS - 2);
  });

  it('pays double in marsh', () => {
    const { game, begin } = fight('fogwalker', 12, 5);
    placePlayer(game, 5, 5);
    begin();
    combatMove(game.context, { x: 6, y: 5 });
    expect(game.context.state.combat!.actionPointsLeft).toBe(PLAYER_ACTION_POINTS - 2);
  });

  it('attacks for the weapon\'s cost and passes by itself when points run out', () => {
    const { game, monster, begin } = fight('tide_horror');
    begin();
    expect(attackableTargets(game.context)).toMatchObject([{ target: monsterRef(monster), tile: monster.tile, hitChance: 0.78 }]);
    expect(combatAttack(game.context, monsterRef(monster)).ok).toBe(true);
    expect(game.context.state.combat!.actionPointsLeft).toBe(3);
    expect(combatAttack(game.context, monsterRef(monster)).ok).toBe(true);
    expect(isPlayerTurn(game.context)).toBe(false);
    expect(combatAttack(game.context, monsterRef(monster)).ok).toBe(false);
    expect(eventsNamed(game, 'attackResolved')).toHaveLength(2);
  });

  it('cannot hit from out of reach, or without ammunition', () => {
    const { game, monster, begin } = fight('tide_horror', 24);
    begin();
    expect(combatAttack(game.context, monsterRef(monster)).ok).toBe(false);
    arm(game, 'revolver');
    expect(combatAttack(game.context, monsterRef(monster)).ok).toBe(false);
    game.context.state.player.inventory.push({ item: 'revolver_rounds', quantity: 2 });
    expect(combatAttack(game.context, monsterRef(monster)).ok).toBe(true);
    expect(countItem(game.context.state.player.inventory, 'revolver_rounds')).toBe(1);
  });

  it('is less sure of a distant shot', () => {
    const { game, monster, begin } = fight('tide_horror', 22);
    arm(game, 'revolver', 'revolver_rounds');
    begin();
    const near = attackableTargets(game.context)[0]!.hitChance;
    monster.tile = { x: 28, y: 20 };
    expect(attackableTargets(game.context)[0]!.hitChance).toBeLessThan(near);
  });

  it('can be spent on healing and changing weapons', () => {
    const { game, begin } = fight('fogwalker', 26);
    game.context.state.player.inventory.push({ item: 'hatchet', quantity: 1 });
    begin();
    game.context.state.player.health = 40;
    expect(combatUseItem(game.context, 'bandage').ok).toBe(true);
    expect(equipWeapon(game.context, 'hatchet').ok).toBe(true);
    expect(game.context.state.combat!.actionPointsLeft).toBe(3);
  });

  it('burns everything around a molotov, and throws from a safe distance only', () => {
    const { game, monster, begin } = fight('tide_horror', 24);
    const beside = spawnMonster(game.context, 'mire_lurker', { x: 25, y: 21 }, { mood: 'stalking' });
    arm(game, 'molotov');
    begin();
    game.context.rng.chance = () => true;
    monster.tile = { x: 21, y: 20 };
    expect(combatAttack(game.context, monsterRef(monster)).ok).toBe(false);
    monster.tile = { x: 24, y: 20 };
    expect(combatAttack(game.context, monsterRef(monster)).ok).toBe(true);
    expect(monster.health).toBeLessThan(MONSTERS.tide_horror.maxHealth);
    expect(beside.health).toBeLessThan(MONSTERS.mire_lurker.maxHealth);
    expect(game.context.state.player.equippedWeapon).toBe('tire_iron'); // the bottle is gone
  });

  it('drives the uncanny back with the Elder Sign, and nothing else', () => {
    const { game, monster, begin } = fight('unraveled', 23);
    const ordinary = spawnMonster(game.context, 'fogwalker', { x: 20, y: 24 }, { mood: 'stalking' });
    arm(game, 'salt_ward');
    begin();
    game.context.rng.chance = () => true;
    expect(attackableTargets(game.context).map((option) => option.target)).toEqual([monsterRef(monster)]);
    expect(combatAttack(game.context, monsterRef(ordinary)).ok).toBe(false);
    combatAttack(game.context, monsterRef(monster));
    const before = distance(monster.tile, game.context.state.player.tile);
    endTurn(game.context);
    waitForPlayerTurn(game);
    expect(distance(monster.tile, game.context.state.player.tile)).toBeGreaterThan(before);
    expect(eventsNamed(game, 'attackResolved').some(({ attacker }) => attacker.type === 'monster' && attacker.id === monster.id)).toBe(false);
  });

  it('dispels a figment with any blow', () => {
    const game = createTestGame();
    const figment = spawnMonster(game.context, 'thrall', { x: 21, y: 20 }, { hallucination: true });
    startCombat(game.context, [figment.id]);
    combatAttack(game.context, monsterRef(figment));
    expect(eventsNamed(game, 'hallucinationDispelled')).toEqual([{ monsterId: figment.id }]);
    expect(eventsNamed(game, 'combatEnded')).toEqual([{ outcome: 'victory' }]);
    expect(eventsNamed(game, 'monsterKilled')).toHaveLength(0);
  });
});

describe('everyone else\'s turn', () => {
  it('takes exactly one action per step', () => {
    const game = createTestGame();
    const hound = spawnMonster(game.context, 'gaunt_hound', { x: 28, y: 20 }, { mood: 'stalking' });
    startCombat(game.context, [hound.id]);
    expect(stepCombat(game.context)).toBe(false); // the player's turn
    endTurn(game.context);
    for (let step = 0; step < 100 && !isPlayerTurn(game.context) && game.context.state.combat; step++) {
      const tileBefore = { ...hound.tile };
      const attacksBefore = eventsNamed(game, 'attackResolved').length;
      const turnsBefore = eventsNamed(game, 'turnStarted').length;
      expect(stepCombat(game.context)).toBe(true);
      const moved = sameTile(tileBefore, hound.tile) ? 0 : 1;
      const attacked = eventsNamed(game, 'attackResolved').length - attacksBefore;
      const turned = eventsNamed(game, 'turnStarted').length - turnsBefore;
      expect(moved + attacked + turned).toBe(1);
      expect(chebyshevDistance(tileBefore, hound.tile)).toBeLessThanOrEqual(1);
    }
    expect(isPlayerTurn(game.context)).toBe(true);
    expect(stepCombat(game.context)).toBe(false);
  });

  it('keeps the Colour at a distance, wearing at the mind', () => {
    const game = createTestGame();
    const colour = spawnMonster(game.context, 'whisperer', { x: 22, y: 20 }, { mood: 'stalking' });
    startCombat(game.context, [colour.id]);
    for (let round = 0; round < 4; round++) {
      endTurn(game.context);
      waitForPlayerTurn(game);
    }
    expect(distance(colour.tile, game.context.state.player.tile)).toBeGreaterThanOrEqual(3);
    expect(game.context.state.player.sanity).toBeLessThan(100);
  });

  it('brings whatever heard the shots', () => {
    const game = createTestGame();
    const target = spawnMonster(game.context, 'tide_horror', { x: 23, y: 20 });
    const listener = spawnMonster(game.context, 'thrall', { x: 20, y: 34 }, { mood: 'roaming' });
    arm(game, 'revolver', 'revolver_rounds');
    startCombat(game.context, [target.id]);
    game.context.state.player.maxHealth = game.context.state.player.health = 10_000;
    combatAttack(game.context, monsterRef(target));
    for (let round = 0; round < 4; round++) {
      if (isPlayerTurn(game.context)) endTurn(game.context);
      waitForPlayerTurn(game);
    }
    expect(game.context.state.combat!.order).toContainEqual(monsterRef(listener));
  });

  it('includes a follower who fights, and can die', () => {
    const game = createTestGame();
    const follower = addFollower(game);
    const monster = spawnMonster(game.context, 'tide_horror', { x: 21, y: 21 });
    startCombat(game.context, [monster.id]);
    expect(game.context.state.combat!.order[1]).toEqual({ type: 'survivor', id: follower.id });
    endTurn(game.context);
    stepCombat(game.context);
    expect(eventsNamed(game, 'attackResolved')[0]!.attacker).toEqual({ type: 'survivor', id: follower.id });
    game.context.state.player.maxHealth = game.context.state.player.health = 10_000;
    follower.health = 1;
    follower.maxHealth = 1; // too stubborn to retreat
    for (let round = 0; round < 40 && follower.health > 0; round++) {
      // Stay far enough away that the follower is the nearer prey.
      game.context.state.player.tile = { x: monster.tile.x + 7, y: monster.tile.y };
      waitForPlayerTurn(game);
      endTurn(game.context);
    }
    expect(follower.status).toBe('dead');
    expect(game.context.state.player.followerId).toBeNull();
    expect(eventsNamed(game, 'survivorDied')).toEqual([{ survivorId: follower.id }]);
  });
});

describe('how fights end', () => {
  it('in victory, by script, from first blow to last', () => {
    const game = createTestGame('victory');
    const { state } = game.context;
    const monster = spawnMonster(game.context, 'fogwalker', { x: 26, y: 20 }, { mood: 'roaming' });
    runFor(game, 5);
    for (let action = 0; action < 200 && state.combat; action++) {
      waitForPlayerTurn(game);
      if (!state.combat) break;
      const [option] = attackableTargets(game.context);
      if (option) combatAttack(game.context, option.target);
      else endTurn(game.context);
    }
    expect(monster.mood).toBe('dead');
    expect(state.monsters).toContain(monster);
    expect(eventsNamed(game, 'monsterKilled')).toMatchObject([{ monsterId: monster.id, kind: 'fogwalker' }]);
    expect(eventsNamed(game, 'combatEnded')).toEqual([{ outcome: 'victory' }]);
    expect(logText(game)).toMatch(/You hit the changed one\. \d+ damage\./);
    expect(state.player.health).toBeGreaterThan(0);
  });

  it.each([['health', 'died'], ['sanity', 'lost_mind']] as const)('in defeat when %s runs out and collapse is final', (field, ending) => {
    const game = createTestGame('test', undefined, 'harrowed');
    const monster = spawnMonster(game.context, 'unraveled', { x: 21, y: 20 });
    startCombat(game.context, [monster.id]);
    for (let round = 0; round < 100 && game.context.state.combat; round++) {
      game.context.state.player.health = field === 'health' ? 1 : 100;
      game.context.state.player.sanity = field === 'sanity' ? 1 : 100;
      endTurn(game.context);
      waitForPlayerTurn(game);
    }
    expect(game.context.state.ending).toBe(ending);
    expect(eventsNamed(game, 'combatEnded')).toEqual([{ outcome: 'defeat' }]);
    expect(eventsNamed(game, 'gameEnded')).toEqual([{ ending }]);
  });

  it('by flight: certain at a distance, uncertain up close, with a head start', () => {
    const game = createTestGame();
    const monster = spawnMonster(game.context, 'fogwalker', { x: 21, y: 20 });
    startCombat(game.context, [monster.id]);
    expect(fleeChance(game.context)).toBeLessThan(0.6);
    monster.tile = { x: 27, y: 20 };
    expect(fleeChance(game.context)).toBe(1);
    monster.tile = { x: 22, y: 20 };
    game.context.rng.chance = () => true;
    expect(attemptFlee(game.context).ok).toBe(true);
    expect(eventsNamed(game, 'combatEnded')).toEqual([{ outcome: 'fled' }]);
    expect(monster.mood).toBe('stalking');
    setPlayerDestination(game.context, { x: 4, y: 20 });
    runFor(game, 3);
    expect(game.context.state.combat).toBeNull();
    runFor(game, 3);
    expect(game.context.state.combat).toBeNull(); // the changed are slower than a running man
  });

  it('not by a failed flight, which costs the turn and says why', () => {
    const game = createTestGame();
    const monster = spawnMonster(game.context, 'fogwalker', { x: 21, y: 20 });
    startCombat(game.context, [monster.id]);
    game.context.rng.chance = () => false;
    const result = attemptFlee(game.context);
    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('6 tiles') });
    expect(isPlayerTurn(game.context)).toBe(false);
  });
});

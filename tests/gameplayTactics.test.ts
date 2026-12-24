/** Position, stances, conditions and fire: the parts of a fight that reward thinking. */
import { describe, expect, it } from 'vitest';
import { GridPoint, chebyshevDistance, distance, tileIndex } from '../src/core/grid';
import type { ItemId, MonsterKind } from '../src/content/ids';
import { MONSTERS } from '../src/content/monsters';
import type { CombatCondition, CombatantRef, MonsterState } from '../src/sim/types';
import {
  attackableTargets, combatAimedAttack, combatAttack, combatBrace, combatGuard, combatMove, combatShove, combatSummary, combatThrow,
  combatUseItem, currentCombatant, endTurn, isPlayerTurn, movementOptions, reachableTiles, spawnMonster, startCombat, stepCombat,
  throwableTiles,
} from '../src/sim/gameplay';
import { TestGame, addFollower, createTestGame, eventsNamed, logText, monsterRef, placePlayer } from './helpers/gameplayFixture';

const PLAYER: CombatantRef = { type: 'player' };

/** A fight with one monster; the player stands at (20, 20). */
function fight(kind: MonsterKind = 'fogwalker', x = 21, y = 20, prepare: (game: TestGame) => void = () => {}) {
  const game = createTestGame();
  prepare(game);
  const monster = spawnMonster(game.context, kind, { x, y });
  startCombat(game.context, [monster.id]);
  return { game, monster };
}

function arm(game: TestGame, item: ItemId, ammunition?: ItemId): void {
  const { player } = game.context.state;
  player.inventory.push({ item, quantity: 1 });
  if (ammunition) player.inventory.push({ item: ammunition, quantity: 9 });
  player.equippedWeapon = item;
}

/** Every chance comes off, every quality is ordinary, every damage roll is the least. */
function loadDice(game: TestGame, next = 0.5): void {
  game.context.rng.chance = (probability) => probability > 0;
  game.context.rng.next = () => next;
  game.context.rng.int = (min) => min;
}

function letOthersAct(game: TestGame): void {
  for (let step = 0; step < 300 && stepCombat(game.context); step++);
}

const conditionsOf = (game: TestGame, who: CombatantRef): CombatCondition[] =>
  combatSummary(game.context).find(({ ref }) => JSON.stringify(ref) === JSON.stringify(who))?.conditions ?? [];
const attacksBy = (game: TestGame, who: CombatantRef['type']) => eventsNamed(game, 'attackResolved').filter(({ attacker }) => attacker.type === who);

function block(game: TestGame, { x, y }: GridPoint): void {
  game.context.island.blocked[tileIndex(game.context.island.size, x, y)] = 1;
}

describe('leaving an enemy\'s reach', () => {
  it('gives it a free attack, and says so beforehand', () => {
    const { game, monster } = fight();
    loadDice(game);
    const options = movementOptions(game.context);
    expect(options.map(({ tile }) => tile)).toEqual(reachableTiles(game.context));
    expect(options.find(({ tile }) => tile.x === 18 && tile.y === 20)).toMatchObject({ cost: 2, provokes: true });
    expect(options.find(({ tile }) => tile.x === 20 && tile.y === 21)).toMatchObject({ cost: 1, provokes: false });
    combatMove(game.context, { x: 20, y: 21 });
    expect(attacksBy(game, 'monster')).toHaveLength(0);
    combatMove(game.context, { x: 18, y: 21 });
    expect(attacksBy(game, 'monster')).toHaveLength(1);
    expect(game.context.state.player.health).toBe(100 - MONSTERS[monster.kind].attacks[0]!.minDamage);
    expect(logText(game)).toContain('As you break away:');
  });

  it('works the other way round', () => {
    const { game, monster } = fight('thrall');
    loadDice(game);
    monster.mood = 'fleeing';
    endTurn(game.context);
    stepCombat(game.context);
    expect(attacksBy(game, 'player')).toHaveLength(1);
    expect(monster.health).toBeLessThan(MONSTERS.thrall.maxHealth);
  });

  it('can be the end of either', () => {
    const { game, monster } = fight('thrall');
    loadDice(game);
    monster.mood = 'fleeing';
    monster.health = 1;
    endTurn(game.context);
    stepCombat(game.context);
    expect(monster.mood).toBe('dead');
    expect(eventsNamed(game, 'combatEnded')).toEqual([{ outcome: 'victory' }]);
    const other = fight();
    loadDice(other.game);
    other.game.context.state.player.health = 1;
    combatMove(other.game.context, { x: 16, y: 20 });
    expect(eventsNamed(other.game, 'combatEnded')).toEqual([{ outcome: 'defeat' }]);
  });

  it('leaves the turn order whole when something dies of its own step', () => {
    const { game, monster } = fight('thrall');
    const second = spawnMonster(game.context, 'tide_horror', { x: 26, y: 20 });
    startCombat(game.context, [second.id]);
    loadDice(game);
    monster.mood = 'fleeing';
    monster.health = 1;
    endTurn(game.context);
    stepCombat(game.context);
    expect(monster.mood).toBe('dead');
    expect(currentCombatant(game.context)).toEqual(monsterRef(second));
  });
});

describe('position', () => {
  it('flanking makes a target easier to hit and hurts it more', () => {
    const { game, monster } = fight('tide_horror', 21, 20, (each) => addFollower(each, { tile: { x: 20, y: 22 } }));
    const follower = game.context.state.survivors[0]!;
    const [before] = attackableTargets(game.context);
    follower.tile = { x: 22, y: 20 };
    const [after] = attackableTargets(game.context);
    expect([before!.flanked, after!.flanked]).toEqual([false, true]);
    expect(after!.hitChance).toBeCloseTo(before!.hitChance + 0.15);
    expect(after!.modifiers).toEqual([{ label: 'Flanked', amount: 0.15 }]);
    combatAttack(game.context, monsterRef(monster));
    expect(logText(game)).toContain('(Flanked +15%)');
  });

  it('ghouls try to flank', () => {
    let flanked = 0;
    for (let seed = 0; seed < 10; seed++) {
      const game = createTestGame(`flank-${seed}`);
      game.context.state.player.maxHealth = game.context.state.player.health = 1000;
      const ghouls = [19, 21].map((y) => spawnMonster(game.context, 'gaunt_hound', { x: 25, y }));
      startCombat(game.context, ghouls.map(({ id }) => id));
      for (let round = 0; round < 2; round++) { endTurn(game.context); letOthersAct(game); }
      if (logText(game).includes('Flanked')) flanked++;
    }
    expect(flanked).toBeGreaterThanOrEqual(8);
  });

  it('low cover spoils a shot from a distance, but not from beside it', () => {
    const { game } = fight('tide_horror', 20, 25, (each) => arm(each, 'revolver', 'revolver_rounds'));
    const [open] = attackableTargets(game.context);
    block(game, { x: 20, y: 24 });
    const [covered] = attackableTargets(game.context);
    expect([open!.inCover, covered!.inCover]).toEqual([false, true]);
    expect(covered!.hitChance).toBeCloseTo(open!.hitChance - 0.2);
    expect(covered!.modifiers).toContainEqual({ label: 'In cover', amount: -0.2 });
  });
});

describe('luck', () => {
  it('sometimes tells and sometimes glances', () => {
    const damageAt = (next: number): number => {
      const { game } = fight('tide_horror');
      loadDice(game, next);
      combatAttack(game.context, attackableTargets(game.context)[0]!.target);
      return attacksBy(game, 'player')[0]!.damage;
    };
    expect(damageAt(0.01)).toBeGreaterThan(damageAt(0.5));
    expect(damageAt(0.99)).toBeLessThan(damageAt(0.5));
  });
});

describe('the player\'s choices', () => {
  it('aiming costs a point more and helps', () => {
    const { game, monster } = fight('tide_horror');
    const [option] = attackableTargets(game.context);
    expect(option!.aimedHitChance).toBeGreaterThan(option!.hitChance);
    expect(combatAimedAttack(game.context, monsterRef(monster)).ok).toBe(true);
    expect(game.context.state.combat!.actionPointsLeft).toBe(2);
    expect(combatAimedAttack(game.context, monsterRef(monster)).ok).toBe(false);
    expect(logText(game)).toContain('Aimed +20%');
  });

  it('guarding strikes the first enemy to come within reach, once', () => {
    const { game } = fight('fogwalker', 23);
    loadDice(game);
    expect(combatGuard(game.context).ok).toBe(true);
    expect(combatSummary(game.context)[0]).toMatchObject({ name: 'You', stance: 'guarding' });
    stepCombat(game.context);
    expect(attacksBy(game, 'player')).toHaveLength(0);
    stepCombat(game.context);
    expect(attacksBy(game, 'player')).toHaveLength(1);
    expect(logText(game)).toContain('On guard:');
    expect(combatSummary(game.context)[0]!.stance).toBeNull();
  });

  it('guarding with a gun covers the way in, and spends a round', () => {
    const { game } = fight('fogwalker', 27, 20, (each) => arm(each, 'revolver', 'revolver_rounds'));
    loadDice(game);
    combatGuard(game.context);
    letOthersAct(game);
    expect(attacksBy(game, 'player')).toHaveLength(1);
    expect(game.context.state.player.inventory.find(({ item }) => item === 'revolver_rounds')!.quantity).toBe(8);
  });

  it('guarding takes two points and needs a loaded gun', () => {
    const { game } = fight('fogwalker', 25, 20, (each) => arm(each, 'revolver'));
    expect(combatGuard(game.context).ok).toBe(false);
    game.context.state.player.equippedWeapon = 'tire_iron';
    game.context.state.combat!.actionPointsLeft = 1;
    expect(combatGuard(game.context).ok).toBe(false);
    expect(combatBrace(game.context).ok).toBe(true);
  });

  it('bracing halves the harm and keeps the player on his feet', () => {
    const healthAfter = (act: (game: TestGame) => void): { health: number; conditions: string } => {
      const { game } = fight('mire_lurker');
      loadDice(game, 0.11); // an ordinary blow, and low enough to stagger
      act(game);
      stepCombat(game.context);
      return { health: game.context.state.player.health, conditions: conditionsOf(game, PLAYER).join() };
    };
    expect(healthAfter((game) => endTurn(game.context))).toEqual({ health: 90, conditions: 'staggered' });
    expect(healthAfter((game) => combatBrace(game.context))).toEqual({ health: 95, conditions: '' });
  });

  it('a shove moves things back a tile, or staggers them against a wall', () => {
    const { game, monster } = fight();
    loadDice(game);
    expect(combatShove(game.context, monsterRef(monster)).ok).toBe(true);
    expect(monster.tile).toEqual({ x: 22, y: 20 });
    expect(game.context.state.combat!.actionPointsLeft).toBe(4);
    expect(combatShove(game.context, monsterRef(monster)).ok).toBe(false); // out of arm's reach
    monster.tile = { x: 21, y: 20 };
    block(game, { x: 22, y: 20 });
    combatShove(game.context, monsterRef(monster));
    expect(conditionsOf(game, monsterRef(monster))).toEqual(['staggered']);
  });

  it('a shove may fail on something large, and finds nothing to push in a Colour', () => {
    const { game, monster } = fight('tide_horror');
    game.context.rng.chance = () => false;
    expect(combatShove(game.context, monsterRef(monster)).ok).toBe(true);
    expect(monster.tile).toEqual({ x: 21, y: 20 });
    const colour = fight('whisperer');
    expect(combatShove(colour.game.context, monsterRef(colour.monster)).ok).toBe(false);
  });
});

describe('fire', () => {
  /** Several rounds of standing still while a monster decides what to do about a line of fire. */
  function acrossFire(kind: MonsterKind): MonsterState {
    const { game, monster } = fight(kind, 24);
    game.context.state.player.maxHealth = game.context.state.player.health = 10_000;
    game.context.state.combat!.burningTiles = Array.from({ length: 64 }, (_, y) => ({ tile: { x: 22, y }, roundsLeft: 99 }));
    for (let round = 0; round < 3; round++) { endTurn(game.context); letOthersAct(game); }
    return monster;
  }

  it('a thrown molotov burns a patch that the player will not walk through', () => {
    const { game, monster } = fight('fogwalker', 20, 26);
    game.context.state.player.inventory.push({ item: 'molotov', quantity: 1 });
    expect(throwableTiles(game.context, 'molotov')).toContainEqual({ x: 20, y: 23 });
    expect(throwableTiles(game.context, 'molotov')).not.toContainEqual({ x: 20, y: 21 });
    expect(combatThrow(game.context, 'molotov', { x: 20, y: 30 }).ok).toBe(false);
    expect(combatThrow(game.context, 'molotov', { x: 20, y: 23 }).ok).toBe(true);
    expect(game.context.state.combat!.burningTiles).toHaveLength(9);
    expect(game.context.state.player.equippedWeapon).toBe('tire_iron');
    expect(reachableTiles(game.context)).not.toContainEqual({ x: 20, y: 22 });
    expect(monster.health).toBe(MONSTERS.fogwalker.maxHealth);
    expect(combatThrow(game.context, 'bandage', { x: 20, y: 23 }).ok).toBe(false);
  });

  it('keeps most things out, but not the greatest', () => {
    expect(acrossFire('thrall').tile.x).toBeGreaterThan(22);
    expect(acrossFire('fogwalker').tile.x).toBeGreaterThan(22);
    expect(acrossFire('tide_horror').tile.x).toBeLessThan(22);
  });

  it('burns whoever is shoved into it, then goes out', () => {
    const { game, monster } = fight('mire_lurker');
    loadDice(game);
    game.context.state.combat!.burningTiles = [{ tile: { x: 22, y: 20 }, roundsLeft: 2 }];
    combatShove(game.context, monsterRef(monster));
    expect(conditionsOf(game, monsterRef(monster))).toEqual(['burning']);
    const { health } = monster;
    endTurn(game.context);
    letOthersAct(game);
    expect(monster.health).toBeLessThan(health);
    endTurn(game.context);
    letOthersAct(game);
    expect(game.context.state.combat!.burningTiles).toEqual([]);
  });

  it('a flare struck by hand frightens the changed away', () => {
    const { game, monster } = fight('fogwalker', 23);
    game.context.state.player.inventory.push({ item: 'flare', quantity: 1 });
    expect(combatThrow(game.context, 'flare', { x: 22, y: 20 }).ok).toBe(true);
    expect(conditionsOf(game, monsterRef(monster))).toContain('afraid');
    endTurn(game.context);
    letOthersAct(game);
    expect(distance(monster.tile, { x: 20, y: 20 })).toBeGreaterThan(3);
    expect(attacksBy(game, 'monster')).toHaveLength(0);
  });
});

describe('conditions', () => {
  it('bleeding costs a little each round until it stops or is dressed', () => {
    const { game, monster } = fight('fogwalker', 21, 20, (each) => arm(each, 'kitchen_knife'));
    loadDice(game, 0.2);
    combatAttack(game.context, monsterRef(monster));
    expect(conditionsOf(game, monsterRef(monster))).toEqual(['bleeding']);
    const { combat, player } = game.context.state;
    combat!.conditions = [{ who: PLAYER, condition: 'bleeding', roundsLeft: 3 }];
    player.health = 50;
    monster.tile = { x: 45, y: 45 };
    endTurn(game.context);
    letOthersAct(game);
    expect(player.health).toBe(47);
    combatUseItem(game.context, 'bandage');
    expect(conditionsOf(game, PLAYER)).toEqual([]);
  });

  it('staggering costs action points on the next turn, once', () => {
    const { game, monster } = fight('fogwalker', 45, 45, (each) => arm(each, 'tire_iron'));
    game.context.state.combat!.conditions = [{ who: PLAYER, condition: 'staggered', roundsLeft: 2 }];
    monster.tile = { x: 45, y: 45 };
    endTurn(game.context);
    letOthersAct(game);
    expect(game.context.state.combat!.actionPointsLeft).toBe(4);
    endTurn(game.context);
    letOthersAct(game);
    expect(game.context.state.combat!.actionPointsLeft).toBe(6);
  });

  it('health is told in words', () => {
    const { game, monster } = fight('tide_horror');
    const word = (): string => combatSummary(game.context)[1]!.healthWord;
    const words = [1, 0.8, 0.5, 0.1].map((share) => { monster.health = MONSTERS.tide_horror.maxHealth * share; return word(); });
    expect(words).toEqual(['unhurt', 'hurt', 'wounded', 'failing']);
  });
});

// ---------------------------------------------------------------------------
// Does thinking pay?
// ---------------------------------------------------------------------------

const FIGHTS = 60;

/** Three of the changed come for a player with a tire iron, in the open or at the door of the house. */
function threeChanged(seed: string, takeTurn: (game: TestGame) => void, stand: GridPoint): { won: boolean; rounds: number } {
  const game = createTestGame(seed);
  const { state } = game.context;
  state.unlockedBuildings = [0];
  placePlayer(game, stand.x, stand.y);
  const ids = [33, 34, 35].map((x) => spawnMonster(game.context, 'fogwalker', { x, y: 42 }).id);
  startCombat(game.context, ids);
  let rounds = 1;
  for (let action = 0; action < 800 && state.combat; action++) {
    rounds = state.combat.round;
    if (isPlayerTurn(game.context)) takeTurn(game);
    else stepCombat(game.context);
  }
  return { won: eventsNamed(game, 'combatEnded')[0]?.outcome === 'victory', rounds };
}

/** Walks up and swings. */
function brawl({ context }: TestGame): void {
  const [option] = attackableTargets(context);
  if (option && combatAttack(context, option.target).ok) return;
  const enemies = context.state.monsters.filter(({ mood }) => mood !== 'dead');
  const gap = (tile: GridPoint): number => Math.min(...enemies.map((enemy) => distance(enemy.tile, tile)));
  const isAdjacent = enemies.some((enemy) => chebyshevDistance(enemy.tile, context.state.player.tile) === 1);
  const best = reachableTiles(context).sort((a, b) => gap(a) - gap(b))[0];
  if (isAdjacent || !best || !combatMove(context, best).ok) endTurn(context);
}

/** Holds a spot: strikes what is in reach, bandages when badly hurt, and otherwise waits on guard. */
function holdTheDoor({ context }: TestGame): void {
  const { player } = context.state;
  if (player.health < 50 && combatUseItem(context, 'bandage').ok) return;
  const [option] = attackableTargets(context);
  if (option && combatAttack(context, option.target).ok) return;
  if (!combatGuard(context).ok) endTurn(context);
}

describe('against three of the changed', () => {
  it('holding a doorway on guard clearly beats brawling in the open', () => {
    const winRate = (takeTurn: (game: TestGame) => void, stand: GridPoint): number =>
      Array.from({ length: FIGHTS }, (_, index) => threeChanged(`door-${index}`, takeTurn, stand)).filter(({ won }) => won).length / FIGHTS;
    const brawling = winRate(brawl, { x: 34, y: 40 });
    const holding = winRate(holdTheDoor, { x: 34, y: 36 });
    expect(holding).toBeGreaterThan(brawling + 0.3);
  }, 30_000);
});

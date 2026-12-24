/**
 * Many seeded fights between a plain-minded player and the island, to keep the
 * content numbers honest. If one of these fails after a tuning change, look at
 * src/content/monsters.ts and items.ts first.
 */
import { describe, expect, it } from 'vitest';
import { chebyshevDistance, distance } from '../src/core/grid';
import type { ItemId, MonsterKind } from '../src/content/ids';
import type { DifficultyLevel } from '../src/sim/difficulty';
import {
  attackableTargets, combatAttack, combatMove, endTurn, isPlayerTurn, reachableTiles, spawnMonster, startCombat, stepCombat,
} from '../src/sim/gameplay';
import { TestGame, addFollower, createTestGame } from './helpers/gameplayFixture';

const FIGHTS = 200;
const MAX_ACTIONS = 600;

interface Scenario {
  enemies: MonsterKind[];
  weapon?: { item: ItemId; ammunition?: ItemId; rounds?: number };
  withFollower?: boolean;
  /** Defaults to `islander`, where every multiplier is 1. */
  difficulty?: DifficultyLevel;
}

interface Outcome {
  winRate: number;
  averageHealthLost: number;
  averageRounds: number;
}

/** Attacks when possible, otherwise closes in. Never heals, retreats or thinks. */
function takeSimpleAction({ context }: TestGame): void {
  const [option] = attackableTargets(context);
  if (option && combatAttack(context, option.target).ok) return;
  const { player, monsters } = context.state;
  const enemies = monsters.filter((monster) => monster.mood !== 'dead');
  const gap = (tile: { x: number; y: number }) => Math.min(...enemies.map((enemy) => distance(enemy.tile, tile)));
  const best = reachableTiles(context).sort((a, b) => gap(a) - gap(b))[0];
  const isAdjacent = enemies.some((enemy) => chebyshevDistance(enemy.tile, player.tile) === 1);
  if (isAdjacent || !best || gap(best) >= gap(player.tile) || !combatMove(context, best).ok) endTurn(context);
}

function fightOnce(scenario: Scenario, seed: string): { won: boolean; healthLost: number; rounds: number } {
  const game = createTestGame(seed, undefined, scenario.difficulty ?? 'islander');
  const { state } = game.context;
  if (scenario.weapon) {
    state.player.inventory.push({ item: scenario.weapon.item, quantity: 1 });
    if (scenario.weapon.ammunition) state.player.inventory.push({ item: scenario.weapon.ammunition, quantity: scenario.weapon.rounds ?? 6 });
    state.player.equippedWeapon = scenario.weapon.item;
  }
  if (scenario.withFollower) addFollower(game);
  const ids = scenario.enemies.map((kind, index) => spawnMonster(game.context, kind, { x: 23, y: 19 + index * 2 }).id);
  let outcome: string | null = null;
  let healthLost = 0;
  let rounds = 1;
  // Read at the end of the fight: a rescued player is patched up straight afterwards.
  game.context.events.on('combatEnded', (ended) => {
    outcome = ended.outcome;
    healthLost = state.player.maxHealth - state.player.health;
  });
  startCombat(game.context, ids);
  for (let action = 0; action < MAX_ACTIONS && state.combat; action++) {
    rounds = state.combat.round;
    if (isPlayerTurn(game.context)) takeSimpleAction(game);
    else stepCombat(game.context);
  }
  return { won: outcome === 'victory', healthLost, rounds };
}

function simulate(scenario: Scenario): Outcome {
  const results = Array.from({ length: FIGHTS }, (_, index) => fightOnce(scenario, `fight-${index}`));
  return {
    winRate: results.filter((result) => result.won).length / FIGHTS,
    averageHealthLost: results.reduce((total, result) => total + result.healthLost, 0) / FIGHTS,
    averageRounds: results.reduce((total, result) => total + result.rounds, 0) / FIGHTS,
  };
}

const REVOLVER = { item: 'revolver', ammunition: 'revolver_rounds', rounds: 6 } as const;
const RIFLE = { item: 'hunting_rifle', ammunition: 'rifle_rounds', rounds: 8 } as const;

describe('balance', () => {
  it.each<[string, Scenario, { win: [number, number]; lost: [number, number] }]>([
    ['the starting kit beats one of the changed, at a price', { enemies: ['fogwalker'] }, { win: [0.8, 1], lost: [15, 45] }],
    ['the starting kit struggles with an acolyte', { enemies: ['thrall'] }, { win: [0.6, 1], lost: [30, 70] }],
    ['the starting kit survives two ghouls more often than not', { enemies: ['gaunt_hound', 'gaunt_hound'] }, { win: [0.6, 1], lost: [25, 65] }],
    ['two of the changed at once are a mistake', { enemies: ['fogwalker', 'fogwalker'] }, { win: [0.5, 0.92], lost: [50, 95] }],
    ['a shoggoth-spawn is a desperate business with a tire iron', { enemies: ['mire_lurker'] }, { win: [0.4, 0.9], lost: [60, 95] }],
    ['a wanderer can take on two of the changed', { enemies: ['fogwalker', 'fogwalker'], difficulty: 'wanderer' }, { win: [0.95, 1], lost: [10, 50] }],
    ['a revolver makes an acolyte manageable', { enemies: ['thrall'], weapon: REVOLVER }, { win: [0.92, 1], lost: [5, 35] }],
    ['a friend makes two of the changed survivable', { enemies: ['fogwalker', 'fogwalker'], withFollower: true }, { win: [0.85, 1], lost: [10, 60] }],
    ['a Deep One is all but certain death with the starting kit', { enemies: ['tide_horror'] }, { win: [0, 0.03], lost: [95, 100] }],
    ['a Deep One can be killed with a rifle and a friend', { enemies: ['tide_horror'], weapon: RIFLE, withFollower: true }, { win: [0.3, 0.95], lost: [20, 95] }],
    ['the Unravelled is beyond a tire iron', { enemies: ['unraveled'] }, { win: [0, 0.02], lost: [40, 100] }],
  ])('%s', (_name, scenario, expected) => {
    const outcome = simulate(scenario);
    const description = JSON.stringify(outcome);
    expect(outcome.winRate, description).toBeGreaterThanOrEqual(expected.win[0]);
    expect(outcome.winRate, description).toBeLessThanOrEqual(expected.win[1]);
    expect(outcome.averageHealthLost, description).toBeGreaterThanOrEqual(expected.lost[0]);
    expect(outcome.averageHealthLost, description).toBeLessThanOrEqual(expected.lost[1]);
  });
});

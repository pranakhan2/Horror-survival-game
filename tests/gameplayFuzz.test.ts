/** Players who do everything, in no particular order: nothing they try may break a fight. */
import { expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { ItemId, MONSTER_KINDS, PERK_IDS } from '../src/content/ids';
import type { CombatantRef } from '../src/sim/types';
import { findMonster } from '../src/sim/queries';
import {
  ActionResult, attackableTargets, attemptFlee, combatAimedAttack, combatAttack, combatBrace, combatGuard, combatMove, combatShove, combatSummary,
  combatThrow, combatUseItem, currentCombatant, deserialiseGameState, endTurn, equipWeapon, isPlayerTurn, movementOptions, serialiseGameState,
  spawnMonster, startCombat, stepCombat, throwableTiles,
} from '../src/sim/gameplay';
import { FIXTURE_SIZE, TestGame, addFollower, createTestGame, placePlayer } from './helpers/gameplayFixture';

const WEAPONS: readonly ItemId[] = ['fire_axe', 'kitchen_knife', 'revolver', 'flare_gun', 'molotov', 'salt_ward', 'boat_hook'];
const SUPPLIES: readonly ItemId[] = ['revolver_rounds', 'flare', 'bandage'];
const SEEDS = 150;
const MAX_ACTIONS = 700;

function startRandomFight(seed: string, dice: Rng): TestGame {
  const game = createTestGame(seed, undefined, 'wanderer');
  const { state } = game.context;
  state.unlockedBuildings = [0];
  const indoors = dice.chance(0.5);
  placePlayer(game, indoors ? 34 : 20, indoors ? 35 : 22);
  if (indoors && dice.chance(0.5)) state.fortifications[0] = { doorStrength: 40, windowsBoarded: dice.chance(0.5) };
  for (const item of WEAPONS) state.player.inventory.push({ item, quantity: 1 });
  for (const item of SUPPLIES) state.player.inventory.push({ item, quantity: 5 });
  state.player.perks = PERK_IDS.filter(() => dice.chance(0.3));
  if (dice.chance(0.5)) addFollower(game, { weapon: dice.pick(['hatchet', 'revolver', null]) });
  const ids = Array.from({ length: dice.int(1, 4) }, (_, index) => spawnMonster(
    game.context, dice.pick(MONSTER_KINDS), { x: state.player.tile.x - 2 + index, y: state.player.tile.y + dice.int(3, 6) }, { hallucination: dice.chance(0.15) }).id);
  startCombat(game.context, ids);
  return game;
}

function doSomething({ context }: TestGame, dice: Rng): void {
  const anyTarget = context.state.combat!.order.find((ref): ref is CombatantRef => ref.type === 'monster') ?? { type: 'player' };
  const target = attackableTargets(context)[0]?.target ?? anyTarget;
  const thrown = dice.pick<ItemId>(['molotov', 'salt_ward', 'flare']);
  const tiles = throwableTiles(context, thrown);
  const moves = movementOptions(context);
  const choices: (() => ActionResult)[] = [
    () => combatAttack(context, target), () => combatAttack(context, target), () => combatAimedAttack(context, target),
    () => combatShove(context, target), () => combatGuard(context), () => combatBrace(context), () => endTurn(context),
    () => equipWeapon(context, dice.pick(WEAPONS)), () => combatUseItem(context, 'bandage'),
    ...(moves.length > 0 ? [() => combatMove(context, dice.pick(moves).tile)] : []),
    ...(tiles.length > 0 ? [() => combatThrow(context, thrown, dice.pick(tiles))] : []),
    ...(dice.chance(0.1) ? [() => attemptFlee(context)] : []),
  ];
  dice.pick(choices)();
}

it('leaves every fight in good order, whatever is tried', () => {
  let finished = 0;
  for (let seed = 0; seed < SEEDS; seed++) {
    const dice = new Rng(`dice-${seed}`);
    const game = startRandomFight(`fuzz-${seed}`, dice);
    const { state } = game.context;
    for (let action = 0; action < MAX_ACTIONS && state.combat; action++) {
      if (isPlayerTurn(game.context)) doSomething(game, dice);
      else expect(stepCombat(game.context)).toBe(true);
      if (!state.combat) break;
      expect(currentCombatant(game.context)).not.toBeNull();
      expect(combatSummary(game.context)).toHaveLength(state.combat.order.length);
      expect(state.combat.actionPointsLeft).toBeGreaterThanOrEqual(0);
      for (const ref of state.combat.order) if (ref.type === 'monster') expect(findMonster(state, ref.id)!.mood).not.toBe('dead');
      if (action === 20) expect(deserialiseGameState(serialiseGameState(state), FIXTURE_SIZE).combat).toEqual(state.combat);
    }
    if (!state.combat) finished++;
  }
  expect(finished).toBeGreaterThan(SEEDS * 0.95);
}, 60_000);

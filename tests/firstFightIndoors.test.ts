/** The guided first fight must reach a player who stays inside the house. */
import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';
import { rectCentre } from '../src/core/grid';
import { debugTeleport } from '../src/sim/gameplay/index';
import { debugJumpTo } from '../src/sim/story/debugTools';
import { FLAGS } from '../src/sim/story/flags';
import { triggerFirstFight } from '../src/sim/story/firstFight';

const UPDATE_SECONDS = 0.1;
/** Two real minutes is generous for a walk of nine tiles. */
const PATIENCE_SECONDS = 120;

describe('the first fight, with the player indoors', () => {
  it('comes into the house instead of wandering the yard', () => {
    const game = Game.startNew('indoors', 'wanderer');
    const { context } = game;
    expect(debugJumpTo(context, 'study_read').ok).toBe(true);
    const home = context.island.buildings[context.island.familyHomeBuildingId]!;
    const middle = rectCentre(home.footprint);
    expect(debugTeleport(context, { x: Math.floor(middle.x), y: Math.floor(middle.y) }).ok).toBe(true);
    context.state.unlockedBuildings.push(home.id);
    context.state.flags[FLAGS.firstFightOver] = false;
    expect(triggerFirstFight(context)).toBe(true);
    for (let elapsed = 0; elapsed < PATIENCE_SECONDS && !context.state.combat; elapsed += UPDATE_SECONDS) game.update(UPDATE_SECONDS);
    expect(context.state.combat, 'the visitor should have found the player').not.toBeNull();
  });
});

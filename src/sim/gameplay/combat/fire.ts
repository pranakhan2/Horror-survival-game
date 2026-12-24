/** Setting ground alight, and catching fire by standing in it. */
import type { GridPoint } from '../../../core/grid';
import type { SimContext } from '../../context';
import { isWalkable, occupantOf } from '../../queries';
import type { CombatantRef } from '../../types';
import { enemiesInFight } from './combatants';
import { addCondition, igniteTile, isBurning } from './conditions';

/** Burns every open tile within `radius` steps, except under the player and their friends. Monsters there catch fire. */
export function setGroundAlight(context: SimContext, centre: GridPoint, radius: number, rounds: number): void {
  const { state } = context;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const tile = { x: centre.x + dx, y: centre.y + dy };
      if (isWalkable(context, tile.x, tile.y) && !isFriendlyGround(context, tile)) igniteTile(state, tile, rounds);
    }
  }
  for (const monster of enemiesInFight(state)) catchFire(context, { type: 'monster', id: monster.id }, monster.tile);
}

/** Someone who is standing in fire is on fire. */
export function catchFire(context: SimContext, who: CombatantRef, tile: GridPoint): void {
  if (isBurning(context.state, tile)) addCondition(context.state, who, 'burning');
}

function isFriendlyGround(context: SimContext, tile: GridPoint): boolean {
  const occupant = occupantOf(context.state, tile);
  return occupant === 'player' || (occupant !== null && 'profession' in occupant);
}

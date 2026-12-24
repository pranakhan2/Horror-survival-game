/** Moving someone a tile who did not ask to be moved. */
import type { GridPoint } from '../../../core/grid';
import type { SimContext } from '../../context';
import type { CombatantRef } from '../../types';
import { onPlayerSteppedFrom } from '../discovery';
import { moverOf } from './combatants';
import { canStep } from './combatMovement';
import { catchFire } from './fire';

/** The tile directly behind a creature, seen from where the push comes. */
function tileBehind(tile: GridPoint, pushedFrom: GridPoint): GridPoint {
  return { x: tile.x + Math.sign(tile.x - pushedFrom.x), y: tile.y + Math.sign(tile.y - pushedFrom.y) };
}

/** Pushes someone one tile straight back, into fire if that is what is there. Returns false when something is in the way. */
export function pushAway(context: SimContext, victim: CombatantRef, pushedFrom: GridPoint): boolean {
  const mover = moverOf(context.state, victim)!;
  const destination = tileBehind(mover.tile, pushedFrom);
  if (!canStep(context, mover.tile, destination)) return false;
  const previous = mover.tile;
  mover.tile = destination;
  if (victim.type === 'player') onPlayerSteppedFrom(context, previous);
  catchFire(context, victim, destination);
  return true;
}

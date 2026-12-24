/** What lingers between rounds: bleeding, burning, and fires going out. */
import type { SimContext } from '../../context';
import { BLEEDING_DAMAGE, BURNING_DAMAGE } from '../tuning';
import { harm } from './attacks';
import { moverOf } from './combatants';
import { removeCondition } from './conditions';
import { catchFire } from './fire';

/** Runs once as each new round begins. May leave someone dead; check whether the fight is decided. */
export function tickConditions(context: SimContext): void {
  const combat = context.state.combat!;
  for (const entry of [...combat.conditions]) {
    if (entry.condition === 'bleeding') harm(context, entry.who, BLEEDING_DAMAGE, 'bleeding');
    if (entry.condition === 'burning') harm(context, entry.who, BURNING_DAMAGE, 'burning');
    entry.roundsLeft -= 1;
    if (entry.roundsLeft <= 0) removeCondition(context.state, entry.who, entry.condition);
  }
  for (const fire of combat.burningTiles) fire.roundsLeft -= 1;
  combat.burningTiles = combat.burningTiles.filter((fire) => fire.roundsLeft > 0);
  for (const who of combat.order) catchFire(context, who, moverOf(context.state, who)!.tile);
}

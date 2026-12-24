/** Who is in the fight and how they are faring, in words rather than numbers. */
import type { GridPoint } from '../../../core/grid';
import { MONSTERS } from '../../../content/monsters';
import type { SimContext } from '../../context';
import { findMonster, findSurvivor } from '../../queries';
import type { CombatCondition, CombatStance, CombatantRef } from '../../types';
import { conditionsOf, stanceOf } from './conditions';

export type HealthWord = 'unhurt' | 'hurt' | 'wounded' | 'failing';

export interface CombatantSummary {
  ref: CombatantRef;
  name: string;
  tile: GridPoint;
  healthWord: HealthWord;
  stance: CombatStance | null;
  conditions: CombatCondition[];
}

/** Everyone in the fight, in turn order. Empty outside a fight. */
export function combatSummary(context: SimContext): CombatantSummary[] {
  return (context.state.combat?.order ?? []).flatMap((ref) => {
    const body = bodyOf(context, ref);
    if (!body) return [];
    return [{
      ref,
      name: body.name,
      tile: { ...body.tile },
      healthWord: wordFor(body.health / body.maxHealth),
      stance: stanceOf(context.state, ref),
      conditions: conditionsOf(context.state, ref),
    }];
  });
}

interface Body {
  name: string;
  tile: GridPoint;
  health: number;
  maxHealth: number;
}

function bodyOf(context: SimContext, ref: CombatantRef): Body | undefined {
  const { state } = context;
  if (ref.type === 'player') return { ...state.player, name: 'You' };
  if (ref.type === 'survivor') return findSurvivor(state, ref.id);
  const monster = findMonster(state, ref.id);
  return monster && { ...MONSTERS[monster.kind], tile: monster.tile, health: monster.health };
}

function wordFor(healthShare: number): HealthWord {
  if (healthShare >= 1) return 'unhurt';
  if (healthShare > 0.6) return 'hurt';
  return healthShare > 0.3 ? 'wounded' : 'failing';
}

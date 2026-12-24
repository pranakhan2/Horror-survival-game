/** The strip across the top of a fight: who is in it, whose turn it is, and what state they are in. */
import type { CombatantSummary } from '../../sim/gameplay';
import type { CombatCondition, CombatStance } from '../../sim/types';
import { element, fillWith } from '../dom';
import { icon } from '../icons';
import { coinRing, limbRing } from '../ornament/ornaments';

const STANCE_NAMES: Record<CombatStance, string> = { guarding: 'on guard', braced: 'braced' };
const CONDITION_NAMES: Record<CombatCondition, string> = { bleeding: 'bleeding', burning: 'on fire', staggered: 'staggered', afraid: 'afraid' };

/** "wounded, on fire, braced": everything visibly the matter with someone. */
export function describeCombatant({ healthWord, stance, conditions }: CombatantSummary): string {
  return [healthWord, ...tagsOf({ stance, conditions })].join(', ');
}

function tagsOf({ stance, conditions }: Pick<CombatantSummary, 'stance' | 'conditions'>): string[] {
  return [...conditions.map((condition) => CONDITION_NAMES[condition]), ...(stance ? [STANCE_NAMES[stance]] : [])];
}

export class TurnOrder {
  readonly element = element('ol', { class: 'turn-order', attributes: { 'aria-label': 'Order of turns' } });

  show(combatants: readonly CombatantSummary[], acting: number): void {
    fillWith(this.element, ...combatants.map((combatant, index) => element('li', {
      class: `token token--${combatant.ref.type} token--${combatant.healthWord}${index === acting ? ' is-acting' : ''}`,
      attributes: { 'aria-current': String(index === acting) },
    },
    element('span', { class: 'token__face' }, icon(combatant.ref.type === 'monster' ? 'creature' : 'person'), combatant.ref.type === 'monster' ? limbRing() : coinRing()),
    element('span', { class: 'token__name', text: combatant.name }),
    index === acting && element('span', { class: 'token__turn', text: 'Acting now' }),
    element('span', { class: 'token__state', text: tagsOf(combatant)[0] ?? combatant.healthWord }))));
    this.element.children[acting]?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}

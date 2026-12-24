/** The chances floating over each enemy the player could strike, shove or hit. Tapping one acts on it. */
import { type AttackOption, type OddsModifier, attackableTargets, combatSummary, shoveChance } from '../../sim/gameplay';
import { chebyshevDistance } from '../../core/grid';
import type { Game } from '../../game/game';
import type { CombatantRef } from '../../sim/types';
import { element } from '../dom';
import type { WorldLabel, WorldLabels } from '../widgets/worldLabels';
import { percent } from '../wording';
import type { CombatMode } from './combatMode';

/** Height of the labels above the ground, in tiles: just over most heads. */
const LABEL_HEIGHT = 2.1;

export class TargetLabels {
  private labels: WorldLabel[] = [];

  constructor(private readonly game: Game, private readonly worldLabels: WorldLabels, private readonly onChoose: (target: CombatantRef) => void) {}

  clear(): void {
    this.labels.forEach((label) => this.worldLabels.remove(label));
    this.labels = [];
  }

  show(mode: CombatMode): void {
    this.clear();
    if (mode.type === 'attack') attackableTargets(this.game.context).forEach((option) => this.addAttack(option, mode.aimed));
    if (mode.type === 'shove') this.addShoves();
  }

  private addAttack(option: AttackOption, isAimed: boolean): void {
    const canDoIt = !isAimed || option.canAim;
    const [first, second] = isAimed ? [option.aimedHitChance, option.hitChance] : [option.hitChance, option.aimedHitChance];
    this.add(option.target, option.tile, canDoIt ? `${percent(first)} to hit` : 'Too tired to aim',
      [isAimed ? `unaimed ${percent(second)}` : `aimed ${percent(second)}`, ...option.modifiers.map(describeModifier)]);
  }

  private addShoves(): void {
    const { context, state } = this.game;
    for (const { ref, tile } of combatSummary(context)) {
      if (ref.type !== 'monster' || chebyshevDistance(tile, state.player.tile) !== 1) continue;
      this.add(ref, tile, `Shove ${percent(shoveChance(context, ref))}`, []);
    }
  }

  private add(target: CombatantRef, tile: { x: number; y: number }, headline: string, details: readonly string[]): void {
    const node = element('button', { class: 'target-label', attributes: { type: 'button' }, onClick: () => this.onChoose(target) },
      element('span', { class: 'target-label__chance', text: headline }),
      ...details.map((detail) => element('span', { class: 'target-label__detail', text: detail })));
    this.labels.push(this.worldLabels.add({ content: node, needsRoom: true, x: tile.x + 0.5, y: tile.y + 0.5, height: LABEL_HEIGHT }));
  }
}

/** "flanked +15%" */
function describeModifier({ label, amount }: OddsModifier): string {
  return `${label.toLowerCase()} ${amount < 0 ? '−' : '+'}${Math.round(Math.abs(amount) * 100)}%`;
}

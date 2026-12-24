/**
 * The interface of a fight. It redraws itself whenever anything about the fight has
 * changed, lights up where the player can go, and decides what a tap means.
 */
import type { Stage } from '../../app/stage';
import { type GridPoint, sameTile } from '../../core/grid';
import type { PickResult } from '../../render/api';
import {
  type MovementOption, attackableTargets, combatAimedAttack, combatAttack, combatMove, combatShove, combatSummary, combatThrow, isPlayerTurn,
  movementOptions, throwableTiles,
} from '../../sim/gameplay';
import type { CombatantRef } from '../../sim/types';
import { element, setShown } from '../dom';
import { icon } from '../icons';
import type { UiContext } from '../uiContext';
import type { WorldLabel, WorldLabels } from '../widgets/worldLabels';
import { ActionBar } from './actionBar';
import type { CombatMode } from './combatMode';
import { TargetLabels } from './targetLabels';
import { TurnOrder } from './turnOrder';

const PLAIN_ATTACK: CombatMode = { type: 'attack', aimed: false };

export class CombatHud {
  readonly element: HTMLElement;
  private readonly turnOrder = new TurnOrder();
  private readonly actionBar: ActionBar;
  private readonly targetLabels: TargetLabels;
  private mode: CombatMode = PLAIN_ATTACK;
  private shown = '';
  private movement: MovementOption[] = [];
  /** Signs over companions who would change places with the player. */
  private swapSigns: WorldLabel[] = [];
  /** A step that would earn the player a blow, waiting for a second tap. */
  private riskyStep: { tile: GridPoint; label: WorldLabel } | null = null;

  constructor(private readonly ui: UiContext, private readonly stage: Stage, private readonly worldLabels: WorldLabels) {
    this.actionBar = new ActionBar(ui, (mode) => { this.mode = mode; this.redraw(); });
    this.targetLabels = new TargetLabels(ui.game, worldLabels, (target) => this.actOn(target));
    this.element = element('div', { class: 'combat' }, this.turnOrder.element, this.actionBar.element);
    setShown(this.element, false);
  }

  /** Call every frame. */
  update(): void {
    const { combat } = this.ui.game.state;
    if (!combat) {
      if (this.shown !== '') this.leave();
      return;
    }
    if (this.shown === '') this.mode = PLAIN_ATTACK;
    if (this.signature() !== this.shown) this.redraw();
  }

  /** The view was rebuilt and has forgotten its highlights. */
  refresh(): void {
    if (this.ui.game.state.combat) this.redraw();
  }

  tap(picked: PickResult): void {
    this.actionBar.close();
    const { context } = this.ui.game;
    if (!picked || !isPlayerTurn(context)) return;
    if (this.mode.type === 'throw') {
      if (this.ui.attempt(combatThrow(context, this.mode.item, picked.tile))) this.mode = PLAIN_ATTACK;
      this.redraw();
      return;
    }
    const enemy = combatSummary(context).find(({ ref, tile }) =>
      ref.type === 'monster' && (picked.type === 'entity' ? picked.key === `monster:${ref.id}` : sameTile(tile, picked.tile)));
    if (enemy) this.actOn(enemy.ref);
    else this.step(picked.tile);
  }

  private actOn(target: CombatantRef): void {
    const { context } = this.ui.game;
    if (this.mode.type === 'shove') {
      if (this.ui.attempt(combatShove(context, target))) this.mode = PLAIN_ATTACK;
    } else if (this.mode.type === 'attack') {
      this.ui.attempt(this.mode.aimed ? combatAimedAttack(context, target) : combatAttack(context, target));
    }
  }

  private step(tile: GridPoint): void {
    const option = this.movement.find((candidate) => sameTile(candidate.tile, tile));
    const isConfirmed = this.riskyStep !== null && sameTile(this.riskyStep.tile, tile);
    this.forgetRiskyStep();
    if (option?.provokes && !isConfirmed) {
      const node = element('div', { class: 'risk-label' }, icon('warning'), element('span', { text: 'It will strike as you go. Tap again.' }));
      this.riskyStep = { tile, label: this.worldLabels.add({ content: node, needsRoom: true, x: tile.x + 0.5, y: tile.y + 0.5, height: 0.3 }) };
      this.stage.view.setHighlights({ hover: tile });
      return;
    }
    this.ui.attempt(combatMove(this.ui.game.context, tile));
  }

  private forgetRiskyStep(): void {
    if (!this.riskyStep) return;
    this.worldLabels.remove(this.riskyStep.label);
    this.riskyStep = null;
    this.stage.view.setHighlights({ hover: null });
  }

  /** Everything the display depends on, as one string, so a change of any kind is noticed. */
  private signature(): string {
    const { context, state } = this.ui.game;
    const { round, turnIndex, actionPointsLeft, burningTiles } = state.combat!;
    const people = combatSummary(context).map(({ ref, tile, healthWord, stance, conditions }) =>
      `${ref.type}${tile.x},${tile.y}${healthWord}${stance}${conditions.join()}`);
    const { equippedWeapon, inventory } = state.player;
    return [round, turnIndex, actionPointsLeft, burningTiles.length, equippedWeapon, inventory.map((stack) => stack.quantity).join(), ...people].join('|');
  }

  private redraw(): void {
    const { context, state } = this.ui.game;
    if (!state.combat) return;
    this.shown = this.signature();
    this.forgetRiskyStep();
    this.turnOrder.show(combatSummary(context), state.combat.turnIndex);
    this.actionBar.show(this.mode);
    if (isPlayerTurn(context)) this.targetLabels.show(this.mode);
    else this.targetLabels.clear();
    this.highlight();
    setShown(this.element, true);
  }

  /** Lights the ground: where he may go, where going costs a blow (amber), whom he may strike, and what is on fire. */
  private highlight(): void {
    const { context, state } = this.ui.game;
    const isAttacking = this.mode.type === 'attack';
    this.movement = isAttacking ? movementOptions(context) : [];
    const tilesWhere = (provokes: boolean): GridPoint[] =>
      this.movement.filter((option) => option.provokes === provokes).map((option) => option.tile);
    this.stage.view.setHighlights({
      reachable: this.mode.type === 'throw' ? throwableTiles(context, this.mode.item) : tilesWhere(false),
      provoking: tilesWhere(true),
      attackable: isAttacking ? attackableTargets(context).map((option) => option.tile) : [],
      path: [], hover: null,
    });
    this.stage.view.setBurningTiles(state.combat!.burningTiles.map(({ tile }) => tile));
    this.showSwapSigns();
  }

  private showSwapSigns(): void {
    this.swapSigns.forEach((sign) => this.worldLabels.remove(sign));
    this.swapSigns = this.movement.filter((option) => option.swapsWith !== null).map(({ tile }) => {
      const content = element('button', { class: 'swap-sign', attributes: { type: 'button' }, onClick: () => this.step(tile) },
        icon('swap'), element('span', { text: 'Change places' }));
      return this.worldLabels.add({ content, needsRoom: true, x: tile.x + 0.5, y: tile.y + 0.5, height: 2.1 });
    });
  }

  private leave(): void {
    this.shown = '';
    this.mode = PLAIN_ATTACK;
    this.forgetRiskyStep();
    this.targetLabels.clear();
    this.movement = [];
    this.showSwapSigns();
    this.actionBar.close();
    setShown(this.element, false);
    this.stage.view.setHighlights({ reachable: [], provoking: [], attackable: [], path: [], hover: null });
    this.stage.view.setBurningTiles([]);
  }
}

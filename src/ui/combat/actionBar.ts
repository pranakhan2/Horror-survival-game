/** Everything the player can do in a fight besides tapping the ground or an enemy. */
import type { ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import {
  attemptFlee, combatBrace, combatGuard, endTurn, equipWeapon, fleeChance, isPlayerTurn, throwableTiles,
} from '../../sim/gameplay';
import { SHOVE_ACTION_COST, UNARMED_WEAPON } from '../../sim/gameplay/tuning';
import { PLAYER_ACTION_POINTS } from '../../sim/types';
import { type Child, element, fillWith } from '../dom';
import { type IconName, icon } from '../icons';
import { cornerLimbs } from '../ornament/ornaments';
import { effectInWords, pointsInWords, useAndTell } from '../itemActions';
import { itemIcon } from '../itemIcons';
import type { UiContext } from '../uiContext';
import { percent } from '../wording';
import type { CombatMode } from './combatMode';
import { ItemTray } from './itemTray';

interface ActionOptions {
  /** Lets the tutorial point at it. */
  id: string;
  label: string;
  /** A second line: a chance, a cost. */
  note?: string;
  icon: IconName | Element;
  isOn?: boolean;
  class?: string;
  onPress: () => void;
}

export class ActionBar {
  private readonly tray = new ItemTray();
  private readonly status = element('div', { class: 'combat__status' });
  private readonly buttons = element('div', { class: 'combat__buttons' });
  readonly element = element('div', { class: 'combat__bar' }, this.tray.element, this.status, this.buttons);

  constructor(private readonly ui: UiContext, private readonly onModeChosen: (mode: CombatMode) => void) {}

  show(mode: CombatMode): void {
    const { context } = this.ui.game;
    const isPlayersTurn = isPlayerTurn(context);
    this.element.classList.toggle('is-waiting', !isPlayersTurn);
    fillWith(this.status, ...this.describeStatus(mode, isPlayersTurn));
    if (!isPlayersTurn) this.tray.close();
    fillWith(this.buttons, cornerLimbs('top-left'), cornerLimbs('top-right'), ...this.createActions(mode).map((options) => {
      const node = createAction(options);
      node.disabled = !isPlayersTurn;
      return node;
    }));
  }

  close(): void {
    this.tray.close();
  }

  private setMode(mode: CombatMode): void {
    this.tray.close();
    this.onModeChosen(mode);
  }

  private describeStatus(mode: CombatMode, isPlayersTurn: boolean): Child[] {
    if (!isPlayersTurn) return [element('span', { class: 'combat__prompt', text: 'Their turn…' })];
    const left = this.ui.game.state.combat?.actionPointsLeft ?? 0;
    const pips = Array.from({ length: Math.max(PLAYER_ACTION_POINTS, left) }, (_, index) => element('span', { class: index < left ? 'pip is-full' : 'pip' }));
    return [
      element('span', { class: 'pips', attributes: { role: 'img', 'aria-label': `${left} action points left` } }, ...pips),
      element('span', { class: 'combat__prompt', text: promptFor(mode, left) }),
    ];
  }

  private createActions(mode: CombatMode): ActionOptions[] {
    const { game, attempt } = this.ui;
    const { context, state } = game;
    const { equippedWeapon } = state.player;
    const isAttacking = mode.type === 'attack';
    return [
      { id: 'weapon', label: weaponName(equippedWeapon), note: attackCost(equippedWeapon), icon: equippedWeapon ? itemIcon(equippedWeapon) : icon('shove'), onPress: () => this.chooseWeapon() },
      { id: 'aim', label: 'Aim', note: '+1 point', icon: 'aim', isOn: isAttacking && mode.aimed, onPress: () => this.setMode({ type: 'attack', aimed: !(isAttacking && mode.aimed) }) },
      { id: 'shove', label: 'Shove', note: pointsInWords(SHOVE_ACTION_COST), icon: 'shove', isOn: mode.type === 'shove', onPress: () => this.setMode(mode.type === 'shove' ? { type: 'attack', aimed: false } : { type: 'shove' }) },
      { id: 'throw', label: 'Throw', note: 'Choose', icon: 'throwing', isOn: mode.type === 'throw', onPress: () => this.chooseThrow(mode) },
      { id: 'use', label: 'Use item', note: 'Choose', icon: 'bandage', onPress: () => this.chooseRemedy() },
      { id: 'guard', label: 'Guard', note: 'Ends turn', icon: 'guard', onPress: () => attempt(combatGuard(context)) },
      { id: 'brace', label: 'Brace', note: 'Ends turn', icon: 'brace', onPress: () => attempt(combatBrace(context)) },
      { id: 'flee', label: 'Flee', note: `${percent(fleeChance(context))} chance`, icon: 'flee', onPress: () => attempt(attemptFlee(context)) },
      { id: 'end', label: 'End turn', icon: 'endTurn', class: 'action--end', onPress: () => attempt(endTurn(context)) },
    ];
  }

  private chooseWeapon(): void {
    const { game, attempt } = this.ui;
    const { player } = game.state;
    const weapons: (ItemId | null)[] = [...player.inventory.map((stack) => stack.item).filter((item) => ITEMS[item].weapon), null];
    this.tray.toggle('weapon', 'In hand', [...new Set(weapons)].map((item) => ({
      item, note: item === player.equippedWeapon ? 'In hand' : item ? `${pointsInWords(ITEMS[item].weapon!.actionCost)} a blow` : '',
      isSelected: item === player.equippedWeapon, onChoose: () => attempt(equipWeapon(game.context, item)),
    })));
  }

  private chooseThrow(mode: CombatMode): void {
    if (mode.type === 'throw') {
      this.setMode({ type: 'attack', aimed: false });
      return;
    }
    const { context, state } = this.ui.game;
    const throwable = [...new Set(state.player.inventory.map((stack) => stack.item))]
      .filter((item) => throwableTiles(context, item).length > 0);
    this.tray.toggle('throw', 'Throw what?', throwable.map((item) => ({
      item, note: `${ITEMS[item].weapon ? `${pointsInWords(ITEMS[item].weapon.actionCost)}. ` : ''}Then tap the ground`, onChoose: () => this.setMode({ type: 'throw', item }),
    })));
  }

  private chooseRemedy(): void {
    const { game } = this.ui;
    const remedies = [...new Set(game.state.player.inventory.map((stack) => stack.item))].filter((item) => ITEMS[item].use);
    this.tray.toggle('use', 'Use what?', remedies.map((item) => ({
      item, note: `${effectInWords(game.state, item)}, ${pointsInWords(ITEMS[item].use!.actionCost)}`, onChoose: () => useAndTell(this.ui, item),
    })));
  }
}

function createAction({ id, label, note, icon: picture, isOn, class: extraClass, onPress }: ActionOptions): HTMLButtonElement {
  return element('button', {
    class: `action${isOn ? ' is-on' : ''}${extraClass ? ` ${extraClass}` : ''}`,
    attributes: { type: 'button', 'data-action': id, ...(isOn === undefined ? {} : { 'aria-pressed': String(isOn) }) }, onClick: onPress,
  },
  typeof picture === 'string' ? icon(picture) : picture,
  element('span', { class: 'action__label', text: label }),
  note !== undefined && element('span', { class: 'action__note', text: note }));
}

/** "2 points": what one ordinary attack takes. */
function attackCost(weapon: ItemId | null): string {
  return pointsInWords(weapon ? ITEMS[weapon].weapon!.actionCost : UNARMED_WEAPON.actionCost);
}

function weaponName(weapon: ItemId | null): string {
  return weapon ? ITEMS[weapon].name : 'Bare hands';
}

function promptFor(mode: CombatMode, actionPointsLeft: number): string {
  if (mode.type === 'shove') return 'Tap something beside you';
  if (mode.type === 'throw') return `Tap where to throw the ${ITEMS[mode.item].name.toLowerCase()}`;
  if (actionPointsLeft === 0) return 'Nothing left in you this turn';
  return `${mode.aimed ? 'Tap a target to aim at' : 'Your turn'}: ${pointsInWords(actionPointsLeft)} left`;
}

/** The small list that opens above the combat buttons, for choosing a weapon, a remedy or something to throw. */
import type { ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import { element, fillWith, setShown } from '../dom';
import { itemIcon } from '../itemIcons';

export interface TrayChoice {
  item: ItemId | null;
  /** "3 AP", "in hand"... */
  note: string;
  isSelected?: boolean;
  onChoose: () => void;
}

export class ItemTray {
  readonly element = element('div', { class: 'tray' });
  private openName: string | null = null;

  constructor() {
    setShown(this.element, false);
  }

  /** Opens the named list, or closes it if it is the one already open. */
  toggle(name: string, heading: string, choices: readonly TrayChoice[]): void {
    if (this.openName === name) {
      this.close();
      return;
    }
    this.openName = name;
    fillWith(this.element, element('h3', { class: 'tray__heading', text: choices.length > 0 ? heading : 'You have nothing for that.' }),
      ...choices.map(({ item, note, isSelected, onChoose }) => element('button', {
        class: `item-row${isSelected ? ' is-selected' : ''}`, attributes: { type: 'button' }, onClick: () => { this.close(); onChoose(); },
      }, item && itemIcon(item, 'icon item-row__icon'),
      element('span', { class: 'item-row__name', text: item ? ITEMS[item].name : 'Bare hands' }),
      element('span', { class: 'item-row__action', text: note }))));
    setShown(this.element, true);
  }

  close(): void {
    this.openName = null;
    setShown(this.element, false);
  }
}

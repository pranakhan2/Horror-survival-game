/** The buttons that open panels, top right. */
import { element, setShown } from '../dom';
import { eye, grip } from '../ornament/ornaments';
import { type IconName, icon } from '../icons';

export type PanelName = 'pack' | 'map' | 'journal' | 'base' | 'character' | 'menu';

const BUTTONS: readonly { panel: PanelName; label: string; icon: IconName }[] = [
  { panel: 'pack', label: 'Pack', icon: 'pack' }, { panel: 'map', label: 'Map', icon: 'map' }, { panel: 'journal', label: 'Journal', icon: 'journal' },
  { panel: 'base', label: 'Base', icon: 'house' }, { panel: 'character', label: 'Yourself', icon: 'person' }, { panel: 'menu', label: 'Menu', icon: 'menu' },
];

export interface NavigationState {
  isBaseEstablished: boolean;
  hasUnreadJournal: boolean;
  hasPerkToChoose: boolean;
}

export class Navigation {
  private readonly buttons = new Map<PanelName, HTMLElement>();
  readonly element: HTMLElement;

  constructor(onOpen: (panel: PanelName) => void) {
    this.element = element('nav', { class: 'navigation' }, ...BUTTONS.map(({ panel, label, icon: name }) => {
      const node = element('button', { class: 'navigation__button', attributes: { type: 'button', 'data-panel': panel }, onClick: () => onOpen(panel) },
        icon(name), element('span', { class: 'navigation__label', text: label }), panel === 'journal' && eye(),
        element('span', { class: 'news-tag', text: panel === 'character' ? 'Talent' : 'New' }), grip());
      this.buttons.set(panel, node);
      return node;
    }));
  }

  update({ isBaseEstablished, hasUnreadJournal, hasPerkToChoose }: NavigationState): void {
    setShown(this.buttons.get('base')!, isBaseEstablished);
    this.buttons.get('journal')!.classList.toggle('has-news', hasUnreadJournal);
    this.buttons.get('character')!.classList.toggle('has-news', hasPerkToChoose);
  }
}

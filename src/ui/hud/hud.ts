/** Everything that stays on screen while playing, kept to the edges so the island can be seen. */
import { element, setShown } from '../dom';
import { hasUnreadEntries } from '../panels/journalSheet';
import type { UiContext } from '../uiContext';
import { button } from '../widgets/button';
import { Clock } from './clock';
import { ContextActions } from './contextActions';
import { MessageLog } from './messageLog';
import { Navigation, type PanelName } from './navigation';
import { QuickSlots } from './quickSlots';
import { Vitals } from './vitals';

/** The HUD is brought up to date this often; nothing on it changes faster than the eye. */
const SECONDS_BETWEEN_UPDATES = 0.12;

export interface HudActions {
  openPanel: (panel: PanelName) => void;
  openShelter: () => void;
  decide: () => void;
  openDebug: () => void;
  /** +1 clockwise. */
  turnCamera: (quarterTurns: 1 | -1) => void;
}

export class Hud {
  readonly log = new MessageLog();
  readonly element: HTMLElement;
  private readonly vitals: Vitals;
  private readonly clock: Clock;
  private readonly navigation: Navigation;
  private readonly quickSlots: QuickSlots;
  private readonly contextActions: ContextActions;
  private readonly debugButton: HTMLElement;
  private secondsUntilUpdate = 0;

  constructor(private readonly ui: UiContext, actions: HudActions) {
    this.vitals = new Vitals(ui.game);
    this.clock = new Clock(ui, () => actions.openPanel('journal'));
    this.navigation = new Navigation(actions.openPanel);
    this.quickSlots = new QuickSlots(ui);
    this.contextActions = new ContextActions(ui.game, ui.story, actions.openShelter, actions.decide);
    this.debugButton = button({ label: 'Debug', icon: 'debug', class: 'hud__debug', onPress: actions.openDebug });
    this.element = element('div', { class: 'hud' },
      this.vitals.element, this.clock.element, this.navigation.element, this.log.element,
      element('div', { class: 'hud__corner' },
        this.contextActions.element,
        element('div', { class: 'hud__tools' },
          this.debugButton,
          element('section', { class: 'slot-group hud__turning', attributes: { 'aria-label': 'Turn view' } },
            element('h3', { class: 'slot-group__heading', text: 'Turn view' }),
            element('div', { class: 'slot-group__slots' },
              button({ label: 'Left', icon: 'turnLeft', class: 'hud__turn', onPress: () => actions.turnCamera(-1) }),
              button({ label: 'Right', icon: 'turnRight', class: 'hud__turn', onPress: () => actions.turnCamera(1) })))),
        this.quickSlots.element));
  }

  update(seconds: number): void {
    this.secondsUntilUpdate -= seconds;
    if (this.secondsUntilUpdate > 0) return;
    this.secondsUntilUpdate = SECONDS_BETWEEN_UPDATES;
    const { state } = this.ui.game;
    this.vitals.update();
    this.clock.update();
    this.navigation.update({
      isBaseEstablished: state.base.established,
      hasUnreadJournal: hasUnreadEntries(this.ui),
      hasPerkToChoose: state.player.unspentPerkPoints > 0,
    });
    setShown(this.debugButton, this.ui.debug.isEnabled);
    this.quickSlots.update();
    this.contextActions.update();
    this.element.classList.toggle('is-fighting', state.combat !== null);
  }
}

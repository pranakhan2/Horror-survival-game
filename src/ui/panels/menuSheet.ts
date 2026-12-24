/** The in-game menu: difficulty, picture, sound, and the ways out. */
import { setDifficulty } from '../../sim/gameplay';
import { element } from '../dom';
import type { UiContext } from '../uiContext';
import { button, sectionHeading } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { deviceSettings, difficultyPicker } from './settingsControls';
import { confirmCard } from './storyCards';

export function createMenuSheet(ui: UiContext): Sheet {
  const abandon = (): void => ui.panels.showCardNext(confirmCard(
    'Abandon this game?', 'The island, and everything you have done on it, will be lost. There is no other copy.', 'Abandon it',
    () => ui.leaveGame({ deleteSave: true })));
  return {
    id: 'menu', title: 'Menu', className: 'sheet--side',
    body: element('div', { class: 'sheet__body scroll' },
      element('div', { class: 'stack' },
        button({ label: 'Go on', kind: 'primary', class: 'button--wide', onPress: () => ui.panels.closeSheet() }),
        sectionHeading('Difficulty'),
        difficultyPicker(ui.game.state.difficulty, (level) => setDifficulty(ui.game.context, level)),
        deviceSettings(ui.settings),
        sectionHeading('This game'),
        element('p', { class: 'hint', text: `Island: ${ui.game.state.seed}. Your progress is kept as you play.` }),
        element('div', { class: 'actions' },
          button({ label: 'Save and leave', onPress: () => ui.leaveGame({ deleteSave: false }) }),
          button({ label: 'Abandon this game', kind: 'danger', onPress: abandon })))),
  };
}

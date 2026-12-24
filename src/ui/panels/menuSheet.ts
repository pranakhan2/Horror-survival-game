/** The in-game menu: difficulty, picture, sound, and the ways out. */
import { setDifficulty } from '../../sim/gameplay';
import { element } from '../dom';
import type { UiContext } from '../uiContext';
import { createHowToPlaySheet } from '../tutorial/howToPlay';
import { button, sectionHeading } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { saveSlotList } from './saveSlotList';
import { deviceSettings, difficultyPicker } from './settingsControls';
import { playTime } from '../wording';
import { confirmCard } from './storyCards';

export function createMenuSheet(ui: UiContext): Sheet {
  const abandon = (): void => ui.panels.showCardNext(confirmCard(
    'Abandon this game?', 'The island, and everything you have done on it, will be lost. Games you have kept in a slot stay as they are.', 'Abandon it',
    () => ui.leaveGame({ deleteSave: true })));
  return {
    id: 'menu', title: 'Menu', className: 'sheet--side',
    body: element('div', { class: 'sheet__body scroll' },
      element('div', { class: 'stack' },
        button({ label: 'Go on', kind: 'primary', class: 'button--wide', onPress: () => ui.panels.closeSheet() }),
        button({ label: 'How to play', class: 'button--wide', onPress: () => ui.panels.openSheet(createHowToPlaySheet()) }),
        sectionHeading('Kept games'),
        element('p', { class: 'hint', text: `Time played: ${playTime(ui.game.state.playSeconds)}. Your progress is kept as you play; a slot holds a copy to come back to.` }),
        saveSlotList(ui),
        sectionHeading('Difficulty'),
        difficultyPicker(ui.game.state.difficulty, (level) => setDifficulty(ui.game.context, level)),
        deviceSettings(ui.settings),
        sectionHeading('This game'),
        element('p', { class: 'hint', text: `Island: ${ui.game.state.seed}` }),
        element('div', { class: 'actions' },
          button({ label: 'Save and leave', onPress: () => ui.leaveGame({ deleteSave: false }) }),
          button({ label: 'Abandon this game', kind: 'danger', onPress: abandon })))),
  };
}

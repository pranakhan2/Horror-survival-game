/** Debug: facts about this game, and carrying it out of the browser and back. */
import { DIFFICULTY_SETTINGS } from '../../sim/difficulty';
import { chooseTextFile, copyText, exportSaveFile } from '../../app/saveTransfer';
import { element } from '../dom';
import { saveSlotList } from '../panels/saveSlotList';
import { button, toggle } from '../widgets/button';
import { playTime, stageInWords } from '../wording';
import { type DebugTab, buttonRow, facts, group } from './debugControls';

export const sessionTab: DebugTab = (ui) => {
  const { game, settings } = ui;
  const { state } = game;
  const save = game.save();
  const textBox = element('textarea', {
    class: 'field debug__save', attributes: { 'aria-label': 'Saved game as text', placeholder: 'Paste a saved game here', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' },
  });
  const copy = async (): Promise<void> => {
    if (await copyText(save)) { ui.notify('Copied.'); return; }
    textBox.value = save;
    textBox.select();
    ui.notify('This browser will not copy by itself. The text is selected below.');
  };
  const load = (text: string): void => { ui.attempt(ui.loadGame(text)); };

  return element('div', { class: 'stack debug__tab' },
    group('This game',
      facts([
        { label: 'Time played', value: playTime(state.playSeconds) }, { label: 'Stage', value: stageInWords(state.storyteller.mainStoryStage) },
        { label: 'Island', value: `${state.seed} (${game.island.name})` }, { label: 'Difficulty', value: DIFFICULTY_SETTINGS[state.difficulty].name },
        { label: 'Size of save', value: `${Math.round(save.length / 1024)} KB` },
      ]),
      toggle('Show figures while playing', settings.current.debugReadout, (debugReadout) => settings.update({ debugReadout }))),
    group('Take a copy out',
      buttonRow(
        button({ label: 'Save as a file', onPress: () => void exportSaveFile(save, `${state.seed}-${playTime(state.playSeconds).replace(':', 'h')}.json`) }),
        button({ label: 'Copy as text', onPress: () => void copy() }))),
    group('Bring one in',
      textBox,
      buttonRow(
        button({ label: 'Load this text', onPress: () => load(textBox.value.trim()) }),
        button({ label: 'Choose a file', onPress: () => void chooseTextFile().then(load) }))),
    group('Kept games', saveSlotList(ui)));
};

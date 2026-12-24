/** The title, and the two pages behind it: beginning a new game, and settings. */
import { suggestSeed, tidySeed } from '../../app/seedNames';
import { listSlots } from '../../app/saveSlots';
import type { SaveSummary } from '../../app/savedGame';
import type { SettingsStore } from '../../app/settings';
import { BACKGROUND_IDS, type BackgroundId } from '../../content/ids';
import { DEFAULT_DIFFICULTY, type DifficultyLevel } from '../../sim/difficulty';
import { type ActionResult, BACKGROUNDS } from '../../sim/gameplay';
import { element, fillWith, setText } from '../dom';
import { saveSlotList } from '../panels/saveSlotList';
import { cornerLimbs } from '../ornament/ornaments';
import { deviceSettings, difficultyPicker } from '../panels/settingsControls';
import { button, sectionHeading } from '../widgets/button';
import { dayAndTime, playTime } from '../wording';
import { createTitleLettering } from './titleLettering';
import { createTitlePicture } from './titleScene';

const EPIGRAPH = 'What the tide brings in, it was only lending.';

export interface NewGameChoices {
  seed: string;
  difficulty: DifficultyLevel;
  background: BackgroundId;
}

export interface TitleOptions {
  /** The game that Continue would open, or null. */
  savedGame: SaveSummary | null;
  settings: SettingsStore;
  /** Something the player should know, such as a save that could not be read. */
  notice?: string;
  onContinue: () => void;
  onBegin: (choices: NewGameChoices) => void;
  /** Opens a kept game, given as saved text. */
  onLoad: (save: string) => ActionResult;
}

export function createTitleScreen(options: TitleOptions): HTMLElement {
  const content = element('div', { class: 'title__content' });
  const choices: NewGameChoices = { seed: suggestSeed(), difficulty: DEFAULT_DIFFICULTY, background: BACKGROUND_IDS[0] };
  const showFront = (): void => {
    content.className = 'title__content title__content--front';
    fillWith(content, ...frontPage(options, showNewGame, showKeptGames, showSettings));
  };
  const showNewGame = (): void => {
    content.className = 'title__content title__content--page';
    fillWith(content, newGamePage(options, choices, showFront));
  };
  const showKeptGames = (): void => {
    content.className = 'title__content title__content--page';
    const refusal = element('p', { class: 'title__notice' });
    const attempt = (result: ActionResult): boolean => { setText(refusal, result.ok ? '' : result.reason); return result.ok; };
    fillWith(content, element('div', { class: 'title__page title__page--narrow' }, cornerLimbs('top-left'), cornerLimbs('bottom-right'),
      element('h2', { text: 'Kept games' }), refusal,
      element('div', { class: 'title__scroll scroll' }, saveSlotList({ loadGame: options.onLoad, attempt })),
      element('div', { class: 'title__footer' }, button({ label: 'Back', icon: 'back', onPress: showFront }))));
  };
  const showSettings = (): void => {
    content.className = 'title__content title__content--page';
    fillWith(content, element('div', { class: 'title__page title__page--narrow' }, cornerLimbs('top-left'), cornerLimbs('bottom-right'),
      element('h2', { text: 'Settings' }), deviceSettings(options.settings),
      element('div', { class: 'title__footer' }, button({ label: 'Back', icon: 'back', onPress: showFront }))));
  };
  showFront();
  return element('div', { class: 'title' }, createTitlePicture(), content);
}

function frontPage({ savedGame, notice, onContinue }: TitleOptions, onNewGame: () => void, onKeptGames: () => void, onSettings: () => void): HTMLElement[] {
  const hasKeptGames = listSlots().some((details) => details !== null);
  return [
    element('header', { class: 'title__masthead' },
      createTitleLettering(),
      element('p', { class: 'title__epigraph', text: EPIGRAPH })),
    element('div', { class: 'title__menu' },
      notice !== undefined && element('p', { class: 'title__notice', text: notice }),
      savedGame && continueButton(savedGame, onContinue),
      button({ label: 'New game', kind: savedGame ? 'plain' : 'primary', class: 'title__button', onPress: onNewGame }),
      hasKeptGames && button({ label: 'Kept games', class: 'title__button', onPress: onKeptGames }),
      button({ label: 'Settings', kind: 'quiet', class: 'title__button', onPress: onSettings })),
  ];
}

/** Continue, with how long the game has been going. */
function continueButton({ clockMinutes, playSeconds }: SaveSummary, onContinue: () => void): HTMLElement {
  const node = button({ label: 'Continue', kind: 'primary', class: 'title__button title__continue', onPress: onContinue });
  node.append(element('small', { text: `${dayAndTime(clockMinutes)}. ${playTime(playSeconds)} played` }));
  return node;
}

function newGamePage({ savedGame, onBegin }: TitleOptions, choices: NewGameChoices, onBack: () => void): HTMLElement {
  const seedField = element('input', {
    class: 'seed__field',
    attributes: { type: 'text', value: choices.seed, 'aria-label': 'Name of the island', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '40' },
  });
  seedField.addEventListener('input', () => { choices.seed = seedField.value; });
  const shuffle = (): void => {
    choices.seed = suggestSeed(tidySeed(choices.seed));
    seedField.value = choices.seed;
  };
  const begin = (): void => onBegin({ ...choices, seed: tidySeed(choices.seed) || suggestSeed() });

  return element('div', { class: 'title__page' }, cornerLimbs('top-left'), cornerLimbs('bottom-right'),
    element('h2', { text: 'New game' }),
    element('div', { class: 'title__scroll scroll' },
      sectionHeading('The island'),
      element('p', { class: 'hint', text: 'Every pair of words is a different island, and always the same one.' }),
      element('div', { class: 'seed' }, seedField, button({ label: 'Another', icon: 'shuffle', onPress: shuffle })),
      sectionHeading('Who you were'),
      backgroundPicker(choices),
      sectionHeading('Difficulty'),
      difficultyPicker(choices.difficulty, (difficulty) => { choices.difficulty = difficulty; }),
      element('p', { class: 'hint', text: 'You can change this whenever you like.' })),
    element('div', { class: 'title__footer' },
      button({ label: 'Back', icon: 'back', onPress: onBack }),
      savedGame && element('span', { class: 'hint title__warning', text: 'This replaces the game you are in the middle of.' }),
      button({ label: 'Begin', kind: 'primary', class: 'title__begin', onPress: begin })));
}

function backgroundPicker(choices: NewGameChoices): HTMLElement {
  const container = element('div', { class: 'picker', attributes: { role: 'radiogroup', 'aria-label': 'Who you were' } });
  const draw = (): void => fillWith(container, ...BACKGROUND_IDS.map((id) => {
    const { name, description, benefit } = BACKGROUNDS[id];
    const isSelected = id === choices.background;
    return element('button', {
      class: `picker__card${isSelected ? ' is-selected' : ''}`,
      attributes: { type: 'button', role: 'radio', 'aria-checked': String(isSelected) },
      onClick: () => { choices.background = id; draw(); },
    },
    element('span', { class: 'picker__name', text: name }), element('span', { class: 'picker__text', text: description }),
    element('span', { class: 'benefit', text: benefit }));
  }));
  draw();
  return container;
}

/** The controls shared by the title's settings and the in-game menu. */
import { QUALITY_LEVELS, RESOLUTION_LEVELS, type ResolutionLevel, type SettingsStore } from '../../app/settings';
import type { RenderQuality } from '../../render/view';
import { DIFFICULTY_LEVELS, DIFFICULTY_SETTINGS, type DifficultyLevel } from '../../sim/difficulty';
import { element, fillWith } from '../dom';
import { button, sectionHeading, segmentedChoice, slider, toggle } from '../widgets/button';

const QUALITY_NAMES: Record<RenderQuality, string> = { high: 'High', medium: 'Medium', low: 'Low' };
const RESOLUTION_NAMES: Record<ResolutionLevel, string> = { automatic: 'Automatic', full: 'Full', balanced: 'Balanced', fast: 'Fast' };

/** Picture and sound. */
export function deviceSettings(settings: SettingsStore): HTMLElement {
  const container = element('div', { class: 'stack' });
  const draw = (): void => fillWith(container,
    sectionHeading('Picture'),
    element('p', { class: 'setting-name', text: 'Detail' }),
    segmentedChoice(QUALITY_LEVELS.map((id) => ({ id, label: QUALITY_NAMES[id] })), settings.current.quality, (quality) => { settings.update({ quality }); draw(); }),
    element('p', { class: 'hint', text: 'Lower this if the fog moves in jerks.' }),
    element('p', { class: 'setting-name', text: 'Resolution' }),
    segmentedChoice(RESOLUTION_LEVELS.map((id) => ({ id, label: RESOLUTION_NAMES[id] })), settings.current.resolution, (resolution) => { settings.update({ resolution }); draw(); }),
    element('p', { class: 'hint', text: 'Automatic keeps the picture as sharp as it can while the game runs smoothly. Fast is the softest and the smoothest.' }),
    toggle('Unsettling interface effects', settings.current.unsettlingEffects, (unsettlingEffects) => settings.update({ unsettlingEffects })),
    element('p', { class: 'hint', text: 'As sanity falls, the buttons and frames begin to play tricks. Nothing shown is ever wrong for longer than a blink.' }),
    sectionHeading('Sound'),
    slider('Everything', settings.current.masterVolume, (masterVolume) => settings.update({ masterVolume })),
    slider('Sea and weather', settings.current.ambienceVolume, (ambienceVolume) => settings.update({ ambienceVolume })),
    slider('Nearer things', settings.current.effectsVolume, (effectsVolume) => settings.update({ effectsVolume })),
    slider('Music', settings.current.musicVolume, (musicVolume) => settings.update({ musicVolume })),
    sectionHeading('Tutorial'),
    toggle('Tutorial hints', settings.current.tutorialHints, (tutorialHints) => settings.update({ tutorialHints })),
    element('div', { class: 'actions' }, button({
      label: settings.current.lessonsLearned.length > 0 ? 'Replay the tutorial' : 'The tutorial will start from the beginning',
      disabled: settings.current.lessonsLearned.length === 0,
      onPress: () => { settings.update({ lessonsLearned: [], tutorialHints: true }); draw(); },
    })),
    sectionHeading('Testing'),
    toggle('Debug mode', settings.isDebugging, (debugMode) => settings.update({ debugMode })));
  draw();
  return container;
}

/** The three difficulty levels as cards. */
export function difficultyPicker(selected: DifficultyLevel, onSelect: (level: DifficultyLevel) => void): HTMLElement {
  const container = element('div', { class: 'picker picker--three', attributes: { role: 'radiogroup', 'aria-label': 'Difficulty' } });
  let current = selected;
  const draw = (): void => fillWith(container, ...DIFFICULTY_LEVELS.map((level) => element('button', {
    class: `picker__card${level === current ? ' is-selected' : ''}`,
    attributes: { type: 'button', role: 'radio', 'aria-checked': String(level === current) },
    onClick: () => { current = level; onSelect(level); draw(); },
  },
  element('span', { class: 'picker__name', text: DIFFICULTY_SETTINGS[level].name }),
  element('span', { class: 'picker__text', text: DIFFICULTY_SETTINGS[level].summary }))));
  draw();
  return container;
}

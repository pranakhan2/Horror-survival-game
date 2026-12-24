/** The controls shared by the title's settings and the in-game menu. */
import { QUALITY_LEVELS, type SettingsStore } from '../../app/settings';
import type { RenderQuality } from '../../render/view';
import { DIFFICULTY_LEVELS, DIFFICULTY_SETTINGS, type DifficultyLevel } from '../../sim/difficulty';
import { element, fillWith } from '../dom';
import { sectionHeading, segmentedChoice, slider, toggle } from '../widgets/button';

const QUALITY_NAMES: Record<RenderQuality, string> = { high: 'High', medium: 'Medium', low: 'Low' };

/** Picture and sound. */
export function deviceSettings(settings: SettingsStore): HTMLElement {
  const container = element('div', { class: 'stack' });
  const draw = (): void => fillWith(container,
    sectionHeading('Picture'),
    segmentedChoice(QUALITY_LEVELS.map((id) => ({ id, label: QUALITY_NAMES[id] })), settings.current.quality, (quality) => { settings.update({ quality }); draw(); }),
    element('p', { class: 'hint', text: 'Lower this if the fog moves in jerks.' }),
    sectionHeading('Sound'),
    slider('Everything', settings.current.masterVolume, (masterVolume) => settings.update({ masterVolume })),
    slider('Sea and weather', settings.current.ambienceVolume, (ambienceVolume) => settings.update({ ambienceVolume })),
    slider('Nearer things', settings.current.effectsVolume, (effectsVolume) => settings.update({ effectsVolume })),
    slider('Music', settings.current.musicVolume, (musicVolume) => settings.update({ musicVolume })),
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

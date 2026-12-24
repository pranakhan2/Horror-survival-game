/** Choosing how long to sleep, and the dark that comes down while it happens. */
import { element } from '../dom';
import type { UiContext } from '../uiContext';
import { button } from '../widgets/button';

const REST_CHOICES: readonly { hours: number; label: string }[] = [
  { hours: 1, label: 'An hour' }, { hours: 4, label: 'Four hours' }, { hours: 8, label: 'The night' },
];

const SLEEP_LINES = [
  'You sleep, and are not sure when it began.',
  'The house ticks and settles. So, after a time, do you.',
  'You dream about a green stair. You do not count the treads.',
];

export function restControls(ui: UiContext): HTMLElement {
  const sleep = (hours: number): void => {
    // The result is known at once; what it brought (a report, an attack) waits behind the curtain.
    const result = ui.story.rest(hours);
    if (!ui.attempt(result)) return;
    ui.panels.closeSheet();
    const line = SLEEP_LINES[Math.floor(ui.game.state.clockMinutes) % SLEEP_LINES.length]!;
    void ui.curtain.play({ text: line, isSudden: false });
  };
  return element('div', { class: 'actions' }, ...REST_CHOICES.map(({ hours, label }) => button({ label, icon: 'moon', onPress: () => sleep(hours) })));
}

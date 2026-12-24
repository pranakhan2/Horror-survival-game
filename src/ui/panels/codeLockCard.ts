/** The dial of a combination lock. */
import { submitLockCode } from '../../sim/gameplay';
import { element, setText } from '../dom';
import type { UiContext } from '../uiContext';
import { button } from '../widgets/button';
import type { CardFactory } from '../widgets/panelHost';
import { interactableName } from '../wording';

const DIAL_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'erase'] as const;

export function codeLockCard(ui: UiContext, interactableId: number): CardFactory {
  return (close) => {
    const interactable = ui.game.island.interactables[interactableId];
    if (interactable?.type !== 'container' || interactable.lock?.type !== 'code') return null;
    const length = interactable.lock.digits.length;
    let entered = '';

    const windows = Array.from({ length }, () => element('span', { class: 'dial__digit' }));
    const dial = element('div', { class: 'dial', attributes: { 'aria-live': 'polite' } }, ...windows);
    const remark = element('p', { class: 'hint', text: `${length} numbers. Somebody will have written them down.` });
    const show = (): void => windows.forEach((digit, index) => setText(digit, entered[index] ?? '·'));

    const tryCode = (): void => {
      const result = submitLockCode(ui.game.context, interactableId, entered);
      if (result.ok) { close(); return; }
      setText(remark, result.reason);
      dial.classList.remove('is-refused');
      void dial.offsetWidth; // restarts the shake
      dial.classList.add('is-refused');
      entered = '';
      show();
    };
    const press = (key: (typeof DIAL_KEYS)[number]): void => {
      if (key === 'clear') entered = '';
      else if (key === 'erase') entered = entered.slice(0, -1);
      else if (entered.length < length) entered += key;
      show();
      if (entered.length === length) tryCode();
    };
    show();

    return {
      label: 'Combination lock', className: 'card--dial', isDismissible: true, closesOnOutsideTap: true,
      content: element('div', { class: 'card__content' },
        element('h2', { class: 'card__title', text: interactableName(interactable) }), dial, remark,
        element('div', { class: 'keypad' }, ...DIAL_KEYS.map((key) => button({
          label: key === 'clear' ? 'Clear' : key === 'erase' ? 'Back' : key,
          kind: key.length > 1 ? 'quiet' : 'plain', class: 'keypad__key', onPress: () => press(key),
        }))),
        button({ label: 'Leave it', kind: 'quiet', onPress: close })),
    };
  };
}

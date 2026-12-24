/** What the tabs of the debug panel share. */
import { type Child, element } from '../dom';
import type { ActionResult } from '../../sim/gameplay';
import type { UiContext } from '../uiContext';
import { button, sectionHeading } from '../widgets/button';

/** Draws one tab afresh. `redraw` draws it again after something has changed. */
export type DebugTab = (ui: UiContext, redraw: () => void) => HTMLElement;

/** A titled group of controls. */
export function group(title: string, ...children: Child[]): HTMLElement {
  return element('section', { class: 'stack' }, sectionHeading(title), ...children);
}

/** Buttons side by side, wrapping where they must. */
export function buttonRow(...children: Child[]): HTMLElement {
  return element('div', { class: 'actions debug__row' }, ...children);
}

/** Builds buttons that run a debug tool, say why when it refuses, and draw the tab again. */
export function toolButtons(ui: UiContext, redraw: () => void): (label: string, run: () => ActionResult) => HTMLButtonElement {
  return (label, run) => button({ label, onPress: () => { ui.attempt(run()); redraw(); } });
}

/** A drop-down list, using the device's own. */
export function dropDown<Id extends string>(label: string, options: readonly { id: Id; label: string }[], selected: Id, onChange: (id: Id) => void): HTMLSelectElement {
  const node = element('select', { class: 'field', attributes: { 'aria-label': label } },
    ...options.map((option) => element('option', { text: option.label, attributes: { value: option.id } })));
  node.value = selected;
  node.addEventListener('change', () => onChange(node.value as Id));
  return node;
}

/** Name and value pairs. */
export function facts(pairs: readonly { label: string; value: string }[]): HTMLElement {
  return element('dl', { class: 'facts' }, ...pairs.flatMap(({ label, value }) => [element('dt', { text: label }), element('dd', { text: value })]));
}

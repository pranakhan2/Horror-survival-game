/** Buttons, tabs, steppers and sliders: the small controls every panel is made of. */
import { type Child, element, fillWith } from '../dom';
import { type IconName, icon } from '../icons';

export type ButtonKind = 'primary' | 'plain' | 'quiet' | 'danger';

export interface ButtonOptions {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  icon?: IconName;
  /** Shows only the icon; the label is still read aloud. */
  iconOnly?: boolean;
  /** Read aloud in place of a label that is only a sign, such as "+". */
  spokenLabel?: string;
  disabled?: boolean;
  class?: string;
}

export function button(options: ButtonOptions): HTMLButtonElement {
  const { label, kind = 'plain', iconOnly = false } = options;
  const node = element('button', {
    class: `button button--${kind}${iconOnly ? ' button--icon' : ''} ${options.class ?? ''}`.trim(),
    attributes: { type: 'button', ...(iconOnly || options.spokenLabel ? { 'aria-label': options.spokenLabel ?? label } : {}) },
    onClick: options.onPress,
  }, options.icon && icon(options.icon), !iconOnly && element('span', { text: label }));
  node.disabled = options.disabled ?? false;
  return node;
}

export interface TabOption<Id extends string> {
  id: Id;
  label: string;
  /** Marks the tab as holding something new. */
  hasNews?: boolean;
}

/** A row of tabs. Returns the element; `onSelect` is called with each choice. */
export function tabRow<Id extends string>(tabs: readonly TabOption<Id>[], selected: Id, onSelect: (id: Id) => void): HTMLElement {
  return element('div', { class: 'tabs', attributes: { role: 'tablist' } }, ...tabs.map((tab) => element('button', {
    class: `tab${tab.id === selected ? ' is-selected' : ''}`,
    attributes: { type: 'button', role: 'tab', 'aria-selected': String(tab.id === selected) },
    onClick: () => onSelect(tab.id),
  }, tab.label, tab.hasNews && element('span', { class: 'news-tag', text: 'New' }))));
}

/** A choice between a few named options, all visible at once. */
export function segmentedChoice<Id extends string>(
  options: readonly { id: Id; label: string }[], selected: Id, onSelect: (id: Id) => void,
): HTMLElement {
  return element('div', { class: 'segments' }, ...options.map((option) => element('button', {
    class: `segment${option.id === selected ? ' is-selected' : ''}`,
    attributes: { type: 'button', 'aria-pressed': String(option.id === selected) },
    onClick: () => onSelect(option.id),
  }, option.label)));
}

/** A minus, a number and a plus. Calls back with every change. */
export function quantityStepper(maximum: number, onChange: (quantity: number) => void): HTMLElement {
  let quantity = 1;
  const container = element('div', { class: 'stepper' });
  const change = (step: number): void => {
    quantity = Math.min(maximum, Math.max(1, quantity + step));
    onChange(quantity);
    draw();
  };
  const draw = (): void => fillWith(container,
    button({ label: '−', spokenLabel: 'One fewer', onPress: () => change(-1), disabled: quantity <= 1, class: 'stepper__step' }),
    element('span', { class: 'stepper__value', text: `${quantity} of ${maximum}` }),
    button({ label: '+', spokenLabel: 'One more', onPress: () => change(1), disabled: quantity >= maximum, class: 'stepper__step' }));
  draw();
  return container;
}

/** A labelled slider from 0 to 1. */
export function slider(label: string, value: number, onChange: (value: number) => void): HTMLElement {
  const input = element('input', { attributes: { type: 'range', min: '0', max: '100', value: String(Math.round(value * 100)), 'aria-label': label } });
  input.addEventListener('input', () => onChange(Number(input.value) / 100));
  return element('label', { class: 'slider' }, element('span', { text: label }), input);
}

/** A setting that is either on or off. */
export function toggle(label: string, isOn: boolean, onChange: (isOn: boolean) => void): HTMLElement {
  const node = element('button', { class: 'toggle', attributes: { type: 'button', role: 'switch', 'aria-checked': String(isOn) } },
    element('span', { text: label }), element('span', { class: 'toggle__switch' }));
  node.addEventListener('click', () => {
    const next = node.getAttribute('aria-checked') !== 'true';
    node.setAttribute('aria-checked', String(next));
    onChange(next);
  });
  return node;
}

/** A button for what cannot be undone: the first press asks, the second does it. */
export function confirmingButton(label: string, question: string, onConfirm: () => void): HTMLButtonElement {
  const node = button({ label, kind: 'quiet', onPress: () => {
    if (node.dataset.asking) { onConfirm(); return; }
    node.dataset.asking = 'yes';
    node.classList.add('button--danger');
    node.lastElementChild!.textContent = question;
  } });
  return node;
}

/** A heading with an optional note beside it. */
export function sectionHeading(text: string, note?: Child): HTMLElement {
  return element('div', { class: 'section-heading' }, element('h3', { text }), note);
}

/** A slim bar, `fraction` full. */
export function meter(fraction: number, className = ''): HTMLElement {
  return element('div', { class: `meter ${className}`.trim(), variables: { '--fill': Math.min(1, Math.max(0, fraction)) } }, element('div', { class: 'meter__fill' }));
}

/**
 * The few helpers the interface needs to build and change page elements without a framework.
 */

export type Child = Node | string | null | undefined | false;

export interface ElementOptions {
  class?: string;
  text?: string;
  attributes?: Record<string, string>;
  /** CSS custom properties, for values only known at run time (a bar's fill, a marker's place). Names include the dashes. */
  variables?: Record<string, string | number>;
  onClick?: (event: MouseEvent) => void;
}

/** Creates an element with its class, text, attributes and children in one call. */
export function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag, options: ElementOptions = {}, ...children: Child[]
): HTMLElementTagNameMap[Tag] {
  const node = document.createElement(tag);
  if (options.class) node.className = options.class;
  if (options.text !== undefined) node.textContent = options.text;
  for (const [name, value] of Object.entries(options.attributes ?? {})) node.setAttribute(name, value);
  for (const [name, value] of Object.entries(options.variables ?? {})) node.style.setProperty(name, String(value));
  if (options.onClick) node.addEventListener('click', options.onClick as EventListener);
  appendChildren(node, children);
  return node;
}

/** Empties an element and fills it again. */
export function fillWith(parent: HTMLElement, ...children: Child[]): void {
  parent.replaceChildren();
  appendChildren(parent, children);
}

/** Changes text only when it differs, so per-frame updates cost nothing when nothing changed. */
export function setText(node: Element, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

/** Shows or hides an element, touching the page only on a change. */
export function setShown(node: HTMLElement, isShown: boolean): void {
  if (node.hidden === isShown) node.hidden = !isShown;
}

/** Sets a CSS custom property only when it differs. */
export function setVariable(node: HTMLElement | SVGElement, name: string, value: string): void {
  if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
}

/** Splits prose on blank lines into paragraphs. */
export function paragraphs(text: string, className = 'prose'): HTMLElement {
  return element('div', { class: className }, ...text.split(/\n\s*\n/).map((part) => element('p', { text: part.trim() })));
}

/** Whether the player has asked their device for less movement. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Resolves after the given time. */
export function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

/** Resolves once the browser has had the chance to paint what is on the page now. */
export function nextPaint(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

function appendChildren(parent: HTMLElement, children: readonly Child[]): void {
  for (const child of children) if (child) parent.append(child);
}

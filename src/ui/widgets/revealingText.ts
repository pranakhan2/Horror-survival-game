/** Prose that writes itself out, a little faster than it is read. The words keep their places as they appear. */
import { element, prefersReducedMotion } from '../dom';

const CHARACTERS_PER_SECOND = 70;

interface Paragraph { text: string; written: HTMLElement; unwritten: HTMLElement }

export class RevealingText {
  readonly element: HTMLElement;
  private readonly paragraphs: Paragraph[];
  private readonly length: number;
  private revealed = 0;

  constructor(text: string) {
    this.paragraphs = text.split(/\n\s*\n/).map((part) => ({
      text: part.trim(), written: element('span'), unwritten: element('span', { class: 'unwritten', text: part.trim() }),
    }));
    this.length = this.paragraphs.reduce((sum, paragraph) => sum + paragraph.text.length, 0);
    this.element = element('div', { class: 'prose' }, ...this.paragraphs.map(({ written, unwritten }) => element('p', {}, written, unwritten)));
    if (prefersReducedMotion()) this.complete();
  }

  get isComplete(): boolean { return this.revealed >= this.length; }

  /** Call every frame. */
  update(seconds: number): void {
    if (!this.isComplete) this.show(this.revealed + seconds * CHARACTERS_PER_SECOND);
  }

  /** Shows all of it at once. */
  complete(): void {
    this.show(this.length);
  }

  private show(characters: number): void {
    this.revealed = Math.min(this.length, characters);
    let left = Math.floor(this.revealed);
    for (const { text, written, unwritten } of this.paragraphs) {
      written.textContent = text.slice(0, left);
      unwritten.textContent = text.slice(left);
      left = Math.max(0, left - text.length);
    }
  }
}

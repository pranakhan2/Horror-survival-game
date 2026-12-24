/**
 * How it begins: why the player has come, told over the ferry at the dock. Only the
 * player turns the pages. A tap while a page is still being written finishes it; the
 * next tap moves on.
 */
import { namesOfThePast } from '../../sim/story/phrases';
import type { IslandData } from '../../world/types';
import { element, fillWith, setShown } from '../dom';
import { button } from '../widgets/button';
import { RevealingText } from '../widgets/revealingText';

interface Page { heading: string; text: string }

/** Plain first, atmosphere second: everything the player needs to know is said outright. */
function arrivalPages({ name, seed }: IslandData): Page[] {
  const { uncle } = namesOfThePast(seed);
  return [
    {
      heading: 'October 1978',
      text: `My uncle ${uncle} is dead. A letter came to say so.\n\nHe lived on ${name}, the island my family comes from. His funeral is this week. He has left me his house, and the key was in the envelope.`,
    },
    {
      heading: 'The family',
      text: `I was born on ${name}. My mother took me away when I was four, and I have never been back.\n\nShe would not tell me why we left. She only said that I must not return.`,
    },
    {
      heading: 'The ferry',
      text: 'There is one way to reach the island: the car ferry from Kingsport. It sails once a week, if the weather lets it.\n\nI drove aboard this afternoon. Mine was the only car.',
    },
    {
      heading: 'The fog',
      text: 'The fog came down as we passed Devil Reef. By the time we docked I could not see the shore.\n\nThe deckhand lowered the ramp for me. He would not set foot on the dock himself, and he would not say why.',
    },
    {
      heading: 'The dock',
      text: "The ferry is leaving. No one could tell me when it will come back. My car has died, and nobody is here to meet me.\n\nMy uncle's house is at the far end of the road. I need to reach it before dark.",
    },
  ];
}

export class ArrivalSequence {
  readonly element: HTMLElement;
  private readonly page = element('div', { class: 'arrival__page' });
  private readonly prompt = element('p', { class: 'tap-prompt', text: 'Tap to continue' });
  private readonly pages: Page[];
  private pageIndex = 0;
  private writing!: RevealingText;
  private hasFinished = false;

  constructor(island: IslandData) {
    this.pages = arrivalPages(island);
    this.element = element('div', { class: 'arrival', attributes: { 'aria-live': 'polite' }, onClick: () => this.advance() },
      this.page,
      button({ label: 'Skip intro', kind: 'quiet', class: 'arrival__skip', onPress: () => { this.hasFinished = true; } }));
    this.drawPage();
  }

  get isFinished(): boolean { return this.hasFinished; }

  /** Call every frame. */
  update(seconds: number): void {
    this.writing.update(seconds);
    setShown(this.prompt, this.writing.isComplete);
  }

  /** What a tap does. */
  advance(): void {
    if (!this.writing.isComplete) {
      this.writing.complete();
      return;
    }
    this.pageIndex++;
    if (this.pageIndex < this.pages.length) this.drawPage();
    else this.hasFinished = true;
  }

  private drawPage(): void {
    const { heading, text } = this.pages[this.pageIndex]!;
    this.writing = new RevealingText(text);
    setShown(this.prompt, false);
    fillWith(this.page, element('div', { class: 'arrival__text' }, element('h2', { text: heading }), this.writing.element));
    this.page.append(this.prompt);
  }
}

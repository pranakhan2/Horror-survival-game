/**
 * How it begins: a few pages of the player's journal over the ferry at the dock,
 * then the ferry going away. A tap turns the page; the whole may be skipped.
 */
import { FerryDeparture } from '../../app/ferry';
import type { WorldView } from '../../render/api';
import type { IslandData } from '../../world/types';
import { element, fillWith, paragraphs } from '../dom';
import { button } from '../widgets/button';

interface Page { heading: string; text: string }

/** Pages turn by themselves after this long, in seconds. */
const SECONDS_PER_PAGE = 7.8;

function arrivalPages(islandName: string): Page[] {
  return [
    {
      heading: 'October 1978',
      text: 'The notice was black-edged and unsigned. My uncle was dead, there would be a funeral, please come. The key to his house arrived a day later, in an envelope of its own.\n\nI had not known that I had an uncle.',
    },
    {
      heading: 'The Thursday boat',
      text: `${islandName} is not on the chart in the Kingsport ferry office. The clerk had drawn it on, in pencil, some way out past Devil Reef. The boat goes over once a week, when the weather allows.\n\nMine was the only car aboard.`,
    },
    {
      heading: 'Four in the afternoon',
      text: 'The fog came down as we passed the reef. It smelt of low tide, and by the tables it was high water.\n\nI asked the deckhand what he made of that. He said he did not look at it, as a rule.',
    },
    {
      heading: 'The dock',
      text: 'He let down the ramp and stood well back from the end of it. I asked whether he was coming ashore to stretch his legs.\n\n"No, sir," he said, and looked at the planks as if I had suggested the water.',
    },
  ];
}

export class ArrivalSequence {
  readonly element: HTMLElement;
  private readonly page = element('div', { class: 'arrival__page' });
  private readonly pages: Page[];
  private readonly departure: FerryDeparture;
  private phase: 'pages' | 'departure' | 'finished' = 'pages';
  private pageIndex = 0;
  private secondsOnPage = 0;

  constructor(private readonly island: IslandData) {
    this.pages = arrivalPages(island.name);
    this.departure = new FerryDeparture(island);
    this.element = element('div', { class: 'arrival', onClick: () => this.turnPage() },
      this.page,
      button({ label: 'Skip', kind: 'quiet', class: 'arrival__skip', onPress: () => { this.phase = 'finished'; } }));
    this.drawPage();
  }

  get isFinished(): boolean { return this.phase === 'finished'; }

  /** What the camera should look at: the ferry, then the man it has left behind. */
  get subject(): { x: number; y: number } {
    const { ferryBerth, playerStart } = this.island;
    return this.phase === 'pages' ? ferryBerth : { x: playerStart.x + 0.5, y: playerStart.y + 0.5 };
  }

  update(view: WorldView, seconds: number): void {
    if (this.phase === 'pages') {
      this.secondsOnPage += seconds;
      if (this.secondsOnPage > SECONDS_PER_PAGE) this.turnPage();
    } else if (this.phase === 'departure' && this.departure.update(view, seconds)) {
      this.phase = 'finished';
    }
  }

  private turnPage(): void {
    if (this.phase !== 'pages') return;
    this.pageIndex++;
    this.secondsOnPage = 0;
    if (this.pageIndex < this.pages.length) {
      this.drawPage();
      return;
    }
    this.phase = 'departure';
    this.element.classList.add('is-watching');
    fillWith(this.page);
  }

  private drawPage(): void {
    const { heading, text } = this.pages[this.pageIndex]!;
    fillWith(this.page, element('div', { class: 'arrival__text' },
      element('h2', { text: heading }), paragraphs(text), element('p', { class: 'arrival__hint', text: 'Tap to go on' })));
  }
}

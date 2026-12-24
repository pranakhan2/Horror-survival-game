/** Buttons that appear only where they mean something: making a shelter, and deciding. */
import { fortificationOptions } from '../../sim/gameplay';
import type { StoryPort } from '../storyPort';
import type { Game } from '../../game/game';
import { element, setShown } from '../dom';
import { button } from '../widgets/button';

export class ContextActions {
  private readonly shelter: HTMLButtonElement;
  private readonly decide: HTMLButtonElement;
  readonly element: HTMLElement;

  constructor(private readonly game: Game, private readonly story: StoryPort, onShelter: () => void, onDecide: () => void) {
    this.shelter = button({ label: 'Shelter', icon: 'shelter', class: 'context-action context-action--shelter', onPress: onShelter });
    this.decide = button({ label: 'Decide', icon: 'elderSign', kind: 'primary', class: 'context-action', onPress: onDecide });
    this.element = element('div', { class: 'context-actions' }, this.decide, this.shelter);
  }

  update(): void {
    const isExploring = this.game.state.combat === null;
    setShown(this.shelter, isExploring && fortificationOptions(this.game.context) !== null);
    const isStanding = this.game.state.player.path.length === 0;
    setShown(this.decide, isExploring && isStanding && this.story.availableStoryChoices().length > 0);
  }
}

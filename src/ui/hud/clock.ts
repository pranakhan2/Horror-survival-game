/** The day and hour, where the player is, and what he is meant to be doing. */
import { tileIndex } from '../../core/grid';
import { isOpeningGrace } from '../../sim/gameplay';
import { dayNumber, minuteOfDay } from '../../sim/queries';
import { DAWN_MINUTE, DUSK_MINUTE, MINUTES_PER_DAY, type QuestObjective } from '../../sim/types';
import { element, setShown, setText, setVariable } from '../dom';
import { andMore, stepToShow } from '../openSteps';
import type { UiContext } from '../uiContext';
import { clockTime } from '../wording';
import { firstDirections } from './firstDirections';

/** The quest that brings the player to the house. */
const ARRIVAL_QUEST_ID = 'main:arrival';

export class Clock {
  private readonly time = element('span', { class: 'clock__time' });
  private readonly dial = element('span', { class: 'clock__dial', attributes: { 'aria-hidden': 'true' } }, element('span', { class: 'clock__body' }));
  private readonly place = element('div', { class: 'clock__place' });
  private readonly step = element('span');
  /** How many other things there are to be getting on with. */
  private readonly others = element('span', { class: 'clock__others' });
  private readonly objective: HTMLButtonElement;
  readonly element: HTMLElement;
  /** Worked out once, when first needed. */
  private directions: string | null = null;
  private shownLast: QuestObjective | null = null;

  constructor(private readonly ui: UiContext, onObjectivePressed: () => void) {
    this.objective = element('button', { class: 'clock__objective', attributes: { type: 'button' }, onClick: onObjectivePressed }, this.step, this.others);
    this.element = element('div', { class: 'clock' },
      element('div', { class: 'clock__row' }, this.dial, this.time), this.place, this.objective);
  }

  update(): void {
    const { state, island } = this.ui.game;
    const minute = minuteOfDay(state);
    setText(this.time, `Day ${dayNumber(state)}  ${clockTime(minute)}`);
    const { isDay, progress } = skyProgress(minute);
    setVariable(this.dial, '--progress', progress.toFixed(3));
    this.dial.classList.toggle('is-night', !isDay);

    const { tile } = state.player;
    const site = island.sites[island.siteAt[tileIndex(island.size, tile.x, tile.y)]!];
    setText(this.place, site && state.discoveredSites.includes(site.id) ? site.name : island.name);

    const quest = state.quests.find((candidate) => candidate.isMainStory && candidate.status === 'active')
      ?? state.quests.find((candidate) => candidate.status === 'active');
    const steps = quest ? this.ui.story.openSteps(quest) : [];
    const objective = stepToShow(steps, this.shownLast)?.objective;
    this.shownLast = objective ?? null;
    const isFindingTheHouse = quest?.templateId === ARRIVAL_QUEST_ID && isOpeningGrace(state);
    setText(this.step, isFindingTheHouse ? (this.directions ??= firstDirections(this.ui.game)) : objective?.description ?? '');
    setText(this.others, isFindingTheHouse ? '' : andMore(steps.length - 1));
    this.objective.classList.toggle('is-first', isFindingTheHouse);
    setShown(this.objective, objective !== undefined && state.combat === null);
  }
}

/** How far the sun, or the moon, has come across the sky (0..1). */
export function skyProgress(minute: number): { isDay: boolean; progress: number } {
  if (minute >= DAWN_MINUTE && minute < DUSK_MINUTE) return { isDay: true, progress: (minute - DAWN_MINUTE) / (DUSK_MINUTE - DAWN_MINUTE) };
  const nightLength = MINUTES_PER_DAY - DUSK_MINUTE + DAWN_MINUTE;
  return { isDay: false, progress: ((minute - DUSK_MINUTE + MINUTES_PER_DAY) % MINUTES_PER_DAY) / nightLength };
}

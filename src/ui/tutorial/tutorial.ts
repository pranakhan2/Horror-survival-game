/**
 * Gives the lessons: watches what the player is doing, shows the next lesson when its
 * time comes, one at a time, and remembers which have been learned.
 */
import type { SettingsStore } from '../../app/settings';
import type { Game } from '../../game/game';
import type { WorldView } from '../../render/api';
import { isPlayerRunning } from '../../sim/gameplay';
import type { GameState } from '../../sim/types';
import { element } from '../dom';
import type { PanelHost } from '../widgets/panelHost';
import { CoachMark } from './coachMark';
import { type Lesson, type LessonTarget, nextLesson } from './lessons';
import { type Deeds, type Situation, readSituation } from './situation';

/** Breathing space between lessons, so that they do not come at the player all at once. */
const SECONDS_BETWEEN_LESSONS = 4;
const SECONDS_BETWEEN_FIGHT_LESSONS = 0.5;
const SECONDS_BETWEEN_LOOKS = 0.2;
/** Stages of the story at which a player who loads a game may still be new to it. */
const EARLY_STAGES: readonly GameState['storyteller']['mainStoryStage'][] = ['arrival', 'homecoming', 'the_study'];

export interface TutorialOptions {
  game: Game;
  settings: SettingsStore;
  panels: PanelHost;
  /** A game that has just begun, rather than one that was loaded. */
  isNew: boolean;
}

export class Tutorial {
  readonly element = element('div', { class: 'tutorial' });
  private readonly deeds: Deeds = { tilesWalked: 0, tilesRun: 0, containersOpened: 0, itemsFound: 0, conversations: 0, blowsStruck: 0, turnsTaken: 0, fightsFinished: 0, collapses: 0 };
  private readonly subscriptions: (() => void)[];
  private openedPanels = new Set<string>();
  private current: { lesson: Lesson; mark: CoachMark; shown: Situation; target: LessonTarget } | null = null;
  private secondsUntilNext = SECONDS_BETWEEN_FIGHT_LESSONS;
  private secondsUntilLook = 0;
  /** Someone well into the game knows how to play it, until he asks. */
  private isQuiet: boolean;

  constructor(private readonly options: TutorialOptions) {
    const { game, settings, isNew } = options;
    this.isQuiet = !isNew && !EARLY_STAGES.includes(game.state.storyteller.mainStoryStage);
    this.subscriptions = [...this.countDeeds(game), settings.subscribe((now, before) => {
      const wasAskedFor = now.tutorialHints && (!before.tutorialHints || now.lessonsLearned.length < before.lessonsLearned.length);
      if (wasAskedFor) this.isQuiet = false;
    })];
  }

  dispose(): void {
    this.subscriptions.forEach((unsubscribe) => unsubscribe());
  }

  /** Call every frame. `isInterrupted` while a panel, a card, a curtain or the arrival has the screen. */
  update(seconds: number, view: Pick<WorldView, 'project'>, isInterrupted: boolean): void {
    const { panels, settings } = this.options;
    if (panels.openSheetId) this.openedPanels.add(panels.openSheetId);
    const isActive = settings.current.tutorialHints && !this.isQuiet && !this.options.game.isOver;
    this.element.hidden = isInterrupted;
    if (!isActive) this.putAway();
    if (!isActive || isInterrupted) return;

    this.secondsUntilNext -= seconds;
    this.secondsUntilLook -= seconds;
    if (this.secondsUntilLook <= 0) {
      this.secondsUntilLook = SECONDS_BETWEEN_LOOKS;
      this.look();
    }
    this.current?.mark.place(this.current.target, view);
  }

  private look(): void {
    const { game, settings } = this.options;
    const now = readSituation(game, { ...this.deeds }, this.openedPanels);
    this.openedPanels = new Set();
    if (this.current) {
      const { lesson, shown } = this.current;
      const hasFightChanged = (now.fight === null) !== (shown.fight === null);
      if (lesson.isDone?.(now, shown)) this.learn(lesson);
      else if (hasFightChanged) this.putAway(); // it may come up again when it matters
      else this.current.target = lesson.target(now) ?? this.current.target;
      return;
    }
    if (now.fight) this.secondsUntilNext = Math.min(this.secondsUntilNext, SECONDS_BETWEEN_FIGHT_LESSONS);
    if (this.secondsUntilNext > 0) return;
    const lesson = nextLesson(now, new Set(settings.current.lessonsLearned));
    if (!lesson) return;
    this.current = { lesson, shown: now, target: lesson.target(now), mark: new CoachMark(lesson, () => this.learn(lesson)) };
    this.element.replaceChildren(this.current.mark.element);
  }

  private learn(lesson: Lesson): void {
    const { settings, game } = this.options;
    this.putAway();
    this.secondsUntilNext = game.state.combat ? SECONDS_BETWEEN_FIGHT_LESSONS : SECONDS_BETWEEN_LESSONS;
    settings.update({ lessonsLearned: [...new Set([...settings.current.lessonsLearned, lesson.id])] });
  }

  private putAway(): void {
    if (!this.current) return;
    this.current = null;
    this.element.replaceChildren();
  }

  private countDeeds({ events, context }: Game): (() => void)[] {
    const { deeds } = this;
    return [
      events.on('playerArrived', () => {
        deeds.tilesWalked++;
        if (isPlayerRunning(context)) deeds.tilesRun++;
      }),
      events.on('containerOpened', () => { deeds.containersOpened++; }),
      events.on('itemAcquired', () => { deeds.itemsFound++; }),
      events.on('survivorMet', () => { deeds.conversations++; }),
      events.on('attackResolved', ({ attacker }) => { if (attacker.type === 'player') deeds.blowsStruck++; }),
      events.on('turnStarted', ({ combatant }) => { if (combatant.type !== 'player') deeds.turnsTaken++; }),
      events.on('combatEnded', () => { deeds.fightsFinished++; }),
      events.on('playerCollapsed', () => { deeds.collapses++; }),
    ];
  }
}

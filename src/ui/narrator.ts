/**
 * Decides how each thing the game announces reaches the player: a line in the log,
 * a banner, a brief notice, or a card that stops play.
 */
import type { ItemId } from '../content/ids';
import { chebyshevDistance } from '../core/grid';
import { containerBarredReason } from '../sim/containerBarriers';
import { DOOR_LOCKED_LINE } from '../sim/gameplay/narration';
import type { MessageLog } from './hud/messageLog';
import { codeLockCard } from './panels/codeLockCard';
import { createContainerSheet } from './panels/containerSheet';
import { journalEntryKey } from './panels/journalSheet';
import { decisionCard } from './panels/decisionCard';
import { incidentCard, noteCard } from './panels/storyCards';
import { isDoorRefusal } from './innerDoorWords';
import { listenForOldChoices } from './oldChoices';
import { belongsTo, isAskingScene, isPassingScene, isPuzzleProgress } from './storyDecisions';
import type { UiContext } from './uiContext';
import type { Toasts } from './widgets/toasts';
import { stackInWords } from './wording';

/** Told by the arrival sequence instead, at greater length. */
const OPENING_INCIDENT = 'opening';
const REREAD_NOTE_INCIDENT = 'note_reread';
/** A paper that somebody has handed over, or that turned up with something else. */
const PAPER_INCIDENT = 'paper:';
/** Marks cards that an ending makes pointless. */
const INCIDENT_TAG = 'incident';

const COLLAPSE_LINES = {
  health: 'The ground comes up, quite gently. Somebody seems to be carrying you.',
  sanity: 'There is a piece missing here. You will not go looking for it.',
} as const;

const COMBAT_END_BANNERS = {
  victory: { title: 'It is over', tone: 'relief' }, fled: { title: 'You got away', tone: 'relief' }, defeat: { title: 'You go down', tone: 'danger' },
} as const;

/** Whether the player stands at a container that the story holds shut, or that is still locked. */
function isBesideSomethingShut({ game: { context, island, state } }: UiContext): boolean {
  if (state.combat) return false;
  return island.interactables.some((interactable) => {
    if (interactable.type !== 'container' || chebyshevDistance(interactable.tile, state.player.tile) > 1) return false;
    const progress = state.interactables[interactable.id];
    return containerBarredReason(context, interactable.id) !== null || (interactable.lock !== null && !progress?.unlocked && !progress?.opened);
  });
}

export interface NarratorOptions {
  ui: UiContext;
  log: MessageLog;
  toasts: Toasts;
  /** Jolts the picture, as when something heavy strikes a door. */
  shake: () => void;
}

/** Subscribes to everything worth telling. Returns a function that stops. */
export function startNarrator({ ui, log, toasts, shake }: NarratorOptions): () => void {
  const { game, panels, banner, curtain } = ui;
  const { events, island, state } = game;
  const noteGains = gatherGains((gains) => log.add(`In your pack: ${gains.map(stackInWords).join(', ')}`, 'note'));

  const placeFound = gatherPlaces((sites) => {
    if (sites.length === 1) banner.show(island.sites[sites[0]!]!.name, 'place');
    else banner.show(`${sites.length} places found`, 'place');
  });

  /** Puts whatever is to be decided before the player, but does not press the same thing on him twice. */
  const offerChoices = (): void => panels.queueCard((close) => (
    ui.decisions.takeOffer(ui.story.availableStoryChoices()) ? decisionCard(ui)(close) : null));

  /** A scene that asks something is told on the same card as its answers, or on a plain one if there is nothing to answer. */
  const tellScene = (id: string, title: string, text: string): void => {
    ui.decisions.remember({ id, title, text }, ui.story.availableStoryChoices());
    panels.queueCard((close) => {
      const choices = ui.story.availableStoryChoices();
      if (!belongsTo(id, choices)) return isPassingScene(id) ? null : incidentCard(title, text)(close);
      return ui.decisions.takeOffer(choices) ? decisionCard(ui)(close) : null;
    }, INCIDENT_TAG);
  };

  /** A plain line said this instant: if something was just being used, it is that thing's answer to the player. */
  let answer: string | null = null;
  const holdAnswer = (text: string): void => {
    answer = text;
    queueMicrotask(() => { answer = null; });
  };

  const subscriptions = [
    events.on('log', ({ text, tone }) => {
      log.add(text, tone);
      // What he has just reached for will not open. He is looking at it, not at the log.
      if (tone !== 'neutral') return;
      if (isBesideSomethingShut(ui) || text === DOOR_LOCKED_LINE || isDoorRefusal(game.context, text)) toasts.show(text);
      else holdAnswer(text);
    }),
    events.on('itemAcquired', ({ item, quantity }) => noteGains(item, quantity)),
    events.on('experienceGained', ({ amount, reason }) => log.add(`${reason}. +${Math.round(amount)} discovery`, 'note')),

    events.on('siteDiscovered', ({ siteId }) => placeFound(siteId)),
    events.on('levelGained', ({ level }) => banner.show('You are learning', 'relief', `Level ${level}. There is a talent to choose.`)),

    events.on('containerOpened', ({ interactableId }) => panels.openSheet(createContainerSheet(ui, interactableId))),
    events.on('codeLockPrompt', ({ interactableId }) => panels.showCardNext(codeLockCard(ui, interactableId))),
    events.on('noteRead', ({ title, text }) => {
      const entry = [...state.journal].reverse().find((candidate) => candidate.title === title);
      if (entry) ui.readingMarks.markRead(journalEntryKey(entry));
      panels.queueCard(noteCard(title, text));
    }),
    events.on('interactableUsed', () => {
      if (answer) toasts.show(answer);
      answer = null;
      ui.decisions.forgetOffers();
      offerChoices();
    }),
    events.on('incident', ({ id, title, text }) => {
      if (id === OPENING_INCIDENT || isPuzzleProgress(id)) return;
      if (isAskingScene(id)) return tellScene(id, title, text);
      if (id.startsWith(PAPER_INCIDENT)) {
        // Whoever is handing it over is heard out first. It stays flagged as new in the journal, where it will be wanted again.
        panels.queueCard(noteCard(title, text), INCIDENT_TAG, true);
        return;
      }
      panels.queueCard(id === REREAD_NOTE_INCIDENT ? noteCard(title, text) : incidentCard(title, text), INCIDENT_TAG);
      offerChoices();
    }),

    events.on('combatStarted', () => {
      panels.closeSheet();
      banner.show('Something has found you', 'danger');
    }),
    events.on('combatEnded', ({ outcome }) => {
      const { title, tone } = COMBAT_END_BANNERS[outcome];
      banner.show(title, tone);
    }),
    events.on('barricadeBattered', () => {
      toasts.show('Something strikes the door.', 'heavy');
      shake();
    }),
    events.on('barricadeBroken', () => {
      toasts.show('The door gives way.', 'heavy');
      shake();
    }),
    events.on('playerCollapsed', ({ cause }) => {
      panels.closeSheet();
      void curtain.play({ text: COLLAPSE_LINES[cause], isSudden: true });
    }),
    events.on('gameEnded', () => panels.withdrawCards(INCIDENT_TAG)),
    listenForOldChoices(ui, log),
  ];
  return () => subscriptions.forEach((unsubscribe) => unsubscribe());
}

/** Collects everything gained in one moment, so that emptying a chest makes one line and not nine. */
function gatherGains(tell: (gains: { item: ItemId; quantity: number }[]) => void): (item: ItemId, quantity: number) => void {
  const gains = new Map<ItemId, number>();
  return (item, quantity) => {
    if (gains.size === 0) {
      queueMicrotask(() => {
        tell([...gains].map(([gained, total]) => ({ item: gained, quantity: total })));
        gains.clear();
      });
    }
    gains.set(item, (gains.get(item) ?? 0) + quantity);
  };
}

/** Collects places discovered in one moment, as when the whole map is revealed at once. */
function gatherPlaces(tell: (siteIds: number[]) => void): (siteId: number) => void {
  let found: number[] = [];
  return (siteId) => {
    if (found.length === 0) queueMicrotask(() => { tell(found); found = []; });
    found.push(siteId);
  };
}

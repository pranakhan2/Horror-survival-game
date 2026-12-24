/** The five kept games: shown in the menu, the debug panel and on the title. */
import { clearSlot, listSlots, readSlot, renameSlot, type SlotDetails, storeInSlot } from '../../app/saveSlots';
import type { SaveSummary } from '../../app/savedGame';
import { tileIndex } from '../../core/grid';
import type { Game } from '../../game/game';
import type { ActionResult } from '../../sim/gameplay';
import { element, fillWith } from '../dom';
import { button, confirmingButton } from '../widgets/button';
import { dayAndTime, playTime, stageInWords } from '../wording';

export interface SaveSlotActions {
  /** The game being played, which can be kept. Absent on the title, where games can only be opened. */
  game?: Game;
  loadGame: (save: string) => ActionResult;
  /** Shows why something could not be done. */
  attempt: (result: ActionResult) => boolean;
}

const NAME_LENGTH = 40;

export function saveSlotList({ game, loadGame, attempt }: SaveSlotActions): HTMLElement {
  const list = element('ul', { class: 'save-slots' });

  const store = (slot: number): void => {
    const isStored = storeInSlot(slot, game!, placeName(game!));
    attempt(isStored ? { ok: true } : { ok: false, reason: 'There is no room left in this browser for another saved game.' });
    draw();
  };
  const open = (slot: number): void => {
    const save = readSlot(slot);
    if (save !== null) attempt(loadGame(save));
  };

  const emptyRow = (slot: number): HTMLElement => element('li', { class: 'save-slot' },
    element('span', { class: 'save-slot__text hint', text: `Slot ${slot + 1}, empty` }),
    game && button({ label: 'Save here', onPress: () => store(slot) }));

  const filledRow = (slot: number, details: SlotDetails): HTMLElement => {
    const name = element('input', { class: 'save-slot__name', attributes: { type: 'text', value: details.name, maxlength: String(NAME_LENGTH), 'aria-label': `Name of slot ${slot + 1}`, autocomplete: 'off' } });
    name.addEventListener('change', () => renameSlot(slot, name.value));
    return element('li', { class: 'save-slot' },
      element('div', { class: 'save-slot__text' }, name,
        element('p', { class: 'hint', text: summaryInWords(details.summary) }),
        element('p', { class: 'hint', text: `Saved ${savedWhen(details.savedAt)}` })),
      element('div', { class: 'actions' },
        game ? confirmingButton('Load', 'Leave this game and load?', () => open(slot)) : button({ label: 'Load', kind: 'primary', onPress: () => open(slot) }),
        game && confirmingButton('Save here', 'Replace it?', () => store(slot)),
        confirmingButton('Delete', 'Really delete?', () => { clearSlot(slot); draw(); })));
  };

  const draw = (): void => {
    const rows = listSlots().map((details, slot) => (details ? filledRow(slot, details) : game ? emptyRow(slot) : null));
    fillWith(list, ...rows);
  };
  draw();
  return list;
}

/** "3:07 played. Day 4, 18:20. Gathering the pieces." */
export function summaryInWords({ playSeconds, clockMinutes, storyStage, usedDebug }: SaveSummary): string {
  return `${playTime(playSeconds)} played. ${dayAndTime(clockMinutes)}. ${stageInWords(storyStage)}.${usedDebug ? ' Debug tools used.' : ''}`;
}

function savedWhen(time: number): string {
  return new Date(time).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function placeName({ island, state: { player: { tile } } }: Game): string {
  return island.sites[island.siteAt[tileIndex(island.size, tile.x, tile.y)]!]?.name ?? island.name;
}

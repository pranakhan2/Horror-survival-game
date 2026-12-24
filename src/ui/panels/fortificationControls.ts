/** Barring the door and boarding the windows of the building the player stands in. */
import {
  type ActionResult, barDoor, boardWindows, fortificationOptions, type FortificationOptions, isPlayerHome,
  removeWindowBoards, unbarDoor,
} from '../../sim/gameplay';
import type { ItemId } from '../../content/ids';
import { countItem } from '../../sim/inventory';
import { element } from '../dom';
import { icon } from '../icons';
import type { UiContext } from '../uiContext';
import { button, meter } from '../widgets/button';
import { costList } from './itemSlots';

/** Null when the building cannot be defended, or the player is out of doors. */
export function fortificationControls(ui: UiContext, redraw: () => void): HTMLElement | null {
  const { context } = ui.game;
  const options = fortificationOptions(context);
  if (!options) return null;
  const owned = (item: ItemId): number =>
    countItem(context.state.player.inventory, item) + (isPlayerHome(context) ? countItem(context.state.base.stash, item) : 0);
  const act = (result: ActionResult): void => { ui.attempt(result); redraw(); };

  const isBarred = options.doorStrength > 0;
  const isWhole = options.doorStrength >= options.maxDoorStrength;
  return element('div', { class: 'fortify' },
    element('section', { class: 'fortify__part' }, icon('shelter', 'icon fortify__icon'),
      element('div', { class: 'fortify__text' },
        element('h4', { text: 'The door' }),
        element('p', { class: 'hint', text: describeDoor(options) }),
        isBarred && meter(options.doorStrength / options.maxDoorStrength, 'meter--wood'),
        !isWhole && costList(options.doorCost, owned),
        !isWhole && refusalNote(options.canBarDoor)),
      element('div', { class: 'actions actions--stacked' },
        !isWhole && button({
          label: isBarred ? 'Reinforce' : 'Bar the door', kind: options.canBarDoor.ok ? 'primary' : 'plain',
          disabled: !options.canBarDoor.ok, onPress: () => act(barDoor(context)),
        }),
        isBarred && button({ label: 'Unbar', kind: 'quiet', onPress: () => act(unbarDoor(context)) }))),
    element('section', { class: 'fortify__part' }, icon('window', 'icon fortify__icon'),
      element('div', { class: 'fortify__text' },
        element('h4', { text: 'The windows' }),
        element('p', { class: 'hint', text: options.windowsBoarded ? 'Boarded. Nothing can see in, and no light shows.' : 'Bare glass. A lamp in here can be seen from the road.' }),
        !options.windowsBoarded && costList(options.windowsCost, owned),
        !options.windowsBoarded && refusalNote(options.canBoardWindows)),
      element('div', { class: 'actions actions--stacked' }, options.windowsBoarded
        ? button({ label: 'Take down', kind: 'quiet', onPress: () => act(removeWindowBoards(context)) })
        : button({
          label: 'Board up', kind: options.canBoardWindows.ok ? 'primary' : 'plain',
          disabled: !options.canBoardWindows.ok, onPress: () => act(boardWindows(context)),
        }))));
}

function describeDoor({ doorStrength, maxDoorStrength }: FortificationOptions): string {
  if (doorStrength <= 0) return 'On the latch. It would not keep out anything that had made up its mind.';
  if (doorStrength >= maxDoorStrength) return 'Barred, and sound. Nothing comes in, and you do not go out, until you take it down.';
  return doorStrength > maxDoorStrength / 2 ? 'Barred. It has been leaned on.' : 'Barred, but splitting along the grain.';
}

function refusalNote(possibility: ActionResult): HTMLElement | null {
  return possibility.ok ? null : element('p', { class: 'need', text: possibility.reason });
}

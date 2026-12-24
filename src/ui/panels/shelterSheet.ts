/** Making a building safe for a few hours: its door, its windows, and sleep. */
import { isShelterSecure } from '../../app/gameplayExtras';
import { isPlayerHome } from '../../sim/gameplay';
import { buildingAtTile } from '../../sim/queries';
import { element, fillWith } from '../dom';
import type { UiContext } from '../uiContext';
import { sectionHeading } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { BUILDING_NAMES } from '../wording';
import { fortificationControls } from './fortificationControls';
import { restControls } from './restControls';

export function createShelterSheet(ui: UiContext): Sheet {
  const { context, island, state } = ui.game;
  const building = island.buildings[buildingAtTile(island, state.player.tile)];
  const body = element('div', { class: 'sheet__body scroll' });

  const draw = (): void => {
    const canRest = isPlayerHome(context) || isShelterSecure(context);
    fillWith(body,
      sectionHeading('Against the dark'),
      fortificationControls(ui, draw) ?? element('p', { class: 'hint', text: 'There is nothing here worth nailing a board to.' }),
      sectionHeading('Rest'),
      canRest ? restControls(ui) : element('p', { class: 'hint', text: 'You will not sleep here with the door on the latch. Bar it first.' }));
  };
  draw();
  return { id: 'shelter', title: building ? BUILDING_NAMES[building.kind] : 'Shelter', className: 'sheet--side', body };
}

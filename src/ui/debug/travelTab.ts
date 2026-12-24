/** Debug: going anywhere at once. */
import { distance } from '../../core/grid';
import { element } from '../dom';
import { createMapSheet } from '../map/mapSheet';
import { button } from '../widgets/button';
import { type DebugTab, buttonRow, group, toolButtons } from './debugControls';

export const travelTab: DebugTab = (ui, redraw) => {
  const { debug, game: { island, state }, panels } = ui;
  const arm = (): void => { panels.closeSheet(); debug.isTeleportArmed = true; };
  const sites = island.sites
    .map((site) => ({ site, tiles: Math.round(distance(site.centre, state.player.tile)) }))
    .sort((a, b) => a.tiles - b.tiles);
  return element('div', { class: 'stack debug__tab' },
    group('Tap to teleport',
      buttonRow(
        button({ label: 'Tap on the ground', onPress: arm }),
        button({ label: 'Tap on the map', onPress: () => { arm(); panels.openSheet(createMapSheet(ui)); } }),
        toolButtons(ui, redraw)('Reveal the map', () => debug.port.revealMap()))),
    group('Places',
      element('ul', { class: 'item-rows' }, ...sites.map(({ site, tiles }) => element('li', { class: 'item-row debug__place' },
        element('span', { class: 'item-row__name', text: site.name }),
        element('span', { class: 'count', text: `${site.kind.replaceAll('_', ' ')}, ${tiles} tiles` }),
        button({ label: 'Go', onPress: () => { if (ui.attempt(debug.teleport(site.centre))) panels.closeSheet(); } }))))));
};

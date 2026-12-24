/** Debug: what the player can do, bear and carry. */
import { ITEM_IDS, type ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import { DEBUG_OPTIONS, type DebugKitTier, type DebugOption } from '../../sim/gameplay';
import { countItem } from '../../sim/inventory';
import { element, fillWith } from '../dom';
import { itemIcon } from '../itemIcons';
import { segmentedChoice, toggle } from '../widgets/button';
import { type DebugTab, buttonRow, dropDown, group, toolButtons } from './debugControls';

const OPTION_NAMES: Record<DebugOption, string> = {
  invulnerable: 'Cannot be hurt', steadyMind: 'Sanity never falls', unseen: 'Monsters do not notice you',
  freeCrafting: 'Crafting needs no materials', freeActions: 'Actions in a fight are free',
};
const KIT_NAMES: Record<DebugKitTier, string> = { early: 'Early kit', mid: 'Middle kit', late: 'Late kit' };
const LEVELS = Array.from({ length: 12 }, (_, index) => ({ id: String(index + 1), label: `Level ${index + 1}` }));
const QUANTITIES = ['1', '5', '20'] as const;

/** Kept between visits to the tab, so that several things can be given in a row. */
let search = '';
let quantity: (typeof QUANTITIES)[number] = '1';

export const playerTab: DebugTab = (ui, redraw) => {
  const { port } = ui.debug;
  const { player } = ui.game.state;
  const tool = toolButtons(ui, redraw);
  const options = port.options();
  let level = String(player.level);

  const results = element('div', { class: 'item-rows' });
  const give = (item: ItemId): void => { ui.attempt(port.giveItem(item, Number(quantity))); showResults(); };
  const showResults = (): void => {
    const wanted = search.trim().toLowerCase();
    const found = ITEM_IDS.filter((item) => ITEMS[item].name.toLowerCase().includes(wanted));
    fillWith(results, ...found.map((item) => element('button', { class: 'item-row', attributes: { type: 'button' }, onClick: () => give(item) },
      itemIcon(item), element('span', { class: 'item-row__name', text: ITEMS[item].name }),
      element('span', { class: 'count', text: `have ${countItem(player.inventory, item)}` }), element('span', { class: 'item-row__action', text: 'Give' }))));
  };
  const searchField = element('input', { class: 'field', attributes: { type: 'search', placeholder: 'Find an item', value: search, 'aria-label': 'Find an item', autocomplete: 'off' } });
  searchField.addEventListener('input', () => { search = searchField.value; showResults(); });
  showResults();

  return element('div', { class: 'stack debug__tab' },
    group('Options', ...DEBUG_OPTIONS.map((option) => toggle(OPTION_NAMES[option], options[option], (isOn) => ui.attempt(port.setOption(option, isOn))))),
    group('Body and mind',
      buttonRow(tool('Heal and calm', () => port.restorePlayer()), tool(`Perk point (${player.unspentPerkPoints} unspent)`, () => port.grantPerkPoint())),
      buttonRow(dropDown('Level', LEVELS, level, (chosen) => { level = chosen; }), tool('Set level', () => port.setLevel(Number(level))))),
    group('Things',
      buttonRow(...(Object.keys(KIT_NAMES) as DebugKitTier[]).map((tier) => tool(KIT_NAMES[tier], () => port.giveKit(tier)))),
      segmentedChoice(QUANTITIES.map((id) => ({ id, label: `${id} at a time` })), quantity, (chosen) => { quantity = chosen; redraw(); }),
      searchField, results));
};

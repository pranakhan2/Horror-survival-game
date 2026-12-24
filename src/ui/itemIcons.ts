/** Which icon stands for each item: a fitting one where it exists, otherwise its category's. */
import type { ItemCategory } from '../content/defs';
import type { ItemId } from '../content/ids';
import { ITEMS } from '../content/items';
import { type IconName, icon } from './icons';

const CATEGORY_ICONS: Record<ItemCategory, IconName> = {
  weapon: 'iron', ammo: 'rounds', healing: 'bandage', calming: 'cup', food: 'tin',
  light: 'lantern', material: 'sack', tool: 'toolbox', key: 'key', story: 'page',
};

const ITEM_ICONS: Partial<Record<ItemId, IconName>> = {
  kitchen_knife: 'knife', crowbar: 'crowbar', hatchet: 'axe', fire_axe: 'axe', boat_hook: 'hook',
  revolver: 'revolver', flare_gun: 'revolver', hunting_rifle: 'rifle', shotgun: 'rifle',
  shotgun_shells: 'shell', flare: 'shell', molotov: 'bottleFire', salt_ward: 'elderSign',
  first_aid_kit: 'medicalBox', painkillers: 'pills', herbal_poultice: 'leaf', medicine: 'ampoule',
  whiskey: 'bottle', laudanum: 'bottle', family_photo: 'photograph',
  preserves: 'jar', fresh_fish: 'fish',
  flashlight: 'flashlight', batteries: 'battery', lamp_oil: 'oil', torch: 'torch',
  scrap_wood: 'planks', nails: 'nails', scrap_metal: 'gear', cloth: 'cloth', rope: 'rope', duct_tape: 'tape',
  empty_bottle: 'bottle', fuel_can: 'can', wire: 'wire', electronics: 'circuit', herbs: 'leaf', candle: 'candle',
  matches: 'matches', lockpick_set: 'picks',
  fuse: 'fuse', radio_part: 'valve', ritual_fragment: 'fragment', keepsake: 'pin', sealed_letter: 'letter',
};

export function itemIcon(item: ItemId, className = 'icon'): SVGSVGElement {
  return icon(ITEM_ICONS[item] ?? CATEGORY_ICONS[ITEMS[item].category], className);
}

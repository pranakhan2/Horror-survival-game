/** Words for things the game knows as ids and numbers. */
import type { BuildingKind, ContainerKind, CurioLook, DeviceSpot, Interactable } from '../world/types';
import type { SimContext } from '../sim/context';
import { isCurioLookedAt } from '../sim/story';
import type { SurvivorProfession, SurvivorState, SurvivorStatus } from '../sim/types';
import { MINUTES_PER_DAY } from '../sim/types';
import type { ItemStack } from '../content/defs';
import { ITEMS } from '../content/items';

export const CONTAINER_NAMES: Record<ContainerKind, string> = {
  cupboard: 'Cupboard', chest: 'Sea chest', crate: 'Crate', barrel: 'Barrel', locker: 'Locker', desk: 'Desk',
  medicine_cabinet: 'Medicine cabinet', toolbox_bench: 'Workbench drawers', car_trunk: 'Trunk of a car', corpse: 'Someone, lying still',
  washed_up_debris: 'Wrack from the tide', offering_bowl: 'Offering bowl', safe: 'Safe',
};

const DEVICE_NAMES: Record<DeviceSpot['kind'], string> = {
  generator: 'Generator', radio_transmitter: 'Radio transmitter', lighthouse_lamp: 'The great lamp', rune_stone: 'Marked stone',
  ritual_altar: 'The altar', uncle_desk: 'Your uncle\'s desk', ferry_ramp: 'Ferry ramp', grave: 'Your uncle\'s grave', shrine: 'Marsh shrine',
  curio: 'Something worth a look',
};

/** What each curio is called before the story has said anything more about it. */
export const CURIO_NAMES: Record<CurioLook, string> = {
  portrait: 'Portrait', mirror: 'Mirror', bookshelf: 'Bookshelf', writing_desk: 'Writing desk', map_table: 'Chart table', piano: 'Piano',
  grandfather_clock: 'Long-case clock', strongbox: 'Strongbox', loose_boards: 'Loose floorboards', trapdoor: 'Trapdoor', lever: 'Lever',
  machine: 'Apparatus', ship_wheel: 'Ship\'s wheel', ship_bell: 'Ship\'s bell', idol: 'Carved figure', altar_niche: 'Niche in the wall',
  tide_pool: 'Tide pool', gravestone: 'Gravestone', well_head: 'Well', cairn: 'Cairn',
};

export const BUILDING_NAMES: Record<BuildingKind, string> = {
  house: 'House', family_home: 'The family home', shop: 'General store', tavern: 'Tavern', church: 'Church', lighthouse: 'Lighthouse',
  barn: 'Barn', shed: 'Shed', cabin: 'Cabin', boathouse: 'Boathouse', radio_station: 'Radio station', ferry_office: 'Ferry office',
  crypt: 'Crypt', ruin: 'Ruin', ship_hull: 'The wreck',
};

export const PROFESSION_NAMES: Record<SurvivorProfession, string> = {
  fisher: 'Fisherman', doctor: 'Doctor', mechanic: 'Mechanic', priest: 'Priest', farmer: 'Farmer', shopkeeper: 'Shopkeeper',
  teacher: 'Schoolteacher', constable: 'Constable', lighthouse_keeper: 'Lighthouse keeper', publican: 'Publican', drifter: 'Drifter',
  ex_cultist: 'Once of the Third Oath',
};

export const STATUS_NAMES: Record<SurvivorStatus, string> = {
  stranger: 'Not yet met', met: 'Keeps to themselves', resident: 'Lives at the house', follower: 'Walks with you', missing: 'Missing', dead: 'Dead',
};

export function interactableName(interactable: Interactable): string {
  switch (interactable.type) {
    case 'container': return CONTAINER_NAMES[interactable.kind];
    case 'device': return interactable.kind === 'curio' && interactable.look ? CURIO_NAMES[interactable.look] : DEVICE_NAMES[interactable.kind];
    case 'note': return 'Something written';
  }
}

/** Said of somebody whose own story is ready to go on. */
export const WAITING_TO_TELL = 'Has something to tell you';

/** Whether this is a curio that has been examined. */
export function isLookedAt(context: SimContext, thing: Interactable): boolean {
  return thing.type === 'device' && thing.kind === 'curio' && isCurioLookedAt(context, thing);
}

export function speakerProfession(survivor: SurvivorState | undefined): string {
  return survivor ? PROFESSION_NAMES[survivor.profession] : '';
}

/** Trust as the player would judge it, never as a number. */
export function trustInWords(trust: number): string {
  if (trust < 15) return 'Wary of you';
  if (trust < 35) return 'Civil, and watching';
  if (trust < 60) return 'Beginning to trust you';
  if (trust < 85) return 'Trusts you';
  return 'Would follow you down';
}

export function conditionInWords(condition: number): string {
  if (condition >= 95) return 'Sound';
  if (condition >= 65) return 'Knocked about';
  if (condition >= 30) return 'Badly damaged';
  return 'Barely standing';
}

/** How hurt something looks, given the share of its health that is left. */
export function healthInWords(share: number): string {
  if (share >= 0.95) return 'unhurt';
  if (share >= 0.65) return 'marked';
  if (share >= 0.35) return 'wounded';
  return 'failing';
}

/** "16:05" for a time of day in minutes. */
export function clockTime(minuteOfDay: number): string {
  const whole = Math.floor(minuteOfDay);
  return `${String(Math.floor(whole / 60)).padStart(2, '0')}:${String(whole % 60).padStart(2, '0')}`;
}

/** "Day 2, 07:30" for an absolute game minute. */
export function dayAndTime(minute: number): string {
  return `Day ${Math.floor(minute / MINUTES_PER_DAY) + 1}, ${clockTime(minute % MINUTES_PER_DAY)}`;
}

/** Hours and minutes of play, "3:07". */
export function playTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

const STAGE_NAMES: Readonly<Record<string, string>> = {
  arrival: 'On the road to the house', homecoming: 'Settling in at the house', the_study: 'In the study',
  gathering: 'Gathering the pieces', the_choice: 'At the gate', ended: 'Finished',
};

/** How far the main story has come. */
export function stageInWords(stage: string): string {
  return STAGE_NAMES[stage] ?? stage.replaceAll('_', ' ');
}

export function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/** "Cloth ×2", or just the name for a single one. */
export function stackInWords({ item, quantity }: ItemStack): string {
  return quantity === 1 ? ITEMS[item].name : `${ITEMS[item].name} ×${quantity}`;
}

/**
 * Every item in the game: what it is called, how it reads in the hand, and what it
 * does. Weapon, healing and light numbers here are balanced by
 * tests/gameplayBalance.test.ts; change them together.
 *
 * It is October 1978 on an island that stopped around 1955 (see docs/LORE.md).
 */
import type { ItemDef, LightStats, UseEffect, WeaponStats } from './defs';
import type { ItemId } from './ids';

type ItemDetails = Omit<ItemDef, 'id'>;

/** Tiles over which a gunshot carries. Louder weapons bring more of the island to you. */
const REVOLVER_NOISE = 18;
const RIFLE_NOISE = 24;
const SHOTGUN_NOISE = 26;

function meleeWeapon(
  name: string, description: string, value: number, stats: Omit<WeaponStats, 'style' | 'range'> & { range?: number },
): ItemDetails {
  return { name, description, category: 'weapon', stackSize: 1, value, weapon: { style: 'melee', range: 1, ...stats } };
}

function firearm(
  name: string, description: string, value: number, stats: Omit<WeaponStats, 'style'>,
): ItemDetails {
  return { name, description, category: 'weapon', stackSize: 1, value, weapon: { style: 'firearm', ...stats } };
}

function thrownWeapon(
  name: string, description: string, stackSize: number, value: number, stats: Omit<WeaponStats, 'style' | 'consumedOnUse'>,
): ItemDetails {
  return {
    name, description, category: 'weapon', stackSize, value,
    weapon: { style: 'thrown', consumedOnUse: true, ...stats },
  };
}

function consumable(
  category: 'healing' | 'calming' | 'food', name: string, description: string,
  stackSize: number, value: number, use: UseEffect,
): ItemDetails {
  return { name, description, category, stackSize, value, use };
}

function lightSource(name: string, description: string, stackSize: number, value: number, light: LightStats): ItemDetails {
  return { name, description, category: 'light', stackSize, value, light };
}

function plainItem(
  category: 'ammo' | 'light' | 'material' | 'tool' | 'key' | 'story',
  name: string, description: string, stackSize: number, value: number,
): ItemDetails {
  return { name, description, category, stackSize, value };
}

const ITEM_DETAILS: Record<ItemId, ItemDetails> = {
  // -- Melee weapons --------------------------------------------------------
  tire_iron: meleeWeapon('Tire iron',
    'From the trunk of the Ford. Cold, honest weight. You keep changing your grip on it.',
    6, { minDamage: 8, maxDamage: 13, accuracy: 0.78, actionCost: 3, noise: 4 }),
  kitchen_knife: meleeWeapon('Kitchen knife',
    'Thin from fifty years of sharpening. Quick, and you have to be very close.',
    5, { minDamage: 5, maxDamage: 9, accuracy: 0.86, actionCost: 2, noise: 2 }),
  hatchet: meleeWeapon('Hatchet',
    'For kindling. Someone has scratched a leafless twig into the handle, over and over.',
    12, { minDamage: 10, maxDamage: 16, accuracy: 0.78, actionCost: 3, noise: 4 }),
  boat_hook: meleeWeapon('Boat hook',
    'Eight feet of ash with a bronze hook, made to keep things in the water at a distance.',
    12, { minDamage: 8, maxDamage: 14, accuracy: 0.72, actionCost: 3, noise: 4, range: 2 }),
  fire_axe: meleeWeapon('Fire axe',
    'Red paint, a stencilled number, a serious edge. Slow to lift and slower to stop.',
    24, { minDamage: 20, maxDamage: 32, accuracy: 0.72, actionCost: 4, noise: 6 }),
  crowbar: meleeWeapon('Crowbar',
    'Opens crates, doors and arguments. None of them quietly.',
    16, { minDamage: 9, maxDamage: 15, accuracy: 0.78, actionCost: 3, noise: 5 }),

  // -- Firearms and ammunition ----------------------------------------------
  revolver: firearm('Revolver',
    'A .38 with the bluing worn away at the muzzle. The last owner filed off the initials.',
    60, { minDamage: 18, maxDamage: 28, accuracy: 0.84, range: 9, actionCost: 3, ammo: 'revolver_rounds', noise: REVOLVER_NOISE }),
  hunting_rifle: firearm('Hunting rifle',
    'A bolt-action deer rifle. There have been no deer on the island for some years.',
    90, { minDamage: 34, maxDamage: 50, accuracy: 0.92, range: 16, actionCost: 4, ammo: 'rifle_rounds', noise: RIFLE_NOISE }),
  shotgun: firearm('Shotgun',
    'A double-barrelled twelve gauge, the stock mended with fishing line. Ruinous up close.',
    85, { minDamage: 36, maxDamage: 58, accuracy: 0.9, range: 5, actionCost: 4, ammo: 'shotgun_shells', noise: SHOTGUN_NOISE }),
  flare_gun: firearm('Flare gun',
    'Coast Guard issue. It asks for help, and for a few seconds the fog shrinks from it.',
    35, { minDamage: 6, maxDamage: 12, accuracy: 0.8, range: 10, actionCost: 3, ammo: 'flare', noise: 12 }),
  revolver_rounds: plainItem('ammo', '.38 rounds', 'Brass, loose in a twist of newspaper dated last month.', 12, 5),
  rifle_rounds: plainItem('ammo', 'Rifle rounds', 'Long and heavy. You count them twice without meaning to.', 10, 7),
  shotgun_shells: plainItem('ammo', 'Shotgun shells', 'Waxed paper hulls, swollen a little with damp.', 10, 7),
  flare: plainItem('ammo', 'Flare', 'Red, twelve gauge, two years past its printed date.', 5, 7),

  // -- Thrown and protective ------------------------------------------------
  molotov: thrownWeapon('Molotov',
    'A bottle, a rag, a bad idea. What came out of the sea does not care for fire.',
    3, 18, { minDamage: 22, maxDamage: 34, accuracy: 0.88, range: 6, actionCost: 3, noise: 10, splashRadius: 1 }),
  salt_ward: thrownWeapon('Elder Sign in salt',
    'Coarse salt set in candle wax: one upright stroke, five smaller ones branching from it. '
    + 'Things that are not of this world draw back from it. The changed step over it.',
    5, 16, { minDamage: 12, maxDamage: 20, accuracy: 0.95, range: 5, actionCost: 2, noise: 2, splashRadius: 1 }),

  // -- Healing --------------------------------------------------------------
  bandage: consumable('healing', 'Bandage',
    'Clean cotton, tightly rolled. The first thing you packed; you could not have said why.',
    6, 8, { heal: 18, actionCost: 2, message: 'You bind the wound. Your hands remember how.' }),
  first_aid_kit: consumable('healing', 'First aid kit',
    'A white tin box from the ferry company. Somebody has already used the scissors.',
    2, 40, { heal: 55, actionCost: 4, message: 'You work through the tin in order, the way the lid tells you to.' }),
  painkillers: consumable('healing', 'Aspirin',
    'A drugstore bottle from Newburyport, half full of cotton.',
    4, 12, { heal: 10, restoreSanity: 3, actionCost: 1, message: 'You chew four of them dry. The edges come off things.' }),
  herbal_poultice: consumable('healing', 'Herbal poultice',
    'Yarrow and plantain in a cloth. Every kitchen here knows the recipe.',
    4, 14, { heal: 26, actionCost: 3, message: 'It stings, then it is only warm.' }),
  medicine: consumable('healing', 'Penicillin',
    'Glass ampoules in a cardboard tray, labelled in a doctor\'s tidy capitals.',
    3, 45, { heal: 40, actionCost: 3, message: 'You do it quickly, before you can think about the needle.' }),

  // -- Calming --------------------------------------------------------------
  whiskey: consumable('calming', 'Rye whiskey',
    'A pint of Old Overholt, three fingers down. The level is marked in pencil.',
    3, 14, { restoreSanity: 14, actionCost: 1, message: 'The whiskey burns, and steadies you.' }),
  tea_tin: consumable('calming', 'Tin of tea',
    'Red Rose, in a tin older than the brand. It smells of other people\'s kitchens.',
    4, 12, { restoreSanity: 18, actionCost: 4, message: 'You drink it too hot. For a while it is only an evening.' }),
  laudanum: consumable('calming', 'Laudanum',
    'Nobody has sold this in decades. The label is Arkham; the cork is new.',
    2, 30, { restoreSanity: 34, actionCost: 2, message: 'The dread goes to another room and closes the door.' }),
  family_photo: consumable('calming', 'Family photograph',
    'Your mother at nine, on the island pier. Everyone behind her has the same wide, steady eyes. Nobody was caught blinking.',
    1, 0, { restoreSanity: 10, actionCost: 2, message: 'You look at her face, and not at the others.' }),

  // -- Food -----------------------------------------------------------------
  canned_food: consumable('food', 'Canned food',
    'Beans, or hash. The label has let go in the damp.',
    6, 8, { heal: 8, restoreSanity: 3, actionCost: 3, message: 'You eat it cold, standing up.' }),
  preserves: consumable('food', 'Preserves',
    'Beach plum, put up in September by someone who expected a winter.',
    4, 11, { heal: 10, restoreSanity: 6, actionCost: 2, message: 'It tastes of a summer you were not here for.' }),
  fresh_fish: consumable('food', 'Fresh fish',
    'The nets come up heavy here. They always have. It would be better cooked.',
    4, 5, { heal: 5, actionCost: 3, message: 'You eat it as it is. It troubles you how little you mind.' }),

  // -- Light ----------------------------------------------------------------
  // Half a game minute passes each second: 1440 minutes of light are 48 minutes of play, or some 5800 tiles on foot.
  flashlight: lightSource('Flashlight',
    'A chrome Eveready that needs a slap now and then. In the fog the beam looks solid.',
    1, 15, { radius: 7, fuel: { item: 'batteries', minutesPerUnit: 1440 } }),
  batteries: plainItem('light', 'Batteries', 'D cells. You warm them in your palms to get the last out of them.', 6, 8),
  oil_lantern: lightSource('Oil lantern',
    'Brass, with a tall chimney. The light is gentle and goes all the way round.',
    1, 22, { radius: 9, fuel: { item: 'lamp_oil', minutesPerUnit: 1720 } }),
  lamp_oil: plainItem('light', 'Lamp oil', 'Kerosene in a jelly jar. The islanders kept their lamps when the power came.', 4, 8),
  torch: lightSource('Torch',
    'Rag and pitch on a stave. It will not last, and everything will see it.',
    4, 4, { radius: 8, fuel: { item: 'torch', minutesPerUnit: 580 } }),

  // -- Materials ------------------------------------------------------------
  scrap_wood: plainItem('material', 'Scrap wood', 'Broken pallet, shutter, pew. It is all planks now.', 20, 1),
  nails: plainItem('material', 'Nails', 'A coffee can of them, mostly straight.', 40, 1),
  scrap_metal: plainItem('material', 'Scrap metal', 'Hinges, brackets, a length of pipe.', 15, 2),
  cloth: plainItem('material', 'Cloth', 'Bed linen and Sunday clothes, torn into strips.', 15, 2),
  rope: plainItem('material', 'Rope', 'Tarred manila. The knots in it are not ones you know.', 4, 5),
  duct_tape: plainItem('material', 'Duct tape', 'Most of a roll.', 5, 6),
  empty_bottle: plainItem('material', 'Empty bottle', 'Glass, uncracked. You sniff it from habit.', 6, 1),
  fuel_can: plainItem('material', 'Fuel can', 'Two gallons of gasoline, or nearly. A generator would want this.', 2, 25),
  wire: plainItem('material', 'Wire', 'Copper, stripped out of a party-line telephone.', 8, 4),
  electronics: plainItem('material', 'Electronics', 'The insides of a CB set, more or less whole.', 6, 10),
  herbs: plainItem('material', 'Herbs', 'Yarrow, plantain, something grey that grows only by the stones.', 10, 3),
  salt: plainItem('material', 'Salt', 'Coarse fishery salt. Somebody has been laying it across doorsteps.', 10, 3),
  candle: plainItem('material', 'Candle', 'Tallow, from a chapel box. Sea-green, which is an odd colour for a candle.', 8, 3),
  matches: plainItem('material', 'Matches', 'A book from a tavern in Kingsport. Eleven left.', 5, 3),

  // -- Tools ----------------------------------------------------------------
  toolbox: plainItem('tool', 'Toolbox', 'Wrenches in order of size. Someone was careful, right up to the end.', 1, 25),
  lockpick_set: plainItem('tool', 'Lockpicks', 'Bent wire and filed steel in a leather roll. Slow, quiet work.', 1, 20),

  // -- Keys -----------------------------------------------------------------
  family_home_key: plainItem('key', 'Key to the family home',
    'It came with the funeral notice, in a separate envelope, with no letter.', 1, 0),
  church_key: plainItem('key', 'Church key',
    'Iron, as long as your hand. The bow is worked into something like a fish, or a face.', 1, 0),
  lighthouse_key: plainItem('key', 'Lighthouse key',
    'Stamped U.S.L.H.S. on a cork float, so it could be found again if it went into the water.', 1, 0),
  cellar_key: plainItem('key', 'Cellar key',
    'Small, black and cold, however long you hold it.', 1, 0),

  // -- Story and quest objects ----------------------------------------------
  fuse: plainItem('story', 'Fuse', 'A ceramic cartridge fuse, good for sixty amps. Unblown.', 3, 20),
  radio_part: plainItem('story', 'Radio part', 'A transmitter valve wrapped in a page of the hymnal.', 3, 20),
  ritual_fragment: plainItem('story', 'Soapstone fragment',
    'A quarter of a grey-green tablet, slick as skin. The lines cut into it seem to want their neighbours.', 1, 0),
  journal_page: plainItem('story', 'Journal page',
    'Your uncle\'s hand: a careful scholar\'s script, less careful toward the foot of the page.', 10, 0),
  keepsake: plainItem('story', 'Keepsake',
    'A little whitish-gold pin, some marine creature with too much expression. Nobody honest would trade for it.', 5, 10),
  sealed_letter: plainItem('story', 'Sealed letter',
    'Addressed in ink that has run. The wax carries no crest, only a thumbprint, broad and oddly smooth.', 3, 0),
};

/** Every item definition, keyed by id. */
export const ITEMS: Record<ItemId, ItemDef> = Object.fromEntries(
  Object.entries(ITEM_DETAILS).map(([id, details]) => [id, { id, ...details }]),
) as Record<ItemId, ItemDef>;

/** How many of an item share one inventory slot. Pass this to `addItem`. */
export function stackSizeOf(item: ItemId): number {
  return ITEMS[item].stackSize;
}

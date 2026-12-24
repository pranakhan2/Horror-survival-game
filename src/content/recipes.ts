/**
 * What the player can make, and from what. Field recipes need nothing but
 * materials; better ones need a structure at the family home.
 */
import type { RecipeDef } from './defs';

/** Every recipe, in the order the crafting panel lists them. */
export const RECIPES: RecipeDef[] = [
  // -- Anywhere -------------------------------------------------------------
  {
    id: 'bandage', name: 'Roll a bandage',
    output: { item: 'bandage', quantity: 1 },
    inputs: [{ item: 'cloth', quantity: 2 }],
  },
  {
    id: 'herbal_poultice', name: 'Bind a poultice',
    output: { item: 'herbal_poultice', quantity: 1 },
    inputs: [{ item: 'herbs', quantity: 2 }, { item: 'cloth', quantity: 1 }],
  },
  {
    id: 'torch', name: 'Wrap a torch',
    output: { item: 'torch', quantity: 1 },
    inputs: [{ item: 'scrap_wood', quantity: 1 }, { item: 'cloth', quantity: 1 }],
  },
  {
    id: 'molotov', name: 'Fill a molotov',
    output: { item: 'molotov', quantity: 1 },
    inputs: [{ item: 'empty_bottle', quantity: 1 }, { item: 'cloth', quantity: 1 }, { item: 'lamp_oil', quantity: 1 }],
    tool: 'matches',
  },
  {
    id: 'salt_ward', name: 'Lay an Elder Sign in salt',
    output: { item: 'salt_ward', quantity: 1 },
    inputs: [{ item: 'salt', quantity: 2 }, { item: 'candle', quantity: 1 }],
  },
  {
    id: 'rope', name: 'Braid a rope',
    output: { item: 'rope', quantity: 1 },
    inputs: [{ item: 'cloth', quantity: 4 }],
  },
  {
    id: 'lockpick_set', name: 'File a set of lockpicks',
    output: { item: 'lockpick_set', quantity: 1 },
    inputs: [{ item: 'wire', quantity: 2 }, { item: 'scrap_metal', quantity: 1 }],
    tool: 'toolbox',
  },

  // -- Campfire -------------------------------------------------------------
  {
    id: 'smoked_fish', name: 'Smoke and jar the catch',
    output: { item: 'preserves', quantity: 2 },
    inputs: [{ item: 'fresh_fish', quantity: 2 }, { item: 'salt', quantity: 1 }],
    station: 'campfire',
  },
  {
    id: 'herb_tea', name: 'Dry herbs for tea',
    output: { item: 'tea_tin', quantity: 1 },
    inputs: [{ item: 'herbs', quantity: 3 }],
    station: 'campfire',
  },

  // -- Workbench ------------------------------------------------------------
  {
    id: 'nails', name: 'Cut nails',
    output: { item: 'nails', quantity: 10 },
    inputs: [{ item: 'scrap_metal', quantity: 1 }],
    station: 'workbench',
  },
  {
    id: 'boat_hook', name: 'Mend a boat hook',
    output: { item: 'boat_hook', quantity: 1 },
    inputs: [{ item: 'scrap_wood', quantity: 2 }, { item: 'scrap_metal', quantity: 2 }, { item: 'rope', quantity: 1 }],
    station: 'workbench',
  },
  {
    id: 'hatchet', name: 'Grind and haft a hatchet',
    output: { item: 'hatchet', quantity: 1 },
    inputs: [{ item: 'scrap_wood', quantity: 1 }, { item: 'scrap_metal', quantity: 3 }, { item: 'duct_tape', quantity: 1 }],
    station: 'workbench', tool: 'toolbox',
  },
  {
    id: 'batteries', name: 'Rebuild batteries',
    output: { item: 'batteries', quantity: 2 },
    inputs: [{ item: 'electronics', quantity: 1 }, { item: 'wire', quantity: 1 }],
    station: 'workbench',
  },
  {
    id: 'fuse', name: 'Rewire a fuse',
    output: { item: 'fuse', quantity: 1 },
    inputs: [{ item: 'electronics', quantity: 1 }, { item: 'wire', quantity: 2 }, { item: 'scrap_metal', quantity: 1 }],
    station: 'workbench', tool: 'toolbox',
  },
  {
    id: 'revolver_rounds', name: 'Reload .38 rounds',
    output: { item: 'revolver_rounds', quantity: 3 },
    inputs: [{ item: 'scrap_metal', quantity: 2 }, { item: 'matches', quantity: 1 }],
    station: 'workbench', tool: 'toolbox',
  },
  {
    id: 'rifle_rounds', name: 'Reload rifle rounds',
    output: { item: 'rifle_rounds', quantity: 2 },
    inputs: [{ item: 'scrap_metal', quantity: 3 }, { item: 'matches', quantity: 1 }],
    station: 'workbench', tool: 'toolbox',
  },
  {
    id: 'shotgun_shells', name: 'Pack shotgun shells',
    output: { item: 'shotgun_shells', quantity: 2 },
    inputs: [{ item: 'scrap_metal', quantity: 2 }, { item: 'cloth', quantity: 1 }, { item: 'matches', quantity: 1 }],
    station: 'workbench', tool: 'toolbox',
  },

  // -- Infirmary ------------------------------------------------------------
  {
    id: 'first_aid_kit', name: 'Pack a first aid kit',
    output: { item: 'first_aid_kit', quantity: 1 },
    inputs: [{ item: 'bandage', quantity: 2 }, { item: 'painkillers', quantity: 1 }, { item: 'whiskey', quantity: 1 }],
    station: 'infirmary',
  },
];

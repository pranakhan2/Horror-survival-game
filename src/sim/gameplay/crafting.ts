/** Making things from what is in the pack. */
import type { ItemStack, RecipeDef } from '../../content/defs';
import { ITEMS, stackSizeOf } from '../../content/items';
import { RECIPES } from '../../content/recipes';
import type { StructureKind } from '../../content/ids';
import type { SimContext } from '../context';
import { addItem, countItem, removeItems } from '../inventory';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { isDebugOptionOn } from './debugOptions';
import { hasStructure, isNearHome } from './homeBase';
import { extraYieldChance, hasPerk, inventoryCapacity } from './talents';
import { ELDER_LORE_WARDS_PER_CRAFT } from './tuning';
import { playerHas, unequipMissingItems } from './playerItems';

/** One line of the crafting panel. */
export interface RecipeAvailability {
  recipe: RecipeDef;
  canCraft: boolean;
  /** Player-facing notes on what is lacking, e.g. "Cloth 1/2" or "Needs a workbench nearby". */
  missing: string[];
}

/** Every recipe, with what still stands in the way of making it. */
export function availableRecipes(context: SimContext): RecipeAvailability[] {
  return RECIPES.map((recipe) => {
    const missing = whatIsMissing(context, recipe);
    return { recipe, canCraft: missing.length === 0, missing };
  });
}

/** Makes a recipe once. Nothing is used up unless it succeeds. */
export function craft(context: SimContext, recipeId: string): ActionResult {
  const recipe = RECIPES.find((candidate) => candidate.id === recipeId);
  if (!recipe) return refuse('You do not know how to make that.');
  if (context.state.combat) return refuse('Not now.');
  const missing = whatIsMissing(context, recipe);
  if (missing.length > 0) return refuse(`${missing.join('. ')}.`);

  const packAfterwards = context.state.player.inventory.map((stack) => ({ ...stack }));
  const spent = isDebugOptionOn(context.state, 'freeCrafting') ? [] : recipe.inputs;
  removeItems(packAfterwards, spent);
  const { item } = recipe.output;
  const expected = expectedYield(context, recipe);
  if (addItem(packAfterwards, item, expected, stackSizeOf, inventoryCapacity(context.state)) > 0) return refuse('Your pack is full.');

  const quantity = expected + makeOneExtra(context, packAfterwards, recipe);
  context.state.player.inventory = packAfterwards;
  unequipMissingItems(context);
  for (const input of spent) context.events.emit('itemLost', { ...input });
  context.events.emit('itemAcquired', { item, quantity });
  context.events.emit('itemCrafted', { item, quantity });
  return SUCCESS;
}

/** Someone who knows the sign well lays more than one from the same salt. */
function expectedYield(context: SimContext, { output }: RecipeDef): number {
  const knowsTheSign = output.item === 'salt_ward' && hasPerk(context.state, 'elder_lore');
  return knowsTheSign ? Math.max(output.quantity, ELDER_LORE_WARDS_PER_CRAFT) : output.quantity;
}

/** Clever hands sometimes get one more out of supplies (never out of one-off tools and weapons). Returns how many. */
function makeOneExtra(context: SimContext, pack: ItemStack[], { output }: RecipeDef): number {
  const chance = extraYieldChance(context.state);
  if (chance === 0 || stackSizeOf(output.item) === 1 || !context.rng.chance(chance)) return 0;
  return 1 - addItem(pack, output.item, 1, stackSizeOf, inventoryCapacity(context.state));
}

function whatIsMissing(context: SimContext, recipe: RecipeDef): string[] {
  if (isDebugOptionOn(context.state, 'freeCrafting')) return [];
  const missing = recipe.inputs
    .filter((input) => countItem(context.state.player.inventory, input.item) < input.quantity)
    .map((input) => describeShortage(context, input));
  if (recipe.tool && !playerHas(context, recipe.tool)) missing.push(`Needs ${ITEMS[recipe.tool].name.toLowerCase()} to hand`);
  if (recipe.station && !isStationInReach(context, recipe.station)) missing.push(`Needs ${recipe.station === 'infirmary' ? 'an' : 'a'} ${recipe.station} nearby`);
  return missing;
}

function describeShortage(context: SimContext, input: ItemStack): string {
  return `${ITEMS[input.item].name} ${countItem(context.state.player.inventory, input.item)}/${input.quantity}`;
}

function isStationInReach(context: SimContext, station: StructureKind): boolean {
  return hasStructure(context, station) && isNearHome(context);
}

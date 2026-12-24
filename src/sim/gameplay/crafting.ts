/** Making things from what is in the pack. */
import type { ItemStack, RecipeDef } from '../../content/defs';
import { ITEMS, stackSizeOf } from '../../content/items';
import { RECIPES } from '../../content/recipes';
import type { StructureKind } from '../../content/ids';
import type { SimContext } from '../context';
import { addItem, countItem, removeItems } from '../inventory';
import { PLAYER_INVENTORY_SLOTS } from '../types';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { hasStructure, isNearHome } from './homeBase';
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
  removeItems(packAfterwards, recipe.inputs);
  const { item, quantity } = recipe.output;
  if (addItem(packAfterwards, item, quantity, stackSizeOf, PLAYER_INVENTORY_SLOTS) > 0) return refuse('Your pack is full.');

  context.state.player.inventory = packAfterwards;
  unequipMissingItems(context);
  for (const input of recipe.inputs) context.events.emit('itemLost', { ...input });
  context.events.emit('itemAcquired', { item, quantity });
  context.events.emit('itemCrafted', { item, quantity });
  return SUCCESS;
}

function whatIsMissing(context: SimContext, recipe: RecipeDef): string[] {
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

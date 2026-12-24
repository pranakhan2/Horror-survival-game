/** Barter and presents. */
import type { ItemStack } from '../../../content/defs';
import type { ItemId } from '../../../content/ids';
import { ITEMS } from '../../../content/items';
import { Rng, hashString, mixSeeds } from '../../../core/rng';
import type { SimContext } from '../../context';
import { countItem } from '../../inventory';
import { dayNumber } from '../../queries';
import type { SurvivorProfession, SurvivorState } from '../../types';
import { giveItems, takeFromPack } from '../effects';
import { GIFT_TRUST, TRADE_MARGIN, TRADE_OFFERS_PER_DAY, WARM_TRUST } from '../tuning';

/** What each trade has put by to swap, and what its people are most pleased to be given. */
const GOODS: Record<SurvivorProfession, { stock: readonly ItemStack[]; loves: readonly ItemId[] }> = {
  fisher: { stock: one('fresh_fish', 2, 'rope', 1, 'lamp_oil', 1, 'salt', 3), loves: ['whiskey', 'rope', 'lamp_oil'] },
  doctor: { stock: one('bandage', 2, 'painkillers', 1, 'medicine', 1, 'first_aid_kit', 1), loves: ['medicine', 'herbs', 'tea_tin'] },
  mechanic: { stock: one('scrap_metal', 3, 'wire', 2, 'duct_tape', 1, 'fuel_can', 1), loves: ['electronics', 'toolbox', 'whiskey'] },
  priest: { stock: one('candle', 3, 'matches', 1, 'salt', 2, 'salt_ward', 1), loves: ['candle', 'whiskey', 'tea_tin'] },
  farmer: { stock: one('preserves', 2, 'herbs', 3, 'shotgun_shells', 3, 'rope', 1), loves: ['salt', 'preserves', 'shotgun_shells'] },
  shopkeeper: { stock: one('canned_food', 2, 'batteries', 2, 'matches', 2, 'tea_tin', 1), loves: ['tea_tin', 'canned_food', 'batteries'] },
  teacher: { stock: one('tea_tin', 1, 'candle', 2, 'cloth', 3, 'laudanum', 1), loves: ['tea_tin', 'candle', 'journal_page'] },
  constable: { stock: one('revolver_rounds', 4, 'flare', 2, 'batteries', 2, 'bandage', 1), loves: ['whiskey', 'batteries', 'revolver_rounds'] },
  lighthouse_keeper: { stock: one('lamp_oil', 2, 'flare', 2, 'oil_lantern', 1, 'wire', 2), loves: ['lamp_oil', 'matches', 'tea_tin'] },
  publican: { stock: one('whiskey', 1, 'empty_bottle', 3, 'canned_food', 2, 'molotov', 1), loves: ['whiskey', 'preserves', 'candle'] },
  drifter: { stock: one('lockpick_set', 1, 'matches', 2, 'cloth', 2, 'rifle_rounds', 3), loves: ['canned_food', 'whiskey', 'matches'] },
  ex_cultist: { stock: one('salt_ward', 1, 'candle', 3, 'laudanum', 1, 'herbs', 2), loves: ['salt', 'salt_ward', 'laudanum'] },
};

function one(...pairs: (ItemId | number)[]): ItemStack[] {
  const stacks: ItemStack[] = [];
  for (let i = 0; i < pairs.length; i += 2) stacks.push({ item: pairs[i] as ItemId, quantity: pairs[i + 1] as number });
  return stacks;
}

/** Things no one is offered or asked for in trade. */
const NOT_FOR_TRADE: readonly string[] = ['key', 'story'];

export interface TradeOffer {
  id: string;
  /** What the player gives. */
  give: ItemStack;
  /** What the player gets. */
  get: ItemStack;
}

const swapTopic = (day: number, item: ItemId): string => `swapped:${day}:${item}`;

/** Today's swaps with this person, drawn from their goods and the player's pack. */
export function tradeOffers(ctx: SimContext, survivor: SurvivorState): TradeOffer[] {
  const day = dayNumber(ctx.state);
  const rng = new Rng(mixSeeds(hashString(ctx.state.seed), survivor.id, day, hashString('trade')));
  const margin = survivor.trust >= WARM_TRUST ? TRADE_MARGIN.friendly : TRADE_MARGIN.distrustful;
  const offers: TradeOffer[] = [];
  for (const get of rng.shuffled(GOODS[survivor.profession].stock)) {
    if (offers.length === TRADE_OFFERS_PER_DAY) break;
    if (survivor.toldTopics.includes(swapTopic(day, get.item))) continue;
    const price = ITEMS[get.item].value * get.quantity * margin;
    const give = fairPayment(ctx, rng, price, [get.item, ...offers.map((offer) => offer.give.item)]);
    if (give) offers.push({ id: `trade:${get.item}`, give, get });
  }
  return offers;
}

/** Something in the pack worth about the price: enough of one kind, without gross overpayment. */
function fairPayment(ctx: SimContext, rng: Rng, price: number, exclude: readonly ItemId[]): ItemStack | null {
  const { inventory, equippedWeapon, equippedLight } = ctx.state.player;
  const kinds = [...new Set(inventory.map((stack) => stack.item))].filter((item) =>
    !exclude.includes(item) && item !== equippedWeapon && item !== equippedLight
    && !NOT_FOR_TRADE.includes(ITEMS[item].category) && ITEMS[item].value > 0);
  const payments = kinds
    .map((item) => ({ item, quantity: Math.ceil(price / ITEMS[item].value) }))
    .filter(({ item, quantity }) => quantity <= countItem(inventory, item) && quantity * ITEMS[item].value <= price * 2.5);
  return payments.length > 0 ? rng.pick(payments) : null;
}

export function acceptTrade(ctx: SimContext, survivor: SurvivorState, offerId: string): boolean {
  const offer = tradeOffers(ctx, survivor).find((candidate) => candidate.id === offerId);
  if (!offer || !takeFromPack(ctx, [offer.give])) return false;
  survivor.toldTopics.push(swapTopic(dayNumber(ctx.state), offer.get.item));
  giveItems(ctx, [offer.get]);
  return true;
}

// ---------------------------------------------------------------------------
// Presents
// ---------------------------------------------------------------------------

export type GiftReaction = keyof typeof GIFT_TRUST;

/** Kinds of things the player is carrying that could be given away. */
export function giftableItems(ctx: SimContext): ItemId[] {
  const { inventory, equippedWeapon, equippedLight } = ctx.state.player;
  return [...new Set(inventory.map((stack) => stack.item))].filter((item) => {
    if (item === equippedWeapon || item === equippedLight) return false;
    return item === 'keepsake' || item === 'journal_page' || (!NOT_FOR_TRADE.includes(ITEMS[item].category) && ITEMS[item].value > 0);
  });
}

export function giftReaction(survivor: SurvivorState, item: ItemId): GiftReaction {
  // Innsmouth gold is not a present anybody wants.
  if (item === 'keepsake') return 'uneasy';
  return GOODS[survivor.profession].loves.includes(item) ? 'loved' : 'accepted';
}

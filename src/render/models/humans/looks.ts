/**
 * Who the islanders are, to look at: build, age, face, and what they put on that
 * morning in October 1978. Every look is drawn from a walk of life, so clothes,
 * hat and boots belong together.
 */
import { mixSeeds, Rng } from '../../../core/rng';
import { PALETTE } from '../../palette';
import { mixColours, shadeColour } from '../geometry';

export type HairStyle = 'parted' | 'cropped' | 'balding' | 'swept' | 'curly' | 'long' | 'bob' | 'bun' | 'ponytail';
export type Hat = 'none' | 'flat_cap' | 'watch_cap' | 'souwester' | 'fedora' | 'headscarf' | 'peaked_cap' | 'beret';
export type Garment =
  | 'overcoat' | 'raincoat' | 'oilskin' | 'work_jacket' | 'tweed' | 'uniform'
  | 'cardigan' | 'jumper' | 'overalls' | 'clerical' | 'dress';
export type Accessory = 'none' | 'glasses' | 'scarf' | 'shawl' | 'necktie';

export interface HumanLook {
  isWoman: boolean;
  isElderly: boolean;
  /** Overall size; 1 is an average adult, 1.2 units tall. */
  stature: number;
  /** Body width; 1 is average. */
  girth: number;
  skin: number;
  /** Width of the jaw and size of the nose; 1 is average. */
  jaw: number;
  nose: number;
  hair: number;
  hairStyle: HairStyle;
  beard: 'none' | 'stubble' | 'moustache' | 'full';
  hat: Hat;
  hatColour: number;
  garment: Garment;
  garmentColour: number;
  /** Shirt or blouse beneath. */
  shirtColour: number;
  legwear: 'trousers' | 'skirt';
  legColour: number;
  footwear: 'shoes' | 'boots';
  shoeColour: number;
  accessory: Accessory;
  accessoryColour: number;
}

/** The nephew, in his late thirties, dressed for a funeral. */
export const PLAYER_LOOK: HumanLook = {
  isWoman: false, isElderly: false, stature: 1.03, girth: 1,
  skin: PALETTE.skin[0], jaw: 1.03, nose: 1,
  hair: PALETTE.hair[0], hairStyle: 'parted', beard: 'stubble', hat: 'none', hatColour: 0,
  garment: 'overcoat', garmentColour: PALETTE.overcoat, shirtColour: PALETTE.salt,
  legwear: 'trousers', legColour: PALETTE.funeralSuit, footwear: 'shoes', shoeColour: PALETTE.soot,
  accessory: 'necktie', accessoryColour: PALETTE.monsterDark,
};

type Outfit = Pick<HumanLook, 'garment' | 'garmentColour' | 'legwear' | 'legColour' | 'footwear' | 'hat' | 'hatColour' | 'accessory' | 'shirtColour'>;
type WalkOfLife = (rng: Rng) => Outfit;

const pickCloth = (rng: Rng, factor = 1): number => shadeColour(rng.pick(PALETTE.cloth), factor * rng.range(0.92, 1.2));
const pickShirt = (rng: Rng): number => rng.pick([PALETTE.shirtWhite, PALETTE.linen, PALETTE.paper, mixColours(PALETTE.shirtWhite, PALETTE.hullBlue, 0.35)]);
const pickBright = (rng: Rng): number => rng.pick([PALETTE.crossRed, PALETTE.hullBlue, PALETTE.oakAutumn, PALETTE.brass, PALETTE.pine]);

/** Trades and habits of dress for the men of the island. */
const MENS_LIVES: readonly WalkOfLife[] = [
  (rng) => ({ // a fisherman, just in or not going out
    garment: 'oilskin', garmentColour: rng.pick([PALETTE.brass, PALETTE.oakAutumn]), legwear: 'trousers', legColour: PALETTE.tyre, footwear: 'boots',
    hat: 'souwester', hatColour: PALETTE.brass, accessory: 'none', shirtColour: PALETTE.linen,
  }),
  (rng) => ({ // a lobsterman
    garment: 'jumper', garmentColour: rng.pick([PALETTE.hullBlue, PALETTE.linen, PALETTE.cloth[4]]), legwear: 'trousers', legColour: PALETTE.denim, footwear: 'boots',
    hat: 'watch_cap', hatColour: pickBright(rng), accessory: 'none', shirtColour: pickShirt(rng),
  }),
  (rng) => ({ // boatyard or cannery
    garment: 'work_jacket', garmentColour: rng.pick([PALETTE.oakAutumn, PALETTE.cloth[2], PALETTE.crossRed]), legwear: 'trousers', legColour: PALETTE.denim, footwear: 'boots',
    hat: rng.pick(['flat_cap', 'none', 'watch_cap']), hatColour: pickCloth(rng), accessory: 'none', shirtColour: pickBright(rng),
  }),
  (rng) => ({ // farm and garage
    garment: 'overalls', garmentColour: PALETTE.denim, legwear: 'trousers', legColour: PALETTE.denim, footwear: 'boots',
    hat: rng.pick(['flat_cap', 'none']), hatColour: pickCloth(rng), accessory: 'none', shirtColour: rng.pick([PALETTE.crossRed, PALETTE.linen, PALETTE.cloth[2]]),
  }),
  () => ({ // the minister
    garment: 'clerical', garmentColour: PALETTE.soot, legwear: 'trousers', legColour: PALETTE.soot, footwear: 'shoes',
    hat: 'none', hatColour: 0, accessory: 'glasses', shirtColour: PALETTE.salt,
  }),
  (rng) => ({ // doctor or schoolmaster
    garment: 'tweed', garmentColour: rng.pick([PALETTE.cloth[1], PALETTE.cloth[3]]), legwear: 'trousers', legColour: PALETTE.cloth[4], footwear: 'shoes',
    hat: rng.pick(['none', 'fedora']), hatColour: PALETTE.cloth[1], accessory: rng.pick(['necktie', 'glasses']), shirtColour: pickShirt(rng),
  }),
  () => ({ // the constable
    garment: 'uniform', garmentColour: shadeColour(PALETTE.hullBlue, 0.62), legwear: 'trousers', legColour: shadeColour(PALETTE.hullBlue, 0.55), footwear: 'shoes',
    hat: 'peaked_cap', hatColour: shadeColour(PALETTE.hullBlue, 0.6), accessory: 'necktie', shirtColour: mixColours(PALETTE.shirtWhite, PALETTE.hullBlue, 0.3),
  }),
  (rng) => ({ // retired, warm indoors
    garment: 'cardigan', garmentColour: rng.pick([PALETTE.cloth[5], PALETTE.cloth[2], PALETTE.brass]), legwear: 'trousers', legColour: pickCloth(rng, 0.8), footwear: 'shoes',
    hat: rng.pick(['none', 'flat_cap']), hatColour: pickCloth(rng), accessory: rng.pick(['glasses', 'necktie', 'none']), shirtColour: pickShirt(rng),
  }),
  (rng) => ({ // off the ferry, or meaning to be on it
    garment: 'raincoat', garmentColour: rng.pick([PALETTE.cloth[3], PALETTE.cloth[4], PALETTE.canvas]), legwear: 'trousers', legColour: pickCloth(rng, 0.7), footwear: 'shoes',
    hat: rng.pick(['fedora', 'none']), hatColour: PALETTE.cloth[4], accessory: 'scarf', shirtColour: pickShirt(rng),
  }),
];

/** And for the women. */
const WOMENS_LIVES: readonly WalkOfLife[] = [
  (rng) => ({ // washing day
    garment: 'dress', garmentColour: rng.pick([PALETTE.sundayDress[1], PALETTE.hullBlue, PALETTE.cloth[5]]), legwear: 'skirt', legColour: 0, footwear: 'shoes',
    hat: 'headscarf', hatColour: pickBright(rng), accessory: 'none', shirtColour: PALETTE.shirtWhite,
  }),
  (rng) => ({ // Sunday best
    garment: 'dress', garmentColour: rng.pick([PALETTE.sundayDress[0], PALETTE.sundayDress[2], PALETTE.crossRed]), legwear: 'skirt', legColour: 0, footwear: 'shoes',
    hat: 'none', hatColour: 0, accessory: rng.pick(['shawl', 'none']), shirtColour: PALETTE.shirtWhite,
  }),
  (rng) => ({ // the library, the post office
    garment: 'cardigan', garmentColour: rng.pick([PALETTE.cloth[5], PALETTE.pine, PALETTE.brass, PALETTE.linen]), legwear: 'skirt', legColour: pickCloth(rng, 0.85), footwear: 'shoes',
    hat: 'none', hatColour: 0, accessory: rng.pick(['glasses', 'none']), shirtColour: pickShirt(rng),
  }),
  (rng) => ({ // out of doors in October
    garment: 'raincoat', garmentColour: rng.pick([PALETTE.sundayDress[1], PALETTE.hullBlue, PALETTE.cloth[3], PALETTE.cloth[5]]), legwear: 'skirt', legColour: pickCloth(rng, 0.75), footwear: 'shoes',
    hat: rng.pick(['headscarf', 'beret']), hatColour: pickBright(rng), accessory: rng.pick(['scarf', 'none']), shirtColour: pickShirt(rng),
  }),
  (rng) => ({ // the cannery floor, or her own boat
    garment: 'oilskin', garmentColour: rng.pick([PALETTE.pine, PALETTE.brass]), legwear: 'trousers', legColour: PALETTE.denim, footwear: 'boots',
    hat: rng.pick(['none', 'watch_cap']), hatColour: PALETTE.crossRed, accessory: 'none', shirtColour: PALETTE.linen,
  }),
  (rng) => ({ // young, and it is 1978
    garment: 'work_jacket', garmentColour: rng.pick([PALETTE.denim, PALETTE.oakAutumn]), legwear: 'trousers', legColour: PALETTE.denim, footwear: 'boots',
    hat: 'none', hatColour: 0, accessory: rng.pick(['scarf', 'none']), shirtColour: pickBright(rng),
  }),
  (rng) => ({ // knitted it herself
    garment: 'jumper', garmentColour: rng.pick([PALETTE.linen, PALETTE.crossRed, PALETTE.cloth[2]]), legwear: rng.pick(['skirt', 'trousers']), legColour: pickCloth(rng, 0.8), footwear: 'shoes',
    hat: rng.pick(['none', 'beret']), hatColour: pickBright(rng), accessory: 'none', shirtColour: pickShirt(rng),
  }),
  (rng) => ({ // the schoolteacher
    garment: 'tweed', garmentColour: rng.pick([PALETTE.cloth[2], PALETTE.cloth[1]]), legwear: 'skirt', legColour: pickCloth(rng, 0.8), footwear: 'shoes',
    hat: 'none', hatColour: 0, accessory: 'glasses', shirtColour: PALETTE.shirtWhite,
  }),
];

/** The story refers to survivors as "she" when their seed is even (see sim/story/phrases.ts), so the figure must agree. */
function isWomanSeed(seed: number): boolean {
  return seed % 2 === 0;
}

/** Invents an islander. Each seed is one person, always the same. */
export function inventSurvivorLook(seed: number): HumanLook {
  const rng = new Rng(mixSeeds(seed, 0x5e1f));
  const isWoman = isWomanSeed(seed);
  const isElderly = rng.chance(0.32);
  // Stepping through the list, rather than drawing from it, keeps neighbouring seeds in different clothes.
  const lives = isWoman ? WOMENS_LIVES : MENS_LIVES;
  const outfit = lives[Math.floor(seed / 2) % lives.length]!(rng);
  const garmentColour = weathered(outfit.garmentColour);
  const isDress = outfit.garment === 'dress';
  return {
    ...outfit,
    garmentColour,
    hatColour: weathered(outfit.hatColour),
    legColour: isDress ? garmentColour : outfit.legColour,
    isWoman, isElderly,
    stature: rng.range(0.95, 1.07) * (isWoman ? 0.94 : 1) * (isElderly ? 0.96 : 1),
    girth: rng.pick([0.88, 0.96, 1.04, 1.16, 1.32]),
    skin: rng.pick(PALETTE.skin),
    jaw: rng.range(0.92, 1.1), nose: rng.range(0.8, 1.3),
    hair: isElderly ? rng.pick([PALETTE.hair[3], PALETTE.salt, PALETTE.concrete]) : rng.pick([...PALETTE.hair.slice(0, 3), PALETTE.hair[4]]),
    hairStyle: pickHairStyle(rng, isWoman, isElderly),
    beard: isWoman ? 'none' : rng.pick(['none', 'stubble', 'moustache', 'full']),
    shoeColour: rng.pick([PALETTE.woodDark, PALETTE.soot, PALETTE.tyre]),
    accessoryColour: outfit.accessory === 'necktie' ? rng.pick([PALETTE.crossRed, PALETTE.soot, PALETTE.pine]) : pickBright(rng),
  };
}

/** Salt air takes the colour out of everything. */
function weathered(colour: number): number {
  return mixColours(colour, PALETTE.concrete, 0.2);
}

function pickHairStyle(rng: Rng, isWoman: boolean, isElderly: boolean): HairStyle {
  if (isWoman) return rng.pick<HairStyle>(isElderly ? ['bun', 'curly', 'bob', 'bun'] : ['long', 'bob', 'ponytail', 'long', 'curly', 'bun']);
  return rng.pick<HairStyle>(isElderly ? ['balding', 'parted', 'swept', 'balding'] : ['parted', 'swept', 'cropped', 'curly', 'balding']);
}

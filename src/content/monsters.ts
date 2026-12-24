/**
 * The creatures of the island: how they read, how they move, how hard they hit.
 * Names and natures follow the creature table in docs/LORE.md. Balanced against a
 * player with 100 health, 6 action points and a tire iron by
 * tests/gameplayBalance.test.ts.
 */
import type { MonsterDef } from './defs';
import type { MonsterKind } from './ids';

/** Every monster definition, keyed by kind. */
export const MONSTERS: Record<MonsterKind, MonsterDef> = {
  fogwalker: {
    kind: 'fogwalker',
    name: 'The Changed',
    description:
      'It is wearing a church suit. The collar has been torn to make room for the slits in its neck, '
      + 'which open and close on nothing. It is drowning, standing up, and it has seen you.',
    maxHealth: 50,
    actionPoints: 4,
    roamSpeed: 0.8,
    sightRange: 9,
    attacks: [
      { name: 'Webbed grasp', minDamage: 8, maxDamage: 14, sanityDamage: 1, accuracy: 0.72, range: 1, actionCost: 3 },
    ],
    dreadPerMinute: 0.4,
    ambusher: false,
    loot: [
      { item: 'cloth', chance: 0.35, quantity: 1 },
      { item: 'matches', chance: 0.12, quantity: 1 },
      { item: 'canned_food', chance: 0.1, quantity: 1 },
    ],
  },
  thrall: {
    kind: 'thrall',
    name: 'Acolyte',
    description:
      'A sea-green robe, wet to the knee. Under a tiara of whitish gold the face is an ordinary neighbour\'s face, '
      + 'and it is still trying to finish the hymn.',
    maxHealth: 64,
    actionPoints: 5,
    roamSpeed: 1.2,
    sightRange: 11,
    attacks: [
      { name: 'Gutting knife', minDamage: 12, maxDamage: 19, sanityDamage: 0, accuracy: 0.74, range: 1, actionCost: 3 },
      { name: 'Broken hymn', minDamage: 0, maxDamage: 3, sanityDamage: 5, accuracy: 0.75, range: 4, actionCost: 4 },
    ],
    dreadPerMinute: 0.5,
    ambusher: false,
    loot: [
      { item: 'candle', chance: 0.4, quantity: 1 },
      { item: 'kitchen_knife', chance: 0.15, quantity: 1 },
      { item: 'revolver_rounds', chance: 0.15, quantity: 2 },
      { item: 'laudanum', chance: 0.08, quantity: 1 },
    ],
  },
  gaunt_hound: {
    kind: 'gaunt_hound',
    name: 'Ghoul',
    description:
      'Rubbery, stooped, and faced something like a dog. It lopes on its knuckles between the graves, '
      + 'glibbering softly to the others. They have been here longer than the church.',
    maxHealth: 24,
    actionPoints: 6,
    roamSpeed: 2.2,
    sightRange: 13,
    attacks: [
      { name: 'Ghoul\'s bite', minDamage: 5, maxDamage: 9, sanityDamage: 1, accuracy: 0.6, range: 1, actionCost: 3 },
    ],
    dreadPerMinute: 0.4,
    ambusher: false,
    loot: [
      { item: 'cloth', chance: 0.2, quantity: 1 },
      { item: 'candle', chance: 0.15, quantity: 1 },
    ],
  },
  mire_lurker: {
    kind: 'mire_lurker',
    name: 'Shoggoth-spawn',
    description:
      'What you took for black water stands up. Eyes form in it, look, and are put away again. '
      + 'It says a word it has heard somewhere. It says it in your voice.',
    maxHealth: 72,
    actionPoints: 6,
    roamSpeed: 0.7,
    sightRange: 6,
    attacks: [
      { name: 'Engulfing limb', minDamage: 10, maxDamage: 17, sanityDamage: 2, accuracy: 0.66, range: 1, actionCost: 3 },
      { name: 'Tekeli-li', minDamage: 0, maxDamage: 0, sanityDamage: 7, accuracy: 0.8, range: 4, actionCost: 4 },
    ],
    dreadPerMinute: 0.7,
    ambusher: true,
    loot: [
      { item: 'empty_bottle', chance: 0.4, quantity: 1 },
      { item: 'scrap_metal', chance: 0.4, quantity: 2 },
      { item: 'rope', chance: 0.15, quantity: 1 },
    ],
  },
  whisperer: {
    kind: 'whisperer',
    name: 'A Colour',
    description:
      'You call it a colour only because there is no other word. The grass beneath it is grey and comes apart like ash. '
      + 'It has no eyes. You know exactly when it begins to look.',
    maxHealth: 40,
    actionPoints: 5,
    roamSpeed: 1,
    sightRange: 11,
    attacks: [
      { name: 'Draining touch', minDamage: 2, maxDamage: 5, sanityDamage: 9, accuracy: 0.7, range: 6, actionCost: 4 },
    ],
    dreadPerMinute: 1.2,
    ambusher: false,
    loot: [],
  },
  tide_horror: {
    kind: 'tide_horror',
    name: 'Deep One',
    description:
      'Grey-green, white-bellied, taller than the door. Its eyes do not close, because they cannot. '
      + 'It is not mad and it is not an animal. It regards you patiently, like a relative.',
    maxHealth: 160,
    actionPoints: 7,
    roamSpeed: 1.3,
    sightRange: 10,
    attacks: [
      { name: 'Raking claws', minDamage: 18, maxDamage: 30, sanityDamage: 3, accuracy: 0.74, range: 1, actionCost: 3 },
    ],
    dreadPerMinute: 1.5,
    ambusher: false,
    loot: [
      { item: 'salt', chance: 0.6, quantity: 2 },
      { item: 'scrap_metal', chance: 0.5, quantity: 3 },
    ],
  },
  unraveled: {
    kind: 'unraveled',
    name: 'The Unravelled',
    description:
      'There is a robed man at the middle of it. Around him, and through him, and somehow behind him from every side, '
      + 'bright globes touch and part and touch. He is still speaking. The gate has not finished with him.',
    maxHealth: 240,
    actionPoints: 7,
    roamSpeed: 0.9,
    sightRange: 14,
    attacks: [
      { name: 'Opening hand', minDamage: 14, maxDamage: 24, sanityDamage: 5, accuracy: 0.74, range: 1, actionCost: 4 },
      { name: 'Iridescent globes', minDamage: 6, maxDamage: 12, sanityDamage: 9, accuracy: 0.72, range: 7, actionCost: 4 },
    ],
    dreadPerMinute: 2.5,
    ambusher: false,
    loot: [{ item: 'laudanum', chance: 1, quantity: 1 }],
  },
};

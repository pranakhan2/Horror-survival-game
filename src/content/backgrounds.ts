/**
 * Who the nephew was on the mainland. Each past gives one small lasting edge and
 * something in the suitcase. The effects are applied in src/sim/gameplay/talents.ts.
 */
import type { BackgroundDef } from './defs';
import type { BackgroundId } from './ids';

/** Every background, keyed by id. */
export const BACKGROUNDS: Record<BackgroundId, BackgroundDef> = {
  merchant_seaman: {
    id: 'merchant_seaman',
    name: 'Merchant seaman',
    description:
      'Eleven years on freighters out of Boston, and never once seasick. The other hands used to remark on how well you slept in bad weather.',
    benefit: '10 more health. Starts with a boat hook.',
    startingItems: [{ item: 'boat_hook', quantity: 1 }],
  },
  librarian: {
    id: 'librarian',
    name: 'Librarian',
    description:
      'You worked the stacks at Miskatonic, below the public floors. You learned which cage was kept locked, and to be glad of it.',
    benefit: 'Loses sanity 15% more slowly, and learns half as much again from what he reads. Starts with a tin of tea.',
    startingItems: [{ item: 'tea_tin', quantity: 1 }],
  },
  army_medic: {
    id: 'army_medic',
    name: 'Army medic',
    description:
      'Korea, the winter of 1950. You can still dress a wound in the dark, and you still wake at four in case you are needed.',
    benefit: 'Healing items restore 25% more. Starts with a first aid kit.',
    startingItems: [{ item: 'first_aid_kit', quantity: 1 }],
  },
  mechanic: {
    id: 'mechanic',
    name: 'Mechanic',
    description:
      'You kept a garage in Newburyport and could tell most engines by ear. It was a comfort, that anything broken had a reason.',
    benefit: 'Building and barricading take 15% less wood, and crafting sometimes yields one extra. Starts with a toolbox.',
    startingItems: [{ item: 'toolbox', quantity: 1 }],
  },
  reporter: {
    id: 'reporter',
    name: 'Reporter',
    description:
      'Nine years on the Arkham Advertiser. In all that time there was one story your editor would not run, and it was about Innsmouth.',
    benefit: 'Sees two tiles further, and finds 15% more when searching. Starts with spare batteries and a pint of rye.',
    startingItems: [{ item: 'batteries', quantity: 1 }, { item: 'whiskey', quantity: 1 }],
  },
  drifter: {
    id: 'drifter',
    name: 'Drifter',
    description:
      'No fixed address since you were nineteen, always along the coast, never quite deciding to leave it. The funeral notice found you anyway.',
    benefit: 'Noticed from 15% less far away. Starts with lockpicks.',
    startingItems: [{ item: 'lockpick_set', quantity: 1 }],
  },
};

/**
 * Everything the player can build on the plots around the family home: what it
 * costs, what must stand before it, and what it gives. The costs are set so that a
 * finished base takes most of the second act to gather.
 */
import type { StructureDef } from './defs';
import type { StructureKind } from './ids';

export const STRUCTURES: Record<StructureKind, StructureDef> = {
  campfire: {
    kind: 'campfire',
    name: 'Campfire',
    description:
      "A ring of beach stones and whatever will burn. Your uncle kept the hearth indoors, but people talk more easily when there is a fire between them and the fog.",
    cost: [{ item: 'scrap_wood', quantity: 3 }],
    requires: [],
    defence: 1,
    benefit: 'Cook food, sit warm, and sleep more easily.',
  },
  barricades: {
    kind: 'barricades',
    name: 'Barricades',
    description:
      "Doors off their hinges, a pew, half a rowboat, nailed across the weak side of the yard. It will not stop anything patient. It will make it announce itself.",
    cost: [{ item: 'scrap_wood', quantity: 14 }, { item: 'nails', quantity: 12 }],
    requires: ['campfire'],
    defence: 8,
    benefit: 'The best defence against what comes at night.',
  },
  workbench: {
    kind: 'workbench',
    name: 'Workbench',
    description:
      "Two trestles and a good square of oak from your uncle's cellar, still ruled with his pencil lines. He had been measuring something in fifths.",
    cost: [{ item: 'scrap_wood', quantity: 10 }, { item: 'nails', quantity: 8 }, { item: 'scrap_metal', quantity: 4 }],
    requires: ['campfire'],
    defence: 0,
    benefit: 'Advanced crafting, and work for a tinkerer.',
  },
  storage: {
    kind: 'storage',
    name: 'Storehouse',
    description: "A lean-to with a proper roof and a proper latch. Someone has already scratched the branched sign above the door, for luck.",
    cost: [{ item: 'scrap_wood', quantity: 16 }, { item: 'nails', quantity: 10 }],
    requires: ['campfire'],
    defence: 0,
    benefit: 'Enlarges the shared stash.',
  },
  bunks: {
    kind: 'bunks',
    name: 'Bunkhouse',
    description: "Four frames and stretched canvas under a tarpaulin. Those who sleep here say they hear the sea closer than it is, and that it is not unpleasant.",
    cost: [{ item: 'scrap_wood', quantity: 20 }, { item: 'nails', quantity: 14 }, { item: 'cloth', quantity: 8 }],
    requires: ['campfire', 'storage'],
    defence: 0,
    benefit: 'Beds for six people instead of two.',
  },
  rain_collector: {
    kind: 'rain_collector',
    name: 'Rain collector',
    description: "Oilcloth, guttering and a barrel. The well has begun to taste of salt, and once, briefly, of pennies.",
    cost: [{ item: 'scrap_wood', quantity: 8 }, { item: 'cloth', quantity: 5 }, { item: 'rope', quantity: 2 }],
    requires: ['campfire'],
    defence: 0,
    benefit: 'Clean water, for the garden and the infirmary.',
  },
  garden: {
    kind: 'garden',
    name: 'Kitchen garden',
    description: "Your grandmother's beds, dug over again. Things do come up. You wash them twice, and do not remark on how pale they are.",
    cost: [{ item: 'scrap_wood', quantity: 10 }, { item: 'rope', quantity: 1 }, { item: 'herbs', quantity: 3 }],
    requires: ['rain_collector'],
    defence: 0,
    benefit: 'Slow, steady food and herbs when someone tends it.',
  },
  infirmary: {
    kind: 'infirmary',
    name: 'Infirmary',
    description: "A clean room in a dirty year. There is a lamp, a basin, and a mirror which the patients have asked you to turn to the wall.",
    cost: [
      { item: 'scrap_wood', quantity: 18 }, { item: 'nails', quantity: 12 },
      { item: 'cloth', quantity: 12 }, { item: 'candle', quantity: 4 },
    ],
    requires: ['rain_collector', 'bunks'],
    defence: 0,
    benefit: 'Heals the household over time, and you when you rest.',
  },
  watch_lamp: {
    kind: 'watch_lamp',
    name: 'Watch lamp',
    description: "A ship's lamp on a pole, high enough to be seen from the lane. It pushes the fog back eleven paces. You have counted.",
    cost: [{ item: 'scrap_wood', quantity: 8 }, { item: 'scrap_metal', quantity: 8 }, { item: 'wire', quantity: 4 }, { item: 'lamp_oil', quantity: 4 }],
    requires: ['workbench'],
    defence: 4,
    benefit: 'Fewer night attacks, and steadier nerves at home.',
  },
  ward_circle: {
    kind: 'ward_circle',
    name: 'Ward circle',
    description:
      "The Elder Sign, nine feet across, laid in salt with a candle at each of the five branches. From your uncle's drawing: a short upright stroke and five smaller ones, like a twig in winter.",
    cost: [{ item: 'salt', quantity: 10 }, { item: 'candle', quantity: 8 }, { item: 'rope', quantity: 2 }],
    requires: ['barricades'],
    defence: 7,
    benefit: 'Repels the stranger visitors, who will not cross it.',
  },
  radio_set: {
    kind: 'radio_set',
    name: 'Radio set',
    description:
      "A CB, a car battery and forty feet of aerial wire. Most nights there is only the sound of a great deal of water. On other nights there are people under it, talking.",
    cost: [{ item: 'electronics', quantity: 6 }, { item: 'wire', quantity: 6 }, { item: 'scrap_metal', quantity: 5 }],
    requires: ['workbench', 'watch_lamp'],
    defence: 1,
    benefit: 'Speak to the mainland through the mast, and call the ferry.',
  },
};

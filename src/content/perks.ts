/**
 * Small permanent talents, one for each level gained. The numbers quoted in
 * `benefit` are set in src/sim/gameplay/tuning.ts; change them together.
 */
import type { PerkDef } from './defs';
import type { PerkId } from './ids';

/** Every perk, keyed by id. */
export const PERKS: Record<PerkId, PerkDef> = {
  // -- Body -----------------------------------------------------------------
  hardy: {
    id: 'hardy', name: 'Hardy', group: 'body',
    description: 'You bruise less than you did, and the cold has stopped troubling you.',
    benefit: '20 more health.',
  },
  pack_mule: {
    id: 'pack_mule', name: 'Pack mule', group: 'body',
    description: 'Everything has its place on your back, and you no longer notice the weight.',
    benefit: '6 more pack slots.',
  },
  field_medicine: {
    id: 'field_medicine', name: 'Field medicine', group: 'body',
    description: 'You have had some practice now, mostly on yourself.',
    benefit: 'Healing items restore 30% more.',
  },
  fleet_footed: {
    id: 'fleet_footed', name: 'Fleet-footed', group: 'body',
    description: 'You have learned when to go, which is slightly before you want to.',
    benefit: 'Stepping away from an enemy gives it no free attack. 20% better chance to flee. Run half as long again before tiring.',
  },
  second_wind: {
    id: 'second_wind', name: 'Second wind', group: 'body',
    description: 'Somewhere past the end of your strength there is a little more. You try not to wonder whose it is.',
    benefit: 'Once a fight, when below a quarter health, recover 20.',
  },
  // -- Mind -----------------------------------------------------------------
  steady_nerves: {
    id: 'steady_nerves', name: 'Steady nerves', group: 'mind',
    description: 'You look at it, you name it, and you carry on.',
    benefit: 'Lose sanity 20% more slowly.',
  },
  scholar: {
    id: 'scholar', name: 'Scholar', group: 'mind',
    description: 'Your uncle\'s habit of mind: every scrap of paper belongs beside another one.',
    benefit: 'Learn half as much again from notes and lore.',
  },
  elder_lore: {
    id: 'elder_lore', name: 'Elder lore', group: 'mind',
    description: 'One upright stroke, five branching from it. Your hand draws it now without being asked.',
    benefit: 'Elder Signs strike half as hard again, and you lay two at a time.',
  },
  keen_eye: {
    id: 'keen_eye', name: 'Keen eye', group: 'mind',
    description: 'People hide things in the same six places. You check the seventh.',
    benefit: 'Find 25% more when searching.',
  },
  light_sleeper: {
    id: 'light_sleeper', name: 'Light sleeper', group: 'mind',
    description: 'You rest with one ear open, and dream about other things than the sea.',
    benefit: 'Rest restores half as much again, and nothing tries the door while you sleep in a field shelter.',
  },
  // -- Hands ----------------------------------------------------------------
  brawler: {
    id: 'brawler', name: 'Brawler', group: 'hands',
    description: 'You have stopped pulling your blows. It surprised you to find that you had been.',
    benefit: 'Melee attacks do 20% more damage, and shoves land more often.',
  },
  marksman: {
    id: 'marksman', name: 'Marksman', group: 'hands',
    description: 'Breathe out, and wait for the fog to thin. It always does, for a moment.',
    benefit: 'Firearms hit 10% more often, and aiming them costs nothing extra.',
  },
  quiet_step: {
    id: 'quiet_step', name: 'Quiet step', group: 'hands',
    description: 'Heel, edge, toe. The shingle hardly speaks.',
    benefit: 'Monsters notice you from 20% less far away.',
  },
  locksmith: {
    id: 'locksmith', name: 'Locksmith', group: 'hands',
    description: 'A lock is only a question asked in metal.',
    benefit: 'Open pickable locks quietly, without tools.',
  },
  carpenter: {
    id: 'carpenter', name: 'Carpenter', group: 'hands',
    description: 'Measure twice, with your shoulder against the door.',
    benefit: 'Building and barricading take 40% less wood. Barricades go up quietly and hold half as long again.',
  },
  tinkerer: {
    id: 'tinkerer', name: 'Tinkerer', group: 'hands',
    description: 'There is always enough left over for one more, if you are patient.',
    benefit: 'Crafted supplies have a 35% chance to yield one extra.',
  },
};

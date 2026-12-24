/**
 * Who the survivors are: trades, temperaments and the sentences their histories
 * are assembled from. Third person, in the player's notebook manner.
 *
 * Slots: {first} {he} {him} {his} {He} {His} (matched to the person), {site}, and
 * the world slots listed in src/sim/story/phrases.ts.
 */
import type { SurvivorProfession } from '../../sim/types';

export const TRAITS = [
  'stubborn', 'devout', 'wry', 'nervous', 'gentle', 'bitter', 'talkative', 'taciturn',
  'superstitious', 'practical', 'grieving', 'proud',
] as const;
export type Trait = (typeof TRAITS)[number];

/** Temperaments that cannot belong to the same person. */
export const OPPOSED_TRAITS: readonly (readonly [Trait, Trait])[] = [
  ['talkative', 'taciturn'], ['gentle', 'bitter'], ['nervous', 'proud'], ['superstitious', 'practical'],
];

export const PROFESSION_LABELS: Record<SurvivorProfession, string> = {
  fisher: 'fisher', doctor: 'doctor', mechanic: 'mechanic', priest: 'minister', farmer: 'farmer',
  shopkeeper: 'shopkeeper', teacher: 'schoolteacher', constable: 'constable',
  lighthouse_keeper: 'lighthouse keeper', publican: 'publican', drifter: 'drifter', ex_cultist: 'former chapel member',
};

/** First sentence of a history: what they did and how they came to be at {site}. */
export const ORIGINS: Record<SurvivorProfession, readonly string[]> = {
  fisher: [
    "{first} worked a lobster boat out of the harbour for twenty years and put in at {site} the morning every pot came up empty and scrubbed clean.",
    "{first} mended nets at {site} because {he} would no longer go out past the reef, and would not say what had been in the last haul.",
  ],
  doctor: [
    "{first} came over from Newburyport to run the island clinic for one summer, eleven years ago, and has been at {site} since {his} last patient got up and walked into the harbour.",
    "{first} doctored half the island and kept two sets of records; the second set is with {him} at {site}, wrapped in oilcloth.",
  ],
  mechanic: [
    "{first} kept every engine on the island running, including two that ought to have been buried, and was at {site} after a generator when the fog came down.",
    "{first} learned diesels in the Navy and came home to {site}, where {he} says the machines at least fail for reasons.",
  ],
  priest: [
    "{first} was sent by the diocese to an island that already had a chapel, preached for six years to nine people in the grange hall, and shut {himself} up at {site} with the ninth still outside.",
    "{first} kept ordinary Sundays going in the shadow of the Third Oath, and has taken to {site} with a Bible, a flask and a boathook.",
  ],
  farmer: [
    "{first}'s people farmed at {site} before the boats came in 1928, and sold milk to the newcomers, and never once were asked indoors.",
    "{first} lost forty sheep in one night near {site}; {he} found them in the morning standing in the sea to their necks, all facing out.",
  ],
  shopkeeper: [
    "{first} ran the store and the party-line exchange, knew everybody's business, and is now at {site} wishing {he} had known rather less of it.",
    "{first} took old gold over the counter from the chapel families for years without asking, and carried the last piece to {site} because {he} could not find anybody to give it back to.",
  ],
  teacher: [
    "{first} taught all eight grades in one room, and noticed over the years that certain children stopped blinking in photographs at about fourteen; {he} got as far as {site}.",
    "{first} came to the island to write a history of it, took the school to pay for the writing, and has {his} notes with {him} at {site}, minus the pages somebody cut out.",
  ],
  constable: [
    "{first} was all the law there was, which had meant drunks and stray dogs, until the night {he} was asked very politely not to go up to the ring; {he} went to {site} instead and is ashamed of it.",
    "{first} wrote eleven reports to the mainland about the Third Oath and had eleven courteous acknowledgements; the carbon copies are with {him} at {site}.",
  ],
  lighthouse_keeper: [
    "{first} tended the light until the Coast Guard automated it, and went on tending it after; {he} walked to {site} the night it went out and has not been able to walk back.",
    "{first} kept a log at the light for sixteen years with one column headed OTHER, and was at {site} when that column ran out of page.",
  ],
  publican: [
    "{first} kept the island's one bar, where chapel folk came in only to stand by the radiator with their collars turned up; {he} left it unlocked and came to {site}.",
    "{first} poured for both halves of the island for fifteen years, and holed up at {site} with what was left of the good whiskey and a list of who had stopped coming in.",
  ],
  drifter: [
    "{first} came across on the September ferry looking for a season's work, was told there was none, and was found a bed near {site} so readily that {he} began to wonder what for.",
    "{first} had been walking up the coast from nowhere in particular, and slept at {site} because it was the only place whose door had a sign scratched over it and no one behind it.",
  ],
  ex_cultist: [
    "{first} swore the first two oaths at sixteen as everyone in the family did, and would not swear the third; {he} was at {site} with {his} green robe in a coal scuttle when the singing stopped.",
    "{first} sang alto in the Third Oath's choir and knows every verse of the hymn; {he} ran as far as {site} the night it was finally sung to the end.",
  ],
};

/** Second sentence for those who had nothing to do with the uncle. */
export const CATASTROPHE_SENTENCES = [
  "That night {he} heard the hymn come down off the high ground, and then heard it answered.",
  "{He} saw the light over {ritual} from a mile off, and still closes {his} eyes to describe the colour, and still cannot.",
  "By {his} own watch the night of the rite lasted nineteen hours; by the church clock it was four.",
  "{He} buried a neighbour the week after, and saw him on Sunday, down by the slip, dressed for chapel.",
  "{His} sister went up to the ring with a lantern to see what the noise was, and somebody has been knocking with her knock ever since.",
  "{He} was in the bath when the tide came up through the plughole, and has washed in rainwater from that day.",
  "Two of the household went with the singing and one came back, and {first} had to put the furniture against the door.",
  "{He} slept through the whole of it and woke with wet feet, which {he} mentions as if it were a joke.",
  "Since the fog {he} has counted the island's dogs, then its cats, and has lately stopped counting.",
  "{He} remembers every minute of that night except the eleven after two o'clock, when the others say {he} was singing.",
] as const;

/** Second sentence for those who knew the uncle. */
export const KNEW_UNCLE_SENTENCES = [
  "{He} used to carry {uncle}'s parcels up from the ferry, Miskatonic stamps on every one, and saw him the last evening with chalk on both hands.",
  "{uncle} taught {him} a sign to scratch above the lintel, would not say what it was, and was dead inside the month.",
  "{He} played cribbage with {uncle} on Wednesdays, and says that toward the end he was playing as if somebody else could see his cards.",
  "{He} helped carry {uncle} down from {ritual}, and says he weighed almost nothing, and was smiling, and had bitten through his tongue.",
  "{uncle} left a letter in {his} keeping and then came back and burned it, apologising the whole time.",
  "{He} was one of three at {uncle}'s burying, and the only one who stayed to see that the earth was put back.",
] as const;

/** Added to the description of anyone with an Order surname. */
export const OF_THE_BLOOD_SENTENCES = [
  "There is Innsmouth in the family, a long way back, {he} says, and buttons {his} collar.",
  "{His} grandmother is not dead; {he} told me so quite flatly, and looked at the harbour.",
  "{He} does not sleep near water, and does not care to be asked how old {his} father was when he went away.",
] as const;

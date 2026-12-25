/**
 * What may have happened on this island, and everything that points to it. One fact of each
 * kind is dealt per game (src/sim/story/truth/deal.ts); only the evidence for that fact is
 * then scattered, with one or two mistaken or untruthful pieces among it.
 *
 * Every piece is a document, a thing or a person's word with something particular in it. Slots:
 * the scene slots, and for the two people the evidence turns on {betrayerHe} {betrayerHim}
 * {betrayerHis} {betrayerTrade}, {heirHe} {heirHim} {heirHis}, {suspectHe} {suspectHim} {suspectHis}.
 */
import type { CurioLook, NoteSpot } from '../../world/types';
import type { TruthTopic } from './sceneTypes';

export const MOTIVE_IDS = ['fear', 'faith', 'money', 'love', 'blood'] as const;
export type MotiveId = (typeof MOTIVE_IDS)[number];
export const SPOILING_IDS = ['sang', 'printed', 'salted', 'plaster', 'clock'] as const;
export type SpoilingId = (typeof SPOILING_IDS)[number];
export const WANT_IDS = ['wife', 'no_burials', 'excused', 'thanked'] as const;
export type WantId = (typeof WANT_IDS)[number];
export const FATE_IDS = ['gate', 'drowned', 'walking', 'cellar', 'sea'] as const;
export type FateId = (typeof FATE_IDS)[number];
export const HOPE_IDS = ['finish', 'stay_away', 'choose', 'remain'] as const;
export type HopeId = (typeof HOPE_IDS)[number];
export const HERRING_IDS = ['watch', 'quarrel', 'letters'] as const;
export type HerringId = (typeof HERRING_IDS)[number];

/** How far one piece goes: a whisper wants company, a plain piece nearly settles it. */
export type Weight = 'whisper' | 'plain';

interface EvidenceParts {
  id: string;
  topic: TruthTopic;
  /** The fact it belongs to: a motive for the betrayer, a herring for the suspect, or the topic's own value. */
  value: string;
  weight: Weight;
  title: string;
  text: string;
  /** What the "What I believe" page says it shows, after the title. */
  shows: string;
  /** Points at the wrong answer, in good faith or bad. */
  isFalse?: true;
}
export type Evidence = EvidenceParts & (
  | { by: 'note'; theme: NoteSpot['theme'] }
  | { by: 'curio'; looks: readonly CurioLook[] }
  /** Told in conversation by anybody but the person it is about, or by the betrayer when it is a lie. */
  | { by: 'person'; toldBy?: 'betrayer' }
);

// ---------------------------------------------------------------------------
// Who told the Order, and why
// ---------------------------------------------------------------------------

const BETRAYER: readonly Evidence[] = [
  {
    id: 'fear_note', topic: 'betrayer', value: 'fear', weight: 'whisper', by: 'note', theme: 'villager', title: "Half a letter, under a doorstep",
    text: "...came again on Tuesday and stood in the yard. He didn't knock. My youngest waved to him from the window, and he waved back, and then he bent down and put a pair of her own wet shoes on the step. She had been in bed all day.\n\nSo I told them. I told them about the old man and what he has been copying out. They only wanted the evenings that he goes up the hill. I gave them Mondays. God forgive a {betrayerTrade} for having a loose tongue and three children on the shore road.",
    shows: "somebody was frightened into talking, for the sake of three children, and gives a trade: {betrayerTrade}",
  },
  {
    id: 'fear_curio', topic: 'betrayer', value: 'fear', weight: 'plain', by: 'curio', looks: ['loose_boards', 'writing_desk', 'strongbox'], title: "A child's shoes, in brown paper",
    text: "Three pairs of children's shoes, stiff with salt, each wrapped separately. There is a slip in with them in a calm round hand: 'Returned with thanks. We shall not need to call again, {betrayer}, now that we understand one another.' They have been hidden, and not thrown away.",
    shows: "the Order thanks {betrayer} by name for an understanding",
  },
  {
    id: 'fear_person', topic: 'betrayer', value: 'fear', weight: 'plain', by: 'person', title: "What was said about {betrayer}",
    text: "I saw {betrayer} on the chapel steps, two days before it happened. Nobody goes up there by choice. {betrayer} came out white as a plate and was sick over the wall. I asked, and got told to mind my own children.",
    shows: "{betrayer} went to the chapel two days before the rite, and came out sick with fright",
  },
  {
    id: 'faith_note', topic: 'betrayer', value: 'faith', weight: 'whisper', by: 'note', theme: 'cult', title: "A question, and its answer",
    text: "Q. If one who has not sworn should bring us word of an enemy, what is owing to them?\nA. A seat.\nQ. In what part of the house?\nA. At the back, by the stove, until they are used to us.\n\n(Beneath, in pencil: 'She did not ask for money' has been altered, with some care, to 'They'. Then: 'Spoke well. A {betrayerTrade}. Has been standing outside in the lane of a Sunday since Easter, to hear the singing.')",
    shows: "an outsider brought the Order word because of the singing, and gives a trade: {betrayerTrade}",
  },
  {
    id: 'faith_curio', topic: 'betrayer', value: 'faith', weight: 'plain', by: 'curio', looks: ['altar_niche', 'piano', 'bookshelf', 'idol'], title: "A hymnal with a name in it",
    text: "It is new, among fifty old ones. On the flyleaf somebody has written {betrayer}, and under that, in the same hand but practised, the way one tries out a married name, {betrayer} of the Third Oath. The ribbon is at the hymn for those newly come. It was presented the week before my uncle died.",
    shows: "{betrayer} was given a hymnal the week before the rite",
  },
  {
    id: 'faith_person', topic: 'betrayer', value: 'faith', weight: 'plain', by: 'person', title: "What was said about {betrayer}",
    text: "You know {betrayer} hums? Listen, next time. That tune isn't from any church I was ever dragged to. I asked where it came from and {betrayer} said, 'I couldn't tell you, it was just always so nice and warm in there.'",
    shows: "{betrayer} hums a chapel tune, and has been inside where it was warm",
  },
  {
    id: 'money_note', topic: 'betrayer', value: 'money', weight: 'whisper', by: 'note', theme: 'cult', title: "From the chapel's cash book",
    text: "Oct. 2. Lamp glasses, $4.10.\nOct. 6. To the {betrayerTrade}, for what was seen through a window: $200.\nOct. 6. Remarks by the treasurer: that this is a good deal for a window.\nOct. 7. To the {betrayerTrade}, for the page itself: $350. The treasurer begs to resign.\nOct. 7. Mr. Eliot elected treasurer.",
    shows: "the chapel paid $550 for word of my uncle's papers, to a {betrayerTrade}",
  },
  {
    id: 'money_curio', topic: 'betrayer', value: 'money', weight: 'plain', by: 'curio', looks: ['strongbox', 'writing_desk', 'map_table', 'loose_boards'], title: "A mortgage, paid off",
    text: "The deed to a house on the mainland, with a garden, and $550 owing on it. It was cleared in full on October 9th in notes that the bank describes as 'damp but good'. The name on it is {betrayer}. There is a seed list folded inside. Beans, mostly.",
    shows: "{betrayer} paid off exactly $550 three days after the chapel spent it",
  },
  {
    id: 'money_person', topic: 'betrayer', value: 'money', weight: 'plain', by: 'person', title: "What was said about {betrayer}",
    text: "Ask {betrayer} how the house on the mainland is coming along. We used to get the whole story every week, the price of it, the bank, the roof. Then in October it stopped. I said, 'Did you lose it?' and {betrayer} left without the change.",
    shows: "{betrayer} stopped talking about the debt in October",
  },
  {
    id: 'love_note', topic: 'betrayer', value: 'love', weight: 'whisper', by: 'note', theme: 'villager', title: "Tide table, with writing down the edge",
    text: "The low waters are marked for every night in August. Down the margin:\n'Came as far as the third step.'\n'Knew me.'\n'Knew me, and said the name of the dog.'\n'They say that if the gate is opened there'll be no third step, it will be all one floor. I would only have to tell them about the old man. He has had thirty years of his books. I had fourteen months.'\n\nIt is printed for the trade, and has PROPERTY OF THE {betrayerTrade} stamped on it.",
    shows: "somebody whose husband or wife had changed told on my uncle to get them back; the tide table belonged to a {betrayerTrade}",
  },
  {
    id: 'love_curio', topic: 'betrayer', value: 'love', weight: 'plain', by: 'curio', looks: ['portrait', 'piano', 'tide_pool', 'mirror'], title: "A wedding photograph",
    text: "The glass is wet on the inside. {betrayer}, younger, laughing at somebody out of the frame. Whoever stands alongside has moved, so that there is only a smear and a white collar. On the back: 'Fourteen months. {uncle} took this. He told us not to go near the chapel, and we laughed at him.'",
    shows: "{betrayer} was married for fourteen months to someone who went to the chapel",
  },
  {
    id: 'love_person', topic: 'betrayer', value: 'love', weight: 'plain', by: 'person', title: "What was said about {betrayer}",
    text: "Every night in August {betrayer} took two cups down to the slip. Two cups, and one thermos. I followed once, God forgive me. There was somebody in the water, up to the chin, and they were talking about a dog.",
    shows: "{betrayer} met somebody in the water every night in August",
  },
  {
    id: 'blood_note', topic: 'betrayer', value: 'blood', weight: 'whisper', by: 'note', theme: 'cult', title: "To a cousin, regarding family",
    text: "Dear cousin,\n\nYou call yourself a {betrayerTrade}, and nobody has contradicted you. That was kindness on our part, not ignorance. Your grandmother's name is in our book. So is the date when she went down, and so, in pencil, is a date for you. It's a good deal nearer than you think.\n\nWe ask nothing. But when your time comes you'll want somebody to hold the door. Think who that will be, and then think about the old scholar and what he's planning for that door.\n\n{hierophantFirst}",
    shows: "the Hierophant wrote to a {betrayerTrade} as family, and named a price",
  },
  {
    id: 'blood_curio', topic: 'betrayer', value: 'blood', weight: 'plain', by: 'curio', looks: ['mirror', 'bookshelf', 'gravestone', 'portrait'], title: "A pencilled date",
    text: "The chapel's book of families, or a leaf of it, folded small and pushed in behind. A line of women's names, with the years they 'went down'. The last name on it is {betrayer}. The year after that has been rubbed out so many times that there's a hole, and it is possible to read through the hole the words 'this winter'.",
    shows: "{betrayer} is of the blood, and was due to change this winter",
  },
  {
    id: 'blood_person', topic: 'betrayer', value: 'blood', weight: 'plain', by: 'person', title: "What was said about {betrayer}",
    text: "Watch {betrayer} by a fire. The rest of us lean in. {betrayer} sits back with the collar done up, in all that heat. I nursed my aunt through the same thing. It starts at the neck, and they always know who their friends are after that.",
    shows: "{betrayer} hides the neck, as people do when the change is starting",
  },
  // The wrong person.
  {
    id: 'watch_note', topic: 'betrayer', value: 'watch', weight: 'whisper', isFalse: true, by: 'note', theme: 'official', title: "Constable's list of things pawned",
    text: "Item 14. Gent's silver watch, engraved inside the lid {uncle}, 'from his sister, who is always early'. Brought in by {suspect} on October 20th, which is the day AFTER. Would not say how it was come by. Would not take less than eight dollars. Cried when given nine.",
    shows: "{suspect} pawned my uncle's watch the day after he died",
  },
  {
    id: 'watch_clear', topic: 'betrayer', value: 'watch', weight: 'plain', by: 'person', title: "About the watch",
    text: "I was there when your uncle gave {suspect} that watch. It was the Sunday, at the gate. Your uncle said, 'Buy the boy some boots with it, and don't thank me, I shan't be needing the time.' So don't let anybody tell you it was stolen.",
    shows: "my uncle gave {suspect} the watch himself, which clears {suspectHim}",
  },
  {
    id: 'quarrel_note', topic: 'betrayer', value: 'quarrel', weight: 'whisper', isFalse: true, by: 'note', theme: 'villager', title: "Overheard, and written down",
    text: "For the record, as nobody else will do it. Thursday the 12th, outside the shop, {suspect} to old {uncle}, at the top of {suspectHis} voice: 'You have lied to me for eleven years, and I will see you pay for it.' And {uncle} said, quite quietly, 'I expect that you will.'\n\nA week later he was dead. I make no comment.",
    shows: "{suspect} threatened my uncle in the street a week before he died",
  },
  {
    id: 'quarrel_clear', topic: 'betrayer', value: 'quarrel', weight: 'plain', by: 'person', title: "About the quarrel",
    text: "That row with {suspect}? That was chess. They'd played by post for eleven years, between two houses you could throw a stone between. It turned out your uncle kept a book of openings in the pantry. {suspect} was wild. They'd made it up by the Friday.",
    shows: "the quarrel was over a game of chess, which clears {suspect}",
  },
  {
    id: 'letters_note', topic: 'betrayer', value: 'letters', weight: 'whisper', isFalse: true, by: 'note', theme: 'cult', title: "Envelopes, tied with green wool",
    text: "Thirty envelopes, empty, all directed to the chapel in the hand of {suspect}, one for the first of every month. The last is dated the first of October. Somebody has numbered them in the corner, and written on number thirty, 'Now we know when.'",
    shows: "{suspect} wrote to the chapel every month",
  },
  {
    id: 'letters_clear', topic: 'betrayer', value: 'letters', weight: 'plain', by: 'person', title: "About the letters",
    text: "Of course {suspect} wrote to the chapel. There's a sister in there, married in at nineteen, and they won't let her visit. It's birthdays and what the cat did. The chapel opens them, and one time somebody had corrected the spelling.",
    shows: "{suspect} was writing to a sister inside, which clears {suspectHim}",
  },
  {
    id: 'lie', topic: 'betrayer', value: 'lie', weight: 'whisper', isFalse: true, by: 'person', toldBy: 'betrayer', title: "What {betrayer} said about {suspect}",
    text: "I don't like to say this. Somebody told the chapel what your uncle was planning, and I've thought a lot about who. {suspect} was up there that week. I'm not accusing anyone. I just think that you ought to be careful what you say in front of {suspect}.",
    shows: "{betrayer} says that it was {suspect}",
  },
];

// ---------------------------------------------------------------------------
// Who else is of the blood
// ---------------------------------------------------------------------------

const HEIR: readonly Evidence[] = [
  {
    id: 'heir_note', topic: 'heir', value: 'heir', weight: 'whisper', by: 'note', theme: 'uncle', title: "{uncle}'s list of circles",
    text: "I have got the family trees down to nine sheets. Circles for those who belong to the sea. My sister. My sister's boy, a dot only, I will not press the pencil.\n\nAnd one more, on this island, that nobody has noticed. It comes down through a christening in 1931 that was entered under the wrong name, by a kind clergyman, on purpose. {heirHe} doesn't go to the chapel. I have seen {heirHim} sit on the sea wall with {heirHis} back to the water, like somebody ignoring a person across a room. I shall say nothing. It isn't mine to say.",
    shows: "somebody on the island is of the blood and hides it, and sits with {heirHis} back to the sea",
  },
  {
    id: 'heir_curio', topic: 'heir', value: 'heir', weight: 'plain', by: 'curio', looks: ['gravestone', 'bookshelf', 'altar_niche', 'mirror'], title: "The christening of 1931",
    text: "The entry has been scraped, and written over. Under the lamp you can read both. On top is the name the island knows. Underneath, crossed through by the same pen: 'Baptised this day a child of Pthahl, called Lydia by her neighbours, who asks that it be let alone.' And in the margin, much later, a grandchild has been added: {heir}.",
    shows: "{heir} is the grandchild of one who came out of the sea",
  },
  {
    id: 'heir_person', topic: 'heir', value: 'heir', weight: 'plain', by: 'person', title: "What was said about {heir}",
    text: "We used to dive for pennies off the ferry, when we were ten. {heir} went down once and stayed down. We'd run for a grown-up by the time {heir} came up again, with every penny, and laughing. It was eleven minutes. After that {heir} never swam again, and never said why.",
    shows: "{heir} once stayed under water for eleven minutes",
  },
];

// ---------------------------------------------------------------------------
// How the rite was spoiled
// ---------------------------------------------------------------------------

const SPOILING: readonly Evidence[] = [
  {
    id: 'sang_note', topic: 'spoiling', value: 'sang', weight: 'plain', by: 'note', theme: 'cult', title: "The choirmaster's complaint",
    text: "I will say this now that nobody can be cross with me. There was a tenor in the third row who ought not to have been there. I knew the voice. He used to sing in the kitchen with the tap running, and one heard it from the lane.\n\nAt the ninth line two hundred of us sang STAND, and he sang STILL, and held it. He held it a long time for a man of sixty-one. I have never been so angry. It was in tune.",
    shows: "my uncle stood in the third row and sang the true word, alone",
  },
  {
    id: 'sang_curio', topic: 'spoiling', value: 'sang', weight: 'plain', by: 'curio', looks: ['piano', 'altar_niche', 'mirror'], title: "Throat lozenges",
    text: "A tin of them, with four left, and a sheet in my uncle's hand marked up like a singer's: breaths, a slur, and over the ninth line, 'Don't be afraid of it. Louder than you think is polite.' He has drawn a small, bad picture of himself, with his mouth open.",
    shows: "my uncle rehearsed the ninth line to be sung aloud",
  },
  {
    id: 'sang_person', topic: 'spoiling', value: 'sang', weight: 'whisper', by: 'person', title: "What was heard from the lane",
    text: "You could hear them from my door, that night, all those voices. Then one of them went its own way. One old man's voice, cracked right down the middle. After that the bell rang, and it rang under the ground.",
    shows: "one voice went its own way on the night",
  },
  {
    id: 'printed_note', topic: 'spoiling', value: 'printed', weight: 'plain', by: 'note', theme: 'official', title: "Invoice, stamped PAID",
    text: "To {uncle}, Esq.\n\n200 hymn sheets, to match sample supplied.\nOld paper, at your request, from our stock of 1910.\nOne word altered in line nine, per your proof.\nTea stains: no charge, our Miss Bell did them, and she enjoyed it.\n\nWe hope that the surprise for your neighbours goes off well.",
    shows: "my uncle had two hundred false hymn sheets printed, with one word changed",
  },
  {
    id: 'printed_curio', topic: 'spoiling', value: 'printed', weight: 'plain', by: 'curio', looks: ['machine', 'map_table', 'bookshelf', 'writing_desk'], title: "Four pieces of type",
    text: "Lying where somebody has swept them together: A, N, D, and a T. Another T has been used as a paperweight for a single sheet, very brown, with a ring on it from a teacup. Hold it to the light and the watermark says 1910. The ninth line says STILL. So two hundred people opened their mouths that night, and every one of them sang what he had given them to sing.",
    shows: "the whole congregation sang my uncle's word, from sheets he had printed",
  },
  {
    id: 'printed_person', topic: 'spoiling', value: 'printed', weight: 'whisper', by: 'person', title: "What the cleaner noticed",
    text: "I used to clean at the chapel, Fridays. The week before it happened, all the hymn sheets were wrong. They looked right, but they didn't smell right. Old paper smells of mice, and those smelled of tea. I never said anything. Nobody ever asks the cleaner.",
    shows: "the hymn sheets in the chapel had been changed for others",
  },
  {
    id: 'salted_note', topic: 'spoiling', value: 'salted', weight: 'plain', by: 'note', theme: 'uncle', title: "{uncle}'s shopping",
    text: "Salt, 40 lbs. Told them I was curing a pig.\nTwo candles to each pound, melted in, so that it lies where it's put and doesn't blow about.\nGaloshes, in case of dew.\n\nWent up at three in the morning with the barrow. Raked back the turf round the altar, laid the Sign, all five branches, forty feet across, and raked it over again. It looks like a badly kept lawn. They'll be standing on it in their Sunday shoes, and won't know why their feet are cold.",
    shows: "my uncle laid the Elder Sign in salt under the turf, forty feet across",
  },
  {
    id: 'salted_curio', topic: 'spoiling', value: 'salted', weight: 'plain', by: 'curio', looks: ['cairn', 'loose_boards', 'well_head', 'machine'], title: "Sacks, and a wheelbarrow",
    text: "Eight empty sacks from the fish house, folded in the neat way of a man who has lived alone. There is candle grease in the seams. The barrow has turf in it, dried out, still green underneath. Nothing will grow where it has leaked; it has leaked in a line, and the line goes up the hill.",
    shows: "somebody wheeled forty pounds of salt up to the altar",
  },
  {
    id: 'salted_person', topic: 'spoiling', value: 'salted', weight: 'whisper', by: 'person', title: "What was the matter with their shoes",
    text: "The ones who came back down the hill all walked badly. I took the shoes off one of them. The soles of the feet were white, and dry, and cracked like an old plate. I've seen that on men who work with salt. I never saw it from standing in a field.",
    shows: "those who stood in the ring came back with salt burns on their feet",
  },
  {
    id: 'plaster_note', topic: 'spoiling', value: 'plaster', weight: 'plain', by: 'note', theme: 'uncle', title: "{uncle}'s diary: the borrowed Key",
    text: "The Gilmans have lent me their piece until Thursday, to 'clean'. I have made a mould. Plaster of Paris, lampblack, a little verdigris, and lard for the feel of it. It is a very good copy. I have put the two side by side on the table and gone out, and come in again, and had to pick them up to know.\n\nThe true one is never quite as cold as the room. That's the only difference. I have given them back the other.",
    shows: "my uncle gave the Order a plaster copy of one of the four pieces",
  },
  {
    id: 'plaster_curio', topic: 'spoiling', value: 'plaster', weight: 'plain', by: 'curio', looks: ['machine', 'strongbox', 'loose_boards', 'writing_desk'], title: "A mould, in two halves",
    text: "It is lined with lard, and has the shape in it of a broken piece of stone with a line across. Beside it are three failures, in different greens. He has labelled them, 'Too pretty.' 'Smells of soap.' 'Good, but I dropped it.' There is no fourth. The fourth went up the hill on a velvet cushion.",
    shows: "a copy was cast from one of the pieces, and the copy was used",
  },
  {
    id: 'plaster_person', topic: 'spoiling', value: 'plaster', weight: 'whisper', by: 'person', title: "What broke",
    text: "I heard about it from one who'd been up there. When the four families set their stones down, three of them rang. The fourth went 'tock', like a plant pot. Everybody heard it, and nobody liked to say. They'd started singing by then.",
    shows: "one of the four stones did not ring like the others",
  },
  {
    id: 'clock_note', topic: 'spoiling', value: 'clock', weight: 'plain', by: 'note', theme: 'uncle', title: "{uncle}, on punctuality",
    text: "The formula has to be finished on the turn of the tide. Not near it. On it. They set the hour by the chapel clock, and the chapel clock is wound on Saturdays by a man with a bad knee, who is grateful for help with the stairs.\n\nEleven minutes. I took them off a few at a time over the month. If I've done the sum right they will come to the end of the Long Name with the water already going the other way, and find themselves holding a door open against it.",
    shows: "my uncle put the chapel clock eleven minutes slow, so that they missed the tide",
  },
  {
    id: 'clock_curio', topic: 'spoiling', value: 'clock', weight: 'plain', by: 'curio', looks: ['grandfather_clock', 'machine', 'map_table'], title: "Eleven minutes",
    text: "The clock is going, and it is wrong. A card hangs inside the case with a column of dates in October, and beside each one a small subtraction: 2, 2, 3, 1, 3. He has added them up. Under the total he's written, 'Forgive me, Mr. Waite, you kept excellent time for forty years.'",
    shows: "somebody took eleven minutes off the clock during October",
  },
  {
    id: 'clock_person', topic: 'spoiling', value: 'clock', weight: 'whisper', by: 'person', title: "Why everyone was late",
    text: "All that month I was late for everything, or else the chapel was early. I thought it was me. I had my ears looked at. On the night itself I heard them strike one, and I had the kitchen clock in front of me, and it was eleven minutes past.",
    shows: "the chapel clock was eleven minutes slow on the night",
  },
  {
    id: 'spoiling_rumour', topic: 'spoiling', value: 'rumour', weight: 'whisper', isFalse: true, by: 'person', title: "How they say it was done",
    text: "Your uncle blew it up, is what I heard. He had dynamite from the quarry and he sat on it. There wasn't enough left to bury. What do you mean, there's a grave?",
    shows: "there is a story that he used dynamite, which does not fit with there being a grave",
  },
];

// ---------------------------------------------------------------------------
// The Hierophant
// ---------------------------------------------------------------------------

const WANT: readonly Evidence[] = [
  {
    id: 'wife_note', topic: 'want', value: 'wife', weight: 'plain', by: 'note', theme: 'cult', title: "Not for the pulpit",
    text: "Tabitha,\n\nYou went down on the ninth of March, 1961, in your blue coat, and you didn't look round, which I had asked you not to. I've preached for seventeen years on how glad I was.\n\nI have found the place in the book where it says how the two floors can be made one. They think that I'm doing it for them. I have your side of the wardrobe as you left it. I have been so tired of the stairs.\n\n{hierophantFirst}",
    shows: "{hierophantFirst} Marsh did it all to have his wife back",
  },
  {
    id: 'wife_curio', topic: 'want', value: 'wife', weight: 'whisper', by: 'curio', looks: ['portrait', 'mirror', 'piano', 'writing_desk'], title: "A blue coat, buttoned on a chair",
    text: "It has been brushed every week for years; the nap has gone at the shoulders. In the pocket there is a ferry ticket, a peppermint, and seventeen valentines, none of them opened. The writing on every one is the Hierophant's.",
    shows: "the Hierophant wrote his drowned wife a valentine every year",
  },
  {
    id: 'no_burials_note', topic: 'want', value: 'no_burials', weight: 'plain', by: 'note', theme: 'cult', title: "Sexton's account, winter of 1957",
    text: "Jan. 4. One, aged six.\nJan. 5. Two, aged four and nine.\nJan. 11. Three. The ground being like iron, {hierophantFirst} Marsh and I broke it with bars.\nJan. 12. One. His own.\n\nHe said to me over that one, 'I will not do this again. I will find out who is in charge and I will not do this again.' He was twenty-eight. He hadn't any religion to speak of until then.",
    shows: "{hierophantFirst} Marsh buried seven children in one week, and swore never to bury another",
  },
  {
    id: 'no_burials_curio', topic: 'want', value: 'no_burials', weight: 'whisper', by: 'curio', looks: ['gravestone', 'altar_niche', 'cairn'], title: "Seven small stones",
    text: "They are set in a row, and kept. Someone has gone on bringing things: marbles, a tin bus, a birthday candle for each year they would have been. The last candle is for twenty-seven. A robe has knelt here so often that there are two hollows in the ground.",
    shows: "a robed man went on keeping birthdays for seven dead children",
  },
  {
    id: 'excused_note', topic: 'want', value: 'excused', weight: 'plain', by: 'note', theme: 'cult', title: "To {uncle}, by hand, burn this",
    text: "You're the only one who will not be shocked. I do not believe a word of it. I haven't since about 1969. It is a thing that happened to somebody else, in a book, and I stand up on Sundays and two hundred people look at me as if I were a window.\n\nI can't stop it. You could. The vestry door sticks, but it's never locked. I will be looking the other way. I should take it as a great kindness if you'd be the one to be brave.\n\n{hierophantFirst}",
    shows: "{hierophantFirst} Marsh had lost his faith, and let my uncle in",
  },
  {
    id: 'excused_curio', topic: 'want', value: 'excused', weight: 'whisper', by: 'curio', looks: ['bookshelf', 'writing_desk', 'altar_niche', 'loose_boards'], title: "Behind the sermons",
    text: "Two rows of sermons, bound in green. Behind them are thirty-one library books about the coast of Brittany, a phrase book, and a boat timetable with a Tuesday ringed. The bookmark in the phrase book is at 'I am travelling alone.'",
    shows: "the Hierophant had been planning to run away to France",
  },
  {
    id: 'thanked_note', topic: 'want', value: 'thanked', weight: 'plain', by: 'note', theme: 'cult', title: "Remarks for the unveiling",
    text: "My friends, I did not seek this. (Pause.) When they carve the four names over the gate, and I'm told that there is room for a fifth, (pause; look down) let it be cut no deeper than the others.\n\n(If they do not stand up at this point, go on to the roof fund.)\n\nAsk Waite whether the statue need be so wet.",
    shows: "{hierophantFirst} Marsh wanted to be thanked, and had written the speech",
  },
  {
    id: 'thanked_curio', topic: 'want', value: 'thanked', weight: 'whisper', by: 'curio', looks: ['idol', 'portrait', 'mirror', 'ship_bell'], title: "A small statue",
    text: "It is a good likeness of a bearded man, in green stone, holding up one hand. Whoever made it has done the robe beautifully and not known what to do about the feet. The plinth says WHO OPENED THE DOOR. There's a bill underneath, addressed to himself.",
    shows: "the Hierophant ordered a statue of himself, in advance",
  },
];

const FATE: readonly Evidence[] = [
  {
    id: 'gate_note', topic: 'fate', value: 'gate', weight: 'plain', by: 'note', theme: 'warning', title: "Chalked on a door at the foot of the hill",
    text: "HE IS STILL IN IT. I WENT UP AND ASKED. IT WAS HIS VOICE, ONLY FROM A LONG WAY IN. HE SAID HE COULD SEE ALL OF THE YEARS AT ONCE AND WOULD I PLEASE SEND SOMEBODY. HE IS COUNTING SO AS NOT TO SCREAM. HE HAD GOT TO FOUR HUNDRED THOUSAND.",
    shows: "{hierophantFirst} Marsh is alive in the gate, and knows it",
  },
  {
    id: 'gate_curio', topic: 'fate', value: 'gate', weight: 'whisper', by: 'curio', looks: ['mirror', 'ship_bell', 'cairn', 'idol'], title: "Numbers",
    text: "If you put your ear to it you can hear a man counting. He's hoarse, and takes care over each one. When you say 'Hello?' there is a silence, and then, very quickly, as though he had been afraid of losing his place, he goes on.",
    shows: "a man can be heard counting, a long way off",
  },
  {
    id: 'gate_person', topic: 'fate', value: 'gate', weight: 'plain', by: 'person', title: "Who is in the gate",
    text: "Marsh is in there, all of him. I went up on the third day to spit at him, and he thanked me for coming. He asked what the weather was like. I've hated that man for twenty years, and I stood there and told him about the weather.",
    shows: "{hierophantFirst} Marsh can speak from inside the gate, and asks about the weather",
  },
  {
    id: 'drowned_note', topic: 'fate', value: 'drowned', weight: 'plain', by: 'note', theme: 'official', title: "Doctor's note, not filed",
    text: "Male, about fifty, well nourished, in a green robe. Brought in on a hurdle the evening of the EIGHTEENTH, with his heart stopped. That's the night before. {hierophantFirst} Marsh, and no doubt of it, I set that wrist myself in 1940.\n\nThey told me that he had to be there, and was going to be there, and they took him away again sitting up in a chair. So whatever stood in the ring the next night in that robe, and sang, I'd been holding its cold hand twenty-six hours before.",
    shows: "{hierophantFirst} Marsh died the night BEFORE the rite; the thing in the gate only wears his robe",
  },
  {
    id: 'drowned_curio', topic: 'fate', value: 'drowned', weight: 'whisper', by: 'curio', looks: ['tide_pool', 'gravestone', 'trapdoor', 'well_head'], title: "His spectacles",
    text: "Gold-rimmed, folded, in a case with H. MARSH in it. A set of false teeth. A truss. They've been put by tidily, with a card: 'Will not be wanted for the service.' There is a lock of grey hair tied with a black ribbon, the way one keeps the hair of the dead.",
    shows: "the Hierophant's spectacles and a mourning lock were put away before the service",
  },
  {
    id: 'drowned_person', topic: 'fate', value: 'drowned', weight: 'plain', by: 'person', title: "Who is in the gate",
    text: "That isn't Marsh up there. I helped to lay Marsh out on the Wednesday. His heart gave way on the vestry stairs. They propped him in his chair and sang round him all night. By morning something had got up and put his hat on.",
    shows: "{hierophantFirst} Marsh was already dead; something else got up in his place",
  },
  {
    id: 'walking_note', topic: 'fate', value: 'walking', weight: 'plain', by: 'note', theme: 'villager', title: "Left for the milk",
    text: "Two pints, and don't be frightened if there's a man in the lane. He comes by at dusk, in a green dressing gown it looks like, with grass on it. He says good evening. He asks if this is the way to the chapel, and I say yes, and he thanks me and goes off the other way.\n\nHe has no shadow on one side. I've started leaving the porch lamp on for him. He was always a gentleman to me.",
    shows: "{hierophantFirst} Marsh got out of the gate, and wanders the lanes at dusk asking his way",
  },
  {
    id: 'walking_curio', topic: 'fate', value: 'walking', weight: 'whisper', by: 'curio', looks: ['cairn', 'well_head', 'gravestone', 'loose_boards'], title: "Bare footprints",
    text: "A man's, long and narrow. They come from the direction of the hill, stop here for some time, and go round and round. He's sat down. There's a green thread on a nail. Then he has gone on, and for the next eleven steps there is only a left foot.",
    shows: "a barefoot man in green has been wandering about, and is not always all there",
  },
  {
    id: 'walking_person', topic: 'fate', value: 'walking', weight: 'plain', by: 'person', title: "Who is in the gate",
    text: "There's something in the gate, but Marsh isn't in it now. I met him on the road by the Four Corners, in his robe. He asked me what day it was. I told him, and he said, 'Still?' Then he took his hat off to me and he hadn't got a hat.",
    shows: "{hierophantFirst} Marsh has been met on the road, asking what day it is",
  },
  {
    id: 'cellar_note', topic: 'fate', value: 'cellar', weight: 'plain', by: 'note', theme: 'villager', title: "A week's meals",
    text: "Mon. Soup. Fed him with a spoon.\nTues. Soup. He asked for the bandage off and I said not yet.\nWeds. He knows me now. He asked if it worked.\nThurs. Fish, no bones. He asked again.\nFri. Told him. He has not said anything since, only held on to my sleeve.\n\nNobody is to know that he's down there. They would tear him to bits, and I'm not saying they'd be wrong. He weighs about as much as a coat.",
    shows: "{hierophantFirst} Marsh is alive, blind, and being hidden in somebody's cellar",
  },
  {
    id: 'cellar_curio', topic: 'fate', value: 'cellar', weight: 'whisper', by: 'curio', looks: ['trapdoor', 'loose_boards', 'well_head'], title: "Somebody has been living here",
    text: "A mattress, a bucket with a lid, a bowl licked clean. The walls are written on as high as a sitting man can reach, over and over, without lines, the way the blind write: I ASK PARDON. I ASK PARDON. The mattress is still warm. Whoever moved him heard you on the road.",
    shows: "a blind man who asks pardon was kept hidden, and has been moved",
  },
  {
    id: 'cellar_person', topic: 'fate', value: 'cellar', weight: 'plain', by: 'person', title: "Who is in the gate",
    text: "What's in the gate is what he called up. Marsh himself came down that hill on his hands and knees with his eyes burned out. Somebody took him in. I know because I sold them the bandages, and I won't say who, so don't ask me.",
    shows: "{hierophantFirst} Marsh came down from the hill blinded, and somebody took him in",
  },
  {
    id: 'sea_note', topic: 'fate', value: 'sea', weight: 'plain', by: 'note', theme: 'cult', title: "A letter, still wet",
    text: "Dear friends,\n\nI am quite well. It was a surprise to all of us. I had always imagined it as a city, and it is more like being forgiven for something by a very large number of people at once. I find that I can't be sorry, although I remember that I ought to be.\n\nWhat I left standing in the gate was only the part that was afraid. I would not go near it.\n\nThe ink's a trouble. Come when you like.\n\nH. M.",
    shows: "{hierophantFirst} Marsh went down to the sea, and left something of himself behind in the gate",
  },
  {
    id: 'sea_curio', topic: 'fate', value: 'sea', weight: 'whisper', by: 'curio', looks: ['tide_pool', 'ship_wheel', 'altar_niche'], title: "A robe, folded",
    text: "Sea-green, with the gold thread at the cuffs, laid just above the tide line with a stone on it to keep it from blowing away. The shoes are side by side. One lace has been undone and one has been bitten through, by someone whose fingers were no longer any good for laces.",
    shows: "the Hierophant undressed at the tide line and went in",
  },
  {
    id: 'sea_person', topic: 'fate', value: 'sea', weight: 'plain', by: 'person', title: "Who is in the gate",
    text: "I was on the slip that night. Marsh came down past me with half his robe on fire, and he was crying like a boy who's been let off school. He walked straight in. I counted to a thousand. Whatever's up in the gate, he'd stepped out of it like a pair of trousers.",
    shows: "{hierophantFirst} Marsh walked into the sea on the night, and did not come up",
  },
  {
    id: 'fate_rumour', topic: 'fate', value: 'rumour', weight: 'whisper', isFalse: true, by: 'person', title: "What became of Marsh",
    text: "Marsh got away on the last ferry with the roof fund. That's what I'd have done. Two hundred and twelve dollars and a clean collar. You mark my words, he's in Florida.",
    shows: "there is a story that he is in Florida with the roof fund",
  },
];

// ---------------------------------------------------------------------------
// What the uncle meant his nephew to do
// ---------------------------------------------------------------------------

const HOPE: readonly Evidence[] = [
  {
    id: 'finish_note', topic: 'hope', value: 'finish', weight: 'plain', by: 'note', theme: 'uncle', title: "{uncle} to {librarian}, unsent",
    text: "You ask if I have the right to send for him. I haven't. I've gone over it as one goes over a sum that keeps coming out to the same ugly number. If I fail there is one man living who can shut it, and he sells insurance or something of the kind, and he doesn't know my face.\n\nHe will do it. I'm quite sure. When he was four and we'd carried him up the beach, he went straight back down for the other shoe.",
    shows: "my uncle meant me to finish it, and never doubted that I would",
  },
  {
    id: 'finish_curio', topic: 'hope', value: 'finish', weight: 'whisper', by: 'curio', looks: ['portrait', 'writing_desk', 'bookshelf', 'strongbox'], title: "One small shoe",
    text: "A child's sandal, for a left foot, white with salt. The luggage label tied to the strap says, 'He went back for the other one. Remember this when you are discouraged.'",
    shows: "my uncle kept my shoe, as proof that I finish things",
  },
  {
    id: 'stay_away_note', topic: 'hope', value: 'stay_away', weight: 'plain', by: 'note', theme: 'uncle', title: "Instructions in the event of my death",
    text: "1. My books to {librarian}, except the one in the bread bin, which is to be burned.\n2. No flowers.\n3. My nephew is NOT to be told. No notice, no letter, no key. Not if the roof is coming in. If I have got it wrong then the island is lost, and that is a pity, but they'll have had to manage without him. I'm not having that boy fetched back twice.\n\nI want this one read out loud.",
    shows: "my uncle left orders that I was never to be sent for",
  },
  {
    id: 'stay_away_curio', topic: 'hope', value: 'stay_away', weight: 'whisper', by: 'curio', looks: ['strongbox', 'loose_boards', 'grandfather_clock', 'machine'], title: "A saucer of ash",
    text: "He had been cutting my address out of things. Envelopes, a school report, the back of a photograph; each with a neat small window in it. The cuttings themselves are ash in a saucer. He'd missed one. Someone else had found it, and underlined it.",
    shows: "my uncle destroyed every copy of my address but one",
  },
  {
    id: 'choose_note', topic: 'hope', value: 'choose', weight: 'plain', by: 'note', theme: 'uncle', title: "Two envelopes",
    text: "I've left the boy two envelopes. In one there's all I know about the seal. In the other is a hundred dollars, and a ticket for the ferry, any Thursday, with my love. I have tried for a week to write a covering letter that doesn't lean on the scale. This is the ninth.\n\nAll it says now is: 'Either would be all right with me.' I find it's true, too. That surprised me.",
    shows: "my uncle left me both a way to finish and a way to go, and would have been content with either",
  },
  {
    id: 'choose_curio', topic: 'hope', value: 'choose', weight: 'whisper', by: 'curio', looks: ['writing_desk', 'strongbox', 'bookshelf', 'portrait'], title: "The second envelope",
    text: "A hundred dollars in fives, and a ferry ticket, open dated. He's pinned a note to it. 'In case you've a wife, or a dog.' It has been behind here all this time, and whoever sent you the other one never mentioned it.",
    shows: "somebody kept back the money and ticket my uncle left for me",
  },
  {
    id: 'remain_note', topic: 'hope', value: 'remain', weight: 'plain', by: 'note', theme: 'uncle', title: "{uncle}, on housekeeping",
    text: "A shut gate is not a wall. Somebody has to live beside it. It was the Aldens, before the chapel came, and before that people whose name for it I can't write down. They'd see to the stones, and keep the marks fresh over the doors. It's hardly any work. It wants one person who can hear it and isn't tempted.\n\nThe kitchen gets the morning sun. I've had the chimney swept. I don't suppose he'd care for it. But I have had the chimney swept.",
    shows: "my uncle hoped that I would stay, and keep watch after him",
  },
  {
    id: 'remain_curio', topic: 'hope', value: 'remain', weight: 'whisper', by: 'curio', looks: ['map_table', 'grandfather_clock', 'machine', 'mirror'], title: "The watch bill",
    text: "A long list of names and years, in many hands, back to a mark like a bird's foot. Everybody who has kept the ring. My uncle is last, 1948 to a dash. Below him he has ruled one more line, and pencilled in a pair of initials, and they're mine, with a question mark so light that he must have been embarrassed.",
    shows: "my uncle had pencilled me in as the next keeper of the stones",
  },
];

export const EVIDENCE: readonly Evidence[] = [...BETRAYER, ...HEIR, ...SPOILING, ...WANT, ...FATE, ...HOPE];

// ---------------------------------------------------------------------------
// The page in the journal
// ---------------------------------------------------------------------------

export const BELIEF_PAGE_TITLE = "What I believe";
export const BELIEF_PAGE_OPENING = "I have started to put it together. I am a stranger here, and people have reasons for what they tell me, so I am writing down what each thing rests on.";

/** The heading for each question, and what is said while the evidence disagrees or is thin. */
export const TOPIC_HEADINGS: Record<TruthTopic, { heading: string; unsure: string }> = {
  betrayer: { heading: "Who told the chapel about my uncle", unsure: "Somebody did. I cannot say who yet." },
  heir: { heading: "Who else is of the blood", unsure: "There is somebody. I do not know who." },
  spoiling: { heading: "How my uncle spoiled the ceremony", unsure: "I have heard more than one account." },
  want: { heading: "What the Hierophant wanted", unsure: "I have only a hint of it." },
  fate: { heading: "What became of the Hierophant", unsure: "I have been told different things." },
  hope: { heading: "What my uncle wanted from me", unsure: "I am still guessing." },
};
/** Between two names, when the evidence is even. {one} {other} */
export const BETWEEN_TWO = "It was {one}, or it was {other}. They cannot both have done it.";

/** The conclusion, once there is enough to rest it on. The betrayer's are by motive. */
export const CONCLUSIONS = {
  betrayer: {
    fear: "It was {betrayer}. The chapel threatened the children, and {betrayerHe} gave them my uncle instead.",
    faith: "It was {betrayer}. {betrayerHe} had been standing outside in the cold listening to them sing, and they asked {betrayerHim} in.",
    money: "It was {betrayer}, for five hundred and fifty dollars and a garden.",
    love: "It was {betrayer}. There was someone in the water, and the chapel promised them back.",
    blood: "It was {betrayer}, who is of the blood, and was told that somebody would hold the door.",
  } satisfies Record<MotiveId, string>,
  suspect: "It looks like {suspect}. I do not like how neatly it fits.",
  heir: "It is {heir}. I do not think that {heirHe} has told anyone.",
  spoiling: {
    sang: "He stood among them and sang the true word, alone, at the top of his voice.",
    printed: "He had the hymn sheets printed again with one word changed, so that all of them sang it for him.",
    salted: "He laid the Elder Sign in salt under the grass, and they stood on it.",
    plaster: "He gave them a copy of one of the four stones, made of plaster.",
    clock: "He put the chapel clock back eleven minutes, so that they came to the end after the tide had turned.",
  } satisfies Record<SpoilingId, string>,
  want: {
    wife: "He wanted his wife. The rest was arithmetic.",
    no_burials: "He had buried seven children in a week, and meant never to do it again.",
    excused: "He wanted somebody to stop him. He had left the door unlocked.",
    thanked: "He wanted to be thanked for it.",
  } satisfies Record<WantId, string>,
  fate: {
    gate: "He is in the gate, alive, and he knows where he is.",
    drowned: "He was dead before it began. Something else is wearing his robe.",
    walking: "He got out. He walks about the lanes at dusk and does not know that it is over.",
    cellar: "He is alive, and blind, and somebody is hiding him.",
    sea: "He went into the sea that night, and left the frightened part of himself behind in the gate.",
  } satisfies Record<FateId, string>,
  hope: {
    finish: "He meant me to finish it.",
    stay_away: "He meant me never to come. Somebody sent for me against his orders.",
    choose: "He left it to me, and meant it.",
    remain: "He hoped that I would stay on after it was done.",
  } satisfies Record<HopeId, string>,
} as const;

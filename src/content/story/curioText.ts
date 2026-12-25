/**
 * What the player notices about things that turn out to mean nothing in particular. Each is
 * used at most once in a game. Now and then there is something small to be had from it.
 */
import type { CurioLook } from '../../world/types';
import type { Effect } from './sceneTypes';

export interface CurioRemark {
  text: string;
  effects?: readonly Effect[];
}

export const CURIO_NAMES: Record<CurioLook, string> = {
  portrait: "A portrait", mirror: "A mirror", bookshelf: "A shelf of books", writing_desk: "A writing desk", map_table: "A table of maps",
  piano: "A piano", grandfather_clock: "A tall clock", strongbox: "A strongbox", loose_boards: "Loose boards", trapdoor: "A trapdoor",
  lever: "A lever", machine: "A machine", ship_wheel: "A ship's wheel", ship_bell: "A ship's bell", idol: "A green stone figure",
  altar_niche: "A niche in the wall", tide_pool: "A tide pool", gravestone: "A gravestone", well_head: "A well", cairn: "A heap of stones",
};

export const CURIO_REMARKS: Record<CurioLook, readonly CurioRemark[]> = {
  portrait: [
    { text: "A man in a stiff collar, with a dog. The dog has been painted by somebody who knew it well. The man was done in a hurry, afterwards." },
    { text: "Four sisters in white, in order of height. The painter has given three of them eyelids." },
    { text: "She's looking a little to the left of you. You move to the left. She isn't looking there, either." },
    { text: "It has been hung very low. After a moment you see why. It was hung for a child, to say good night to." },
    { text: "Somebody has put a bandage over the eyes of this one. It's a proper bandage, with a safety pin." },
    { text: "The Commissioner of Roads, 1922. His hand is resting on a map of the island, over a road that was never built." },
    { text: "The frame is much too good for the picture. When you tilt it, a folded five-dollar bill slides out, and a pressed violet.", effects: [{ does: 'sanity', by: 2 }] },
    { text: "Newly-weds on the ferry, screwing up their eyes. Someone has inked a small neat arrow over the bride, and has written 'Me!!'", effects: [{ does: 'sanity', by: 2 }] },
    { text: "It's a very old lady in black, with one hand on a globe. Her thumb covers this island. It covers a fair piece of the sea round it as well." },
  ],
  mirror: [
    { text: "It has been turned to the wall. You turn it round. It's only you, and you need a shave. You turn it back." },
    { text: "The silver's gone, except for a patch the size of an egg. You have to choose which part of yourself to look at." },
    { text: "In the glass the room is tidy. You look over your shoulder at the mess, and then back. You decide that it's the angle.", effects: [{ does: 'sanity', by: -2 }] },
    { text: "Somebody has written on it in soap, from the inside of the steam: BACK SOON." },
    { text: "Round the edge there are postcards from Boston. Every one of them says that Boston is very loud, and asks after a cat." },
    { text: "You breathe on it, and a child's drawing of a house comes up. It has smoke, and a sun, and five people. When it fades you breathe on it again.", effects: [{ does: 'sanity', by: 2 }] },
    { text: "It's been painted over with green gloss, by someone who took the trouble to do two coats." },
    { text: "There are fourteen strips of sticking plaster over the glass. They're in the positions where a tall man's face would come." },
  ],
  bookshelf: [
    { text: "Almanacs, 1900 to 1950. Someone has gone through and corrected the tides." },
    { text: "A full set of Dickens, uncut. A cookery book that falls open at toffee.", effects: [{ does: 'sanity', by: 1 }] },
    { text: "All of these have been shelved with their backs to the wall. You pull one out. It's a book about birds. They're all books about birds." },
    { text: "The library stamp says 1931, and there is a fine of two cents a day. You work it out. It comes to more than the book." },
    { text: "Behind the encyclopedia there's half a bottle of something, and a glass, and a second glass.", effects: [{ does: 'give', item: 'whiskey' }] },
    { text: "Detective stories. In every one of them a reader has written the murderer's name on the first page. In the last it says, 'I don't know.'" },
    { text: "'Marine Molluscs of the Atlantic Shore', volume two. There's a table reservation for its bookmark, for eight o'clock, for two." },
  ],
  writing_desk: [
    { text: "A letter that has been begun eleven times. 'Dear Ruth, You will think it odd.' 'Dear Ruth, It is very hard.' 'Ruth.'" },
    { text: "The blotter has kept everything. In the mirror writing you make out 'seventeen yards of the blue', and 'not in front of him'." },
    { text: "There is a secret drawer. It isn't very secret. It has a spare key to the other drawer in it." },
    { text: "The pen has been left in the ink so long that the inkwell has grown up round it, like a tree round a railing." },
    { text: "Receipts on a spike. Lamp oil; lamp oil; a hat; lamp oil. The hat was sent back." },
    { text: "A row of pencils, sharpened to a length. There is one candle, unused, laid beside them as if it were a pencil too.", effects: [{ does: 'give', item: 'candle' }] },
    { text: "Forty Christmas cards, addressed and stamped, for a Christmas that has not come yet." },
  ],
  map_table: [
    { text: "The island is drawn a good half-mile west of where you left it. In the margin, in pencil: 'It does this.'" },
    { text: "A chart with a coffee ring on it. The next printing has reproduced the ring as a shoal. There are ships' logs that steer round it." },
    { text: "It's the sea bed, in brown ink, with soundings. There are streets. The surveyor has marked them 'coral?', and underlined the question mark." },
    { text: "Three pins in a map of the mainland, joined by red wool. They're all of them dentists." },
    { text: "Somebody has been marking off walks to take with a dog. There are twenty-six. The last crosses, very lightly, all the others." },
    { text: "Rolled up in the corner is a treasure map, in crayon. You follow it. Four paces, and look under the lid.", effects: [{ does: 'give', item: 'matches' }] },
  ],
  piano: [
    { text: "The damp's got into it. Every key plays, but each of them plays something else." },
    { text: "'Für Elise', open at the second page. On the hard bar a teacher has pencilled 'Slowly!!' and then a date, and another, and another." },
    { text: "You play a chord, softly. Something in the room rings with it, that isn't the piano." },
    { text: "One of the keys has been painted black. It's the only one that's in tune." },
    { text: "There's a nest of mice in the bass. They're asleep, in a row, on a strip of felt, and their breathing just stirs the strings.", effects: [{ does: 'sanity', by: 3 }] },
  ],
  grandfather_clock: [
    { text: "The dial has thirteen hours on it, and it's stopped at the last. A label on the pendulum says 'Kindly do not start. She will only ask what time it is.'" },
    { text: "There are thirteen hours, and a painted moon. The moon is new. It has been new for so long that a spider's web has joined it to the hour hand." },
    { text: "It's going. Somebody has been winding this clock every eight days. The dust in front of it hasn't been stepped in." },
    { text: "It strikes thirteen as you come up to it, and then, after a moment, one more, as if to say that it had been speaking generally." },
    { text: "Inside the case, on the weights, a family has measured its children. The smallest ones never got as far as the first weight." },
    { text: "The maker's name is Waite, and the motto is PERHAPS." },
  ],
  strongbox: [
    { text: "It isn't locked. There's another strongbox inside. That isn't locked either. You stop at the fourth, which is empty, and rather sweet.", effects: [{ does: 'sanity', by: 1 }] },
    { text: "It's full of teeth. They're milk teeth, each in an envelope, with a name and a date and what the fairy paid." },
    { text: "A will, leaving everything to 'whoever comes first'. It's been witnessed twice by the same person." },
    { text: "Somebody has forced it. They took the money, and left a note to say that they'd taken it, and how much, and that they were sorry." },
    { text: "Seventy keys on a ring, all of them labelled. 'Not this.' 'Nor this.' 'Front door, old house.' 'Not this.'" },
    { text: "There are bandages in it, rolled by an expert, and a card from the Red Cross in 1943.", effects: [{ does: 'give', item: 'bandage' }] },
    { text: "Bearer bonds in a cannery that shut in 1910. They'd make a nice wallpaper." },
    { text: "It's lined with velvet, for something about as long as your arm. It has worn a dent in the velvet by moving." },
    { text: "The lock clicks open to your own birthday. You try your birthday because everybody does. So it must have been chosen by somebody who knew that." , effects: [{ does: 'sanity', by: -3 }] },
  ],
  loose_boards: [
    { text: "Under it there's a tin soldier, three marbles, and a list of people who are not allowed to join." },
    { text: "There's nothing underneath but dry earth, and a smell of apples." },
    { text: "Somebody had a good hiding place here. They'd lined it with newspaper. The headline is about the price of coal." },
    { text: "One of the nails is new. You get it up. There are more under there, wrapped in a rag against the damp.", effects: [{ does: 'give', item: 'nails', count: 6 }] },
    { text: "You put your ear down. It's only the wind going by, underneath. It goes by, and then it comes back." },
    { text: "A cat has been living under here. She has gone out by the other side, with dignity, before you've got the board up." },
    { text: "A bottle, corked, with a message in it. It says, 'Please ignore the previous message.'" },
    { text: "The underside has been written on. 'Laid by J. Waite and his boy, 4 June 1911. Hot. Boy has gone to swim.'" },
    { text: "Somebody has buried a pair of dancing shoes, with care, wrapped in a good tablecloth." },
    { text: "There's a jam jar here, full of pennies, and a piece of card: BICYCLE.", effects: [{ does: 'sanity', by: 1 }] },
    { text: "You find a candle end and a playing card. It's the nine of cups, which isn't a card you'd have thought was in the pack.", effects: [{ does: 'give', item: 'candle' }] },
    { text: "The joists have been gnawed, a long time ago, by something with a broad flat bite. It gave up. You can see where it had begun to get tired." },
  ],
  trapdoor: [
    { text: "It opens on a hole the depth of your forearm. Somebody began a cellar here, one weekend, and thought about it on the Monday." },
    { text: "It's bolted from above, with three bolts. They've been greased. Below it there's quite an ordinary coal hole, and one chair." },
    { text: "You lift it. Cold air, and the sea, a long way down, breathing in its sleep. You lower it again as you'd close the door on somebody sleeping." },
    { text: "The ring comes away in your hand. That's that, then." },
    { text: "Preserves, put down in 1974. The pears look like something in a museum, but the plums have kept.", effects: [{ does: 'give', item: 'preserves' }] },
    { text: "Chalked on the underside is a sum in long division. The answer has been wrong for twenty years and someone has just corrected it." },
    { text: "There are four steps down, and then water, perfectly clear. The fifth step is there too. So is the sixth. You could go on counting." , effects: [{ does: 'sanity', by: -2 }] },
    { text: "A dog's bed, a dog's bowl, and a dog's gas mask." },
  ],
  lever: [
    { text: "You pull it. A bell rings, a long way off. You wait for a while to see if anyone will come. Nobody does, and you're sorry you did it." },
    { text: "It has three positions. They've been marked ON, OFF, and MORE." },
    { text: "The linkage has rusted through. It moves as easily as a spoon in tea." },
    { text: "DO NOT, says the enamel plate, and then a piece of the enamel has come off." },
    { text: "You pull it, and all the pigeons go up from the roof at once. It may have been a coincidence. You leave it alone after that." },
    { text: "The handle's been bound with leather, for somebody with arthritis. It has been rebound for the left hand." },
  ],
  machine: [
    { text: "It takes in rope at one end and gives it out at the other. As far as you can tell that's all it does. It must have been a great comfort to somebody." },
    { text: "There's a dial, and the needle's at DAMP. There's nowhere for it to go beyond DAMP." },
    { text: "Patent applied for, 1889, by a Mr. Gilman, for the Purification of Brine by Music. You turn the crank a little. It's 'Abide with Me'." },
    { text: "Someone's been mending it. The spanner's still on the nut, and the tea's still in the cup, with a skin on it.", effects: [{ does: 'give', item: 'scrap_metal', count: 2 }] },
    { text: "A pump, and it's still primed. You give it one stroke, and it answers with a cupful of clear cold water, and a small surprised fish." },
    { text: "The belt has perished, and it's been replaced with a dressing-gown cord. It has worked like that for thirty years." },
    { text: "It's warm. You feel all round it for a wire. There isn't one." , effects: [{ does: 'sanity', by: -2 }] },
  ],
  ship_wheel: [
    { text: "The king spoke has been wrapped with cord, so that a man could find it in the dark. Your hand finds it." },
    { text: "ELIZA, 1861. Some child has carved a second name under it, and been stopped at the second letter." },
    { text: "You spin it. It goes round for a surprisingly long time, and it stops at the same place, however you spin it. The place is north-east." },
  ],
  ship_bell: [
    { text: "It says GRATITUDE, OF SALEM. Somebody uses it to call the children in; there's a skipping rope on the cord." },
    { text: "The clapper's been wound in flannel. You unwind it, and think, and wind it up again." },
    { text: "Rung in fog, says the card, for those still out. There's a column of dates, and a tick beside each one, down to the last. That hasn't got a tick." },
    { text: "It's got a crack in it. It says 'tuck'. A jackdaw on the roof says 'tuck' as well." },
    { text: "Upside down in here a wasp has built a nest like a paper lantern, and gone away and left it. It is the most beautiful thing that you've seen all day.", effects: [{ does: 'sanity', by: 3 }] },
    { text: "The rope's been cut off just above where a tall man could reach." },
  ],
  idol: [
    { text: "It squats. It has its hands folded over its stomach, like somebody's aunt after lunch. You prefer not to look at where the face is." , effects: [{ does: 'sanity', by: -3 }] },
    { text: "It's soapstone, greenish, and a little greasy. Somebody has knitted it a hat." },
    { text: "It weighs less than it should. When you put it down again it does so a moment before you do." , effects: [{ does: 'sanity', by: -2 }] },
    { text: "The base has been used for cracking nuts. There are shells all round. You'd not have dared, but you're glad that somebody did.", effects: [{ does: 'sanity', by: 2 }] },
    { text: "MADE IN BIRMINGHAM, it says underneath, for export." },
    { text: "It's worn smooth in just one place, at the height that a kneeling person's forehead would come to." },
  ],
  altar_niche: [
    { text: "The green figure in here has been given a saucer of milk. It's fresh, and it's half drunk. There's a very small white feather on the edge of the saucer." },
    { text: "There was a saint here once. You can see his outline round the squat green thing that's there now. It doesn't fill it. Someone still leaves a night-light, and you think that it's for the saint.", effects: [{ does: 'sanity', by: 2 }] },
    { text: "There are slips of paper folded small under the figure's feet. You read one. 'Let it be a girl.' You put it back where it was, as near as you can judge." },
    { text: "It's been scrubbed with sand, a long time and by somebody angry. You can still read the last word, which is WAITING." },
    { text: "A pinch of salt, in a scallop shell. You take what's there. You think that it was left out for whoever should need it.", effects: [{ does: 'give', item: 'salt' }] },
    { text: "The figure's been turned to the wall, like a child who has been rude at table. Whoever did it has dusted it since." },
  ],
  // The model always shows a pale face and a hand under the water.
  tide_pool: [
    { text: "The anemones have closed round the pale thing at the bottom. You wait, and after a minute or two they decide that you're a rock, and open. It's a face. It's the size of your own, and it looks well rested.", effects: [{ does: 'sanity', by: -3 }] },
    { text: "There's a hand down there, palm up, with a crab sitting in it. The fingers are bent a little, so that it shan't fall out.", effects: [{ does: 'sanity', by: 2 }] },
    { text: "You take the face for your own reflection, and put up a hand to your hat. It hasn't got a hat.", effects: [{ does: 'sanity', by: -4 }] },
    { text: "It's a woman's face, asleep. Somebody comes here. They've set white shells along the edge of the pool, on the side where her pillow would be." },
    { text: "Your uncle wrote that he'd like to have shown you the tide pools. You wonder if he'd have said good morning to this one. You do it for him, and one of the fingers lifts.", effects: [{ does: 'sanity', by: 3 }] },
    { text: "The lips are moving. You get down on your elbows, and put your ear almost to the water. It is the shipping forecast." },
  ],
  gravestone: [
    { text: "CAPT. ELI WAITE, LOST WITH ALL HANDS. Under that, in newer letters: RETURNED. Under that: LOST AGAIN." },
    { text: "Three wives, one stone. The first has a poem. The second has a line. The third has a full stop." },
    { text: "SHE DID WHAT SHE COULD. It is the only stone here that anybody has planted a flower on." },
    { text: "An infant, unnamed, one day. The moss has been picked out of the letters with a pin, and it was done this year." },
    { text: "The date of death hasn't been filled in. There's a ladder against the wall and a chisel in the grass." },
    { text: "GONE FISHING. You laugh aloud, and then look round to see if you've been heard.", effects: [{ does: 'sanity', by: 2 }] },
    { text: "It leans. It's leaning away from its neighbour, whose name is the same." },
    { text: "Somebody has left a glass of beer. It's flat. There are eleven rings on the stone from other glasses." },
    { text: "The carver ran out of room, and has had to put the last two letters of ETERNITY round the side." },
    { text: "A dog. FAITHFUL, 1933 TO 1947. The collar's nailed on. When the wind gets up it rings.", effects: [{ does: 'sanity', by: 1 }] },
    { text: "'She walked into the sea of her own accord and is not to be pitied.' Under it, scratched with a nail: 'I pity her.'" },
    { text: "The name's been cut off, and the stone turned round and used again. The second name's been cut off as well." },
    { text: "There's a bell on a wire that goes down into the earth. You trace it with one finger. You're careful not to pull." , effects: [{ does: 'sanity', by: -2 }] },
    { text: "SEVEN CHILDREN OF THIS PARISH, WINTER 1957. There's no more than that. The grass has been cut with scissors." },
  ],
  well_head: [
    { text: "You drop a pebble. You count eight, and give up, and have walked away from it a good distance before you hear the splash." },
    { text: "It's been filled in, with great determination, up to the brim: stones, bedsteads, a pram, and concrete over all of it." },
    { text: "WISH, says the board. The pennies are still down there. Among them, looking up, is one silver dollar. Somebody wanted something badly." },
    { text: "The bucket comes up with ice in it. It's October, and it isn't cold." },
    { text: "The rope's good, and there is more of it than the well can need. You help yourself to the end.", effects: [{ does: 'give', item: 'rope' }] },
  ],
  cairn: [
    { text: "Every stone has a white ring round it. Somebody has carried these from a long way off, one at a time." },
    { text: "There's a tobacco tin in it. 'If you've read this, add a stone, and don't be long, it gets dark.' You add a stone." },
    { text: "The top one is warm. It's the only one that is." , effects: [{ does: 'sanity', by: -1 }] },
    { text: "A surveyor's mark, and beside it a second one, a yard to the left, and a third. They're in the same hand. He kept coming back, and it had moved." },
    { text: "It's knee high. From where you stand you can see another, and past that one another. They don't go anywhere that you'd want to." },
    { text: "In among the stones somebody has hidden a flare, wrapped in a page about knots.", effects: [{ does: 'give', item: 'flare' }] },
    { text: "A bird has been using it to break snails. There are hundreds of them, and they crunch." },
    { text: "Your uncle's initials, and a date, and 'N.B. rook's nest'. He must have sat here for his lunch.", effects: [{ does: 'sanity', by: 3 }] },
  ],
};

/** When every remark about a kind of thing has been used. */
export const NOTHING_MORE_TO_IT = "You look it over. Whatever it meant to somebody, they've taken that with them.";
export const CURIO_AGAIN = "You have had a good look at this already.";

/** Three tellings of the wreck: a crew nobody relieved, a voyage that keeps being made, and a very tidy salvage. */
import { halfOfTheTruth } from '../splitEvidence';
import type { ChapterVariant } from './variantTypes';

/** The crew are still on watch, because nobody has told them that they may stop. */
const ALL_HANDS: ChapterVariant = {
  id: 'wreck_watch', chapter: 'wreck', title: "The Wreck: the last watch",
  description: "One of the four families tried to leave by sea, with their piece of the seal, and got no further than {pieceSite}. The ship lies half under water. I can't board her without a rope and a boarding plank, and for the plank I need a workbench. People on the shore road say that her bell still rings the hours, and that it is right. {person} knows boats. I should ask there first.",
  asks: ['sea_bound', 'witness', 'keeper'],
  spoken: "That ship came for one of the chapel families, the night after the ceremony. She ran onto the rocks in the fog. You'll need a good rope, and a plank to walk across. The crew are still there. They've changed, but they haven't left. Listen at the hour and you'll hear the bell. Somebody's still standing his watch, and it's been a week, and no one's come up to relieve him.",
  company: { title: "{person} on the rocks", text: "{person} cups both hands and hails her, as you'd hail any ship: her name, twice. You're about to say that there's nobody to hear. Then from inside the hull, hollow and correct, comes, 'Aye.' {person} doesn't try it again." },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the wreck ({personSite})" },
    { id: 'agent', do: 'read', paper: 4, task: "Read the harbour clerk's note about the night she sailed, at {noteSite}" },
    {
      id: 'recall', do: 'examine', at: ['ferry_dock', 'fishing_camp', 'village', 'cabin'], looks: ['ship_bell', 'lever', 'strongbox', 'loose_boards', 'cairn', 'ship_wheel'], task: "Work out what signal was sent after the ship, at {at}",
      scene: { title: "The flag locker", text: "There's a locker of signal flags here, all rolled and pushed into their holes but for the few that somebody had out in a hurry. They're lying where they fell, wet through. A ship had just gone, at night, with fog coming down; and somebody stood here with a lantern and tried to say something to her. You could hoist them again, if you knew which went up first." },
      puzzle: {
        options: ["The yellow flag", "The flag with a cross", "The chequered flag", "The swallowtail", "The plain blue flag"], length: 3,
        told: ["the yellow flag", "the flag with a cross", "the chequered flag", "the swallowtail", "the plain blue flag"],
        wrong: "By the book, that hoist means 'I have a cargo of bones for manure.' You don't suppose that anybody would have run down here in slippers to say so.",
        nudge: "The clerk put it in his note, in the order that he hoisted them: {recall}. I ought to look that up in the signal book when I have them flying.",
      },
      done: { title: "What was sent", text: "It's in the book. 'You are recalled. The voyage is off. Stand down.' So somebody did try. He stood here in his slippers, with three flags and a lantern, in a fog so thick that he couldn't have seen the top of his own pole. She never answered. The crew have been carrying out an order for a week that was cancelled ten minutes after they left." },
    },
    { id: 'landlady', do: 'ask', of: ['mothers_friend', 'sceptic', 'penitent'], task: "Ask {landlady} about the men who sailed in her ({landladySite})", spoken: "The crew had their dinner with us that day. Nine of them. Good appetites, wiped their feet. The family paid double for a night sailing, and the captain gave his word on it. I said, 'What if the weather turns?' and he said, 'Then I'll be late.' The stoker's wife used to write to him care of us. There's one letter that he never picked up. You'd better have it. It'll tell you who they all were." },
    { id: 'wifes_letter', do: 'read', paper: 5, task: "Find the letter from the stoker's wife, at {noteSite}" },
    { id: 'bench', do: 'build', structure: 'workbench', task: "Build a workbench at the house" },
    { id: 'rope', do: 'bring', item: 'rope', count: 1, task: "Find or braid a rope" },
    { id: 'wood', do: 'bring', item: 'scrap_wood', count: 8, task: "Gather eight pieces of scrap wood for a boarding plank" },
    { id: 'plank', do: 'plank', task: "Put the boarding plank together at the house" },
    { id: 'board', do: 'board', task: "Go to {place} with the rope and get aboard" },
    { id: 'log', do: 'read', paper: 0, task: "Read the ship's log at {noteSite}" },
    { id: 'sign', do: 'read', paper: 1, task: "Find another page of the ship's log at {noteSite}" },
    {
      id: 'bell', do: 'examine', looks: ['ship_bell', 'ship_wheel', 'lever'], task: "Ring the end of the watch, as the log gives it", opens: true,
      scene: { title: "The bell", text: "The lanyard has been spliced, and then spliced again where that wore out. There is a groove in the deck where one man has stood. The bell is dull all over but for a place the size of a coin. You have a strong sense of having come in late to something, and of everybody being too polite to turn and look." },
      puzzle: {
        options: ["One stroke", "Two strokes together", "A rattle", "Hold the clapper still"], length: 4, repeats: true,
        told: ["one stroke", "two together", "a rattle", "the clapper held still"],
        wrong: "Below decks, feet run to the wrong stations. Somebody swears, in a voice with a lot of water in it. When it's quiet again you can hear them waiting for you to get it right.",
        penalty: [{ does: 'sanity', by: -2 }],
        nudge: "On this ship they didn't ring eight bells for the end of the watch. They had their own way, and it is in the log: {bell}.",
      },
      done: { title: "Eight bells, and all's well", text: "The last of it goes away over the water. Under your feet there is a sound that you can't place at first. It's a whole ship's company breathing out. The after hatch slides back on its own. Somebody has oiled it." },
    },
    halfOfTheTruth('motive', 'wreck', {
      task: "Look through what the family packed, at {place}", looks: ['strongbox', 'trapdoor', 'loose_boards', 'writing_desk', 'portrait', 'mirror'],
      scene: { title: "The family's boxes", text: "They had brought far too much. It's what people do. There's a mantel clock, and a cat basket, and eleven boxes roped together by someone who'd never tied a rope. Under the winter coats there's a bundle of papers that they must have meant to burn, and then couldn't get at." },
    }),
    {
      id: 'muster', do: 'examine', looks: ['map_table', 'writing_desk', 'strongbox', 'trapdoor'], task: "Find out who has still to be relieved", opens: true,
      scene: { title: "The watch bill", text: "Nine names on a card. Against eight of them somebody has made a tick this very week, very wet. The ninth is the captain's. He has the first watch, and the middle, and the morning, and so on down the card, and the writing gets worse. He's been standing everyone else's as well as his own." },
      answers: [
        { id: 'sign', label: "Put your own name down for the next watch", hint: "Somebody has to have it.", then: "You write it in the next space. The pencil is on a string. You aren't a seaman, or not much of one, and you mean to be ashore by dark. All the same you check the hour. It turns out that you're standing up straight.", effects: [{ does: 'mark', mark: 'took_the_watch' }, { does: 'sanity', by: -2 }] },
        { id: 'rule', label: "Rule a line under it, and write 'Paid off'", hint: "It's what they would do in port.", then: "You use the edge of a tide table. PAID OFF, and the date. The ink sits up on the wet card, and doesn't run. From somewhere below there comes a thump, like a kitbag being thrown down on a quay.", effects: [{ does: 'mark', mark: 'paid_off_crew' }, { does: 'sanity', by: 3 }] },
      ],
    },
    {
      id: 'supper', do: 'examine', looks: ['map_table', 'loose_boards', 'strongbox', 'ship_wheel', 'mirror', 'lever'], task: "Call the crew to supper, as the stoker's wife says that it was done",
      scene: { title: "The mess table", text: "It's laid for nine. The plates are full of sea, right up to the brim, and each has been put exactly straight. No one's touched them. You can feel them all standing just outside the door in the dark. They won't come in until they've been called, and there's an order in that too. There's an order in everything aboard. It must have been a great comfort to them." },
      puzzle: {
        options: ["Call the boy", "Call the stoker", "Call the cook himself", "Call the mate", "Call the captain"], length: 4, lastIsNever: true,
        told: ["the boy", "the stoker", "the cook himself", "the mate", "the captain"],
        wrong: "There's a sort of shuffle outside, and a silence, the silence of eight people who have been embarrassed on your account. Nobody comes in. A spoon falls off the table by itself.",
        nudge: "In her letter it goes {supper}. They never called the captain. He would always say that he'd have his when they were in.",
      },
      done: { title: "Nine plates", text: "They come in. You keep your eyes on the table, which seems only civil, and you hear eight chairs pulled out, and a good deal of dripping. Nobody eats. But somebody says something low, and somebody else gives a snort; and for about as long as it'd take to have supper, it's only a room with some tired men in it. The ninth plate stays where it is. Someone has put a saucer over it, to keep it warm." },
    },
    halfOfTheTruth('fate', 'wreck', {
      task: "Read the rest of the ship's papers, at {place}", looks: ['map_table', 'writing_desk', 'strongbox', 'loose_boards', 'mirror'],
      scene: { title: "The chart-room drawer", text: "The log was for the owners. In this drawer they'd put what they didn't know what to do with: notes, and scraps, and a letter home that someone had begun on the back of a bill of lading. You turn over the ones from that last night at anchor. They're all in different hands, and all about the same hill." },
    }),
    { id: 'guardian', do: 'guardian', task: "Meet the crew of {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'kitbags', do: 'examine', at: 'house', looks: ['loose_boards', 'mirror', 'grandfather_clock', 'writing_desk', 'machine'], task: "See who is standing outside {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "Somebody has left wet footprints all along the wall, in a row. I should look again after dark.",
      scene: { title: "Discharged", text: "There are eight of them on the path, in a line, in order of height, each with a kitbag. They aren't doing anything. They've been relieved, and they've come ashore, and gone up to the nearest house with a lamp in it, as sailors do. The smallest takes off his cap. 'Please,' he says, and a good deal of water comes out with it. 'Where do we go now?'" },
      also: [
        { when: [{ is: 'marked', mark: 'fought:wreck' }], text: "You had killed them, you thought. They don't seem to hold it against you. It has only made them a little harder to see through the rain." },
        { when: [{ is: 'marked', mark: 'took_the_watch' }], text: "He's looking at you as one looks at an officer. You did write your name down." },
      ],
      answers: [
        { id: 'home', label: "Tell them to go home", hint: "It's what they've been waiting to hear.", then: "'Go home,' you say. 'It's over. You did it all right.' They look at each other. It has never occurred to any of them that it might be over. Then the smallest one says, 'Yes, sir,' and puts his cap on; and they go off down the road, not in step any more, and you can hear them long after you can't see them, arguing about the way.", effects: [{ does: 'mark', mark: 'sent_crew_home' }, { does: 'sanity', by: 4 }] },
        { id: 'shed', label: "Let them have the woodshed for tonight", hint: "It's a filthy night, even for them.", then: "You take them round with a lamp. They hang their oilskins up in order. In the morning there's nobody there, and the floor has been scrubbed white, and all of the wood has been sorted by length and stacked. {landlady} says that it's the first time that anyone has left the place better than they found it.", effects: [{ does: 'mark', mark: 'crew_in_the_shed' }, { does: 'morale', by: 5 }] },
      ],
    },
    { id: 'clerk', do: 'ask', of: ['witness', 'keeper', 'order_child', 'betrayer'], task: "Ask {clerk} what was put in the record ({clerkSite})", spoken: "The port has to have a paper for it. 'Lost with all hands,' or 'Deserted.' The owners would like it to be 'Deserted', because then there's nothing to pay. Nine families, and not a cent. I've been asked to sign it. I was going to. Then last night I heard boots go by, eight pairs, and somebody whistling. The owners wrote to the captain before he sailed. You ought to see what he answered." },
    { id: 'owners', do: 'read', paper: 6, task: "Find what the captain answered to the owners, at {noteSite}" },
    {
      id: 'record', do: 'examine', at: 'house', looks: ['writing_desk', 'bookshelf', 'portrait', 'grandfather_clock', 'loose_boards', 'map_table', 'piano'], task: "Write the record of the ship's loss, at {house}",
      scene: { title: "How it is to be put", text: "{clerk} has brought the form up to the house, and a pen, and stands looking out of the window. It's got a box in it an inch high: 'Cause of loss, and conduct of crew.' It will be read by a clerk, and then by nine families. You know rather a lot about their conduct. You don't know how you would get it into an inch." },
      answers: [
        { id: 'posts', label: "Lost with all hands, at their posts", hint: "It's true. The widows would be paid.", then: "'At their posts,' you write. {clerk} reads it over your shoulder. 'They'll have to pay out on that,' says {clerk}, and signs underneath, so hard that the nib goes through. You blot it. It's only an inch, and it isn't the half of it. But it's the sort of thing that somebody might have framed.", effects: [{ does: 'mark', mark: 'at_their_posts' }, { does: 'morale', by: 5 }] },
        { id: 'whole', label: "Attach a sheet, and tell the whole of it", hint: "The bell, the recall, the supper. All of it.", then: "It comes to four pages. You put in the flags, and the plates, and the boy's cap. Nobody at the Board is going to believe one word. {clerk} reads it to the end, and then sits down and copies out the whole thing nine times. 'For the families,' says {clerk}. 'They'll know if it's true.'", effects: [{ does: 'mark', mark: 'told_the_families' }, { does: 'sanity', by: 5 }] },
      ],
    },
  ],
  papers: [
    { title: "Ship's log: standing orders", text: "To all watchkeepers. As some of you can't count, and the mate can't hear, we'll have no eight bells aboard here. At the end of the watch it goes {bell}, and nothing else.\n\nNo man leaves the deck until he hears it. I don't care what he sees. I don't care what it says, or whose voice it uses. He's to stand there until he is relieved." },
    { title: "Ship's log: the stone", text: "October 21st. No sight of land, though we have steered for it all day. The compass goes round like a clock.\n\nThe father drew signs on the chart table, over and over, until I stopped him. He said they were the stones on the hill and that he was only trying to remember. '{Glyph} is the {ordinal},' he kept on saying{sideAside}. I have written it here so that he will let the matter rest." },
    { title: "Ship's log: the last page", text: "October 22nd, or it should be. We are aground. We can see the same landing we left from.\n\nThe hands have gone below. They say that they're comfortable where they are, and the water's up to their necks. I have told them that they aren't relieved. They said, 'Aye, sir.' They come up when it's their turn. They're good men. I don't think that they know." },
    { title: "Under the captain's blotter", text: "If anyone should come. They'll stand down for the bell and not for you. Ring it right. I would do it myself, but I can't let go of this box, I gave the man my word." },
    { title: "Harbour clerk, a note for the file", text: "I wish it to be known that I did try.\n\nTen minutes after she'd cleared, word came down from the hill that there was no use in anybody's going, it was all one now, wherever you went. I ran down as I was. I sent up {recall1}. I sent up {recall2} under it. Last I sent up {recall3}, and held the lantern to it until my arm gave out.\n\nI couldn't see the ship. I couldn't see the flags. But I'm paid to make the signal, and I made it." },
    { title: "To Stoker J. Pell, care of the boarding house", text: "Dear Joe, I got your letter with the money, and laughed till I cried about the suppers. I've told all the street how that cook of yours stands at the door with his ladle. How he has {supper1} in first, always. Then {supper2}, and then it's {supper3}, and last {supper4}, and nobody's to lift a fork till they're all sat down.\n\nAnd the Old Man never comes, and says he'll have his when we're in. It's a sad way to go on. Doesn't anyone ever keep it warm for him?\n\nCome home soon. I've done the front room yellow." },
    { title: "The captain, to the owners", text: "Gentlemen, I have yours of the 12th, advising me not to concern myself with passengers' stories, and to remember that a ship is only so much money.\n\nI have carried your money for thirty-one years. I've carried coal, and hides, and a circus. I have been asked tonight to carry a man with a wife and children who is frightened out of his wits, and I've given him my word that he'll be let off at the other side.\n\nShould I not come back, kindly don't let it be said that anybody aboard her left. They would not have gone unless I'd told them to; and I shan't have." },
  ],
  barred: { until: 'board', text: "The hold is half under water, and the deck has gone. You need a rope and a boarding plank to get to this." },
  guardian: {
    card: { title: "All hands", text: "They come up from the hold in their oilskins, grey and streaming, and line the rail in order of height. They're slow, and there are several of them, and they were strong men. The one at the end is holding out a cap. You realise that he's holding it out for you to inspect." },
    monsters: [{ kind: 'fogwalker', count: 5 }],
    fight: { label: "Fight them", then: "'Repel boarders,' says somebody, without any feeling. It's a thing that they've drilled." },
    answers: [
      { id: 'stand_down', label: "Tell them to stand down", hint: "You have rung the bell.", when: [{ is: 'marked', mark: 'solved:bell' }], lacking: "They won't stand down until the bell has been rung right.", then: "'Watch below,' you say. You've heard it in a film. For a moment nothing happens. Then the smallest knuckles his forehead, and they turn to the left, more or less together, and walk down into the water at the far end of the deck, one behind another. The last looks back, and touches the rail with his hand, as you'd touch a horse.", effects: [{ does: 'sanity', by: 6 }, { does: 'mark', mark: 'relieved_the_watch' }] },
      { id: 'wages', label: "Pay them", hint: "A keepsake's worth of gold would cover it.", when: [{ is: 'marked', mark: 'paid_off_crew' }, { is: 'carrying', item: 'keepsake' }], then: "You put the gold down on the hatch cover. They look at it for some time. They work out the shares; it needs a lot of fingers, and some of them have more than they used to. One share is pushed back towards you. Then they go over the side, and they're laughing. You had not known that they still could.", effects: [{ does: 'take', item: 'keepsake' }, { does: 'sanity', by: 4 }, { does: 'mark', mark: 'relieved_the_watch' }] },
    ],
  },
  done: "I have the piece from the wreck. The captain was still in his cabin, with his cap on, and his hand flat on the lid. I said that I was relieving him. I do not know whether that is the right form of words, but the hand came away quite easily. There has been no bell since. I keep listening for it.",
  closed: "There were nine of them. I have the names by heart now, and the order in which they came in to supper. I went by the landing today and rolled up the flags, and put them back in their holes. The signal had been received after all. It had only taken a little time.",
  aftermath: [{ does: 'mark', mark: 'bell_silent' }, { does: 'give', item: 'flare', count: 2 }],
};

/** She was broken up in 1931. She has been making the same crossing ever since. */
const THE_CROSSING: ChapterVariant = {
  id: 'wreck_crossing', chapter: 'wreck', title: "The Wreck: the 1928 crossing",
  description: "One of the four families tried to leave by sea, with their piece of the seal, and got no further than {pieceSite}. My uncle has pinned two cuttings together about the ship. One says that she went aground last week. The other says that she brought the first families here from Innsmouth in 1928, and was broken up for scrap three years later. She can only be reached with a rope and a plank. {person} may have seen her come in.",
  asks: ['order_child', 'witness', 'sea_bound'],
  spoken: "Everybody on the shore road has seen that ship come in. That's what I'm trying to tell you. I saw her last week. My father saw her in 1944, and there was a lady at the rail who waved to him. His father came over on her, from Innsmouth, in the winter. You'll need a rope, and a plank to get across. Mind that you come back the same day.",
  company: { title: "{person} at the rail", text: "There's a photograph screwed to the bulkhead, of passengers squinting at the sun. {person} finds the face in no time, second row, a boy in a cap. 'That's my grandfather. He told us about this. He said that there was a man came aboard who hadn't any business to be there, in funny clothes, and that somebody was with him.' {person} looks at your coat. Then you both leave the photograph alone." },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the ship ({personSite})" },
    { id: 'watcher', do: 'read', paper: 4, task: "Read the notes of somebody who has watched for the ship, at {noteSite}" },
    {
      id: 'sighting', do: 'examine', at: ['ferry_dock', 'fishing_camp', 'cabin', 'village', 'campsite'], looks: ['tide_pool', 'cairn', 'mirror', 'loose_boards', 'ship_bell', 'lever'], task: "Watch for the ship coming in, from {at}",
      scene: { title: "A good place to wait", text: "There's an old kitchen chair here, facing the water, with a cushion tied on. Beside it is a slate, and on the slate a row of ticks that goes back further than the chair does. It's quiet. There is nothing out there but fog. She comes about once a fortnight, and there are signs of it beforehand, and one has to notice them in their right order, or else one's only a man sitting in a chair." },
      puzzle: {
        options: ["Wait for the gulls to go quiet", "Wait for the smell of oranges", "Wait for the fog to turn yellow", "Wait for a child singing", "Wait for the wind to change"], length: 4,
        told: ["the gulls going quiet", "the smell of oranges", "the fog turning yellow", "a child singing", "the wind changing"],
        wrong: "You sit. Your feet get cold. After a while you see that you're looking at the wrong bit of the sea, and that it's a quarter of an hour later than you'd thought, and you have missed something. You turn the slate over and start again.",
        nudge: "The watcher put it down quite plainly. It goes {sighting}, one after another, and if I'm patient she'll be there at the end of it.",
      },
      done: { title: "She comes in", text: "And there she is. She's got all her paint. There are people along the rail in hats, and a line of washing. She's so near that you could throw them an apple. A small girl looks straight at you, and nudges the man beside her, and points; and then she strikes, without any sound at all, and the whole of it goes out like a match. There's the wreck, on its side in the mud. The oranges take longer to go." },
    },
    { id: 'grandchild', do: 'ask', of: ['heir', 'sea_bound', 'penitent', 'betrayer'], task: "Ask {grandchild} what the first families used to say about the crossing ({grandchildSite})", spoken: "My grandmother would never have an orange in the house. She came over on that ship. She said it was the longest night of her life, and that it was still going on. The families had to go ashore in the right order, there was a rule. And there was a box that they should never have let off. She wrote it out for me, once, so that I could tell my children. I hadn't the heart to read it to them." },
    { id: 'grandmother', do: 'read', paper: 5, task: "Find what the grandmother wrote, at {noteSite}" },
    { id: 'bench', do: 'build', structure: 'workbench', task: "Build a workbench at the house" },
    { id: 'rope', do: 'bring', item: 'rope', count: 1, task: "Find or braid a rope" },
    { id: 'wood', do: 'bring', item: 'scrap_wood', count: 8, task: "Gather eight pieces of scrap wood for a boarding plank" },
    { id: 'plank', do: 'plank', task: "Put the boarding plank together at the house" },
    { id: 'board', do: 'board', task: "Go to {place} with the rope and get aboard" },
    { id: 'list', do: 'read', paper: 0, task: "Read the pilot's directions at {noteSite}" },
    { id: 'sign', do: 'read', paper: 1, task: "Find the passenger list at {noteSite}" },
    halfOfTheTruth('motive', 'wreck', {
      task: "Look among the luggage of the family who hired her last, at {place}", looks: ['strongbox', 'trapdoor', 'loose_boards', 'portrait', 'writing_desk', 'mirror'],
      scene: { title: "Two lots of luggage", text: "There are two sorts of trunk down here, and they've got muddled. Some have labels from 1928. The rest are a week old: a vacuum flask, a transistor radio, and a folder of papers belonging to the family who hired her this October. They'd wanted to get away from the place that the other lot had wanted so badly to get to." },
    }),
    {
      id: 'cabin', do: 'examine', looks: ['strongbox', 'mirror', 'writing_desk', 'portrait', 'trapdoor'], task: "Look into the passengers' cabin at {place}", opens: true,
      scene: { title: "Cabin 4", text: "It's warm in here. There's a lamp lit, and a smell of oranges and wet wool. Through the porthole it is broad day and blowing hard, on a sea with no fog on it at all. A family of five has just stepped out; the rug is still thrown back. On the smallest bunk somebody's left a wooden horse." },
      answers: [
        { id: 'warn', label: "Leave them a note not to land", hint: "It's 1928 out there. You could try.", then: "DON'T LAND HERE, you write, and then you can't think how to go on. You prop it against the lamp. When you look again the paper's brown, and it has been folded very small and carried about for years. Someone has written on the back, 'We talked it over. But where else would have us?'", effects: [{ does: 'mark', mark: 'warned_1928' }, { does: 'sanity', by: -4 }] },
        { id: 'horse', label: "Take the wooden horse", hint: "You feel you've seen it before.", then: "You have it in your hand before you remember. It was yours. It stood on the windowsill in Kingsport, and it had been your mother's, and before that her father's. One ear's gone. In your hand, now, it has both.", effects: [{ does: 'mark', mark: 'took_the_horse' }, { does: 'give', item: 'keepsake' }, { does: 'sanity', by: -2 }] },
      ],
    },
    {
      id: 'ashore', do: 'examine', looks: ['map_table', 'trapdoor', 'loose_boards', 'strongbox', 'portrait', 'lever'], task: "Get the first families ready to go ashore, in their proper order",
      scene: { title: "The saloon", text: "The luggage is heaped up in the middle of the floor, and on every heap somebody has chalked a name. You can't see anyone. But the lamp is swinging, and there's a rustle, a murmur, a whole roomful of people sitting very upright with their gloves on, waiting to be told that it's their turn. In a corner, by itself, there is a long box with rope handles. The chairs nearest it have been moved away." },
      puzzle: {
        options: ["Send up the Waites", "Send up the Gilmans", "Send up the Eliots", "Send up the Marshes", "Send up the box"], length: 4, lastIsNever: true,
        told: ["the Waites", "the Gilmans", "the Eliots", "the Marshes", "the box"],
        wrong: "Somebody coughs. There's a scrape of feet, and then a stiff sort of silence, as when a hostess has sat the wrong people together. All of the chalk marks have gone back to where they were.",
        nudge: "She was quite clear about it, the old lady. They were to go up as {ashore}. And the box was to have stopped where it was.",
      },
      done: { title: "All but the box", text: "One heap after another, the luggage isn't there. You feel them go past you, with a brush of wet wool, and something small steps on your foot and says that it's sorry. Then there's nobody. The lamp's still. The long box is where it was, with its rope handles, and somebody inside it says in a pleasant voice, 'Isn't it my turn?' You go up the companionway rather fast, and find that you have wedged the door." },
    },
    halfOfTheTruth('fate', 'wreck', {
      task: "Read what the last crew left in the chart room, at {place}", looks: ['map_table', 'writing_desk', 'ship_wheel', 'strongbox', 'mirror'],
      scene: { title: "This year's papers", text: "Among the brown papers is one lot that's still white. They're from the night of the nineteenth, when this same ship lay at anchor off the point for the family to come aboard. The mate had written things down as they happened. He hadn't yet been told which year it was." },
    }),
    {
      id: 'course', do: 'examine', looks: ['ship_wheel', 'map_table', 'lever'], task: "Bring the ship in by the pilot's marks", opens: true,
      scene: { title: "The wheel", text: "You put a hand on it to steady yourself, and it pulls. She's aground, with half of her bottom out. She is also under way, close-hauled, in a rising sea, with somebody shouting numbers. You can feel both. It's the wheel that decides. Whoever last had it let it go at the wrong moment, every single time." },
      puzzle: {
        options: ["Steer for the church", "Steer for the twin rocks", "Steer for the smoke", "Steer for the open sea", "Steer for the lone pine"], length: 4,
        told: ["the church", "the twin rocks", "the smoke", "the open sea", "the lone pine"],
        wrong: "There's a long tearing shudder, and the deck goes out from under you. You are on your knees in the wreck, and it's this year again. It has been that way for fifty years, about once a fortnight.",
        penalty: [{ does: 'sanity', by: -4 }],
        nudge: "The pilot's marks are plain when one writes them out. Steer for {course}, in that order, and let her come in by herself after that.",
      },
      done: { title: "Alongside", text: "She comes round, like a horse that's been wanting to all along. There's a bump, no more than you'd feel through a slipper. Someone calls out that they've got her, make fast; and there's a great noise of people picking up their luggage. Then there's only the wreck, and the water running out of her. She's lying more easily. A door that was jammed has swung open." },
    },
    { id: 'guardian', do: 'guardian', task: "Meet the passengers of {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'photograph', do: 'examine', at: 'house', looks: ['portrait', 'mirror', 'writing_desk', 'bookshelf', 'loose_boards'], task: "Look at what has changed at {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "Something's different about the house. I can't put my finger on it in this light. I'll look again when the lamps are lit.",
      scene: { title: "On the stairs", text: "It's the photograph on the stairs. You've gone past it a dozen times: the first families, on the landing, in the wind, in the spring of 1928. You hold up the lamp. There's a man at the end of the back row whom you hadn't noticed. He's the only one of them who has moved, so that his face is a smear; but you know the coat. It's hanging in the hall." },
      also: [
        { when: [{ is: 'marked', mark: 'turned_1928_away' }], text: "All the rest have gone. It's a photograph of an empty landing, with one man on it, waving to somebody." },
        { when: [{ is: 'marked', mark: 'took_the_horse' }], text: "The small girl in front has got one hand held out, and closed, as though she had been holding something and it had only just been taken from her." },
        { when: [{ is: 'marked', mark: 'landed_1928' }], text: "They all look so pleased. You'd forgotten that they would have been." },
      ],
      answers: [
        { id: 'leave', label: "Leave it on the wall", hint: "You were there, after all.", then: "You straighten it. The next person to come up the stairs is {grandchild}, who stops, and looks from it to you, and back again. 'She always did say that he'd had a kind face,' says {grandchild}. 'She said that he looked as if he had been crying.' You say that it was the wind.", effects: [{ does: 'mark', mark: 'in_the_photograph' }, { does: 'morale', by: 3 }] },
        { id: 'back', label: "Take it down, and look at the back", hint: "People write on the backs of things.", then: "The names are there, in faded ink, all of the back row from left to right. Against the last it says: 'Our friend from the ship. He would not stay to eat. He told us not to be angry with him for what he hadn't been able to say.' You think about that for a good while. You don't remember having said it. You may not have done it yet.", effects: [{ does: 'mark', mark: 'read_the_back' }, { does: 'sanity', by: -2 }] },
      ],
    },
    { id: 'pilot', do: 'ask', of: ['keeper', 'witness', 'sceptic', 'mothers_friend'], task: "Ask {pilot} who wrote the pilot's directions ({pilotSite})", spoken: "That's what has been bothering me. I've known every pilot on this coast, or my father did, and none of them would put it like that. 'Take your hands off.' A pilot doesn't talk so. And the paper's wrong. I held it up to the light. There is a watermark in it, and it's a firm that didn't start till 1961. There's a letter that goes with it, from the master. You read it, and look at the writing on the other. I'll say no more." },
    { id: 'master', do: 'read', paper: 6, task: "Find the letter from the ship's master, at {noteSite}" },
    {
      id: 'directions', do: 'examine', at: 'house', looks: ['writing_desk', 'bookshelf', 'grandfather_clock', 'mirror', 'loose_boards', 'map_table', 'piano'], task: "Write out the pilot's directions, at {house}",
      scene: { title: "In your own hand", text: "You take a sheet of your uncle's paper, and write at the top, 'For the master. I'm not going out in that again, so here it is in writing.' You put the other beside it. It's the same hand. It has your bad r's. If you write this, and it gets to him, then they land, all thirty-one of them, and everything on this island comes after. If you don't, you can't think who's going to." },
      answers: [
        { id: 'true', label: "Write it as it was", hint: "They were running for their lives. They have to land somewhere.", then: "You copy it word for word, down to the part about the Board. You had always thought that whoever wrote that must be a hard sort of man, to have known all he knew and say so little. You add nothing. There isn't anything that one could add. When you look round for the envelope, the desk's quite bare, and there's a smell of oranges.", effects: [{ does: 'mark', mark: 'wrote_the_directions' }, { does: 'sanity', by: 3 }] },
        { id: 'warning', label: "Write it, and add a line about the box", hint: "Let them land. Only not that.", then: "'Leave the box aboard,' you write along the bottom, and underline it. You get out the first copy, to see. There at the bottom, where there had been only a stain, is a line that somebody has scratched out, very thoroughly, with another pen. You can just read it. So you had tried. You always do try. You find that a comfort, a bit.", effects: [{ does: 'mark', mark: 'warned_of_the_box' }, { does: 'sanity', by: -2 }] },
      ],
    },
  ],
  papers: [
    { title: "Pilot's directions, 1928", text: "For the master. I'm not going out in that again, so here it is in writing.\n\nWhen you've the island fair ahead, steer for {course1} until you hear surf. Then for {course2}. You'll want to turn sooner, and you mustn't. Hold on, and come round for {course3}, and when it's dead ahead put her at {course4}, and take your hands off.\n\nIf you miss it, you'll strike. And I think (and I'd not say so to the Board) that if you strike you'll have to do it over." },
    { title: "Passenger list", text: "Innsmouth to the Island, December 1927. Waite, 6. Gilman, 5. Eliot, 9. Marsh, 11, and a box.\n\nOne of the Gilman children has drawn on the back with a burnt match. It's {glyph}, again and again. 'That's the {ordinal} one,' somebody has written, in an adult's hand{sideAside}. 'She has never seen the place. None of us has. Ask her how she knows.'" },
    { title: "Breaker's receipt", text: "Newburyport, June 1931. For one steam coaster, stripped. Hull cut into eleven sections and sold for scrap. Bell sold separately to a church. The men asked to have it noted that while they were cutting her there was somebody on the bridge, who asked them, several times, how far it was." },
    { title: "Page of a child's diary", text: "We got there today. We have got there a lot of times now but Father says that this one is the real one. There was a man on the ship, and he had a sad face like Uncle's. I showed him my horse." },
    { title: "Slate-keeper's notes", text: "I've been sat out here off and on since 1944, and my father before me. People ask how I always know when to look up.\n\nThe first of it is {sighting1}. That's the first tick. By and by there's {sighting2}, and you want to sit up then. After that you'll have {sighting3}. Then comes {sighting4}, and you'd better have your eyes open, for she'll be there, and there's not two minutes in it.\n\nI don't know what it's for, but it seems a pity that nobody should be there to see them in. I always take my hat off." },
    { title: "Grandmother's paper, for the children", text: "This is how we came, and you should know it.\n\nWe were to go up in order of who'd lost most. So {ashore1} went first. Then it was {ashore2}. Then {ashore3} went up, with the baby. And then {ashore4}, who were very grand about it and had to be helped.\n\nThere was a box. My father said that it should be left where it was, and that it wasn't luggage. Old Mr. Marsh said that he wouldn't stir without it. We were all so cold. My father let it go by. He told me when he was dying that he'd had one chance in his life to be rude to somebody, and that he'd missed it." },
    { title: "From the master, to his brother", text: "I got them in. I don't know how to tell you this part of it. I had no pilot, there's no pilot would come out. I had a sheet of directions that was on the chart table when I went up, and I've asked every man aboard and nobody put it there.\n\nThe ink was hardly dry. It was in a gentleman's hand, or a clerk's. It knew that coast like its own front stairs. And at the end it was sorry for me. I can't put it any other way.\n\nI've kept it with the ship's papers. If I ever find him I shall ask how he knew, and then I'd like to stand him a drink." },
  ],
  barred: { until: 'board', text: "The hold is half under water, and the deck has gone. You need a rope and a boarding plank to get to this." },
  guardian: {
    card: { title: "Those for the shore", text: "The passengers have come up on deck. They have their good coats on, and bundles, and the coats are black with water, and the faces have changed. They've been changing since 1928. They stand and look over your shoulder at the island with a terrible patience. They've been told so many times that it is only a few minutes more." },
    monsters: [{ kind: 'fogwalker', count: 5 }],
    fight: { label: "Fight them", then: "They don't seem angry. They just start forward all together, as a crowd does when it thinks that the gate has opened." },
    answers: [
      { id: 'landing', label: "Call the landing", hint: "You brought her in. You can let them off.", when: [{ is: 'marked', mark: 'solved:course' }], lacking: "The ship hasn't come in yet. They can feel that she hasn't.", then: "'This is the Island!' you shout. 'All for the shore!' They pick up their bundles. They go past you one at a time, and down the plank, and each of them says thank you, because they were brought up to. On the shingle they get harder to see. The smallest turns round and waves, with a wooden horse. She can't have been more than four.", effects: [{ does: 'sanity', by: 7 }, { does: 'mark', mark: 'landed_1928' }] },
      { id: 'turn', label: "Tell them that they aren't expected", hint: "If they hadn't landed, none of this would have happened.", when: [{ is: 'marked', mark: 'warned_1928' }], then: "They look at each other. An old man says that they were afraid of that. He asks you quite humbly where they ought to go, then; and you haven't an answer to it. After a time they go below again. The hatch closes. That night, from the house, you see her lights going out past the reef, and in the morning the rocks are bare.", effects: [{ does: 'sanity', by: -8 }, { does: 'mark', mark: 'turned_1928_away' }] },
    ],
  },
  done: "I have the piece from the wreck. It was in a purser's envelope: 'Left in cabin 4. Hold for owner.' There's a list with it of everybody who has ever claimed it, and signed, and it goes back to 1928. They are all in my handwriting.",
  closed: "I wrote the directions. I have been trying to be angry with whoever let them land, and it seems that it was me, and that I'd do it again, for there was a child on the deck, and it was blowing. We are all of us here because somebody was sorry for somebody. I don't know what else one could have written.",
  aftermath: [{ does: 'mark', mark: 'crossing_ended' }],
};

/** Something is taking the ship to pieces, and sorting her. */
const THE_SALVAGE: ChapterVariant = {
  id: 'wreck_salvage', chapter: 'wreck', title: "The Wreck: things laid out in rows",
  description: "One of the four families tried to leave by sea, with their piece of the seal, and got no further than {pieceSite}. She lies half under water, and I'll need a rope and a plank to board her. But my uncle's neighbour has written on the back of my map: 'Someone is getting the wreck ashore. Every morning there's a bit more of her laid out on the rocks. All the spoons are together.' {person} has been to look.",
  asks: ['sceptic', 'sea_bound', 'mothers_friend'],
  spoken: "Somebody's salvaging that wreck, and it isn't any of us. Go down at low water and see. They've got the buttons in one pool and the spoons in another. The doorknobs are in order of size. I put a spoon in with the buttons once, just to see. Next morning it was back with the spoons. And there was a button from my own coat, in with the buttons.",
  company: { title: "{person} and the pools", text: "{person} walks along the pools with both hands held behind, as you'd walk a child through a china shop. At the ninth pool {person} stops. It's full of spectacles. 'Those are mine,' {person} says. 'I lost those in 1966.' Then, after a moment: 'No. Leave them. They've been looked after.'" },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the wreck ({personSite})" },
    { id: 'phrasebook', do: 'read', paper: 4, task: "Read what your uncle made of the things left on doorsteps, at {noteSite}" },
    {
      id: 'swap', do: 'examine', at: ['fishing_camp', 'ferry_dock', 'village', 'cabin', 'campsite'], looks: ['tide_pool', 'strongbox', 'cairn', 'loose_boards', 'mirror'], task: "Say something back to them, in things, at {at}",
      scene: { title: "Four things on a stone", text: "Someone's been laying a table here, of a sort, at the edge of the water. There's a flat stone, scrubbed, and a row of objects on it with a space left opposite, as you'd leave a space on a form. It's an odd feeling to be addressed by a colander. In a crate alongside is a selection of things for you to answer with. They have thought of everything." },
      puzzle: {
        options: ["Lay down a cup", "Lay down a shoe", "Lay down a key", "Lay down a candle", "Lay down a knife"], length: 4, lastIsNever: true,
        told: ["a cup", "a shoe", "a key", "a candle", "a knife"],
        wrong: "You wait. Nothing. Then there's a faint wet clinking, and when you look again they've all been put back in the crate, quite kindly, with the handles facing you.",
        nudge: "By my uncle's reckoning, a proper reply goes {swap}: please, I am a person, I have a house, it's safe. The knife means just what one would think.",
      },
      done: { title: "An answer", text: "You step back behind the shed, since it seems only fair. When you come out there's a new thing on the stone. It's a pocket watch, going, and set to the right time. You don't need the phrase book for that. It's what anybody means when he pulls out his watch and looks at it, and looks at you. 'At last,' it says. 'We'd nearly given you up.'" },
    },
    { id: 'owner', do: 'ask', of: ['witness', 'penitent', 'keeper', 'order_child'], task: "Ask {owner} what else they have been putting in rows ({ownerSite})", spoken: "Spoons were only practice, I think. There's something much longer in the hold. I got as far as the hatch, once, at low water, and shone a torch in. It went the whole length of the ship. It was all things for a child. I'm not a nervous person, but I came away. Your uncle was working on that one when he died. He'd got as far as the grammar. He left it where I'd find it, and I wish that he hadn't." },
    { id: 'grammar', do: 'read', paper: 5, task: "Find the last of your uncle's notes on it, at {noteSite}" },
    { id: 'pools', do: 'read', paper: 0, task: "Read the notes somebody has made on the salvage, at {noteSite}" },
    {
      id: 'shoe', do: 'examine', looks: ['tide_pool', 'cairn', 'strongbox'], task: "Look into the pools beside {place}",
      scene: { title: "The pools", text: "Buttons. Spoons. Doorknobs. Teeth, white and brown, graded, with a gap left for one that's wanted. They have all been cleaned. At the end of the row is a smaller pool, and in it, on a bed of green weed that has been arranged, is one child's sandal, for a right foot." },
      answers: [
        { id: 'take', label: "Take the sandal", hint: "It's yours.", then: "It fits in your palm. You walked into the sea in these when you were four, and someone brought you back, and one shoe. As you lift it out, the water in every other pool shivers together. Out beyond the rocks, a head goes under.", effects: [{ does: 'mark', mark: 'took_the_shoe' }, { does: 'sanity', by: -4 }] },
        { id: 'leave', label: "Leave it, and put something beside it", hint: "Something small. A button would do.", then: "You twist a button off your cuff and lay it by the sandal. It looks silly there. You think of taking it back. Then you think of somebody turning it over, tonight, in the dark, and wondering where it goes.", effects: [{ does: 'mark', mark: 'left_a_button' }, { does: 'sanity', by: 2 }] },
      ],
    },
    { id: 'bench', do: 'build', structure: 'workbench', task: "Build a workbench at the house" },
    { id: 'rope', do: 'bring', item: 'rope', count: 1, task: "Find or braid a rope" },
    { id: 'wood', do: 'bring', item: 'scrap_wood', count: 8, task: "Gather eight pieces of scrap wood for a boarding plank" },
    { id: 'plank', do: 'plank', task: "Put the boarding plank together at the house" },
    { id: 'board', do: 'board', task: "Go to {place} with the rope and get aboard" },
    { id: 'sign', do: 'read', paper: 1, task: "Find another page about the ship at {noteSite}" },
    halfOfTheTruth('motive', 'wreck', {
      task: "Look at what they've put away with the family's papers, at {place}", looks: ['strongbox', 'trapdoor', 'writing_desk', 'loose_boards', 'portrait', 'mirror'],
      scene: { title: "Papers, by size", text: "They've sorted the papers by size, which is a perfectly good way to do it if you can't read. All of the family's letters are here, dried out flat, with a clean pebble on each. You go through them from the largest to the smallest. The last page of one is next to a dog licence." },
    }),
    {
      id: 'tray', do: 'examine', looks: ['map_table', 'strongbox', 'writing_desk', 'trapdoor', 'loose_boards'], task: "Put the sorting tray in order", opens: true,
      scene: { title: "The sorting tray", text: "They work in here, by the look of it. A chart drawer has been pulled out and divided with fish bones into neat compartments, and four of them are empty. The odds and ends to go in them are lying in a heap. There's a feeling of somebody having been called away. You find that you very much want to finish it for them." },
      puzzle: {
        options: ["Something that shuts", "Something that rings", "Something that was alive", "Something with a name on it", "Something for a child"], length: 4,
        told: ["what shuts", "what rings", "what was alive", "what has a name on it", "what was for a child"],
        wrong: "You step back to look. It's wrong. You can't have said how, but it's as wrong as a picture hung crooked. When you've blinked, everything is in the heap again.",
        nudge: "They always lay things out the same way, whoever wrote those notes was right about that. It goes {tray}. I wish I knew what it was a sentence about.",
      },
      done: { title: "In its place", text: "The last piece goes in with a click. It looks right. It looks so right that for a moment you understand the whole of it, all of the pools, and why there must be a gap for the tooth. Then that's gone, and you are just a man holding a thimble. Behind you the bulkhead door, which was rusted solid, has been opened, and the hinge greased." },
    },
    {
      id: 'sentence', do: 'examine', looks: ['trapdoor', 'loose_boards', 'map_table', 'strongbox', 'mirror', 'ship_wheel'], task: "Read the long row in the hold",
      scene: { title: "The long row", text: "It goes from one end of the hold to the other. It must have taken them years. A small boot, a bucket, a string of floats, a bed made up with weed, a front-door key. Then it begins again from the boot. The same things have been said over and over, with better examples, like a man who thinks that you haven't understood because he hasn't said it clearly enough." },
      puzzle: {
        options: ["Read the boot: 'the child'", "Read the bucket: 'the sea'", "Read the floats: 'lifted up'", "Read the key: 'taken home'", "Read the bed: 'asleep' or 'dead'"], length: 4,
        told: ["the boot", "the bucket", "the floats", "the key", "the bed"],
        wrong: "It makes a sentence, and it's a horrible one. You look at it again. No. They wouldn't have taken so much trouble over that. You go back to the beginning and mind the order.",
        nudge: "My uncle had the grammar of it, at the end: {sentence}. He says that it isn't a statement. The gap after it means that it's a question.",
      },
      done: { title: "'Is it well?'", text: "You read it once through in the right order, and then you have to sit down. A child; the sea; lifted up; taken home. And then the gap. It isn't telling you anything. It's been asking, for twenty-four years, everybody it could find, with whatever came to hand. There was a child in the water. We took it home. We've never heard. Is it well?" },
    },
    halfOfTheTruth('fate', 'wreck', {
      task: "Look in the drawer that they've labelled with a cork, at {place}", looks: ['map_table', 'writing_desk', 'strongbox', 'mirror', 'ship_wheel'],
      scene: { title: "Last things", text: "There's a drawer with a cork nailed to the front of it. Inside is everything from the ship's last night that had writing on it, laid head to tail. They must have thought it was all one letter. It might as well have been. It's four different men, all of them trying to say what they had seen on the hill." },
    }),
    { id: 'guardian', do: 'guardian', task: "Meet whoever is salvaging {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'reply', do: 'examine', at: 'house', looks: ['mirror', 'loose_boards', 'portrait', 'writing_desk', 'grandfather_clock'], task: "Give them their answer, at {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "They won't come up to the house by daylight. It would not be manners.",
      scene: { title: "The answer", text: "You've laid a clean cloth on the step. You could hear them come up as soon as it got dark, a good many of them, trying to be quiet on the gravel. They're beyond the light. No one's pushing. You have the whole house to choose from, and you've been round it twice, and what you've come back with is the smallest sandal, and one of your own boots, size ten." },
      also: [
        { when: [{ is: 'marked', mark: 'met_the_rescuer' }], text: "You know which one it is, at the front. It has got its spectacles on for the occasion." },
        { when: [{ is: 'marked', mark: 'fought:wreck' }], text: "There's a space at the front, where someone would have stood. They have left it for him. You had known when you did it, very nearly, what it was that you were doing." },
        { when: [{ is: 'marked', mark: 'reef_remembers' }], text: "One of them has a lamp, held low, at the height of a child of four. As you come out it's lifted, by jerks, until it is level with your own face." },
      ],
      answers: [
        { id: 'boots', label: "Put the boot down next to the sandal", hint: "Small, and then large. It ought to be clear enough.", then: "You set them side by side. There's no sound at all. Then something comes forward, bent nearly double, and looks at the one, and looks at the other, and then looks at you, up and up. It makes a noise that you wouldn't have thought that throat could make. The news goes back through the dark from mouth to mouth, all the way down to the water. You can hear it being told to someone who's rather deaf.", effects: [{ does: 'mark', mark: 'told_them_he_is_well' }, { does: 'sanity', by: 8 }] },
        { id: 'stand', label: "Take off your shoes and stand on the cloth", hint: "You're the answer, when you come down to it.", then: "It's very cold. You stand there in your socks, feeling like something in a shop. One of them comes and holds up a hand, flat, at the height of its own waist, and then lifts it to the top of your head. It does it several times. The rest are nodding. You get a pat on the arm that nearly puts you through the wall. In the morning somebody's darned the socks, with fishing line.", effects: [{ does: 'mark', mark: 'told_them_he_is_well' }, { does: 'sanity', by: 6 }, { does: 'morale', by: 2 }] },
      ],
    },
    { id: 'claimant', do: 'ask', of: ['penitent', 'sceptic', 'betrayer', 'mothers_friend'], task: "Ask {claimant} what was left on the step this morning ({claimantSite})", spoken: "It's a wedding ring. It's mine, and it went off the end of the ferry in 1959, with him still shouting about it. I found it on the step, on a scallop shell, polished. I never even told anyone that I minded. Now half the shore road is laying out rubbish at low water in hopes of getting their own back. And the other half want to put down wire. Your uncle's neighbour had something to say about that, before it all began." },
    { id: 'neighbours_view', do: 'read', paper: 6, task: "Find what the neighbour had to say, at {noteSite}" },
    {
      id: 'terms', do: 'examine', at: 'house', looks: ['writing_desk', 'bookshelf', 'machine', 'loose_boards', 'grandfather_clock', 'map_table', 'piano'], task: "Settle at {house} how the shore is to deal with them",
      scene: { title: "A meeting in the kitchen", text: "They have all come, and they're all talking. {claimant}'s got the ring on. Somebody wants wire, and somebody wants to ask for a piano back. No one has said aloud that whoever does the sorting has been in every house on the shore, at night, for twenty years, and never took a thing that had been wanted. You've brought down a cup, a shoe, a key, a candle, and the bread knife." },
      answers: [
        { id: 'shelf', label: "Keep a shelf by the slip, both ways", hint: "We leave what we can spare. They leave what they've found.", then: "It's carried, by one. {claimant} paints the shelf. The first week somebody puts out a cracked jug, for a joke, and gets it back mended with gold wire. After that, nobody jokes. You'd not call it friendship. It's more like having neighbours in a flat upstairs, whom you know only by their being careful on the stairs.", effects: [{ does: 'mark', mark: 'shelf_by_the_slip' }, { does: 'morale', by: 6 }] },
        { id: 'enough', label: "Ask them kindly to stop", hint: "People ought to be able to lose things.", then: "'Some of it was thrown in on purpose,' says {claimant}, unexpectedly, looking at the ring. So you all go down together, and lay it out on the flat stone: a cup, a key, and then nothing at all, with a clean edge to it. In the morning the pools are empty. The stone's been scrubbed for the last time. There's one spoon on it, and nobody can say if it was forgotten or if it's a word.", effects: [{ does: 'mark', mark: 'pools_empty' }, { does: 'sanity', by: 2 }] },
      ],
    },
  ],
  papers: [
    { title: "Notes on the salvage", text: "Seven mornings I have watched them do it. I say 'them'. I've only seen a hand.\n\nIt is always the same four things, and always in this order, whatever else they've got: {tray1}, then {tray2}, then {tray3}, and at the very end {tray4}. A bell will be moved three times until it's got what they want on either side of it. I think that it's writing. I think that we're being told something, very slowly, by somebody with excellent manners who's only got our rubbish to say it in." },
    { title: "Notes on the salvage: the slate", text: "This morning there was a slate from the galley, scrubbed, and propped where I'd be sure to find it. A sign had been scratched on it. {Glyph}. I took it up to the old scholar, who said, 'The {ordinal}{side}. Good Lord. They want us to get it right.' He laughed until he had to hold on to the gate." },
    { title: "Notes on the salvage: an experiment", text: "I left out a good photograph of my late wife. In the morning it was back on my own doorstep, dry, and wrapped in weed. They'd put it with the things that aren't rubbish." },
    { title: "Insurer's inventory", text: "One vessel, total loss. Contents: nil. Our Mr. Pratt reports that on his arrival the contents had been 'put away'. He declines to enlarge on this, and has asked to be moved to fire and theft." },
    { title: "Uncle's phrase book, p. 1", text: "They began with my gate: a cup, upside down. I took it in and washed it, and put it back. Next day, two.\n\nI have it now, I think. If one wishes to answer politely it goes like this. First {swap1}. Beside that one lays {swap2}. Next comes {swap3}. And one ends with {swap4}, lit if possible. Leave it overnight and don't peep.\n\nCup is 'please'. Shoe is 'a person'. Key is 'house', or perhaps 'mine'. Candle is 'safe'. There's a fifth thing in the crate, and I hope that nobody will ever be such a fool as to use it.\n\nI've waited forty years for a colleague." },
    { title: "Uncle's phrase book, the last page", text: "The long one. I was wrong about the bed. I had it as 'dead', and I didn't sleep for a week. It's not in the sentence at all; it is only where they rest between readings.\n\nThe order's this. {Sentence1}. {Sentence2}. {Sentence3}. {Sentence4}. Then the gap.\n\nAnd I know now what it says, and whom they mean, and I can't answer it, because I don't know. She has never written. I've had to go down there and lay out an empty plate, which is the nearest I can come to 'I haven't heard either.'\n\nThey left me a handkerchief." },
    { title: "Uncle's neighbour, on the back of a calendar", text: "They want to put wire down on the slip, and I've said my piece, and I'll say it here too.\n\nMy boy lost his kite off the point in 1941. It was red. He was nine. He's been dead a good while now, not here, in the war, in Korea. And one morning last spring there it was on my wall, with a new tail on it.\n\nI don't know what they are. I know that something had been keeping it nice for thirty-seven years, in case he should ask. So you may put down your wire, but you'll have to come past me with it." },
  ],
  barred: { until: 'board', text: "The hold is half under water, and the deck has gone. You need a rope and a boarding plank to get to this." },
  guardian: {
    card: { title: "The salvor", text: "It's a Deep One, a big one, sitting among its sorted heaps with a spoon in one hand. It has a pair of spectacles on. They're far too small. It holds the spoon up to the light and tilts it, and sees you upside down in it, and lays it quickly aside, like somebody who has been caught reading another person's letters." },
    monsters: [{ kind: 'tide_horror', count: 1 }],
    fight: { label: "Fight it", then: "It gets up. It takes the spectacles off first, and folds them." },
    answers: [
      { id: 'trade', label: "Offer it a fair trade", hint: "Needs something well made: a keepsake, a toolbox or an oil lantern.", when: [{ is: 'anyOf', of: [{ is: 'carrying', item: 'keepsake' }, { is: 'carrying', item: 'toolbox' }, { is: 'carrying', item: 'oil_lantern' }] }], lacking: "You have nothing here that it would think worth keeping.", then: "It turns the thing over and over, and tries what moves. It puts it in a heap; it takes it out, and tries another heap. At last it makes a new one, with only that in it. Then it goes to the strongbox and opens it for you with one finger, and politely looks out of the porthole while you help yourself.", effects: [{ does: 'mark', mark: 'traded_with_salvor' }, { does: 'sanity', by: 4 }] },
      { id: 'shoe', label: "Ask it about the shoe", hint: "It kept the other one all these years.", when: [{ is: 'marked', mark: 'left_a_button' }], then: "You point to your own foot, and hold your hand at the height of a small child. It's quite still. Then it takes your button out from behind its teeth, where it had been keeping it safe, and lays it on your knee. It cups its two hands, and carries nothing at all, with enormous care, up the length of the cabin, and sets it down on the top step. It looks round to see if you've understood. You have.", effects: [{ does: 'mark', mark: 'met_the_rescuer' }, { does: 'sanity', by: -5 }, { does: 'journal', title: "Who carried me out", text: "I walked into the sea when I was four, in my shoes. I've always supposed that it was my uncle who fetched me back. He couldn't swim." }] },
    ],
  },
  done: "I have the piece from the wreck. It had been cleaned, and it had a compartment to itself, at the end of the row, after the things that were for a child. I have left them what I could spare. On the way back I passed the pools, and in the one with the buttons mine was in the middle.",
  closed: "They asked me if the child was well. I've had letters from the bank, and from the draft board, and twice from a girl in Boston, and I can't remember that anybody ever put it quite like that. I said that he was. When I had laid it out on the step I looked at it, and thought that it was very likely true.",
  aftermath: [{ does: 'mark', mark: 'salvage_goes_on' }, { does: 'give', item: 'scrap_metal', count: 4 }],
};

export const WRECK_VARIANTS: readonly ChapterVariant[] = [ALL_HANDS, THE_CROSSING, THE_SALVAGE];

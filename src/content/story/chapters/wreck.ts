/** Three tellings of the wreck: a crew nobody relieved, a voyage that keeps being made, and a very tidy salvage. */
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
    {
      id: 'muster', do: 'examine', looks: ['map_table', 'writing_desk', 'strongbox', 'trapdoor'], task: "Find out who has still to be relieved", opens: true,
      scene: { title: "The watch bill", text: "Nine names on a card. Against eight of them somebody has made a tick this very week, very wet. The ninth is the captain's. He has the first watch, and the middle, and the morning, and so on down the card, and the writing gets worse. He's been standing everyone else's as well as his own." },
      answers: [
        { id: 'sign', label: "Put your own name down for the next watch", hint: "Somebody has to have it.", then: "You write it in the next space. The pencil is on a string. You aren't a seaman, or not much of one, and you mean to be ashore by dark. All the same you check the hour. It turns out that you're standing up straight.", effects: [{ does: 'mark', mark: 'took_the_watch' }, { does: 'sanity', by: -2 }] },
        { id: 'rule', label: "Rule a line under it, and write 'Paid off'", hint: "It's what they would do in port.", then: "You use the edge of a tide table. PAID OFF, and the date. The ink sits up on the wet card, and doesn't run. From somewhere below there comes a thump, like a kitbag being thrown down on a quay.", effects: [{ does: 'mark', mark: 'paid_off_crew' }, { does: 'sanity', by: 3 }] },
      ],
    },
    { id: 'guardian', do: 'guardian', task: "Meet the crew of {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
  ],
  papers: [
    { title: "Ship's log: standing orders", text: "To all watchkeepers. As some of you can't count, and the mate can't hear, we'll have no eight bells aboard here. At the end of the watch it goes {bell}, and nothing else.\n\nNo man leaves the deck until he hears it. I don't care what he sees. I don't care what it says, or whose voice it uses. He's to stand there until he is relieved." },
    { title: "Ship's log: the stone", text: "October 21st. No sight of land, though we have steered for it all day. The compass goes round like a clock.\n\nThe father drew signs on the chart table, over and over, until I stopped him. He said they were the stones on the hill and that he was only trying to remember. '{Glyph} is the {ordinal},' he kept on saying{sideAside}. I have written it here so that he will let the matter rest." },
    { title: "Ship's log: the last page", text: "October 22nd, or it should be. We are aground. We can see the same landing we left from.\n\nThe hands have gone below. They say that they're comfortable where they are, and the water's up to their necks. I have told them that they aren't relieved. They said, 'Aye, sir.' They come up when it's their turn. They're good men. I don't think that they know." },
    { title: "Under the captain's blotter", text: "If anyone should come. They'll stand down for the bell and not for you. Ring it right. I would do it myself, but I can't let go of this box, I gave the man my word." },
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
    { id: 'bench', do: 'build', structure: 'workbench', task: "Build a workbench at the house" },
    { id: 'rope', do: 'bring', item: 'rope', count: 1, task: "Find or braid a rope" },
    { id: 'wood', do: 'bring', item: 'scrap_wood', count: 8, task: "Gather eight pieces of scrap wood for a boarding plank" },
    { id: 'plank', do: 'plank', task: "Put the boarding plank together at the house" },
    { id: 'board', do: 'board', task: "Go to {place} with the rope and get aboard" },
    { id: 'list', do: 'read', paper: 0, task: "Read the pilot's directions at {noteSite}" },
    { id: 'sign', do: 'read', paper: 1, task: "Find the passenger list at {noteSite}" },
    {
      id: 'cabin', do: 'examine', looks: ['strongbox', 'mirror', 'writing_desk', 'portrait', 'trapdoor'], task: "Look into the passengers' cabin at {place}", opens: true,
      scene: { title: "Cabin 4", text: "It's warm in here. There's a lamp lit, and a smell of oranges and wet wool. Through the porthole it is broad day and blowing hard, on a sea with no fog on it at all. A family of five has just stepped out; the rug is still thrown back. On the smallest bunk somebody's left a wooden horse." },
      answers: [
        { id: 'warn', label: "Leave them a note not to land", hint: "It's 1928 out there. You could try.", then: "DON'T LAND HERE, you write, and then you can't think how to go on. You prop it against the lamp. When you look again the paper's brown, and it has been folded very small and carried about for years. Someone has written on the back, 'We talked it over. But where else would have us?'", effects: [{ does: 'mark', mark: 'warned_1928' }, { does: 'sanity', by: -4 }] },
        { id: 'horse', label: "Take the wooden horse", hint: "You feel you've seen it before.", then: "You have it in your hand before you remember. It was yours. It stood on the windowsill in Kingsport, and it had been your mother's, and before that her father's. One ear's gone. In your hand, now, it has both.", effects: [{ does: 'mark', mark: 'took_the_horse' }, { does: 'give', item: 'keepsake' }, { does: 'sanity', by: -2 }] },
      ],
    },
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
  ],
  papers: [
    { title: "Pilot's directions, 1928", text: "For the master. I'm not going out in that again, so here it is in writing.\n\nWhen you've the island fair ahead, steer for {course1} until you hear surf. Then for {course2}. You'll want to turn sooner, and you mustn't. Hold on, and come round for {course3}, and when it's dead ahead put her at {course4}, and take your hands off.\n\nIf you miss it, you'll strike. And I think (and I'd not say so to the Board) that if you strike you'll have to do it over." },
    { title: "Passenger list", text: "Innsmouth to the Island, December 1927. Waite, 6. Gilman, 5. Eliot, 9. Marsh, 11, and a box.\n\nOne of the Gilman children has drawn on the back with a burnt match. It's {glyph}, again and again. 'That's the {ordinal} one,' somebody has written, in an adult's hand{sideAside}. 'She has never seen the place. None of us has. Ask her how she knows.'" },
    { title: "Breaker's receipt", text: "Newburyport, June 1931. For one steam coaster, stripped. Hull cut into eleven sections and sold for scrap. Bell sold separately to a church. The men asked to have it noted that while they were cutting her there was somebody on the bridge, who asked them, several times, how far it was." },
    { title: "Page of a child's diary", text: "We got there today. We have got there a lot of times now but Father says that this one is the real one. There was a man on the ship, and he had a sad face like Uncle's. I showed him my horse." },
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
    { id: 'guardian', do: 'guardian', task: "Meet whoever is salvaging {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
  ],
  papers: [
    { title: "Notes on the salvage", text: "Seven mornings I have watched them do it. I say 'them'. I've only seen a hand.\n\nIt is always the same four things, and always in this order, whatever else they've got: {tray1}, then {tray2}, then {tray3}, and at the very end {tray4}. A bell will be moved three times until it's got what they want on either side of it. I think that it's writing. I think that we're being told something, very slowly, by somebody with excellent manners who's only got our rubbish to say it in." },
    { title: "Notes on the salvage: the slate", text: "This morning there was a slate from the galley, scrubbed, and propped where I'd be sure to find it. A sign had been scratched on it. {Glyph}. I took it up to the old scholar, who said, 'The {ordinal}{side}. Good Lord. They want us to get it right.' He laughed until he had to hold on to the gate." },
    { title: "Notes on the salvage: an experiment", text: "I left out a good photograph of my late wife. In the morning it was back on my own doorstep, dry, and wrapped in weed. They'd put it with the things that aren't rubbish." },
    { title: "Insurer's inventory", text: "One vessel, total loss. Contents: nil. Our Mr. Pratt reports that on his arrival the contents had been 'put away'. He declines to enlarge on this, and has asked to be moved to fire and theft." },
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
  aftermath: [{ does: 'mark', mark: 'salvage_goes_on' }, { does: 'give', item: 'scrap_metal', count: 4 }],
};

export const WRECK_VARIANTS: readonly ChapterVariant[] = [ALL_HANDS, THE_CROSSING, THE_SALVAGE];

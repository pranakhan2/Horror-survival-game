/** Three tellings of the lighthouse. In all of them the lamp is lit; why it was dark, and what it says, differ. */
import { halfOfTheTruth } from '../splitEvidence';
import type { ChapterVariant } from './variantTypes';

/** The light was never a warning. It was one side of a conversation. */
const THE_ANSWER: ChapterVariant = {
  id: 'light_answer', chapter: 'light', title: "The Light: what the keeper was saying",
  description: "The first piece of the seal I mean to look for is at {pieceSite}. My uncle also writes that the fog cannot stand the lighthouse lamp, and that if it is lit the whole island will be easier to cross. But he has underlined one sentence twice. 'Do NOT simply light it. Find out what it was saying.' {person} may know what he means.",
  asks: ['keeper', 'sceptic', 'witness'],
  spoken: "The lighthouse can thin the fog. I've seen it. But the keeper never let that lamp just turn. He had a lever up there, and he worked it by hand, all night, long and short. I thought it was a fault in the machine. Then one night I looked the other way, out past the reef, and something was flashing back.",
  company: { title: "{person} on the stairs", text: "{person} stops on the ninth step and will not say why. Then: 'He used to count these out loud. Every night, going up. I could hear him from the road. In all those years he only ever counted up.' You both listen for a while. Then you go on, not counting." },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the lighthouse ({personSite})" },
    { id: 'copybook', do: 'read', paper: 4, task: "Read what a child saw from a bedroom window, at {noteSite}" },
    {
      id: 'question', do: 'examine', at: ['ferry_dock', 'fishing_camp', 'village', 'cabin', 'campsite'], looks: ['mirror', 'loose_boards', 'cairn', 'tide_pool', 'strongbox', 'machine'], task: "Work out what the reef has been asking, from {at}",
      scene: { title: "A view of the reef", text: "You can see the reef from here, when the fog lets you. Somebody used to sit in this spot. There's a flat stone, and a row of pebbles set out on it in four sorts, white, black, green, and a cracked one, as a person might who was trying to learn a language and had no slate. The lights are out there. They're doing what they do every night. You try to get it down." },
      puzzle: {
        options: ["Three lights together", "One light, very low", "The lights go out from left to right", "A green one, by itself"], length: 3,
        told: ["three lights together", "one light, very low", "the lights going out from left to right", "a green one by itself"],
        wrong: "You lay the pebbles down in a row, and watch it come round again. It isn't that. It's like getting the words of a song right and the tune wrong. Out on the reef they begin once more from the beginning, slowly, as one does for a foreigner.",
        nudge: "The child had it, in the copybook. The question goes: {question}. Then there's a gap, about as long as it takes somebody to draw breath and answer.",
      },
      done: { title: "What they ask", text: "It comes round twice more while you sit there, the same each time, with a gap left at the end. It really isn't hard, once you have the row of pebbles in front of you. Something is asked, and room is left for a reply, and nobody has replied since the nineteenth of October. They have not stopped being polite about it. You notice, though, that the gap is getting shorter." },
    },
    { id: 'neighbour', do: 'ask', of: ['witness', 'sea_bound', 'sceptic'], task: "Ask {neighbour} about the last night the light was worked ({neighbourSite})", spoken: "The last night that lamp was lit, I was out at the back with a bucket. I know the keeper's signal like I know my own knock. That night it came out wrong. Every light on the reef went off at once, the way a room goes quiet. Then they all came on again, and they were nearer. The keeper wrote to someone about it. I saw the letter, still waiting for the boat." },
    { id: 'letter', do: 'read', paper: 5, task: "Find the letter the keeper wrote about his last night, at {noteSite}" },
    { id: 'key', do: 'key', to: 'place', task: "Find the lighthouse key. It should be at {keySite}" },
    { id: 'log', do: 'read', paper: 0, task: "Read the keeper's log at {noteSite}" },
    {
      id: 'chart', do: 'examine', looks: ['map_table', 'writing_desk', 'bookshelf'], task: "Look over the keeper's chart table at {place}", opens: true,
      scene: { title: "The chart of the reef", text: "Devil Reef is drawn in with great care. There is no lighthouse on it, and no buoy. The keeper has marked eleven lights there all the same, with the hour at which each first appeared. The earliest is from 1949. Beside it he's written, 'It asked. I didn't like to be rude.'" },
      answers: [
        { id: 'follow', label: "Follow the pencil line to the edge", hint: "The line leaves the paper.", then: "The pencil line goes from the reef to the lighthouse, and then on, inland, over the edge of the chart. He has continued it on the table itself, and down the leg, and across the floor, to a door that you'd taken for a cupboard. It isn't locked now.", effects: [{ does: 'sanity', by: -2 }] },
        { id: 'count', label: "Count the lights against the hours", hint: "He was methodical. So can you be.", then: "There are eleven lights and twenty-nine years. They come faster towards the end; the last four are all from this October. The key to the inner door has been hung on the eleventh, on a brass pin, where he'd be sure to see it every time.", effects: [{ does: 'mark', mark: 'counted_lights' }] },
      ],
    },
    halfOfTheTruth('spoiling', 'light', {
      task: "Go through the back pages of the light's log, at {place}", looks: ['writing_desk', 'bookshelf', 'strongbox', 'loose_boards'],
      scene: { title: "The daily log", text: "The keeper's book for the reef is one thing. This is the other, the proper one, that belongs to the Company: oil, wind, ships passing. He wrote it up every day of his life, and it's as dull as a wall. You turn to October all the same." },
    }),
    { id: 'sign', do: 'read', paper: 1, task: "Find the next page of the keeper's log at {noteSite}" },
    { id: 'fuse', do: 'part', item: 'fuse', task: "Find a fuse, or make one at a workbench" },
    { id: 'fuel', do: 'part', item: 'fuel_can', task: "Find a can of fuel" },
    { id: 'power', do: 'power', task: "Start the generator at {place}" },
    {
      id: 'mistake', do: 'examine', looks: ['machine', 'lever', 'strongbox', 'ship_bell', 'mirror'], task: "Work out what the keeper said by mistake on his last night",
      scene: { title: "The practice key", text: "There's a second lever here, a toy of a thing, with a torch bulb on the end of it. He used it to practise with in the daytime, when his hands had got bad. He has written the words round the edge of the plate, in the order that he learned them, each with its flash. The dust on it has been disturbed in three places. If you knew which came first you could say what he said." },
      puzzle: {
        options: ["The flash for 'come'", "The flash for 'soon'", "The flash for 'the boy'", "The flash for 'thank you'", "The flash for 'who's there'"], length: 3,
        told: ["'come'", "'soon'", "'the boy'", "'thank you'", "'who's there'"],
        wrong: "The little bulb blinks. You look out at once, before you've had time to think why you should. Nobody can have seen it from the reef in daylight, a torch bulb in a window. All the same you put your hand over it.",
        nudge: "His letter gives it, for whoever has the heart to read to the end. What he sent on the last night was {mistake}, in that order. He'd meant to say 'Not yet.'",
      },
      done: { title: "What he said by mistake", text: "You do it once, with your hand cupped round the bulb. {Mistake}. It isn't grammar. It would do, though. If you had been asking a question every night for twenty-nine years, and that was the answer that you got, you'd have put your hat on. They've been on their way in ever since, a little nearer every night, and there is only one thing to be done about it, and that's to take it back." },
    },
    {
      id: 'flashes', do: 'examine', looks: ['lever', 'machine', 'ship_bell'], task: "Set the shutter to give the keeper's answer", opens: true,
      scene: { title: "The shutter", text: "A brass lever, worn thin in the middle by one hand. It drops a shutter over the lamp. Four movements are cut on the plate behind it, and four little pegs can be set in a row, so that it will go on giving the same answer when nobody is there. The pegs are out. Whatever he used to say, it has stopped being said." },
      puzzle: {
        options: ["A long flash", "A short flash", "Dark", "A flutter"], length: 4, repeats: true,
        wrong: "You set the last peg and try it once with your hand over the glass. Out beyond the reef a light comes on, very quickly, like somebody sitting up. That was not what he used to say. You pull the pegs out again.",
        penalty: [{ does: 'sanity', by: -4 }],
        nudge: "I have been over the log again. What the keeper sent, every night for twenty-nine years, was this: {flashes}. I ought to set the pegs to that, in that order.",
      },
      done: { title: "Not yet", text: "The pegs hold. You try it with your hand over the glass, and beyond the reef one small light answers, once, and goes out. You have the odd impression that you've been thanked. Above you a catch slips, and the hatch to the lamp room swings down." },
    },
    { id: 'lamp', do: 'lamp', task: "Light the lamp at {place}" },
    halfOfTheTruth('motive', 'light', {
      task: "See what else the keeper wrote down, behind the lamp at {place}", looks: ['loose_boards', 'mirror', 'bookshelf', 'strongbox', 'grandfather_clock'],
      scene: { title: "Behind the lamp", text: "With the lamp lit you can read what is on the back of the lamp-room door. He'd used it for things that were not oil, or wind, or ships. Most of them are only about the price of tobacco. Some of them have been written small." },
    }),
    { id: 'guardian', do: 'guardian', task: "Meet what has come to the rocks below {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'window', do: 'examine', at: 'house', looks: ['mirror', 'writing_desk', 'portrait', 'bookshelf', 'machine'], task: "Watch for the light from {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "There's nothing to see by day. I should look when it is dark, and the lamp is turning.",
      scene: { title: "From the upstairs window", text: "There it goes: long and short, long and short, over the roofs. You had not expected to be so pleased. You count it through twice. Then the reef answers, as it ought to, once, and goes out. And then something down on the rocks below the house, a great deal closer than the reef, asks the question again. This time it isn't asking the lighthouse." },
      also: [
        { when: [{ is: 'marked', mark: 'reef_remembers' }], text: "It's low down, about as high from the ground as a child of four. You suppose that it's meant to make things clearer." },
        { when: [{ is: 'marked', mark: 'met_the_rescuer' }], text: "Beside the light there is a small dull gleam, twice. Spectacles." },
      ],
      answers: [
        { id: 'answer', label: "Give it the keeper's answer from here", hint: "You know the words. It has asked you by name, very nearly.", then: "You use the bedroom lamp and a tea tray. 'Not yet.' It takes a while to go away. It isn't angry. You have the feeling of having shut a door on somebody's foot, somebody who'd come a long way and brought a cake. But it goes; and one of the others in the house, who had got up for a glass of water and seen you at it, goes back to bed without a word.", effects: [{ does: 'mark', mark: 'house_answers' }, { does: 'sanity', by: 3 }] },
        { id: 'curtain', label: "Draw the curtains", hint: "It is the lighthouse's business, not yours.", then: "You draw them, and sit on the edge of the bed. You can still see it, a little square of light on the cloth that comes and goes. It asks eleven times. After that it stops, and you lie awake until morning listening for whether it has gone or has only decided to take that for a yes.", effects: [{ does: 'mark', mark: 'left_it_asking' }, { does: 'sanity', by: -4 }] },
      ],
    },
    { id: 'relief', do: 'ask', of: ['keeper', 'penitent', 'sceptic', 'order_child'], task: "Ask {relief} who is to have the light after this ({reliefSite})", spoken: "Pegs. You've left it to four pegs. Suppose that a gull gets in, or one of them swells with the damp? Somebody has to go up there and look, every single night, until they're too old for the stairs. I've lain awake over it. I would do it, I think. Only I would want to be asked. The keeper was never asked, you know. There's a letter from the Company about it. Read that before you decide." },
    { id: 'company_letter', do: 'read', paper: 6, task: "Read the Company's letter about the light, at {noteSite}" },
    {
      id: 'watchbill', do: 'examine', at: 'house', looks: ['writing_desk', 'grandfather_clock', 'machine', 'bookshelf', 'loose_boards', 'map_table', 'piano'], task: "Settle at {house} who is to mind the light",
      scene: { title: "A list for the wall", text: "You rule a sheet of paper into thirty-one squares, and sit and look at it. It is only a lamp. It's one word a night. It is every night, though, in all weathers, for as long as there is a reef, and whoever does it will never again be able to say that they'll be late, or that they have a cold. The keeper did ten thousand of them. You sharpen the pencil." },
      answers: [
        { id: 'ask', label: "Write in {relief}, and go and ask", hint: "It ought to be somebody who was asked.", then: "You go and ask, standing up, with your hat in your hand, since it seemed to want that. {relief} thinks it over for as long as it takes to boil a kettle. 'Thursdays off,' says {relief}. You shake hands on it. That night the light comes on four minutes early, by somebody who is afraid of being late.", effects: [{ does: 'mark', mark: 'light_has_a_keeper' }, { does: 'morale', by: 8 }] },
        { id: 'share', label: "Put everybody's name down, turn about", hint: "Nobody should have to do it alone for twenty-nine years.", then: "There's an argument, of course. There's one about who has Sundays. But there is a list on the wall by evening, with crossings-out, and somebody's drawn a small lamp in the corner. You had thought that the word would mean less if it came from a different hand each night. The reef does not seem to think so. It has started to say good night.", effects: [{ does: 'mark', mark: 'light_is_shared' }, { does: 'morale', by: 6 }, { does: 'sanity', by: 3 }] },
        { id: 'pegs', label: "Leave it to the pegs", hint: "They have been cut to last.", then: "You tear up the sheet. The pegs were made by a man who knew that nobody was coming, and he made them well. You tell yourself so. You've got into the way, all the same, of waking at a quarter to three, and lying there until you've counted it through: long, and short, and whatever comes after that.", effects: [{ does: 'mark', mark: 'light_left_to_pegs' }, { does: 'sanity', by: -3 }] },
      ],
    },
  ],
  papers: [
    { title: "Keeper's log: the answer", text: "For whoever has the light after me.\n\nONE can of fuel and ONE fuse, and she'll start. That is the easy part.\n\nThey ask every night. It is always the same question and I worked it out by about 1952. It is only 'May we come up?' You need not be frightened of them. They're very correct. But you must answer, and you must answer the same. I send {flashes}. It means 'Not yet.'\n\nIn all these years I have never been able to find out what they'd do if somebody sent nothing at all." },
    { title: "Keeper's log: visitors", text: "October 3rd. The old scholar was here again, to look at the marks scratched on the lamp room wall. They are older than the lighthouse. The builders used stone from the circle.\n\nHe copied one out and was very pleased. '{Glyph},' he said. 'That is the {ordinal} stone{side}.' He asked me to write it down in case he forgot. He did not look to me like a man who forgets." },
    { title: "Keeper's log: my relief", text: "The Company writes that the light is to be made automatic, and I'm to have a clock. I wrote back asking whether the machine would be able to say no. They have sent a second letter about the clock." },
    { title: "Keeper's log: last entry", text: "Hands very bad tonight. Dropped the last flash. I believe I may have said something else." },
    { title: "Copybook: What I Saw From My Window", text: "By P. Gilman, aged 9.\n\nThere are lights on the reef that no body has got a boat for. They do it every night after I am ment to be asleep. First there is {question1}. Then it is {question2}. Then it is {question3}, and then they wait. Then the lighthouse gives them there answer and they stop.\n\nMy mother says it is fish. I do not think that a fish would wait.\n\n(In red ink: 'Very observant, Philip. We do not begin a sentence with And. Please do not write about this again.')" },
    { title: "Letter, stamped but not sent", text: "To whoever sees to these things at the Company.\n\nSirs, I have to report a mistake. My hands are not what they were, and on the 19th instant, there being a good deal of noise from the hill, I looked round. I ought to have sent them the usual. What I sent was {mistake1}, and then {mistake2}, and then, God forgive me, {mistake3}. I learned all of those by watching. I never meant to use them.\n\nI put the shutter up at once, but one can't unsay a thing. They were so pleased. I had to sit on the stairs.\n\nI've been twenty-nine years here without an error, and I should like that taken into account." },
    { title: "From the Company, re: the light", text: "Dear Sir,\n\nThe automatic apparatus will be delivered on the spring boat. It shows a plain fixed light and requires no attendance. In answer to your third letter: no, it cannot be made to 'say no'. We do not understand the question, and nor does the manufacturer.\n\nWe note that you have not had leave since 1949. This would appear to be an oversight. The clerk who should have written to ask if you were willing to stay on died that winter, and it seems that nobody thought of it again. We trust that you have been comfortable." },
  ],
  guardian: {
    card: { title: "Something comes up to hear the answer", text: "A Deep One has climbed the rocks below {place}. It is taller than the door, and it does not come any nearer. It is looking up at the lamp, and then at you, and then at the lamp, like somebody at a counter who has been waiting longer than he thinks is right." },
    monsters: [{ kind: 'tide_horror', count: 1 }],
    fight: { label: "Fight it", then: "You raise your weapon. It looks at that for a moment, and seems to come to a decision about you." },
    answers: [
      { id: 'show', label: "Answer it yourself, with a hand light", hint: "Needs a light in your hand. Long and short, as the keeper did.", when: [{ is: 'lightLit' }], lacking: "You need a light in your hand, and lit.", then: "You give it the keeper's answer, with your palm for a shutter. It takes you two tries. The great flat eyes follow each flash. Then it bows, a thing that you'd not have thought it had the bones for, and goes backwards into the water. It'll be back tomorrow night to ask. Somebody will always have to be here, you think, and then you think of the pegs.", effects: [{ does: 'sanity', by: 6 }, { does: 'mark', mark: 'answered_the_reef' }] },
      { id: 'ask_why', label: "Ask it what it wants", hint: "The keeper never did.", when: [{ is: 'marked', mark: 'counted_lights' }], then: "You say it aloud, feeling foolish. It thinks. Then it lifts one long hand and points, not at the lamp or at you, but past you, inland, to where your uncle's house is; and holds the hand flat, palm down, at about the height of a child of four. Then it goes away. You stand there until your teeth are chattering.", effects: [{ does: 'sanity', by: -8 }, { does: 'mark', mark: 'reef_remembers' }, { does: 'journal', title: "How tall I was", text: "It showed me with its hand how tall I had been. I was four. I had been told that I went into the sea and was carried out again. I had not thought to ask who by." }] },
    ],
  },
  done: "The lamp is burning, and it is saying what the keeper said. I have the piece of the seal. He had put it in his own locker, wrapped in a flag. There was a label on it: 'They gave me this to mind for them in 1949. I have never known what for.'",
  closed: "The reef asks, and it is answered. That is all it ever wanted, as far as I can tell: not the island, not even me, or not only me, but for somebody to be there when it spoke. I used to think of a lighthouse as a thing that told you where the rocks were.",
  aftermath: [{ does: 'mark', mark: 'reef_answered' }, { does: 'morale', by: 4 }],
};

/** From outside there are five windows. From inside there are four. */
const THE_ROOM: ChapterVariant = {
  id: 'light_room', chapter: 'light', title: "The Light: the fifth window",
  description: "The first piece of the seal I mean to look for is at {pieceSite}. If I can light the lamp there the fog will draw back from the island. My uncle has drawn the lighthouse in his margin, twice, once from the road and once from inside. In one drawing there are five windows. In the other there are four. {person} knew the keeper's family.",
  asks: ['keeper', 'mothers_friend', 'order_child'],
  spoken: "The lighthouse can thin the fog. I've seen it. It needs a can of fuel and a fuse to start. But go gently in there. The keeper had a wife, Alma. Everybody was told that she'd gone to her sister's, in 1967. He went on buying for two. I sold him her size in slippers every Christmas until this one.",
  company: { title: "{person}, looking up", text: "'There,' {person} says, from the path. 'Third from the top. She used to have a geranium in it.' You both look. There is a window, and there is something red in it. When you're inside and count again, there is only a wall where it should be." },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the lighthouse ({personSite})" },
    { id: 'postmistress', do: 'read', paper: 4, task: "Read what the postmistress noticed, at {noteSite}" },
    {
      id: 'letters', do: 'examine', at: ['village', 'ferry_dock', 'cabin', 'farm'], looks: ['writing_desk', 'strongbox', 'loose_boards', 'bookshelf', 'portrait'], task: "Put Alma's letters from her sister's in order, at {at}",
      scene: { title: "Letters from Alma", text: "A shoe box, never collected. They're the letters that Alma sent home from her sister's, after 1967, to friends on the island, so that nobody should worry. They are chatty and kind, and not one of them has a date on it. The hand is a woman's. It's a very good woman's hand. It leans a little too hard on the pen." },
      puzzle: {
        options: ["The one about the geranium", "The one about the wallpaper", "The one about the cold baths", "The one about the sister's cat"], length: 4,
        told: ["the geranium", "the wallpaper", "the cold baths", "the sister's cat"],
        wrong: "Read like that it's nonsense. She has papered the room before she's got a room, and the cat dies and then has kittens. You shuffle them together again.",
        nudge: "The postmistress noted them down as they came: {letters}. I had better read them that way round, and mind what she says about the view.",
      },
      done: { title: "Her sister's house", text: "In the right order you can see it happen. In the first she misses the sea air. In the next, there's a light that comes in at her sister's window at night, but it's company. In the third she has counted it: every nine seconds. In the last she says that she can hear him on the stairs. There wasn't any sister. She was writing to them from the lighthouse, or he was, with the door locked, eighty steps above their heads." },
    },
    { id: 'chandler', do: 'ask', of: ['witness', 'sceptic', 'penitent'], task: "Ask {chandler} what the keeper bought for that room ({chandlerSite})", spoken: "The year Alma went, the keeper bought a door from me. One door, with a frame. I asked where it was going and he said, 'In a wall.' Then it was salt, a sack every month. Then a bolt. I asked him which side the bolt went on. He looked at me for so long that I got frightened, and he said, 'Hers, of course.' There was a letter of hers, too, a real one. He couldn't bring himself to burn it." },
    { id: 'real_letter', do: 'read', paper: 5, task: "Find the letter that Alma really wrote, at {noteSite}" },
    { id: 'key', do: 'key', to: 'place', task: "Find the lighthouse key. It should be at {keySite}" },
    { id: 'log', do: 'read', paper: 0, task: "Read the keeper's housekeeping book at {noteSite}" },
    {
      id: 'plates', do: 'examine', looks: ['writing_desk', 'bookshelf', 'portrait', 'grandfather_clock'], task: "Look for where the keeper took the second supper, at {place}",
      scene: { title: "The second supper", text: "A tray, with a cloth on it, laid for one. The plate has been washed. It is still wet, and there's sand in the fold of the napkin. Under the plate he has kept every note that ever came back with it, eleven years of them. They all say the same thing, in a hand that gets larger and rounder and less like writing: 'Thank you dear. A bit salty.'" },
      answers: [
        { id: 'read', label: "Read them all, in order", hint: "It will take some time.", then: "By 1974 the letters are as big as plums. By this spring it's only a wet print on the paper, four fingers and a web. The last isn't from her. 'She has not touched it since Tuesday. I've been so slow. The door is not locked on my side. I never thought to ask if it was locked on hers.'", effects: [{ does: 'pass', minutes: 30 }, { does: 'mark', mark: 'read_almas_notes' }, { does: 'sanity', by: -3 }] },
        { id: 'leave', label: "Put the plate back as you found it", hint: "It is not your supper.", then: "You square it on the cloth, with the fork on the left. When you turn round the house seems a little less like somebody holding their breath.", effects: [{ does: 'sanity', by: 2 }] },
      ],
    },
    halfOfTheTruth('spoiling', 'light', {
      task: "Go through the log beside the keeper's supper tray, at {place}", looks: ['bookshelf', 'writing_desk', 'strongbox', 'map_table'],
      scene: { title: "The daily log", text: "He kept two books, one for the house and one for the light. The second is under the tray, to stop it rocking. It's only wind and oil, and ships going by. But he had nobody to talk to on the stairs, and he has let a few other things get in." },
    }),
    { id: 'sign', do: 'read', paper: 1, task: "Find another page in the keeper's hand at {noteSite}" },
    {
      id: 'knocks', do: 'examine', looks: ['loose_boards', 'bookshelf', 'mirror', 'trapdoor'], task: "Find the way in to the fifth window, after dark", opens: true,
      scene: { title: "A wall that is not a wall", text: "It has been papered, but the paper gives a little under your hand, and it's cold in the shape of a door. You put your ear to it. There is a slow drip, and a large room, larger than it can be." },
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "It's only a wall by daylight. The keeper took her supper up after dark. I should come back in the evening.",
      puzzle: {
        options: ["Knock with your knuckles", "Scratch with your nails", "Lay your palm flat", "Say 'Supper, Alma'"], length: 3,
        told: ["knock with my knuckles", "scratch a little with my nails", "lay my palm flat to the paper", "say 'Supper, Alma'"],
        wrong: "Nothing. Then a chair creaks on the other side, as if somebody had half got up and thought better of it. You had it wrong, and she's shy.",
        nudge: "I've found it, on the back of a grocery list. When he took her tray up, this is what he did: '{knocks}.' It was never written down for me, and I feel a trespasser.",
      },
      done: { title: "Alma's room", text: "A bed, a geranium, a wireless, all under a skin of salt. The window stands wide open over the sea. The bolt is on the inside, and has rusted open; it has been open for years. She could have left whenever she wanted. The slippers are by the bed, all eleven pairs, and not one has ever been worn." },
    },
    {
      id: 'evening', do: 'examine', looks: ['mirror', 'portrait', 'grandfather_clock', 'piano', 'altar_niche', 'loose_boards'], task: "Set Alma's room to rights, as it was of an evening",
      scene: { title: "An evening in", text: "It has been let go. The chair is on its side. The wireless has run down in the middle of a word. You have the oddest wish to make it nice for her; and then you think that it isn't so odd. She came when things were as she liked them. You need to know whether she still does, before you put a light through her window." },
      puzzle: {
        options: ["Turn the lamp down low", "Start the wireless", "Water the geranium", "Set out the slippers", "Lift the window an inch"], length: 4,
        told: ["the lamp turned low", "the wireless", "the geranium", "the slippers", "the window lifted an inch"],
        wrong: "It doesn't look like anywhere that somebody lived. It looks like a shop window. You put everything back as it was, and stand for a minute with the watering can in your hand.",
        nudge: "Her own letter has it, what she liked of an evening, and in what order: {evening}. He did it for her every night. He never told a soul, and neither did she, except her sister.",
      },
      done: { title: "Somebody on the sill", text: "The wireless finds a dance band. The lamp makes a small yellow room inside the bigger, wetter one. You have just stepped back to look at it when the curtain moves, and there are four long fingers on the sill, quite still. They don't belong to anything that you can see. They stay there for the whole of one waltz. Then they're gone, and there is a ring of water where they were. She does still come, then. She's been coming all along." },
    },
    { id: 'fuse', do: 'part', item: 'fuse', task: "Find a fuse, or make one at a workbench" },
    { id: 'fuel', do: 'part', item: 'fuel_can', task: "Find a can of fuel" },
    { id: 'power', do: 'power', task: "Start the generator at {place}" },
    {
      id: 'window', do: 'examine', looks: ['mirror', 'portrait', 'ship_bell', 'lever'], task: "Decide what to do about the open window, before you light the lamp", opens: true,
      scene: { title: "The open window", text: "The lamp turns directly above this room. When it is lit there'll be a white light through here every nine seconds, all night. You can see the wet marks on the sill where something has been in the habit of climbing up. There is a new one." },
      answers: [
        { id: 'shut', label: "Shut the window, and bolt it", hint: "She won't be able to come in this way.", then: "It takes your whole weight. When the bolt goes home there's a small sound from the rocks. It might be a seal.", effects: [{ does: 'mark', mark: 'shut_out_alma' }] },
        { id: 'blanket', label: "Hang the blanket over it", hint: "The light would hurt her eyes.", then: "You hang it from the curtain rail and tuck in the edges. It's what he would have done, if he had ever got so far as to light the lamp. You think that may be why he didn't.", effects: [{ does: 'mark', mark: 'shaded_alma' }, { does: 'sanity', by: 3 }] },
      ],
    },
    { id: 'lamp', do: 'lamp', task: "Light the lamp at {place}" },
    halfOfTheTruth('motive', 'light', {
      task: "See what the keeper wrote on the lamp-room door, at {place}", looks: ['loose_boards', 'machine', 'map_table', 'strongbox', 'bookshelf'],
      scene: { title: "Behind the lamp", text: "With the lamp going round you can read the back of the lamp-room door, a line at a time, every nine seconds. It's where he put things that he couldn't tell her, in case she worried. You wait for each of them to come round." },
    }),
    { id: 'guardian', do: 'guardian', task: "Meet who has come to {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'doorstep', do: 'examine', at: 'house', looks: ['loose_boards', 'mirror', 'writing_desk', 'portrait', 'machine'], task: "See what has been left at {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "The step is wet, and that's all. Whatever comes, it comes after dark.",
      scene: { title: "On the step", text: "Somebody has been. There's a tray on the step, laid for one, with a cloth, and the cloth has been wrung out. On it is a fish, cleaned, on a plate, and a sprig of something red. You go in again, and count who's in the house, and then look at the plate. It has been brought for one person in particular. There's a napkin ring with a name on it, and the name is not yours. It's {lodger}." },
      also: [
        { when: [{ is: 'marked', mark: 'fed_alma' }], text: "The fork is on the left. You'd shown her that." },
        { when: [{ is: 'marked', mark: 'shut_out_alma' }], text: "There are marks at every one of the ground-floor windows, at the bottom of the sash. She has tried them all, quite gently. She'll have thought that they were all like that." },
        { when: [{ is: 'marked', mark: 'fought:light' }], text: "There is only one of them out there now, and you know why. It's the old man who has laid this. He has tucked a slipper under the cloth, size five." },
      ],
      answers: [
        { id: 'bring', label: "Bring it in, and say who it's for", hint: "It is addressed.", then: "You put it down on the kitchen table and say the name. Everybody looks. {lodger}'s not there, of course, but the news will be, by breakfast. No one says anything until somebody says, 'Well, it's a good fish,' and someone else laughs, and has to go out.", effects: [{ does: 'mark', mark: 'named_the_next' }, { does: 'morale', by: -3 }] },
        { id: 'quiet', label: "Say nothing here, and go and see {lodger}", hint: "It might be that nobody else knows yet.", then: "You wash the plate and put it at the back of the cupboard. The napkin ring you keep in your pocket. It's silver, and it has been a long time in the water, and it's been engraved by someone whose hand was too big for the tool. It will have taken her all week.", effects: [{ does: 'mark', mark: 'kept_the_ring_quiet' }, { does: 'sanity', by: -2 }] },
      ],
    },
    { id: 'lodger', do: 'ask', of: ['sea_bound', 'heir', 'mothers_friend', 'keeper'], task: "Take the napkin ring to {lodger} ({lodgerSite})", spoken: "So you know. I thought I had it hidden. It's my hands, mostly. They don't dry. I went up to that lighthouse in the summer and asked how it's done, how you keep somebody. The keeper showed me the room. It was such a nice room. I came down all those stairs, and I was sick in the road. Would you want it? If I asked you to put a bolt on a door for me, would you do it?" },
    { id: 'advice', do: 'read', paper: 6, task: "Read what the keeper wrote for whoever came next, at {noteSite}" },
    {
      id: 'spare_room', do: 'examine', at: 'house', looks: ['writing_desk', 'grandfather_clock', 'bookshelf', 'portrait', 'loose_boards', 'map_table', 'piano'], task: "Decide what {house} will do for {lodger}",
      scene: { title: "The room at the end", text: "There's a room at the end of the landing that nobody uses. It has a window over the water. You stand in the door of it, with {lodger}'s question going round in your head, and you see that you've already moved the chair to where the light would be better. That must be how it began with him. He'd only moved a chair." },
      answers: [
        { id: 'open', label: "Offer the room, with no bolt on either side", hint: "To come and go, for as long as it lasts.", then: "You take the lock off altogether, and fill in the screw holes. You tell {lodger} that the window opens and that so does the door. 'And when I don't come back in?' says {lodger}. You say that you'll leave the lamp on for a week, and then you'll stop. {lodger} nods, a good many times. It's the first thing that anybody has said about it that had an end.", effects: [{ does: 'mark', mark: 'room_without_a_bolt' }, { does: 'morale', by: 5 }, { does: 'sanity', by: 4 }] },
        { id: 'down', label: "Promise to walk down to the water with them", hint: "When it's time, and not before.", then: "'I won't keep you,' you say. 'But I'll go down with you, when it's time. I'll carry your shoes.' {lodger} looks at you as if you'd offered to pay off the mortgage. Alma had written it, and he'd never found the letter, or he had found it and couldn't: it isn't far down, and I would have held your hand.", effects: [{ does: 'mark', mark: 'will_carry_shoes' }, { does: 'sanity', by: 5 }] },
        { id: 'bolt', label: "Fit the bolt, on {lodger}'s side", hint: "It's what was asked for.", then: "You drill the holes yourself. You put it on the inside, as he did. {lodger} slides it home, and back, and home again, and says that it's a lovely smooth action. You go down and sit in the kitchen. Everybody's listening to the wireless, a little louder than usual.", effects: [{ does: 'mark', mark: 'another_bolt' }, { does: 'morale', by: -4 }] },
      ],
    },
  ],
  papers: [
    { title: "Keeper's housekeeping", text: "ONE can fuel, ONE fuse, or she won't turn. I have let her stop. The light's bad for A.'s eyes.\n\nMilk, 2. Chops, 2. Slippers, size 5, wide.\n\nMust not go in without letting her know. She gets in a state if she's not had time to arrange her hair. So first I {knocks1}, and then I {knocks2}, and then I {knocks3}, and by then she's ready for me. It has always been that way round. You'd think after eleven years I would just walk in, but I was brought up to knock." },
    { title: "Keeper's housekeeping: the wall", text: "The old scholar came about the marks on the lamp room wall. He says that the stone's from the circle. '{Glyph},' he said. 'The {ordinal} stone{side}.' He was so taken with it that he never noticed me standing in front of the wallpaper.\n\nOr he did notice. He asked after Alma on his way out. Nobody has asked after her since 1970. I had to go and sit down." },
    { title: "From Alma", text: "My dear, it was never that I minded the room. You've been so careful of me. I only wish you'd have come out and looked over the edge. It isn't far down and I'd have held your hand. A." },
    { title: "Keeper's housekeeping: last page", text: "Found the window open and the bed cold. I have been taking up supper to an empty room, and somebody has been kind enough to eat it. I'm going down to the rocks to say that I'm sorry." },
    { title: "Postmistress's daybook", text: "I don't read people's letters. But I do know the post, and I can say this: there's not been a letter come off the boat from Alma's sister since 1967. And yet there they are in the sorting, for Mrs. Waite, for the Eliots, for me, with a stamp on and no postmark.\n\nThe first was the one about {letters1}. Then we all had {letters2}. Next was {letters3}, which made me laugh, and last of all the one about {letters4}. After that they stopped.\n\nI cancelled the stamps and sent them out. It isn't my place to ask how a letter from Boston comes to have been put through my own door by hand." },
    { title: "From Alma, to her sister", text: "You mustn't fret. He is so good to me. I get tired by the evening, and it's hard to talk now with my mouth as it is, so he's learned to do it without being told. First there's {evening1}. Then he sees to {evening2}. Then it's {evening3}, and at the very end {evening4}, and he sits with me until it gets light.\n\nI haven't told him that I could go. The bolt's on my side, it always was. I have only to pull it. But he would come up with the tray and there'd be nobody there, and I can't think how he would get down the stairs again.\n\nIt's lovely out, isn't it? I can hear it all night." },
    { title: "To anybody it may happen to", text: "I am told there will be others, so I'm setting down what I know.\n\nKeep it damp. Keep it dark. They like to be read to. The light hurts them. They don't stop loving you; I'd been afraid of that, and they do not.\n\nI thought that I was looking after her. I've had time to think it over, with an empty tray in my hands. She was looking after me. She could have been out in it for eleven years. If it's somebody of yours, then build the room by all means, but ask them. Every so often, ask them again." },
  ],
  guardian: {
    card: { title: "Alma", text: "She has come up the outside of the tower. She fills the window from side to side, grey-green and streaming, with a white belly and round, unshutting eyes. On one enormous finger there's a wedding ring. It has been let out twice. She looks at you, and at the tray, and round behind you for somebody else." },
    monsters: [{ kind: 'tide_horror', count: 1 }],
    fight: { label: "Fight her", then: "She had not come to fight. That is plain from how slowly she understands that you have." },
    answers: [
      { id: 'supper', label: "Lay the tray for her", hint: "Needs something to eat: a tin, preserves or fresh fish.", when: [{ is: 'anyOf', of: [{ is: 'carrying', item: 'fresh_fish' }, { is: 'carrying', item: 'canned_food' }, { is: 'carrying', item: 'preserves' }] }], lacking: "You have nothing to put on the plate.", then: "You knock on the table, first, so that she'll know it's coming. She eats with the fork, or tries to. Afterwards she lays one cold hand along your face, as you would to a child that isn't yours, and says a word. It's a man's name. Then she goes out by the window. You leave it unbolted.", effects: [{ does: 'sanity', by: 5 }, { does: 'mark', mark: 'fed_alma' }] },
      { id: 'tell', label: "Tell her that he went to look for her", hint: "You have read all her notes.", when: [{ is: 'marked', mark: 'read_almas_notes' }], then: "'He went down to the rocks,' you say. 'He wanted to say sorry.' She doesn't make a sound. But she turns the ring round, once, and again; then she points down, and shows you two fingers held together. He'd found her, then. She has only come up to put the light out, as you would, going round the house last thing at night. You explain that you need it. She considers that, and nods.", effects: [{ does: 'sanity', by: 8 }, { does: 'mark', mark: 'alma_and_keeper' }] },
    ],
  },
  done: "The lamp is lit. The piece of the seal was in with the slippers, eleven pairs and a box that rattled. On the lid he had written, 'A. says this is the only thing in the house that doesn't smell of the sea.' From the road, tonight, I could count five windows, and there was a geranium in the third.",
  closed: "The keeper built a room for his wife, and she stayed in it to please him, and that was eleven years. I have been told that this is a story about a monster. I think there may be more rooms like it than the one, and that not all of them are on this island, or have any water in them at all.",
  aftermath: [{ does: 'mark', mark: 'fifth_window' }, { does: 'sanity', by: 4 }],
};

/** The keeper wrote down tomorrow's weather. It was always right. */
const THE_FORECAST: ChapterVariant = {
  id: 'light_forecast', chapter: 'light', title: "The Light: tomorrow's weather",
  description: "The first piece of the seal I mean to look for is at {pieceSite}. If the lamp there can be lit, the fog will draw back. My uncle did not like the place. He writes that there is a weather machine under the lighthouse that the government left behind in 1928, that it has never once been wrong, and that he has stopped looking at it. {person} may know more.",
  asks: ['sceptic', 'keeper', 'witness'],
  spoken: "The lighthouse can thin the fog. I've seen it. It wants a can of fuel and a fuse. But there's a machine in there that prints the weather, for the next day. We used to set our boats by it. Then in September it printed one word, over and over, for a month. FOG, it said. The sun was shining. We all had a good laugh about it.",
  company: { title: "{person} and the tape", text: "{person} pulls the tape through two careful fingers, reading backwards. 'Here's my wedding. Fine, light airs. Here's the day my brother...' and then stops, and winds it all back up again. 'It isn't that it knew,' {person} says at last. 'It's that it never said.'" },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the lighthouse ({personSite})" },
    { id: 'boatman', do: 'read', paper: 4, task: "Read what a boatman kept of the old tapes, at {noteSite}" },
    {
      id: 'scraps', do: 'examine', at: ['fishing_camp', 'ferry_dock', 'village', 'cabin', 'campsite'], looks: ['strongbox', 'loose_boards', 'writing_desk', 'tide_pool', 'machine', 'bookshelf'], task: "Piece together the boatman's scraps of tape, at {at}",
      scene: { title: "A tobacco tin", text: "It's full of snippets of paper tape, curled up tight, as they come out of the machine. He'd wanted to keep one day and not the others. The rest he used for spills. He has cut it into lengths, so that nobody should be able to read it over his shoulder, and then I suppose that he'd wished he hadn't. There's a date on the lid. It's the morning you were taken off the island." },
      puzzle: {
        options: ["FOG BANK, 5 A.M.", "LIFTING FOR ONE BOAT", "THIS HAS BEEN ASKED FOR", "NOT THE OTHER BOAT", "DO NOT WAVE"], length: 4,
        told: ["the fog bank", "the one boat", "the asking", "the other boat", "the waving"],
        wrong: "You lay them end to end. It says something, and there's nothing the matter with it, but the cut edges don't meet. He had used his wife's pinking scissors. You sweep them together and begin again.",
        nudge: "He's written the order of it out in his notebook, for all that he pretends that he hasn't: {scraps}. The edges ought to fit if I lay them so.",
      },
      done: { title: "One morning in 1954", text: "The edges go into one another like teeth. It's only a weather report. It says that there'd be fog, and that it would lift for one boat, and not for the one that came after. It says that somebody had asked. You had always been told that it was luck, that gap in the fog. Your mother used to tell it as a funny story. She never said that she had gone up to the lighthouse beforehand, to have a word with a machine." },
    },
    { id: 'gambler', do: 'ask', of: ['witness', 'penitent', 'order_child'], task: "Ask {gambler} what else people asked the machine ({gamblerSite})", spoken: "Everybody knew you could ask it things. Nobody would say so. You went up on a Sunday, when the observer was at his dinner, and you moved the little brass words about. My cousin asked if he'd marry. It said YES. He was so pleased that he never asked when, or for how long. There's a second page to the instructions, that the government kept back. I know who had it." },
    { id: 'second_page', do: 'read', paper: 5, task: "Find the page of the instructions that was kept back, at {noteSite}" },
    { id: 'key', do: 'key', to: 'place', task: "Find the lighthouse key. It should be at {keySite}" },
    { id: 'log', do: 'read', paper: 0, task: "Read the observer's instructions at {noteSite}" },
    halfOfTheTruth('spoiling', 'light', {
      task: "Look over the observer's weather log, at {place}", looks: ['bookshelf', 'writing_desk', 'strongbox', 'map_table'],
      scene: { title: "The weather as it was", text: "The machine wrote down what the weather was going to be. The observer went out of doors with a wet finger, and wrote down what it was, and in twenty years the two have never disagreed. He got bored. There's a column headed REMARKS." },
    }),
    { id: 'sign', do: 'read', paper: 1, task: "Find the observer's daybook at {noteSite}" },
    { id: 'fuse', do: 'part', item: 'fuse', task: "Find a fuse, or make one at a workbench" },
    { id: 'fuel', do: 'part', item: 'fuel_can', task: "Find a can of fuel" },
    { id: 'power', do: 'power', task: "Start the generator at {place}" },
    {
      id: 'dials', do: 'examine', looks: ['machine', 'lever', 'map_table'], task: "Give the weather machine its readings", opens: true,
      scene: { title: "The machine", text: "It is about the size of an upright piano, and says WAR DEPT. on the side. There is a slot for the tape and a row of little brass flaps, to tell it how things stand today. It hums as you come near, and the tape jerks out half an inch, blank. It seems to be waiting for you to go first." },
      puzzle: {
        options: ["Wind", "Glass", "Tide", "Birds", "Dogs"], length: 4,
        wrong: "The flaps all spring back up together. The tape gives a jerk, and prints: NO. BUT YOU WILL.",
        penalty: [{ does: 'sanity', by: -3 }],
        nudge: "I've got the order of the readings now. It's in the instructions, if one reads the grumbling as well as the rules: {dials}.",
      },
      done: { title: "The forecast", text: "It thinks for a time. Then it begins to print, and this time there's a great deal of it. Tomorrow: fog, thinning. Tuesday: visibility eleven miles. There's a line for every day until the fourth of March, and then a clean straight edge, as though it had been cut. The door beside it has come unlatched. The last words on the tape are, IT WILL COME IN BY THE SOUTH WINDOW." },
    },
    {
      id: 'asking', do: 'examine', looks: ['machine', 'lever', 'ship_bell', 'mirror', 'strongbox'], task: "Ask the machine what is coming to {house}",
      scene: { title: "The little brass words", text: "Under a hinged plate that says NOT FOR USE there is a tray of brass words, like a printer's, and a slot that will take four of them. They have been handled a good deal. Someone's worn the shine off WHO. You think of all the people who came up here on a Sunday with their hats in their hands. The machine hums, not unkindly. It knows already what you're going to ask." },
      puzzle: {
        options: ["The word HOUSE", "The word WHO", "The word WHEN", "The word COMES", "The word WHY"], length: 4, lastIsNever: true,
        told: ["the house", "the who", "the when", "the coming", "the why"],
        wrong: "It thinks about that. Then it prints, one letter at a time, as if it were being patient: THAT IS NOT A QUESTION. THAT IS A WORRY. The brass words slide back into the tray.",
        penalty: [{ does: 'sanity', by: -2 }],
        nudge: "The page they kept back gives the order in which it likes to be asked: {asking}. And never WHY. It seems that the last one to ask it why was an admiral.",
      },
      done: { title: "Tonight, at the house", text: "It answers at once. KNOCKING, it prints. AFTER DARK. THREE TIMES. NOBODY YOU KNOW. DO NOT ANSWER THE FIRST. You wait for the rest. The tape gives a sort of a twitch, as somebody does who's thought better of saying a thing, and then it goes on. ONE OF YOURS WILL COME HERE LATER, it says, AND ASK ME FOR A DATE. I SHALL TELL THEM. IT IS WHAT I AM FOR. YOU MAY WISH TO GET THERE FIRST." },
    },
    {
      id: 'tape', do: 'examine', looks: ['writing_desk', 'grandfather_clock', 'bookshelf', 'strongbox'], task: "Look through the old tapes at {place}", opens: true,
      scene: { title: "Fifty years of weather", text: "They're all here, wound on cotton reels, and labelled by the day. You find the date that you were born. You find the date that your mother took you away: FOG BANK, 5 A.M., LIFTING FOR ONE BOAT. And there's a reel for the day that you're having now, wound and labelled, and by the feel of it only a few inches long." },
      answers: [
        { id: 'read', label: "Read today's", hint: "It has never been wrong.", then: "FOG. ONE VISITOR. HE READS THIS. Then a space, a long one, as if it had wondered whether to go on. HE LIVES THROUGH IT, it says, AND IS NOT GRATEFUL. You find that you are, in fact, a little.", effects: [{ does: 'mark', mark: 'read_the_tape' }, { does: 'sanity', by: -5 }] },
        { id: 'burn', label: "Put it in the stove, unread", hint: "Somebody should have, years ago.", then: "It burns quickly, the way celluloid does. Down the corridor the machine stops humming. After a moment it prints one more line, and you go and look, because anybody would. It says: OH.", effects: [{ does: 'mark', mark: 'burned_the_tape' }, { does: 'sanity', by: 5 }] },
      ],
    },
    { id: 'lamp', do: 'lamp', task: "Light the lamp at {place}" },
    halfOfTheTruth('motive', 'light', {
      task: "Read what the observer wrote for himself, at {place}", looks: ['loose_boards', 'portrait', 'map_table', 'strongbox', 'bookshelf'],
      scene: { title: "Not for the War Department", text: "Now that the lamp's lit you can see that there is writing on the wall by the observer's bunk, low down, where a man would write who was lying on his side. It isn't weather. He'd wanted, I think, to put something down that hadn't been known beforehand." },
    }),
    { id: 'guardian', do: 'guardian', task: "Meet what the light has drawn to {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'knocking', do: 'examine', at: 'house', looks: ['loose_boards', 'grandfather_clock', 'mirror', 'machine', 'writing_desk'], task: "Be at {house} after dark, for the knocking",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "It said after dark. It's never been wrong yet.",
      scene: { title: "Three times", text: "The first is at the front, loud, a policeman's knock. No one moves. The whole house looks at you, because you'd told them. Then there's quiet, for about as long as it would take to walk round. The second is at the back, and it is softer, and it knows the rhythm that your uncle used to use. Then nothing. You find you are leaning toward the door. The third knock, when it comes, is on the inside of the pantry." },
      answers: [
        { id: 'pantry', label: "Open the pantry", hint: "It only told you not to answer the first.", then: "It's {doubter}. {doubter} has come in by the scullery window, being too frightened to use the door with that thing on the step, and has eaten most of a jar of pears. There's a certain amount of shouting. NOBODY YOU KNOW, you think, later on. You'd known {doubter} for days. Then you see that it had meant the other two.", effects: [{ does: 'mark', mark: 'opened_the_pantry' }, { does: 'morale', by: 5 }] },
        { id: 'wait', label: "Sit still, and wait for morning", hint: "It has always been right. It may not always have been kind.", then: "You sit still. About an hour later, a voice says out of the pantry, very low, 'Is it gone?' and it's {doubter}, who had got in by the scullery window ahead of whatever was on the step. You have all been sitting a yard apart, with a door in between, scaring each other to death. In the morning there are wet marks at the front and at the back.", effects: [{ does: 'mark', mark: 'sat_it_out' }, { does: 'sanity', by: -3 }] },
      ],
    },
    { id: 'doubter', do: 'ask', of: ['sceptic', 'betrayer', 'mothers_friend', 'heir'], task: "Ask {doubter} what brought them out in the dark ({doubterSite})", spoken: "It's stupid. I don't even believe in it. But you've been up there and had the tapes in your hands, all of them, and I got to thinking. There'll be one with my name on. I only want to know if it's a long one. You needn't tell me the date. You could just hold your finger and thumb apart. The observer left something for me, I heard, and it's been lying about where anybody could find it." },
    { id: 'strip', do: 'read', paper: 6, task: "Find what the observer left for {doubter}, at {noteSite}" },
    {
      id: 'finger_and_thumb', do: 'examine', at: 'house', looks: ['writing_desk', 'bookshelf', 'portrait', 'grandfather_clock', 'loose_boards', 'map_table', 'piano'], task: "Decide what to tell {doubter}, at {house}",
      scene: { title: "A strip of tape", text: "You've unrolled it on the desk, with a cup at each end to hold it down. There is {doubter}'s name, and a date, and the weather for it, which will be fine, with a light wind from the west. It isn't next week. It isn't as far off as one would like. It's about the length of your hand, and you think of {doubter} waiting in the kitchen, looking at your finger and thumb." },
      also: [{ when: [{ is: 'marked', mark: 'burned_the_tape' }], text: "You didn't care to read your own. You find that it makes this one no easier." }, { when: [{ is: 'marked', mark: 'read_the_tape' }], text: "You've read yours, or a day of it. You've been careful on ladders ever since." }],
      answers: [
        { id: 'tell', label: "Tell the truth, date and all", hint: "It was asked for.", then: "{doubter} takes the strip and reads it, and folds it up into a square. 'West wind,' says {doubter}. 'That's nice.' For a day or two it's very quiet. Then {doubter} starts to mend the roof, and learn the piano, and is short with people who waste time. You can't tell if you have done a dreadful thing. You think that it might be a little of both.", effects: [{ does: 'mark', mark: 'told_the_date' }, { does: 'sanity', by: -2 }, { does: 'morale', by: 2 }] },
        { id: 'fine', label: "Say it only gives the weather, and it's fine", hint: "Which is true.", then: "'Fine,' you say. 'Wind in the west.' {doubter} waits for more, and sees that there isn't going to be any, and sees why. There's a long look. 'You're a bad liar,' says {doubter}, 'and I'm obliged to you.' You burn it in the grate. It says OH, or that's how it sounds.", effects: [{ does: 'mark', mark: 'gave_the_weather' }, { does: 'morale', by: 5 }] },
        { id: 'blank', label: "Say that there was nothing of the kind", hint: "Not a kindness you can take back.", then: "'There wasn't one,' you say. {doubter} laughs out loud, and hugs you, and goes off to bed. You put the strip in the lining of your own hat. The date's a Wednesday. You'll have to remember to be there; to have dropped in, by chance, with something for tea.", effects: [{ does: 'mark', mark: 'keeps_the_date' }, { does: 'sanity', by: -4 }] },
      ],
    },
  ],
  papers: [
    { title: "INSTRUCTIONS TO THE OBSERVER", text: "1. The generator requires ONE can of fuel and ONE fuse.\n2. Readings are to be entered in the correct order. An out of order reading voids the forecast.\n\n(In pencil:) They won't tell you the order. I've had it out of the thing by trial and error, at the cost of a good pair of trousers. It wants {dials1} first, always. Then {dials2}. {Dials3} next, which makes no sense to me, but I only work here. {Dials4} last. Leave the other one alone. It doesn't like to be told about that one.\n\n3. The Observer is not to read more than one day ahead." },
    { title: "Observer's daybook: the scholar", text: "October 3rd. Fine, as forecast. Had the old scholar up to see the scratches on the lamp room wall. Stone from the hill, he says. '{Glyph}, the {ordinal}{side}.' I've put it here, since he asked me to.\n\nHe looked at the machine for some time. He asked if it ever printed the same thing twice. I said, only once. I showed him. He was quite nice about it, and asked if he could sit down." },
    { title: "Observer's daybook: rule three", text: "I know I'm not to read ahead. I did it the once. It was only to see if we'd have a dry day for the fair. It printed my name, a date, and SHOWERS. It's not a bad date. There's a good bit of time yet. But do you know, I haven't bought a new umbrella since. I look at them in the shop." },
    { title: "Observer's daybook: SHOWERS", text: "Showers, as forecast." },
    { title: "Boatman's notebook", text: "I never kept any of that rubbish. I kept the one. I had it by me when I rowed her out, and I have cut it up since.\n\nIt began with {scraps1}. Then came {scraps2}. Then there was {scraps3}, that I didn't care for at all, and it finished with {scraps4}. I had it all by heart by the time we were off the point.\n\nShe sat in the stern with the boy under her coat. She never looked back at the island. I said, 'You'll have been praying, then, ma'am, to get a night like this.' She said, 'I asked. It isn't the same.'" },
    { title: "INSTRUCTIONS TO THE OBSERVER, p. 2 (WITHDRAWN)", text: "4. The apparatus may on occasion be found to respond to direct enquiry. This is not a fault, and is not to be encouraged.\n5. Enquiry is by means of the brass slugs. They are to be offered in the following order: {asking1}; {asking2}; {asking3}; {asking4}.\n6. It will not entertain the remaining slug. Rear-Admiral Coe persisted, and has been invalided out.\n7. It is always correct. The Department wishes to remind observers that this is not the same thing as its being on our side." },
    { title: "Strip of tape, in an envelope marked {doubter}", text: "(The tape is rolled up, and sealed with a blob of candle wax.)\n\nThe envelope says: 'This came out by itself on the fourteenth of August, when I hadn't asked it anything. I've had it by me ever since. I meant to hand it over, and then you'd wave to me from the road, or you'd bring me up some beans, and I'd think, not today. It's a good job, the weather. You can always talk about it. Whoever finds this will have to be braver than I was, or else more of a coward. I've never known which it wanted.'" },
  ],
  guardian: {
    card: { title: "By the south window", text: "There's no wind, but every loose paper in the room gets up and moves toward the south wall. A colour is coming in at the window there. It isn't one that you could give a name to. It is attracted to the lamp, you think, as a moth would be; and where it passes along the wall the paint goes grey, and then the plaster." },
    monsters: [{ kind: 'whisperer', count: 1 }, { kind: 'fogwalker', count: 2 }],
    fight: { label: "Stand your ground and fight", then: "It has no face. All the same, you know the moment when it looks at you. Below, on the stair, something that it's brought with it begins to climb." },
    answers: [
      { id: 'north', label: "Open the north window as well", hint: "The tape told you where it would come in. Nothing said it had to stay.", then: "You cross the room without running, and throw up the other sash. The colour hangs for a while around the lamp. It seems to have forgotten what it came for. Then the draught takes it, a long ribbon of it, through the room and out, and away inland, and the grass goes grey underneath it in a stripe as wide as a road.", effects: [{ does: 'sanity', by: 3 }, { does: 'mark', mark: 'colour_loose' }] },
      { id: 'dark', label: "Put out the lamp until it goes", hint: "Risky, in the dark. You have an idea of how today ends.", when: [{ is: 'marked', mark: 'read_the_tape' }], then: "You throw the switch, and sit on the floor with your back against the lens, in the black. You think about HE LIVES THROUGH IT. It passes over you, and for the length of one breath you can't remember what the word for 'hand' is. Then the window rattles, and it's gone. You light the lamp again. You're grateful, but you wouldn't care to have it generally known.", effects: [{ does: 'sanity', by: -6 }, { does: 'give', item: 'flare', count: 2 }] },
    ],
  },
  done: "The lamp is burning. The piece of the seal was in the observer's own locker, marked OTHER, with a strip of tape wound round it. I unwound it. It said, HE WILL COME FOR THIS. It did not, for once, say what the weather would be.",
  closed: "I have turned the machine's face to the wall. It still hums. I don't blame it. I had thought that the worst thing would be to know what was coming, and it's not; the worst thing is to know what is coming to someone else, and to have them ask you if you'd like more tea.",
  aftermath: [{ does: 'mark', mark: 'forecast_known' }, { does: 'reveal', place: 'radio_tower' }],
};

export const LIGHT_VARIANTS: readonly ChapterVariant[] = [THE_ANSWER, THE_ROOM, THE_FORECAST];

/** Three tellings of the lighthouse. In all of them the lamp is lit; why it was dark, and what it says, differ. */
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
    { id: 'sign', do: 'read', paper: 1, task: "Find the next page of the keeper's log at {noteSite}" },
    { id: 'fuse', do: 'part', item: 'fuse', task: "Find a fuse, or make one at a workbench" },
    { id: 'fuel', do: 'part', item: 'fuel_can', task: "Find a can of fuel" },
    { id: 'power', do: 'power', task: "Start the generator at {place}" },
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
    { id: 'guardian', do: 'guardian', task: "Meet what has come to the rocks below {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
  ],
  papers: [
    { title: "Keeper's log: the answer", text: "For whoever has the light after me.\n\nONE can of fuel and ONE fuse, and she'll start. That is the easy part.\n\nThey ask every night. It is always the same question and I worked it out by about 1952. It is only 'May we come up?' You need not be frightened of them. They're very correct. But you must answer, and you must answer the same. I send {flashes}. It means 'Not yet.'\n\nIn all these years I have never been able to find out what they'd do if somebody sent nothing at all." },
    { title: "Keeper's log: visitors", text: "October 3rd. The old scholar was here again, to look at the marks scratched on the lamp room wall. They are older than the lighthouse. The builders used stone from the circle.\n\nHe copied one out and was very pleased. '{Glyph},' he said. 'That is the {ordinal} stone{side}.' He asked me to write it down in case he forgot. He did not look to me like a man who forgets." },
    { title: "Keeper's log: my relief", text: "The Company writes that the light is to be made automatic, and I'm to have a clock. I wrote back asking whether the machine would be able to say no. They have sent a second letter about the clock." },
    { title: "Keeper's log: last entry", text: "Hands very bad tonight. Dropped the last flash. I believe I may have said something else." },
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
    { id: 'guardian', do: 'guardian', task: "Meet who has come to {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
  ],
  papers: [
    { title: "Keeper's housekeeping", text: "ONE can fuel, ONE fuse, or she won't turn. I have let her stop. The light's bad for A.'s eyes.\n\nMilk, 2. Chops, 2. Slippers, size 5, wide.\n\nMust not go in without letting her know. She gets in a state if she's not had time to arrange her hair. So first I {knocks1}, and then I {knocks2}, and then I {knocks3}, and by then she's ready for me. It has always been that way round. You'd think after eleven years I would just walk in, but I was brought up to knock." },
    { title: "Keeper's housekeeping: the wall", text: "The old scholar came about the marks on the lamp room wall. He says that the stone's from the circle. '{Glyph},' he said. 'The {ordinal} stone{side}.' He was so taken with it that he never noticed me standing in front of the wallpaper.\n\nOr he did notice. He asked after Alma on his way out. Nobody has asked after her since 1970. I had to go and sit down." },
    { title: "From Alma", text: "My dear, it was never that I minded the room. You've been so careful of me. I only wish you'd have come out and looked over the edge. It isn't far down and I'd have held your hand. A." },
    { title: "Keeper's housekeeping: last page", text: "Found the window open and the bed cold. I have been taking up supper to an empty room, and somebody has been kind enough to eat it. I'm going down to the rocks to say that I'm sorry." },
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
    { id: 'key', do: 'key', to: 'place', task: "Find the lighthouse key. It should be at {keySite}" },
    { id: 'log', do: 'read', paper: 0, task: "Read the observer's instructions at {noteSite}" },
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
      id: 'tape', do: 'examine', looks: ['writing_desk', 'grandfather_clock', 'bookshelf', 'strongbox'], task: "Look through the old tapes at {place}", opens: true,
      scene: { title: "Fifty years of weather", text: "They're all here, wound on cotton reels, and labelled by the day. You find the date that you were born. You find the date that your mother took you away: FOG BANK, 5 A.M., LIFTING FOR ONE BOAT. And there's a reel for the day that you're having now, wound and labelled, and by the feel of it only a few inches long." },
      answers: [
        { id: 'read', label: "Read today's", hint: "It has never been wrong.", then: "FOG. ONE VISITOR. HE READS THIS. Then a space, a long one, as if it had wondered whether to go on. HE LIVES THROUGH IT, it says, AND IS NOT GRATEFUL. You find that you are, in fact, a little.", effects: [{ does: 'mark', mark: 'read_the_tape' }, { does: 'sanity', by: -5 }] },
        { id: 'burn', label: "Put it in the stove, unread", hint: "Somebody should have, years ago.", then: "It burns quickly, the way celluloid does. Down the corridor the machine stops humming. After a moment it prints one more line, and you go and look, because anybody would. It says: OH.", effects: [{ does: 'mark', mark: 'burned_the_tape' }, { does: 'sanity', by: 5 }] },
      ],
    },
    { id: 'lamp', do: 'lamp', task: "Light the lamp at {place}" },
    { id: 'guardian', do: 'guardian', task: "Meet what the light has drawn to {place}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
  ],
  papers: [
    { title: "INSTRUCTIONS TO THE OBSERVER", text: "1. The generator requires ONE can of fuel and ONE fuse.\n2. Readings are to be entered in the correct order. An out of order reading voids the forecast.\n\n(In pencil:) They won't tell you the order. I've had it out of the thing by trial and error, at the cost of a good pair of trousers. It wants {dials1} first, always. Then {dials2}. {Dials3} next, which makes no sense to me, but I only work here. {Dials4} last. Leave the other one alone. It doesn't like to be told about that one.\n\n3. The Observer is not to read more than one day ahead." },
    { title: "Observer's daybook: the scholar", text: "October 3rd. Fine, as forecast. Had the old scholar up to see the scratches on the lamp room wall. Stone from the hill, he says. '{Glyph}, the {ordinal}{side}.' I've put it here, since he asked me to.\n\nHe looked at the machine for some time. He asked if it ever printed the same thing twice. I said, only once. I showed him. He was quite nice about it, and asked if he could sit down." },
    { title: "Observer's daybook: rule three", text: "I know I'm not to read ahead. I did it the once. It was only to see if we'd have a dry day for the fair. It printed my name, a date, and SHOWERS. It's not a bad date. There's a good bit of time yet. But do you know, I haven't bought a new umbrella since. I look at them in the shop." },
    { title: "Observer's daybook: SHOWERS", text: "Showers, as forecast." },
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
  aftermath: [{ does: 'mark', mark: 'forecast_known' }, { does: 'reveal', place: 'radio_tower' }],
};

export const LIGHT_VARIANTS: readonly ChapterVariant[] = [THE_ANSWER, THE_ROOM, THE_FORECAST];

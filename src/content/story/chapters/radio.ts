/**
 * Three tellings of the radio mast, which is the road to the ferry. The way of raising it is
 * worked out from papers; who it is that answers differs. The boat comes in all of them.
 */
import type { ChapterVariant, VariantStep } from './variantTypes';

const RAISE_THE_MAST: readonly VariantStep[] = [
  { id: 'fuse', do: 'part', item: 'fuse', task: "Find a fuse for the generator at {place}" },
  { id: 'fuel', do: 'part', item: 'fuel_can', task: "Find a can of fuel for the generator at {place}" },
  { id: 'power', do: 'power', task: "Start the generator at {place}" },
  { id: 'part', do: 'bring', item: 'radio_part', count: 1, task: "Find a radio part for the transmitter" },
  { id: 'mend', do: 'transmitter', task: "Repair the transmitter at {place}" },
];

const DIAL = { options: ["Up to the red mark", "Down to the red mark", "Quarter turn left", "Quarter turn right", "Press the key once"], told: ["up to the red mark", "down to the red mark", "a quarter turn left", "a quarter turn right", "one press of the key"] } as const;

const THE_SHIPPING_FORECAST: ChapterVariant = {
  id: 'radio_operator', chapter: 'radio', title: "The Mast: a man called Pratt",
  description: "The mast at {radio} could reach the mainland. It wants power, and a part for the transmitter, and then a radio set at the house to speak through it. But everyone who has tried has only got music. The last operator found the channel that isn't music, and wrote the way to it down. If I can get through, there's a ferry for all of us.",
  asks: ['sceptic', 'witness', 'keeper'],
  spoken: "The mast still works, if you feed it. You'll need fuel, a fuse, and a part for the transmitter. But tuning it is a trick. There's a man called Pratt at Kingsport who sits up all night with a set, because nobody ever told him to stop. If you can find his channel, he'll talk. He's lonely. He'll want to tell you about his boat.",
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the mast ({personSite})" },
    { id: 'notes', do: 'read', paper: 0, task: "Read the last operator's notes at {noteSite}" },
    { id: 'logbook', do: 'read', paper: 1, task: "Read the operator's list of who answers, at {noteSite}" },
    {
      id: 'aerial', do: 'examine', at: ['village', 'cabin', 'farm', 'campsite', 'quarry', 'ferry_dock'], looks: ['machine', 'lever', 'strongbox', 'loose_boards', 'mirror'], task: "Learn to tell the stations apart, on the old receiver at {at}",
      scene: { title: "A set with no lid", text: "It can only listen. The operator had it out here for practice. It has got a dial with no numbers on it, and four pencil marks. He's written that nobody ought to go near the mast until they can find all four of them in the dark, since three of them are only voices. There's a fifth mark, without any label. Somebody has gone over it with a nail, so that you'd feel it with your thumb and stop." },
      puzzle: {
        options: ["The list of fish", "The hymn, sung backwards", "The time signal", "The man clearing his throat", "The ballroom"], length: 4, lastIsNever: true,
        told: ["the list of fish", "the backwards hymn", "the time signal", "the man clearing his throat", "the ballroom"],
        wrong: "You go past it. There's a rush of music, warm and close, as if a door had been opened on to a party, and somebody says your name in it. You turn the thing off with both hands. It's only a set with no lid.",
        nudge: "By the operator's list it goes {aerial}, from left to right. And you take your hand right off the dial when you get near to the ballroom.",
      },
      done: { title: "Nothing but a cough", text: "The fourth is the faintest of them. It's a man clearing his throat. He's about to say something, and then doesn't. You wait. He does it again. It strikes you, with your ear against the cold mesh, that it isn't interference. He's got his thumb on the switch. He's been told that there's nobody there, and he's thinking about whether he'd look a fool." },
    },
    { id: 'wireless', do: 'ask', of: ['mothers_friend', 'penitent', 'heir', 'order_child'], task: "Ask {wireless} what became of the last operator ({wirelessSite})", spoken: "The operator was my lodger. Nice man, and quiet. He'd come in at six in the morning, and he would tell me everything that Pratt had said. It was always about that boat. Pratt had been building it in his yard for nineteen years and it was too big for the gate. We laughed so much. Then one night the operator stopped on the music. He's still up there, I think, some of the time. He wrote Pratt a letter." },
    { id: 'to_pratt', do: 'read', paper: 2, task: "Find the operator's letter to Pratt, at {noteSite}" },
    ...RAISE_THE_MAST,
    {
      id: 'chair', do: 'examine', looks: ['machine', 'lever', 'writing_desk', 'mirror', 'strongbox', 'loose_boards'], task: "See to the operator's chair, at {place}",
      scene: { title: "The operator's chair", text: "The chair's been pushed back from the desk, and turned a little, as when one gets up to ask somebody to dance. It's warm. You put your hand on the seat to make sure. There's music coming out of the headphones, very small. Every so often a pair of shoes that you can't see goes past you across the lino, one-two-three, one-two-three. He sounds happy. He sounds dreadfully tired." },
      answers: [
        { id: 'off', label: "Pull out the headphones", hint: "He's been dancing since August.", then: "The shoes stop. There's a long outward breath, and the chair creaks as a weight comes down in it. You say that somebody should tell Pratt. You wait. The pencil rolls an inch along the desk, all by itself, and then lies still. 'NIGHT OFF,' it has put, on the pad. It's underlined.", effects: [{ does: 'mark', mark: 'gave_him_the_night_off' }, { does: 'sanity', by: 3 }] },
        { id: 'let', label: "Leave him to it", hint: "He might not thank you.", then: "You go round the edges, as you would at a dance. When you've finished with the wires you find a cup of cocoa on the bench beside you, quite hot, with a saucer over it. He'd always been known for his cocoa, somebody tells you afterwards.", effects: [{ does: 'mark', mark: 'left_him_dancing' }, { does: 'sanity', by: 1 }] },
      ],
    },
    { id: 'set', do: 'build', structure: 'radio_set', task: "Build a radio set at the house" },
    {
      id: 'tuning', do: 'examine', at: 'house', looks: ['machine', 'writing_desk', 'map_table', 'piano'], task: "Tune the set, as the operator did",
      scene: { title: "Between stations", text: "You put the headphones on. Dance music, very far away, with something wrong about the time. A woman reading out a list of fish. A good deal of breathing. And somewhere between them, there and gone, a man clearing his throat." },
      puzzle: { ...DIAL, length: 4, wrong: "The music swells up, all at once, as if somebody had opened the door of a ballroom. You find that your foot's tapping. You pull off the headphones.", penalty: [{ does: 'sanity', by: -3 }], nudge: "The operator's way of finding Pratt is this: {tuning}. It takes a light hand." },
      done: { title: "Pratt", text: "'...wouldn't you know it, the bilge pump,' says a flat, tired, ordinary voice. 'Hello? Is somebody there?' You can't speak for a second. You tell him where you are. There's such a long silence that you think you've lost him. 'I've been calling that island for eleven days,' says Pratt. 'They told me there was nobody on it. You sit tight. I'll go and get somebody out of bed.'" },
    },
  ],
  papers: [
    { title: "Operator's notes", text: "To raise Pratt. Warm her up first.\n\nFirst, {tuning1}. Wait for the woman with the fish to go by. {Tuning2}. Now it'll go quiet, and you'll think that you've broken it, and you haven't. {Tuning3}. And last of all, {tuning4}.\n\nWhatever you do, don't stop on the music. I stopped on it for ten minutes in August, and my wife says that I was gone for two days." },
    { title: "Operator's list of stations", text: "Who you'll hear, from left to right. Learn it in the dark, because that's when you will want it.\n\nFirst is {aerial1}. A bit further on there's {aerial2}. Then comes {aerial3}, and then it's very quiet, and you'll think there's nothing there. That is {aerial4}. Be patient with that one.\n\nThe other is not a station. The licence for it lapsed in 1931, along with the ballroom, and the pier that it was on, and everybody dancing." },
    { title: "To Mr. Pratt, not sent", text: "Dear Pratt, we have never met, and I shouldn't like to be a nuisance. But I've been thinking about your boat, and the gate. Suppose you took the wall down instead?\n\nYou'll say it's a good wall. I know. My landlady and I went into it over breakfast, and we think you've always known that it would have to be the wall.\n\nI'd have told you so tonight, only the music was on, and I do so like a waltz. If I'm not there when you call, would you mind going on calling? One can hear you from the dance floor. It's a great comfort to know that there's a way back." },
  ],
  done: "I have spoken to the mainland. A man called Pratt has been calling this island every night for eleven days, with no orders to, because it didn't seem right to him that nobody answered. They're sending the ferry. He asked me what I'd like to hear about while we waited, so I asked him about the boat.",
  closed: "Pratt is having the wall down. He told me that he had been meaning to for years, and that it had wanted somebody to say so.",
  aftermath: [{ does: 'mark', mark: 'knows_pratt' }, { does: 'morale', by: 6 }],
};

const THE_RECORDING: ChapterVariant = {
  id: 'radio_recording', chapter: 'radio', title: "The Mast: the raid is still on the air",
  description: "The mast at {radio} could reach the mainland. It wants power, and a part for the transmitter, and then a radio set at the house to speak through it. The trouble is what's on the channel already. In 1928 the Navy used this mast, for the business at Innsmouth, and my uncle writes that it has never stopped sending. I'll have to find the way through underneath.",
  asks: ['witness', 'penitent', 'order_child'],
  spoken: "The mast can still send, but you won't get a word in. It's the old Navy traffic, from when they went after Innsmouth. Fifty years, and it's still going round up there. My father used to listen to it on Sundays. There's one officer who asks the same question every night at ten, and nobody's ever answered him. My father couldn't stand it. He used to shout at the wireless.",
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the mast ({personSite})" },
    { id: 'notes', do: 'read', paper: 0, task: "Read the signals clerk's page at {noteSite}" },
    { id: 'orders', do: 'read', paper: 1, task: "Read the order of the raid, at {noteSite}" },
    {
      id: 'reels', do: 'examine', at: ['village', 'cabin', 'farm', 'campsite', 'quarry', 'ferry_dock'], looks: ['machine', 'strongbox', 'lever', 'loose_boards', 'writing_desk', 'bookshelf'], task: "Put the wire recordings of the raid in order, at {at}",
      scene: { title: "Four spools of wire", text: "Somebody took it down. There are four spools, in a Navy box, and a player with a handle. The labels have been soaked off. Each has got about a minute on it, and it goes round and round. You'd like to know what happened. You're not certain that you'd like to know it in the right order, but there doesn't seem to be any other way of finding out where the question comes." },
      puzzle: {
        options: ["The spool with the engines", "The spool with the singing", "The spool with the lights", "The spool with the charges", "The spool with the cheering"], length: 4,
        told: ["the engines", "the singing", "the lights", "the charges", "the cheering"],
        wrong: "It runs. But they're cheering before they have done it, or else they've gone home before they set out. You find that you'd almost rather have it so.",
        nudge: "The order of the raid gives it, times and all: {reels}. There was cheering written down as well, but the clerk says that nobody did.",
      },
      done: { title: "Between the third and the fourth", text: "So there it is. First they hear engines. Then they hear singing, from under the water, and someone laughs. Then there are the lights, rows of them, like a street. And in between that spool and the next, with the needle just dropping off the end of the wire, there's a young man's voice that says, 'Sir? Those are windows.' There's nearly a minute, after that. He'd had time to ask it. Someone had time to answer him." },
    },
    { id: 'veteran', do: 'ask', of: ['keeper', 'sceptic', 'mothers_friend', 'heir'], task: "Ask {veteran} what became of Lieutenant Farrow ({veteranSite})", spoken: "Farrow came here afterwards. Did you not know that? He took a room, in the thirties. He was a very tidy man, with a stick. He'd go up to the mast at ten at night and stand there in the rain and listen to himself. My aunt did his laundry. She said that he never slept with the light off. He told her once what he'd have liked to be told. She wrote it down, because he'd cried." },
    { id: 'laundry', do: 'read', paper: 2, task: "Find what the aunt wrote down, at {noteSite}" },
    ...RAISE_THE_MAST,
    {
      id: 'pegs', do: 'examine', looks: ['machine', 'lever', 'writing_desk', 'mirror', 'strongbox', 'loose_boards'], task: "See what Farrow left at the mast, at {place}",
      scene: { title: "Where he stood", text: "There's a hook on the wall with a stick hanging from it. Below it on the boards there are two worn places, a man's feet, side by side, at attention. He had a shelf put up at the right height for his hand. On it is a row of small flat stones. There must be several hundred of them. You think that they are for nights; and then you see that some are smaller, and that he'd known the number of windows." },
      answers: [
        { id: 'count', label: "Count them", hint: "Somebody ought to know how many.", then: "It takes an hour. There are three hundred and eleven large, and a hundred and six small. You say it out loud when you've done. In the headphones, down among the engines, a voice says at once, 'Three hundred and eleven. One hundred and six. Thank you. That's what I make it.'", effects: [{ does: 'mark', mark: 'counted_farrows_stones' }, { does: 'sanity', by: -2 }] },
        { id: 'stand', label: "Stand where he stood, and listen with him", hint: "It's just on ten.", then: "Your feet go into the places quite easily. It comes round. You hear him ask it, and you hear the hiss where nobody answers, and it's far longer than you'd thought when you were only told of it. You find that you've put out your hand to the shelf. When you look down there's one stone more in your palm, and you set it with the others.", effects: [{ does: 'mark', mark: 'stood_with_farrow' }, { does: 'sanity', by: 2 }] },
      ],
    },
    { id: 'set', do: 'build', structure: 'radio_set', task: "Build a radio set at the house" },
    {
      id: 'tuning', do: 'examine', at: 'house', looks: ['machine', 'writing_desk', 'map_table', 'piano'], task: "Get the old signals to stand aside",
      scene: { title: "February 1928", text: "'Charges away. Charges away. God, there are lights down there.' The voices are young. They come round, and round again, like horses on a carousel. Then there's a click, and one that's tired and careful, an officer's. 'Shore station, this is Farrow. Are they people? Shore station, I say again. Are they people? Request guidance.' A hiss. 'Charges away.'" },
      puzzle: { ...DIAL, length: 4, wrong: "'Charges away,' says the boy again. The cups jump on the shelf. It's not possible for a recording to do that.", penalty: [{ does: 'sanity', by: -4 }], nudge: "It's the clerk's own procedure for making a channel clear. {Tuning}. Then speak." },
      done: { title: "Guidance", text: "The traffic drops away on both sides. There's just Lieutenant Farrow, breathing, on an empty line. 'Shore station?' he says. You had meant to go straight through to Kingsport. 'Yes,' you say. 'Yes, they were.' He's quiet for a time. 'Thank you,' he says. 'I rather thought so. Out.' It never comes round again. The next voice is a girl on the Kingsport switchboard, in this year, asking who on earth's on this line." },
    },
  ],
  papers: [
    { title: "Signals clerk, U.S. Navy, 1928", text: "To clear the channel for urgent traffic, by order.\n{Tuning1}.\n{Tuning2}.\n{Tuning3}.\n{Tuning4}. Then speak.\n\n(In pencil:) Lt. F. has sent the same query nine times. I have passed it up nine times. They tell me there'll be no reply and to log it as interference. I've logged it as it was. If you're reading this and there is anyone in charge, would you please tell him something?" },
    { title: "Order of the raid, with a clerk's additions", text: "Submarine O-9, off Devil Reef.\n\n2140: {reels1}, all stations. 2152: {reels2} (I've put this in. They told me to leave it out). 2154: {reels3}, many, in rows. 2155: Lt. F.'s query. 2156: Lt. F.'s query. No reply. 2157: {reels4}.\n\nThere's a line here for the cheering. It was typed in beforehand. I was in the room, and I can tell you that you could've heard a pin." },
    { title: "In a laundry book, between two lists", text: "Six collars, two shirts. The Lieutenant was poorly tonight, and talked.\n\nHe says that everybody's been so good to him. They say, 'You weren't to know.' He says, that is just what he can't bear, because he did. He says, 'I'd only like one person to say yes. Yes, they were people. I knew it, and you knew it, and it was done.' He says he could lie down then.\n\nI said, 'I'm sure you did your best, sir.' I could've bitten my tongue out. Two pillow slips. No starch." },
  ],
  done: "I have spoken to the mainland. They are sending the ferry. I told a dead man that he had been right to ask, and he went off the air after fifty years. I don't suppose that there is a form for it.",
  closed: "There was nothing on the channel tonight but the weather. I walked up as far as the mast at ten, all the same. The stick had gone from its hook.",
  aftermath: [{ does: 'mark', mark: 'answered_farrow' }, { does: 'sanity', by: 5 }],
};

const THE_OTHER_EXCHANGE: ChapterVariant = {
  id: 'radio_below', chapter: 'radio', title: "The Mast: a very helpful voice",
  description: "The mast at {radio} could reach the mainland. It wants power, and a part for the transmitter, and then a radio set at the house to speak through it. The operator's page warns me that there are two people who may answer. One's in Kingsport. The other is quicker, and much more polite, and he says that on no account should it be told how many of us there are.",
  asks: ['betrayer', 'sea_bound', 'witness'],
  spoken: "The mast works, if you feed it. I'd be careful who you talk to. We had a lovely man on the radio all summer. He gave us the weather, and he was always right. He remembered everybody's birthday. Then somebody thought to ask him what street he lived on, and he told us, and there's no such street in Kingsport. But my grandmother used to talk about it.",
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the mast ({personSite})" },
    { id: 'notes', do: 'read', paper: 0, task: "Read the operator's warning at {noteSite}" },
    { id: 'transcript', do: 'read', paper: 1, task: "Read what the operator told the other voice, at {noteSite}" },
    {
      id: 'questions', do: 'examine', at: ['village', 'ferry_dock', 'fishing_camp', 'cabin', 'campsite'], looks: ['machine', 'loose_boards', 'strongbox', 'lever', 'tide_pool', 'writing_desk', 'mirror'], task: "Work out what the voice has been finding out, at {at}",
      scene: { title: "Party line", text: "There's a telephone here that hasn't been connected since the spring. The receiver's off, and there's a wet ring round it. He'd been asking people, all summer, one thing each. Nobody had thought anything about it. It was only when they got to talking, afterwards, that they found out they'd each been asked something different, and that it made a list." },
      puzzle: {
        options: ["How deep is it at the landing?", "Who sleeps lightest?", "What do the children like?", "Which of the doors sticks?", "What street do you live on?"], length: 4, lastIsNever: true,
        told: ["the depth at the landing", "who sleeps lightest", "what the children like", "which door sticks", "the street"],
        wrong: "The dead telephone gives one ping, like a teaspoon on a glass. 'Not quite,' it says, warmly. 'Shall I tell you?' You put it back on its hook, and stand on the hook.",
        nudge: "It's in the operator's transcript, if you leave out all the pleasantries. He asked about {questions}. The street was what somebody asked him.",
      },
      done: { title: "What it's a list of", text: "You look at it. The landing, and who'd wake, and what to bring for the children, and which door. It isn't an invasion. One doesn't ask what children like for an invasion. It's just how you'd go about it if you were planning to surprise somebody on their birthday. He'll come up in the dark, with a great many others, all of them on tiptoe, and he'll have got everybody just what they'd wanted. And then he'll take you home." },
    },
    { id: 'friend', do: 'ask', of: ['heir', 'penitent', 'mothers_friend', 'sceptic'], task: "Ask {friend} what the voice was like to talk to ({friendSite})", spoken: "You won't tell the others. I've been talking to him since June. My husband's dead, and nobody rings. He would ask how my knee was. He'd remember. I know what he is, I think I've known since about July. I told him about the doors. I didn't mean any harm by it. I only wanted the conversation to go on. He told me something too, one night, and I wrote it down." },
    { id: 'confidence', do: 'read', paper: 2, task: "Find what the voice confided, at {noteSite}" },
    ...RAISE_THE_MAST,
    {
      id: 'junction', do: 'examine', looks: ['machine', 'lever', 'writing_desk', 'strongbox', 'mirror', 'loose_boards'], task: "Decide what to do about his line, at {place}",
      scene: { title: "The other cable", text: "There are two cables coming out of the back of the board. One goes up the mast. The other goes down through the floor, down the hill, and into the sea, and it's no make that you've ever seen; it's more like something that has been grown. It's humming to itself. He's there now, on the other end, waiting to be rung up. He'd be so pleased. There's an axe on the wall for fires." },
      answers: [
        { id: 'cut', label: "Cut it", hint: "He has been told quite enough.", then: "It takes three goes. It bleeds a little. From the headphones on the bench he says, 'Oh. Well, I expect that you're busy,' and there's just a hum. {friend} doesn't say anything to you about it, that evening or later. But you see {friend} look up, at about nine, as people do when they think that they've heard the telephone.", effects: [{ does: 'mark', mark: 'cut_his_line' }, { does: 'morale', by: 2 }] },
        { id: 'lie', label: "Leave it, and tell him the wrong door", hint: "He'd believe you. He believes everybody.", then: "You ring him up. You tell him that it's the quarry road; that nobody on the island ever sleeps past midnight; and that the children don't care for sweets, they like to be let alone. You can hear him writing it down. 'You have been a help,' he says. 'I do so want it to be nice.' You feel worse about it than you had expected.", effects: [{ does: 'mark', mark: 'misled_the_voice' }, { does: 'sanity', by: -3 }] },
      ],
    },
    { id: 'set', do: 'build', structure: 'radio_set', task: "Build a radio set at the house" },
    {
      id: 'tuning', do: 'examine', at: 'house', looks: ['machine', 'writing_desk', 'map_table', 'piano'], task: "Get past the first voice to the second",
      scene: { title: "'Kingsport here'", text: "It answers before you've touched the dial. 'Kingsport here! We've been so worried. How are you all bearing up?' It's a warm voice, a good voice, with just a little echo on it, as though the man were speaking in a swimming bath. 'Now then. How many of you are there, and which of you can swim?'" },
      puzzle: { ...DIAL, length: 4, wrong: "'You don't want to do that,' says the voice kindly. 'You'll lose me. There. That's better. You were going to say how many.'", penalty: [{ does: 'sanity', by: -5 }], nudge: "To get by the first one, the operator did this, and did it while he was still talking: {tuning}. He's always there again next time, and never offended." },
      done: { title: "The other one", text: "'Well, it's been a pleasure,' says the voice, not at all put out. 'We'll see you, of course, whichever way you come.' Then there's a click, and a great deal of static, and a rude, cross, wonderful man who wants to know who you are and what you think you're playing at, because this channel is for the Coast Guard. You could kiss him." },
    },
  ],
  papers: [
    { title: "Operator's warning", text: "THERE ARE TWO OF THEM. The first to answer isn't Kingsport. You'll like him.\n\nWhile he's talking, and don't let him know, you do {tuning1}, and {tuning2}. He'll say something nice about your mother. {Tuning3}. Now he'll ask how many you are. DON'T TELL HIM. {Tuning4}, quick, and you'll be through to the real one, who is a pig.\n\nI told him about the crew of the Hallett boat. He was so interested. He wanted to know what they'd like for their tea." },
    { title: "Transcript (operator's own)", text: "I've gone back over it all. I'm putting down only what HE asked, and not what I said.\n\nIn June it was {questions1}. He made a sort of joke of it. In July, {questions2}. I thought that was thoughtful. August: {questions3}. He was so taken with that. He asked it three times. In September it was {questions4}, and then he said, 'Well, I think that's everything.'\n\nI only ever asked him one thing back. He was so pleased to be asked. He said that he lives in Y'ha-nthlei, on the front, and I must drop in." },
    { title: "What he told me", text: "I had asked him if he ever got tired of it. He was quiet for so long that I thought he had gone.\n\nThen he said that he used to be a man called Hallett, or he'd been told so. He had a wife who talked all the time, and he used to go out in the boat to get away from her. It's very quiet down there, he said. They're very good to him. They sing. But nobody ever just goes on, about nothing, about their knee.\n\nHe said, 'Would you mind telling me about the knee again?'" },
  ],
  done: "I have spoken to the mainland, the real one, I think. He swore at me. They are sending the ferry. The other voice came on again as I was taking off the headphones, only to wish us a smooth crossing. I hadn't told him that there was to be one.",
  closed: "The line is quiet. I find that I am sorry for him. He had gone all through the summer finding out what everybody wanted, and there was only one person who had thought to ask it of him.",
  aftermath: [{ does: 'mark', mark: 'voice_below' }, { does: 'sanity', by: -3 }],
};

export const RADIO_VARIANTS: readonly ChapterVariant[] = [THE_SHIPPING_FORECAST, THE_RECORDING, THE_OTHER_EXCHANGE];

/**
 * What became of the four families who carried the stones. Two of a chapter's three strands are
 * woven into its telling, whichever telling that is, so that the same place is seldom quite the same story twice:
 * something to follow up on the way there, something at the place, and something that comes home.
 */
import { THE_FLOWER_ROTA, THE_HORN, THE_LAST_POST, THE_TOLL } from './moreStrands';
import { FIRST_PAPER, SECOND_PAPER, Strand } from './strandTypes';
import type { ChapterVariant, VariantStep } from './variantTypes';

/** The Eliots, whose stone was given to the keeper to mind. The reason was the clocks. */
const STOPPED_CLOCKS: Strand = {
  id: 'clocks', chapter: 'light', title: "The Eliots' clocks",
  approach: [
    { id: 'eliot_letter', do: 'read', paper: FIRST_PAPER, task: "Read why the Eliots gave up their stone, at {noteSite}" },
    {
      id: 'clocks', do: 'examine', at: ['village', 'farm', 'cabin', 'ferry_dock', 'campsite'], looks: ['grandfather_clock', 'machine', 'strongbox', 'loose_boards', 'writing_desk'], task: "Set the Eliots' clocks going again, at {at}",
      scene: { title: "All the clocks", text: "When the Eliots left they carried their clocks out with the rest of the furniture, and somebody has stood them here together. Each stopped at a different minute, one after the other, on the same night in 1949. It was the night that the stone was moved through the house, from the bedroom to the back door. If you start them in the order in which they stopped you'll be walking behind it." },
      puzzle: {
        options: ["Start the nursery clock", "Start the kitchen clock", "Start the clock on the stairs", "Start the bedroom clock", "Start the clock in the parlour"], length: 4,
        told: ["the nursery clock", "the kitchen clock", "the clock on the stairs", "the bedroom clock", "the clock in the parlour"],
        wrong: "They tick for a bit, not together. Then all of them stop, on the same tick, and there's a silence as though a lot of people had turned to look at you.",
        nudge: "Mrs. Eliot lay awake and heard them stop. It went {clocks}. If I set them going in that order, I shall know where it went.",
      },
      done: { title: "The way it went out", text: "They're all going, nice and loud. You can follow it now. It went from the bed where the old man had kept it under his pillow, and it didn't go straight to the door. It went out of its way. Whoever had hold of it had stopped somewhere for eleven minutes, with it in his arms. You look at which clock it was that ran slow, and you see that he'd been standing by a cot." },
    },
    { id: 'eliot_friend', do: 'ask', of: ['keeper', 'witness', 'mothers_friend'], task: "Ask {eliot_friend} about the Eliots' baby ({eliot_friendSite})", spoken: "There was a baby at the Eliots', yes. Little Joan. She never grew. Three years old, and still in long clothes, and as good as gold. The doctor couldn't make it out. Then the old man died, and his son found that thing under the pillow, right through the wall from the cot. He took it up to the lighthouse that same night, in the rain. By the spring she was walking. She'd be about thirty now." },
  ],
  place: [
    {
      id: 'joans_marks', do: 'examine', looks: ['loose_boards', 'strongbox', 'grandfather_clock', 'machine', 'mirror', 'bookshelf'], task: "See what the keeper did about the Eliots' stone, at {place}",
      scene: { title: "What it did here", text: "He'd kept it as far as he could from anybody. There are pencil lines on the wall beside the place, and dates. He'd put a candle by it each New Year's Day and marked how far it burned down in an hour. The first year it burned an inch. After that it's less, and less. By 1977 the flame just stands there. He has written, 'Thirty years, and I don't look a day over fifty. Poor Alma does. Could I not have put it nearer to her?'" },
      answers: [
        { id: 'candle', label: "Light this year's candle", hint: "He'd have wanted it kept up.", then: "You light it, and look at your watch. The second hand goes slower and slower, like someone who's just remembered something, and then it stops. It's very peaceful. You could stay here. You wouldn't even know that you had. It's the thought of the others, sitting round a table with your plate getting cold, that gets you to put out a hand, and it seems to take all day.", effects: [{ does: 'mark', mark: 'lit_the_candle' }, { does: 'sanity', by: -3 }] },
        { id: 'rub', label: "Rub out the last line", hint: "The one about Alma.", then: "It was only in pencil. Whoever comes up here next will find thirty years of careful measurements, and nothing at all to say that he'd ever thought of it. You don't know why that should seem so important. You blow the dust off your sleeve. The flame of a candle that isn't there gives a sort of a bob.", effects: [{ does: 'mark', mark: 'spared_the_keeper' }, { does: 'sanity', by: 2 }] },
      ],
    },
    { id: 'eliot_diary', do: 'read', paper: SECOND_PAPER, task: "Find what the Eliots' son wrote about that night, at {noteSite}" },
  ],
  after: [
    {
      id: 'house_clock', do: 'examine', at: 'house', looks: ['grandfather_clock', 'machine', 'mirror', 'writing_desk', 'portrait'], task: "Find somewhere in {house} to keep the stone",
      scene: { title: "Ten to four", text: "You'd put the stone down on the hall table while you got your boots off. That was at ten to four. You've had your tea, and washed up, and somebody has told you a long story about a cow; and it's ten to four. It is perfectly harmless, you suppose. It only keeps things as they are. It strikes you that there's one person in the house who's ill, or else one who's old, or one who's happy; and that you've only got to put it next to them." },
      answers: [
        { id: 'shed', label: "Put it in the woodshed, by itself", hint: "Things ought to be let get on.", then: "You carry it out at arm's length. The clock in the hall gives a cough, and strikes four, and five, and six, very fast, like somebody running up the stairs with their hair coming down. Everyone looks up. They all look a little older than they did a minute ago, and they all seem to be hungry. 'Is that the time?' says someone.", effects: [{ does: 'mark', mark: 'let_time_pass' }, { does: 'morale', by: 4 }] },
        { id: 'evening', label: "Leave it there until everyone's gone up", hint: "It's been a good evening. There haven't been many.", then: "It's the longest evening that you ever spent. The fire doesn't burn down. There's another verse to the song, and another. Somebody says that they can't think when they were last so comfortable, and it's true, they can't. When you do take it out, at last, it's still only ten to four, and you see each of them, on the way up to bed, put a hand on the back of a chair and look round at the room.", effects: [{ does: 'mark', mark: 'kept_the_evening' }, { does: 'morale', by: 6 }, { does: 'sanity', by: -2 }] },
      ],
    },
  ],
  papers: [
    { title: "Mrs. Eliot, to her sister", text: "It's gone, and I'm not sorry. I'll tell you how I know which way he took it.\n\nI was lying awake. First I heard {clocks1} stop. I thought nothing of it. Next it was {clocks2}. Then there was {clocks3}, and by that time I was sitting up. And then a good long while after it was {clocks4}, and the back door.\n\nHe came in at six, soaked, and never said a word, and I never asked. But oh, Mary, the baby's got a tooth." },
    { title: "Notebook of the younger Eliot", text: "I meant to go straight out with it. I had my coat on.\n\nI stopped by the cot. She was looking at me, just the same as she'd looked for three years. She'd had the same smile every morning, the very same one, and I'd been so fond of it. I knew what I was doing. I knew that if I took it out of the house I should lose her a bit at a time, the way that everyone does. School, and boys, and the ferry.\n\nEleven minutes, by the clock. I've never told anybody how near it was." },
  ],
};

/** The Eliots' twins, who talked by looking-glass, and one of whom still does. */
const LOOKING_GLASSES: Strand = {
  id: 'glasses', chapter: 'light', title: "The Eliot twins",
  approach: [
    { id: 'twins_code', do: 'read', paper: FIRST_PAPER, task: "Read what the Eliot twins hid from their mother, at {noteSite}" },
    {
      id: 'flashes_of_glass', do: 'examine', at: ['farm', 'cabin', 'village', 'quarry', 'campsite'], looks: ['mirror', 'loose_boards', 'strongbox', 'lever', 'cairn', 'portrait'], task: "Answer the light that flashes at {at}",
      scene: { title: "A bit of looking-glass", text: "It's tied to a nail with a bootlace, at about the height of a boy of twelve. You'd not have looked twice, but there's something flickering on the wall behind you: a spot of light, no bigger than a penny, hopping about. It's coming from the top of the lighthouse. There's hardly any sun, and there's nobody up there. It hops, and it stops, and it hops again. Somebody has seen you move the glass." },
      puzzle: {
        options: ["Flash for 'Are you there?'", "Flash for 'All clear'", "Flash for 'Bring food'", "Flash for 'She's cross'", "Flash for 'Same time tomorrow'"], length: 4,
        told: ["'are you there'", "'all clear'", "'bring food'", "'she's cross'", "'same time tomorrow'"],
        wrong: "The spot of light stops, and then goes round and round in a circle. It's rude, you think. It's how a child would say that you had made a mess of it.",
        nudge: "They'd always talk in the same order, the twins, so that nobody could cut in on them: {flashes_of_glass}. I'd better do likewise.",
      },
      done: { title: "Same as ever", text: "It answers so fast that you can't follow it. It's years of news. The penny of light goes skating over the wall, up the door, across your own chest, as though it were looking to see who you were. You're too tall, it must think. Then it goes slowly, for a stupid person. It's just three words, and you have to have them twice. 'WHERE'S TOBY GONE?'" },
    },
    { id: 'toby_friend', do: 'ask', of: ['witness', 'sea_bound', 'penitent'], task: "Ask {toby_friend} about Toby and Nan Eliot ({toby_friendSite})", spoken: "Toby and Nan. You never saw one without the other. She got a place at the lighthouse, helping Alma, and he stayed on the farm, and they'd talk with bits of mirror the whole day long. Then he was called up. He wouldn't tell her. He asked me to do it, and I hadn't the nerve. He died in Italy. And Nan went out along the rocks one evening to where she'd get a better view of the farm, with her glass, and the tide came in." },
  ],
  place: [
    { id: 'toby_letter', do: 'read', paper: SECOND_PAPER, task: "Find the letter that Toby left for Nan, at {noteSite}" },
    {
      id: 'nans_window', do: 'examine', looks: ['mirror', 'loose_boards', 'strongbox', 'lever', 'bookshelf', 'machine'], task: "Give Toby's news to Nan, at {place}",
      scene: { title: "Nan's window", text: "It's on the turn of the stair, on the landward side. There's a cushion, and an apple core gone to leather, and a hand mirror with a bit of blue ribbon. You can see the farm from here, small and clear, and the nail. As you come up to it the mirror moves. It just tilts, a very little, by itself, to get the sun. She's not looking round. She has never taken her eyes off that wall." },
      answers: [
        { id: 'read', label: "Read her his letter", hint: "It has her name on it. It's thirty-four years late.", then: "You read it aloud. It isn't long. When you come to the end the mirror stays as it is, with the light steady on the farm wall. Then it goes down, slowly, face to the sill. You wait. After a time it's picked up again and turned towards you, and there's a spot the size of a penny on your coat, over the pocket, and it doesn't hop. It only rests there.", effects: [{ does: 'mark', mark: 'told_nan' }, { does: 'sanity', by: 3 }] },
        { id: 'pretend', label: "Flash 'Same time tomorrow', from Toby", hint: "She's happy enough. She's only waiting.", then: "You take the mirror and do it from behind her, off the glass of the lamp, so that it falls on the farm wall where she's looking. There's a pause. You could swear that somebody laughs. Then it goes away across the fields, very quick and light, YES YES YES, like somebody running. You sit on the stairs. You've just undertaken to do that every day for the rest of your life.", effects: [{ does: 'mark', mark: 'pretended_to_nan' }, { does: 'sanity', by: -3 }] },
      ],
    },
  ],
  after: [
    {
      id: 'glass_at_home', do: 'examine', at: 'house', looks: ['mirror', 'portrait', 'loose_boards', 'writing_desk', 'grandfather_clock'], task: "Look for the spot of light, at {house}",
      scene: { title: "On the ceiling", text: "It's on the ceiling of your room, first thing, about the size of a penny. It must have come in by the gap in the boards. It goes along the picture rail, and down the wardrobe, and over the bed, and you lie still and let it. It's looking for something. The others have noticed it too. Somebody has hung up a shaving mirror on the landing, on a bootlace, and stands there looking as if they hadn't." },
      also: [{ when: [{ is: 'marked', mark: 'told_nan' }], text: "'NOTHING TO REPORT,' it says. 'JUST LOOKING.' She has learned to talk to people who aren't Toby." }, { when: [{ is: 'marked', mark: 'pretended_to_nan' }], text: "'YOU'RE NOT HIM, ARE YOU?' it says. And then, after a bit: 'I DON'T MIND.'" }],
      answers: [
        { id: 'teach', label: "Teach everyone the code", hint: "It's four or five signs. A child made it up.", then: "It takes one evening. By the end of it there's a good deal of 'She's cross' across the supper table, and laughing. The next morning there are three mirrors up. It flashes them all, one after another, and gets three answers, all of them wrong. It hops up and down on the ceiling. You'd never have thought that a spot of light could look as though it had company.", effects: [{ does: 'mark', mark: 'house_talks_to_nan' }, { does: 'morale', by: 6 }] },
        { id: 'quiet', label: "Keep it between the two of you", hint: "Good morning, and good night. No more than that.", then: "You get into the way of it: once in the morning and once at sunset, with the lid of your watch. 'Are you there?' And back it comes across the whole width of the island. 'Same time tomorrow.' You've had longer letters, from people who were alive. You can't think of any that you'd less like to miss.", effects: [{ does: 'mark', mark: 'talks_to_nan' }, { does: 'sanity', by: 5 }] },
      ],
    },
  ],
  papers: [
    { title: "PRIVATE. T. and N. Eliot. This means YOU mother", text: "The Code. If you are caught, eat this.\n\nAlways do it in the same order or the other one will think that it's a trap. Begin with {flashes_of_glass1}. Next do {flashes_of_glass2}. Then it's {flashes_of_glass3}. And finish on {flashes_of_glass4}, and then you may say anything that you like.\n\nThere is to be no sign for 'goodbye', because Nan says that we won't need it." },
    { title: "To Miss N. Eliot, by hand", text: "Dear Nan, you'll be on the stairs with your glass, wondering where I've got to, and I expect you're cross.\n\nI've been called up. I looked at it for a week, trying to think how to flash it, and we've got no sign. I did stand at the nail. I did 'All clear'. You did 'Bring food'. I couldn't do it.\n\nI'm going on the early boat, so that you will be asleep. I'll be back before you've missed me. If I'm not, then you're to go and talk to somebody else. I mean it. You're much too good at it to waste.\n\nT." },
  ],
};

/** The Hierophant's housekeeper, who has not been told to stop. */
const THE_IRONING: Strand = {
  id: 'ironing', chapter: 'chapel', title: "The Hierophant's housekeeper",
  approach: [
    { id: 'days_work', do: 'read', paper: FIRST_PAPER, task: "Read the instructions of {hierophant}'s housekeeper, at {noteSite}" },
    {
      id: 'linen', do: 'examine', at: ['village', 'farm', 'cabin', 'ferry_dock'], looks: ['strongbox', 'loose_boards', 'writing_desk', 'mirror', 'bookshelf', 'portrait'], task: "Find what is missing from {hierophant}'s laundry, at {at}",
      scene: { title: "The laundry basket", text: "Mrs. Coe has done his washing for forty years, and it has gone on coming back. It's all here, in brown paper. There are four parcels from the last month of his life, each with a list pinned to it, and she's numbered neither the lists nor the parcels, since anybody could see which came first. If you laid out his shirts in the order in which he wore them, you'd have the month as he'd had it: what he spilled, and where he had knelt." },
      puzzle: {
        options: ["The shirt with candle wax", "The shirt with grass stains", "The shirt with ink on the cuff", "The shirt with salt in the hem", "The shirt that wasn't worn"], length: 4, lastIsNever: true,
        told: ["the candle wax", "the grass stains", "the ink on the cuff", "the salt in the hem", "the one that wasn't worn"],
        wrong: "That would have him in the sea before he'd written a word about it. And Mrs. Coe wouldn't have let him out on a Sunday in that collar. You fold them up again, badly.",
        nudge: "She'd put it in her instructions, for whoever should have the job next. It went {linen}. And there was a clean one left over. She didn't care to say what she thought about that.",
      },
      done: { title: "His last month in shirts", text: "He'd knelt; and he'd written, and he'd sat up; and one night he had walked straight into the water as far as his waist, and stood there, and come out again. He had changed his mind. She has washed it, and she's put a note in the pocket: 'Sir. I found the salt. If you want to talk to anyone I'm only in the kitchen. M. Coe.' It has been folded very small, and unfolded, a great many times. He hadn't answered it." },
    },
    { id: 'coe_friend', do: 'ask', of: ['penitent', 'mothers_friend', 'order_child'], task: "Ask {coe_friend} what has happened to Mrs. Coe ({coe_friendSite})", spoken: "Mrs. Coe's still working. I went by there on Tuesday. The front of the house has gone, you can see right in. She'd got the table laid for one. She said that he was late, and she was keeping it hot. I told her that he wasn't coming, and she looked at me. She said, 'I know that. But what would I do instead?' She's got his robe to do for Sunday, she says. It'll be hanging up at the chapel." },
  ],
  place: [
    {
      id: 'the_robe', do: 'examine', looks: ['altar_niche', 'writing_desk', 'loose_boards', 'portrait', 'mirror', 'piano'], task: "Look for the robe that Mrs. Coe is to iron, at {place}",
      scene: { title: "The second-best robe", text: "It's behind the door. The good one is up on the hill with whatever's wearing it. This one's darned at the elbow. You go through the pockets, since that's what you have come down to. There's a peppermint, and a ticket for a dance at Kingsport in 1938, for two, and a pencil list. 'Tell M. C. she needn't come in after the 19th. Tell her thank you. Tell her about the' and there it stops. He'd run out of time, or else he hadn't known what the word was." },
      answers: [
        { id: 'robe', label: "Take her the robe to iron", hint: "It would be something for her to do.", then: "You put it over your arm. It's heavier than it looks. You find you are carrying it with some care, so as not to crease it, and that you've taken the peppermint out so that it won't get on the lining. It's astonishing how long one can go on looking after a man like that without ever deciding to.", effects: [{ does: 'mark', mark: 'took_her_the_robe' }, { does: 'sanity', by: -1 }] },
        { id: 'list', label: "Take her the list", hint: "It's addressed to her, in a way.", then: "You tear it off below the 'thank you'. Then you think again, and you go back for the rest. She ought to have the bit where it stops. She'd done for him for forty years; she'd very likely know what he had been going to say, and she'd rather have it than be spared it.", effects: [{ does: 'mark', mark: 'took_her_the_list' }, { does: 'sanity', by: 2 }] },
      ],
    },
    { id: 'coe_reply', do: 'read', paper: SECOND_PAPER, task: "Read what Mrs. Coe has pinned to the door, at {noteSite}" },
  ],
  after: [
    {
      id: 'coe_at_the_door', do: 'examine', at: 'house', looks: ['loose_boards', 'machine', 'writing_desk', 'grandfather_clock', 'mirror', 'map_table', 'piano'], task: "Answer the back door of {house}",
      scene: { title: "At the back door", text: "It's a small woman with a carpet bag, and an iron. 'Mrs. Coe,' she says. 'I've finished there.' She's looking past you at the state of the scullery, and you can see it going in like a knife. 'I'm not asking for anything,' says Mrs. Coe. 'I did for him. I knew that there was something the matter with him, and I starched his collar and sent him out to do it. You'd better know that. I can start with those pans.'" },
      also: [{ when: [{ is: 'marked', mark: 'took_her_the_list' }], text: "She has the bit of paper pinned inside her coat. 'Marmalade,' she says, seeing you look. 'It'd have been about the marmalade.'" }, { when: [{ is: 'marked', mark: 'took_her_the_robe' }], text: "The robe's in the bag, ironed. 'I did it,' says Mrs. Coe, 'and I held it up, and there was nobody in it. So that's that.'" }],
      answers: [
        { id: 'chair', label: "Tell her to sit down first", hint: "Someone might have asked her long ago.", then: "She sits on the edge of a kitchen chair, with her bag on her knees. You put the kettle on. She watches you do it wrong. It takes about ten minutes; and then she starts to talk, and it's forty years of it, and by the end there are three of you round the table, and nobody has done the pans. 'I ought to have said something,' says Mrs. Coe. 'I put it in his pocket. I ought to have said it to his face.'", effects: [{ does: 'mark', mark: 'mrs_coe_sat_down' }, { does: 'morale', by: 5 }, { does: 'sanity', by: 2 }] },
        { id: 'pans', label: "Show her the pans", hint: "She did ask.", then: "She takes her hat off. By evening you can see your face in things. She never does sit down, and you soon leave off asking her; but late on, when you've got ink on your cuff, and have been sitting for an hour with your head in your hands over your uncle's papers, there's a cup of tea at your elbow, and she's standing there. 'Is something the matter?' says Mrs. Coe, loudly, to your face.", effects: [{ does: 'mark', mark: 'mrs_coe_stays' }, { does: 'morale', by: 5 }] },
      ],
    },
  ],
  papers: [
    { title: "M. Coe: for whoever has the job after me", text: "He likes his egg soft. He won't tell you if it isn't.\n\nMonday's the wash. You'll know what sort of a week it's been when you do his shirts, and you're to say nothing. This last month it was {linen1} to begin with. Then I had {linen2} to get out. The week after, {linen3}, and I didn't like it. And then {linen4}, and I sat down on the copper lid and had a think.\n\nHe's a kind man. He's never once raised his voice. I don't know what he does up at that chapel, and I've been careful not to." },
    { title: "Pinned to {hierophant}'s front door", text: "NO MILK TODAY.\n\nTo whom it may concern. I have waited for ten days with a hot dinner, and I am giving notice.\n\nI've been asked, did I know? They come and ask it over the gate. I knew that he couldn't sleep. I knew he had stopped eating marmalade, that he'd had every day since he was a boy. I thought, a man doesn't go off marmalade for nothing. I moved it to where he'd see it.\n\nThat's what I did about it. I moved the marmalade.\n\nM. Coe (Mrs.)" },
  ],
};

/** The chapel's bell came off the ship that brought them, and would like to go back. */
const THE_SOLD_BELL: Strand = {
  id: 'bell', chapter: 'chapel', title: "The bell that was sold",
  approach: [
    { id: 'bell_deed', do: 'read', paper: FIRST_PAPER, task: "Read where the chapel's bell came from, at {noteSite}" },
    {
      id: 'handbells', do: 'examine', at: ['village', 'farm', 'cabin', 'church', 'ferry_dock'], looks: ['ship_bell', 'piano', 'strongbox', 'loose_boards', 'machine', 'bookshelf'], task: "Learn the bell's old signal on the ringers' handbells, at {at}",
      scene: { title: "The ringers' practice set", text: "They used to practise on these, in somebody's front room, with the windows shut. There are five handbells on a strip of green baize. The big bell in the chapel was never meant for a chapel. It has a word that it was made to say, at sea, in fog, and it's been made to say 'Come to church' for forty-seven years instead. You'd like to know what it says when it's let alone." },
      puzzle: {
        options: ["Ring the smallest", "Ring the cracked one", "Ring the brass one", "Ring the one with the red ribbon", "Ring the largest"], length: 4,
        told: ["the smallest", "the cracked one", "the brass one", "the one with the red ribbon", "the largest"],
        wrong: "It's very pretty. It might be Christmas. Somewhere across the island the big bell gives one flat stroke, all by itself, as a person does who's been called by the wrong name.",
        nudge: "The bosun had it written down in the deed of sale: {handbells}. That's no hymn. I think I'd know it anywhere, and I've never heard it before.",
      },
      done: { title: "What it was made to say", text: "It's four notes, going down, with a wait after the third. You ring it, and then you ring it again. It isn't 'Come to church.' It isn't a warning either. It's what a ship says to another ship when neither of them can see. 'I'm here. I'm here. Where are you?' You put a hand over the bells to stop them. In the quiet, from the direction of the rocks, a long way off and under water, something rings back." },
    },
    { id: 'ringer', do: 'ask', of: ['sea_bound', 'keeper', 'sceptic'], task: "Ask {ringer} about ringing the chapel bell ({ringerSite})", spoken: "I rang that bell for six years, when I was a lad. It fights you. You'd pull for a wedding and it would come out like a fog signal. We used to muffle it. And there's a thing that all the ringers know, and we don't tell the congregation. If the wind's from the wreck, and you rest your hand on the bell, it's shaking. It hears something. The old captain of the tower left us a rule about it." },
  ],
  place: [
    { id: 'tower_rule', do: 'read', paper: SECOND_PAPER, task: "Find the rule for the ringers, at {noteSite}" },
    {
      id: 'the_big_bell', do: 'examine', looks: ['ship_bell', 'lever', 'piano', 'altar_niche', 'loose_boards', 'grandfather_clock', 'strongbox'], task: "Go to the foot of the bell rope, at {place}",
      scene: { title: "The bell rope", text: "The rope comes down through the ceiling, with a woolly grip on it in the chapel's colours. When you take hold you can feel it at once, right down in the soles of your feet, a fine steady tremble, like holding the lead of a dog that's seen somebody that it knows. They've wedged the clapper. They've lashed it, and packed it round with hassocks. On the biggest hassock somebody's worked in cross-stitch BE STILL AND KNOW." },
      also: [{ when: [{ is: 'marked', mark: 'bell_silent' }], text: "You've been out to the wreck, and heard what they used for a bell there. It had stopped, you thought, because there was nobody left who had to be told the time. It might have stopped to listen." }],
      answers: [
        { id: 'free', label: "Cut the lashings, and let it ring", hint: "Just once, as it was meant to.", then: "You hardly need to pull. It says it four times over, with a wait after the third, and dust comes down on you, and hymn numbers fall off their board. Then there's nothing. Then you hear it, far out over the water, the same four notes, and it's another bell, a smaller and a rougher one: 'Here. Here. Here. I'm here.' The rope's quite slack in your hands. It has stopped shaking.", effects: [{ does: 'mark', mark: 'bell_answered' }, { does: 'sanity', by: 4 }] },
        { id: 'hold', label: "Hold the rope, and don't ring", hint: "You don't know who else would come to it.", then: "You stand there and hold on to it with both arms, as the rule says. It's a good while. Bit by bit the shaking gets less. You say something to it; you can't think what, the sort of thing one says to horses. When you let go at last the wool's quite wet, and it isn't with anything of yours.", effects: [{ does: 'mark', mark: 'held_the_bell' }, { does: 'sanity', by: 1 }] },
      ],
    },
  ],
  after: [
    {
      id: 'bell_meeting', do: 'examine', at: 'house', looks: ['writing_desk', 'machine', 'loose_boards', 'grandfather_clock', 'bookshelf', 'map_table', 'piano'], task: "Decide with the others at {house} what is to be done with the bell",
      scene: { title: "A motion about the bell", text: "It has become a subject. {ringer} says that a bell belongs to whoever has to live within the sound of it. Somebody else says that they were christened to it, and married to it, and that they'll thank you not to throw it in the sea. It's been listening, you think. All of you have dropped your voices. It isn't really about the bell. Everyone on this island was brought here from somewhere else by somebody who needed them to say something." },
      answers: [
        { id: 'sea', label: "Row it out and let it down by the wreck", hint: "It came off her. She's been asking for it.", then: "It takes nine of you, and two boats, and it's the first time you have seen the whole lot of them pull the same way. It goes down without any fuss. A line of bubbles comes up, and then for a long time nothing. Then all of you hear it, under the keel, both of them together, going on and on like two old people on a bench. Nobody says anything until you are nearly back.", effects: [{ does: 'mark', mark: 'bell_went_home' }, { does: 'morale', by: 6 }] },
        { id: 'gate', label: "Hang it at the gate, for fog", hint: "Let it say what it was made to say, but here.", then: "You put up two posts and a beam. There's a rota. On thick nights somebody goes out in a coat over their nightshirt, and rings it: four notes, with a wait after the third. 'I'm here. Where are you?' Twice people have come in to it, out of the fog, with their hands held out in front of them. And there's always the other, afterwards, very faint, from the rocks. They seem to have settled down to it.", effects: [{ does: 'mark', mark: 'bell_at_the_gate' }, { does: 'morale', by: 4 }, { does: 'sanity', by: 2 }] },
      ],
    },
  ],
  papers: [
    { title: "Deed of sale: one bell", text: "Sold to the Chapel, July 1931, from the breaking of a steam coaster at Newburyport: one ship's bell, bronze, 90 lbs.\n\nThe bosun who had the care of it has asked for this to be put in. It's got a call of its own, for thick weather, and it won't ring true to anything else. The notes fall so, if you've handbells: {handbells1}, {handbells2}, {handbells3}, and then you wait, and then {handbells4}.\n\nHe'd be obliged if it could be rung so once in a while. He says that she'd a second bell, aft, that was never found, and that the two of them were used to it." },
    { title: "Rule of the tower", text: "1. No ringing after dark.\n2. No ringing in fog. You'll be tempted.\n3. Should it begin to shake, one man is to take hold of the rope and stand there until it leaves off. He needn't do anything. It only wants somebody to have hold of the other end.\n4. The Chapel isn't to be told of Rule 3. They would think it was something to do with them.\n\n(Added:) I have stood there whole nights. I lost my boy in '44, and I've found that it does as well for me as for it." },
  ],
};

/** The Gilmans' dog, who was left on the slip and told to stay. */
const THE_DOG: Strand = {
  id: 'dog', chapter: 'wreck', title: "The Gilmans' dog",
  approach: [
    { id: 'dog_notice', do: 'read', paper: FIRST_PAPER, task: "Read what is written about the Gilmans' dog, at {noteSite}" },
    {
      id: 'whistles', do: 'examine', at: ['ferry_dock', 'fishing_camp', 'village', 'farm', 'cabin'], looks: ['loose_boards', 'cairn', 'strongbox', 'tide_pool', 'well_head', 'trapdoor'], task: "Make friends with whoever is under the boards at {at}",
      scene: { title: "Under the boards", text: "There's a pair of eyes. There's a good deal of growling, too, not very well done, by somebody whose heart isn't in it. It's a brown dog with one ear, and it's lying on a man's glove. It hasn't eaten, by the look of it, for days. There's a fish next to it that somebody's left there out of kindness, and it's not touched that. It has been told to stay. It'll take somebody who knows the right words to tell it that it can stop." },
      puzzle: {
        options: ["Whistle two notes, up", "Say 'Who's this, then?'", "Slap your knee", "Say its name", "Say 'Bad dog'"], length: 4, lastIsNever: true,
        told: ["two notes, going up", "'who's this, then'", "a slap on the knee", "its name", "'bad dog'"],
        wrong: "One eyebrow goes up. It wants to; you can see how it wants to. But that isn't how it goes, and he's a dog of principle. He puts his chin down on the glove again and sighs.",
        nudge: "The boy wrote it all out, how you call him in: {whistles}. And one's never to say 'bad dog', since he takes it to heart.",
      },
      done: { title: "Mister", text: "You feel the last of the growl go out of him like water out of a bath. He comes out on his stomach, with the glove. He smells very strongly of low tide. He goes all round you, once, reading; and then he sits down on your foot, with his whole weight, and looks out at the wreck. His name's Mister. He's got a brass tag to say so. He's still waiting. He has only decided to do it here." },
    },
    { id: 'dog_friend', do: 'ask', of: ['mothers_friend', 'sceptic', 'witness'], task: "Ask {dog_friend} why the Gilmans left him behind ({dog_friendSite})", spoken: "The Gilmans didn't leave him. Is that what you've been thinking? He wouldn't go. Young Sam Gilman carried him up the plank three times, and three times he jumped off. He stood on the slip and barked at that ship until he'd no voice left. The boy was crying. The captain said, 'Leave him, son.' So Sam took his glove off and told him to stay. That dog knew. He'd have had the lot of them off her if they'd only listened." },
  ],
  place: [
    {
      id: 'dog_aboard', do: 'examine', looks: ['loose_boards', 'trapdoor', 'strongbox', 'mirror', 'portrait', 'ship_bell'], task: "See what Mister has found at {place}",
      scene: { title: "The other glove", text: "He came aboard behind you. He has gone straight to it, with his nose down, not hurrying. It's a bunk with a grey blanket and a comic paper, and a boy's glove, the left. He's got the right one in his mouth. He puts it down next to the other, and moves it a bit with his nose, so that they match. He looks at them. Then he looks at you. He isn't asking you where Sam is. He's got a much better nose than you have." },
      answers: [
        { id: 'both', label: "Give him both to carry", hint: "They ought to be kept together.", then: "He can't manage two. He tries it several ways. In the end you do up the button of the one round the thumb of the other, and he takes hold of that, and goes to the head of the gangplank with his tail straight out behind him. He doesn't look round. He waits for you there. One might think that it was you who were being taken off.", effects: [{ does: 'mark', mark: 'mister_has_both' }, { does: 'sanity', by: 3 }] },
        { id: 'leave', label: "Leave them side by side on the bunk", hint: "One of them has done his job.", then: "You tuck them under the blanket. He watches you do it. He gets up, and turns round on the bunk three times, and lies down, and he's there for about a quarter of an hour, with his chin where the pillow is, and you don't say anything. Then he gets down and shakes himself, all the way from his nose to the end of his tail, as they do when they come out of the sea.", effects: [{ does: 'mark', mark: 'mister_said_goodbye' }, { does: 'sanity', by: 4 }] },
      ],
    },
    { id: 'sams_note', do: 'read', paper: SECOND_PAPER, task: "Find the note that Sam Gilman left with somebody, at {noteSite}" },
  ],
  after: [
    {
      id: 'dog_at_home', do: 'examine', at: 'house', looks: ['loose_boards', 'machine', 'grandfather_clock', 'portrait', 'writing_desk', 'map_table', 'piano'], task: "Settle Mister at {house}",
      scene: { title: "By the stove", text: "He's walked through every room, and up both sides of the beds. He's looked at each of the household in turn, and made a note of them. Now he is lying in front of the stove, precisely where everybody has to step over him. Someone's found him a bone. Someone has said that they don't hold with dogs in the house, and that's the one whose foot he's got his chin on. It has got dark. Outside, a long way down by the water, somebody whistles two notes, going up." },
      answers: [
        { id: 'let', label: "Open the door, and let him choose", hint: "He was right the last time.", then: "He goes and stands on the step. All the hair has gone up along his back. It's whistled again, and it's very like. There's a boy's voice, 'Who's this, then?' Mister listens with his one ear, right to the end, with his head on one side. Then he turns round, and comes in past your legs, and lies down again with a thump. He knows how Sam does it. That wasn't how Sam does it.", effects: [{ does: 'mark', mark: 'mister_chose' }, { does: 'morale', by: 7 }] },
        { id: 'keep', label: "Shut the bolt, and put a hand on his back", hint: "Whatever that is, it's not Sam.", then: "He's shaking, right down through him. You keep your hand there. One of the others gets down on the floor on the other side, the one who doesn't hold with dogs. The three of you sit it out. It whistles till nearly two in the morning, and it gets it a little more wrong each time. When it's stopped he licks your wrist, once, as a matter of business.", effects: [{ does: 'mark', mark: 'mister_was_held' }, { does: 'morale', by: 5 }, { does: 'sanity', by: 2 }] },
      ],
    },
  ],
  papers: [
    { title: "How to look after Mister, by S. Gilman", text: "He's got one ear because of a goose. He doesn't like to talk about it.\n\nIf he's under something and won't come out, it's no use pulling. You do it like this. First it's {whistles1}. Then {whistles2}. Then you have {whistles3}, and when he looks at you, then {whistles4}. He'll come.\n\nHe is the best dog that there is. He can tell who's at the door by the feet. He could tell about people. He wouldn't go near the chapel, and Father said that it was the incense.\n\nYou must never tell him that he's bad. He believes you." },
    { title: "To anyone who finds my dog", text: "I'm giving this to the man on the slip because Father says there isn't time.\n\nHe thinks that we shouldn't go. I think so too. But I'm eleven and he's a dog, so no one asked us.\n\nI told him to stay. I said it so that he wouldn't swim after us, he would have, he'd have swum until he couldn't. So he thinks that I'm coming back. Please could you tell him, when it's been long enough, that he can stop? You've got to say it as if it was good news. He goes by the voice.\n\nHe likes the crusts off.\n\nS. Gilman" },
  ],
};

/** The Gilmans' grandmother, who would not go, and has been packed for. */
const THE_GRANDMOTHER: Strand = {
  id: 'grandmother', chapter: 'wreck', title: "The Gilman who stayed",
  approach: [
    { id: 'packing', do: 'read', paper: FIRST_PAPER, task: "Read Mrs. Gilman's list for the voyage, at {noteSite}" },
    {
      id: 'table', do: 'examine', at: ['village', 'farm', 'cabin', 'fishing_camp'], looks: ['writing_desk', 'grandfather_clock', 'portrait', 'mirror', 'loose_boards', 'strongbox', 'bookshelf'], task: "Lay old Mrs. Gilman's table for her, at {at}",
      scene: { title: "Old Mrs. Gilman", text: "She's ninety-one. She's sitting bolt upright, in a hat. 'You'll be from the ship,' she says. 'I told them that I wouldn't come, and I won't.' She can't see much further than her own hands. There's a table with a good cloth on it, and she's got as far as the forks. 'They will be back for supper,' says Mrs. Gilman. 'They'll have forgotten something, they always do. You can make yourself useful. You'd better do it properly. I can hear if it's wrong.'" },
      puzzle: {
        options: ["Set a place for her son", "Set a place for his wife", "Set a place for the boy", "Set a place for the one who died", "Set a place for the chapel"], length: 4, lastIsNever: true,
        told: ["her son", "his wife", "the boy", "the one who died", "the chapel"],
        wrong: "'No,' says old Mrs. Gilman, before you've so much as let go of the plate. 'That's Albert's draught. You'll have him in bed for a week.' She waits, with her hands folded, for you to pick it all up.",
        nudge: "It's on the list, at the bottom, how the old lady likes them to sit. It goes {table}, working round from the door. There's never been a place for the chapel.",
      },
      done: { title: "Laid for four", text: "'There,' says old Mrs. Gilman. She puts out her hand to each of the plates in turn, and says the name, under her breath, and moves a spoon that was already straight. She does the one who had died just the same as the rest. 'You think I'm wandering,' she says. 'I heard the ship go on the rocks, young man. I've got nothing the matter with my ears. I'm only going to sit here until somebody comes and has the decency to tell me so.'" },
    },
    { id: 'gilman_friend', do: 'ask', of: ['mothers_friend', 'betrayer', 'penitent'], task: "Ask {gilman_friend} why nobody has told her ({gilman_friendSite})", spoken: "Everybody's been. We each go up there to tell her, and she asks us to thread a needle, and we come away. I've been four times. It isn't that she doesn't know. She wants one of us to say it, that's all. She was the only Gilman who ever stood up in that chapel and said no. She said it in 1931, and they never spoke to her again. She lost a girl to them. She had it all written down, for her son." },
  ],
  place: [
    { id: 'old_quarrel', do: 'read', paper: SECOND_PAPER, task: "Find what old Mrs. Gilman wrote to her son, at {noteSite}" },
    {
      id: 'the_trunk', do: 'examine', looks: ['strongbox', 'trapdoor', 'loose_boards', 'portrait', 'mirror', 'writing_desk'], task: "Find the trunk that they packed for old Mrs. Gilman, at {place}",
      scene: { title: "The trunk marked MOTHER", text: "She'd told them all along that she wasn't coming, and they had packed for her just the same. It's all here, on the top, where it could be got at first: her other spectacles, her drops, her good shawl. A hot-water bottle, with its cover on. Beneath is a slate-grey envelope in a man's writing. 'Mother. You'll have changed your mind by now, and be cold.' You see that he had thought, right up until they cast off, that she would be on the quay." },
      answers: [
        { id: 'shawl', label: "Take her the shawl and the letter", hint: "She was right about the ship. She may not know that he'd hoped.", then: "You fold them up inside your coat, where they'll keep dry. The rest you leave as it was, on the top. As you let down the lid you notice the lock. It's never been turned. He had left the key in it, on a piece of red wool, so that she shouldn't have to hunt for it with her bad eyes.", effects: [{ does: 'mark', mark: 'has_the_shawl' }, { does: 'sanity', by: -1 }] },
        { id: 'spectacles', label: "Take her only the spectacles", hint: "So that she can read whatever she likes for herself.", then: "They're thick as bottle glass. You try them, and the whole of the hold goes to a soft brown fog, with one bright spot in it, which is your own hand. So that's what she sees. She'd known it was you from the ship by your boots, then. She must have been listening for four pairs, and got one.", effects: [{ does: 'mark', mark: 'has_the_spectacles' }, { does: 'sanity', by: 1 }] },
      ],
    },
  ],
  after: [
    {
      id: 'telling_her', do: 'examine', at: 'house', looks: ['portrait', 'writing_desk', 'grandfather_clock', 'mirror', 'loose_boards'], task: "Tell old Mrs. Gilman, who is waiting at {house}",
      scene: { title: "She has come to you", text: "She's in your uncle's chair. She has walked it, by herself, in her hat, with a stick and one hand on the wall. 'You've been aboard,' says old Mrs. Gilman. 'I can smell it on you. So sit down.' The rest of the household have remembered things that they've got to do upstairs. She has taken off her glove. She's holding out her hand, palm up, on the arm of the chair, as you'd hold it out to have a splinter drawn." },
      also: [{ when: [{ is: 'marked', mark: 'told_the_families' }], text: "You had written it all down, for the families. This isn't the same as writing it down." }],
      answers: [
        { id: 'say', label: "Say it: they're all dead, Mrs. Gilman", hint: "In so many words. It's what she's asked for.", then: "You say it. You say each of their names. Her hand closes on yours, and it's like being held by a bird. She doesn't make a sound. After a time she says, 'Thank you. That's the first civil thing that anybody's said to me in a fortnight.' And then, 'He would have the window seat. He always got sick.' And you sit with her until the clock's struck, and struck again.", effects: [{ does: 'mark', mark: 'told_mrs_gilman' }, { does: 'sanity', by: 4 }, { does: 'morale', by: 3 }] },
        { id: 'hope', label: "Tell her that he thought she'd come", hint: "He had packed for her. It was all on top.", then: "'On top,' says old Mrs. Gilman. 'With my drops?' With her drops. She nods several times. 'Then he wasn't angry,' she says; and that, it appears, is what she had been sitting there in her hat for all this while, and couldn't ask, not of any of them; and now her face does go. You find that you've got hold of the hot-water bottle, in its cover. You go and fill it.", effects: [{ does: 'mark', mark: 'he_was_not_angry' }, { does: 'sanity', by: 3 }, { does: 'morale', by: 4 }] },
      ],
    },
  ],
  papers: [
    { title: "Mrs. A. Gilman: to take, to leave, to tell Mother", text: "Winter coats. Albert's chest rub. The STONE (in the flour).\n\nMother says that she won't come. Pack for her anyhow. On TOP.\n\nIf she'll let anybody in to do for her: she likes the table laid even when there's nobody. Go round from the door. {Table1}, then {table2}, then {table3}, and then {table4}. She'll hear you if you get it wrong. Don't lay for the chapel. (Don't ask.)\n\nTell her that we'll send for her. Tell her that we'll be back by spring. Tell her something." },
    { title: "Old Mrs. Gilman, to her son", text: "Albert, you say I'm hard. I will tell you once, and then I'll not say it again.\n\nYou'd a sister. You were two. They stood up in that chapel and asked which of the families would give one, and your father looked at his boots. I got up. I said, 'You can have mine when you've brought back the last one.' They were very nice about it. She went down to the water by herself, that summer. They'd told her stories.\n\nI've sat in this house for forty-seven years with my back to them. I'll not get on a boat now with that stone in the flour. You can't take it with you, Albert. It isn't the island that they're after. It's whoever will look at his boots." },
  ],
};

/** The Waites were to have had a wedding. */
const THE_WEDDING: Strand = {
  id: 'wedding', chapter: 'marsh', title: "The Waite wedding",
  approach: [
    { id: 'banns', do: 'read', paper: FIRST_PAPER, task: "Read about the Waites' wedding, at {noteSite}" },
    {
      id: 'the_dress', do: 'examine', at: ['farm', 'village', 'cabin', 'church', 'campsite'], looks: ['mirror', 'strongbox', 'portrait', 'loose_boards', 'writing_desk', 'grandfather_clock'], task: "Work out what Lucy Waite meant to wear, at {at}",
      scene: { title: "The dress", text: "It's on a tailor's dummy, under a sheet: Lucy Waite's, and before that it was her mother's, and before that her grandmother's. It's been let out and taken in. She had written a card for each thing that was to go on over it, and her dressmaker has pinned them all to the hem and gone away. The wedding was to be on the twentieth of October. They'd got the hall. Your uncle was down to propose the health of the bridesmaids." },
      puzzle: {
        options: ["Pin on the old lace", "Pin on the new gloves", "Pin on the borrowed brooch", "Pin on the blue ribbon", "Pin on the gold crown"], length: 4, lastIsNever: true,
        told: ["the old lace", "the new gloves", "the borrowed brooch", "the blue ribbon", "the gold crown"],
        wrong: "It hangs wrong. She'd have looked like a parcel. You take it all off again with your mouth full of pins, and beg the dummy's pardon.",
        nudge: "She'd told the dressmaker exactly: {the_dress}. There was a gold crown sent over by the chapel for her to wear. She has written NO on the box.",
      },
      done: { title: "Something borrowed", text: "It looks very well. You step back, and something crackles. There's a note sewn into the bodice, on the inside, where only she'd feel it: 'If they want me to go down to the water in this I shall run. Meet me at the bowls. Bring your boots. L.' So the chapel had had its own ideas about who it was that she was going to marry. And she'd been going to run from it, in her grandmother's dress, by way of the marsh." },
    },
    { id: 'best_man', do: 'ask', of: ['heir', 'sceptic', 'keeper'], task: "Ask {best_man} about the man Lucy was to marry ({best_manSite})", spoken: "Danny Orne. I was to be best man. He's no money, and he's got no blood at all, he came over from Ipswich to mend the telephone. The Waites were sick about it. He had a letter from Lucy to meet her at the bowls, and he went. I went as far as the wall with him. I heard her call him. I heard her from two places at once. I've not been able to tell anybody that. He wrote me something to read out." },
  ],
  place: [
    { id: 'speech', do: 'read', paper: SECOND_PAPER, task: "Find the speech that Danny wrote, at {noteSite}" },
    {
      id: 'two_voices', do: 'examine', looks: ['cairn', 'idol', 'altar_niche', 'well_head', 'tide_pool', 'gravestone', 'mirror'], task: "Look for Lucy and Danny near {place}",
      scene: { title: "'Danny?'", text: "'Danny?' says the marsh, over on the left. 'Danny?' it says on the right. They're the same voice; it's a girl's, and a bit cross. There's a pair of man's boots on the bank, side by side, with the socks in them. And between the two voices, on the only dry spot, somebody has built a hide out of reeds and an umbrella. There's a candle in it. Two people are sitting back to back in there, with their fingers in their ears, each of them holding on to the other's sleeve." },
      answers: [
        { id: 'boots', label: "Hold up the boots, and say nothing", hint: "They can't trust anything they hear.", then: "She sees them first. She pokes him, and points. He looks at the boots, and at you, and you put a finger to your lips. You lead them out by the hand, one on each side. It calls the whole way, in all of your voices. When you're over the wall she says, 'Eight DAYS,' and it's quite unmistakably her, since it's never got the temper right.", effects: [{ does: 'mark', mark: 'brought_them_out' }, { does: 'sanity', by: 4 }] },
        { id: 'speech', label: "Read them the best man's speech", hint: "Nothing in the marsh could know that joke.", then: "You read it at the top of your voice, across the water, with gestures. At the bit about the telephone pole a head comes out of the hide. 'That's MY joke,' says a man. 'It's not funny,' says a girl. 'I told you to take it out.' The marsh is quite silent; it's got nothing to match it. They come over the tussocks to you hand in hand, arguing, and as white as paper.", effects: [{ does: 'mark', mark: 'brought_them_out' }, { does: 'morale', by: 3 }] },
      ],
    },
  ],
  after: [
    {
      id: 'wedding_day', do: 'examine', at: 'house', looks: ['mirror', 'portrait', 'piano', 'grandfather_clock', 'writing_desk', 'loose_boards'], task: "Hold the wedding, at {house}",
      scene: { title: "The twentieth of October, late", text: "It's not the twentieth any more. No one's counting. {best_man} has got a collar on, and somebody has iced a tin of something. There's one difficulty. There isn't a clergyman. There's what is left of a prayer book, and there's you. Lucy's coming down the stairs in three generations of lace, in a pair of gumboots. Danny has been sick twice. They all turn round and look at you, and somebody coughs, and gives you the book." },
      answers: [
        { id: 'marry', label: "Marry them", hint: "You sell insurance. It will have to do.", then: "You do it. Your voice cracks. Nobody has any just cause or impediment, although when you come to ask there's a longish wait, and everybody listens to the wind. 'I will,' says Danny. 'I should think so,' says Lucy. There's a dance, to three tunes, all of them on the same side of the same record. For as long as that lasts you'd have to go right up to the window to see that there was anything out there at all.", effects: [{ does: 'mark', mark: 'married_them' }, { does: 'morale', by: 8 }] },
        { id: 'themselves', label: "Ask them to say it to each other", hint: "It's they who'll have to keep it.", then: "You shut the book. You say that you'll witness it. So they stand there in the hall and look at each other, and neither has thought what to say. 'You came back for my boots,' says Lucy at last. 'You'd have got cold,' says Danny. You wait; and then you see that that was it. You write it in the book, with the date, and all of them sign, and the last name's one that none of you knows, and it's very wet.", effects: [{ does: 'mark', mark: 'married_them' }, { does: 'morale', by: 6 }, { does: 'sanity', by: 3 }] },
      ],
    },
  ],
  papers: [
    { title: "Miss L. Waite, to her dressmaker", text: "Dear Miss Alcott, I've had a row with Father, so I shall write it down and then nobody can say that I didn't.\n\nFirst you put on {the_dress1}. Over that goes {the_dress2}. Then {the_dress3}, and I don't care what Aunt says. And at the very last {the_dress4}, where it'll show.\n\nThe chapel has sent up something in a box. I'm told it's an honour, and that my great-aunt wore it. I've seen the photograph of my great-aunt in it. She's standing with her back to the sea, and she looks as if somebody had just told her what it was for.\n\nI shall be married in the HALL." },
    { title: "D. Orne: best man's speech (he won't write one so I have)", text: "Ladies and gentlemen. You'll all know Danny as the chap who was up the telephone pole outside the Waites' for nine days, mending a wire that there was nothing the matter with.\n\n(PAUSE FOR LAUGH.)\n\nI'm told that the Waites are an old family. They can go back four hundred years. Danny can go back to Ipswich, and has been asked to.\n\n(PAUSE.)\n\nBut seriously. He says that when he put the clip on that wire to test it, there was a girl on the line giving somebody a piece of her mind, and he never in his life heard anything that sounded so much like a real person. To Lucy." },
  ],
};

/** The Waite who mapped the marsh, which would not keep still. */
const THE_MOVING_MAP: Strand = {
  id: 'map', chapter: 'marsh', title: "Eben Waite's map",
  approach: [
    { id: 'surveyor', do: 'read', paper: FIRST_PAPER, task: "Read how Eben Waite found his way about the marsh, at {noteSite}" },
    {
      id: 'plants', do: 'examine', at: ['farm', 'campsite', 'cabin', 'village', 'quarry'], looks: ['bookshelf', 'loose_boards', 'writing_desk', 'cairn', 'well_head', 'strongbox'], task: "Learn to read the ground from Eben Waite's specimens, at {at}",
      scene: { title: "Pressed flowers", text: "He made a new map each morning for twenty-six years, since the old one would no longer do. The paths get up in the night and move. So he'd given up on paths. There's a whole wall of plants here, dried, each with a note of the ground that it grows on; and there's a tray of earth, with pegs in it, where he used to teach his nephews. You're to plant a way across. If it's wrong you'll know, he's written, because the peg goes in up to your elbow." },
      puzzle: {
        options: ["Step on the sweet flag", "Step on the bog myrtle", "Step on the cotton grass", "Step on the sundew", "Step on the white flowers"], length: 4, lastIsNever: true,
        told: ["the sweet flag", "the bog myrtle", "the cotton grass", "the sundew", "the white flowers"],
        wrong: "The third peg goes in up to your elbow. The tray's only four inches deep. Something at the bottom takes hold of the end of it, and gives it back.",
        nudge: "Eben had it in a rhyme, but it comes to this: {plants}. The white flowers aren't a plant. He doesn't say what they are.",
      },
      done: { title: "A way across", text: "It holds. You lean your weight on the pegs, one after another, and they don't so much as creak. You notice that the tray's been labelled, in very small letters, all along the bottom edge, and you go down on your knees to read them. They aren't the names of plants. They're the names of nephews. There were five of them. There is a peg for each, and four have been pulled out, and he has planted sweet flag in the holes." },
    },
    { id: 'eben_friend', do: 'ask', of: ['witness', 'order_child', 'keeper'], task: "Ask {eben_friend} what Eben Waite was looking for ({eben_friendSite})", spoken: "Eben used to say that he was making a map. He'd no use for a map. He could walk that marsh blindfold. He was looking for the nephews. They'd gone in one at a time to look for each other. He reckoned that if the paths move, then they must come round again. One day he would be standing in the right spot and the right path would come by with a boy on it. He went in himself in the spring. The map's still going." },
  ],
  place: [
    {
      id: 'the_map', do: 'examine', looks: ['map_table', 'cairn', 'altar_niche', 'gravestone', 'well_head', 'idol', 'mirror', 'tide_pool'], task: "Find Eben Waite's own map, near {place}",
      scene: { title: "The last sheet", text: "It's pinned out under oilcloth. The ink's wet. While you're looking, a path on the left-hand side rubs itself out and is drawn in again, a quarter of an inch to the north, by nobody; there's just the scratch of a nib. There are five small crosses on it, moving. They're a long way apart. There's a sixth, that is walking steadily from one to the next. And at the bottom, by the scale, is a seventh, standing still, and it's marked with your initials." },
      answers: [
        { id: 'draw', label: "Draw in a path to join them up", hint: "There's a pen. He might not mind.", then: "You ink it in quickly, before you've time to think, one line through all six, coming out by the wall. It takes. You can see it sink into the paper. The sixth cross stops. It turns round, twice, like a man who has put his foot on something hard in the dark. Then it sets off, and now there's one behind it, and then two. You stand there and watch it until there are six in a row, and it's too dark to see.", effects: [{ does: 'mark', mark: 'drew_the_path' }, { does: 'sanity', by: 4 }] },
        { id: 'wait', label: "Stand still, and be a landmark", hint: "It's marked you. They could steer by you, if you kept still.", then: "You put your lamp on the post and don't move. It's two hours, by your watch. You're sung at, and something undoes your bootlace. Then there's a cough. A man goes by, not ten yards off, on ground that wasn't there this morning, in an old-fashioned hat; and he has got a boy by the hand, and that one has got hold of the next. He touches the hat. 'Obliged to you,' says Eben Waite. 'One wants something that stays put.'", effects: [{ does: 'mark', mark: 'was_a_landmark' }, { does: 'sanity', by: 2 }, { does: 'morale', by: 2 }] },
      ],
    },
    { id: 'eben_rhyme', do: 'read', paper: SECOND_PAPER, task: "Find what Eben Waite wrote on his last morning, at {noteSite}" },
  ],
  after: [
    {
      id: 'map_at_home', do: 'examine', at: 'house', looks: ['map_table', 'writing_desk', 'bookshelf', 'loose_boards', 'portrait', 'mirror'], task: "Look at the map again, at {house}",
      scene: { title: "It has gone on drawing", text: "You'd rolled it up and put it in the umbrella stand. Somebody has got it out, and spread it on the table, and now nobody can leave it alone. It's done with the marsh. It has started on the house. There's the hall, and there's the stairs, and it's got the loose tread. There's a cross for each of you, moving about. {eben_friend} counts them, and counts again. There is one more cross than there ought to be. It's in the room at the end of the landing, and it's standing at the window." },
      answers: [
        { id: 'knock', label: "Go up and knock", hint: "It hasn't done any harm. It may be lost.", then: "You knock. There's no answer. It's an empty room with a view of the sea, and the bed has been slept on, not in, by somebody who had taken off his shoes. On the sill is a sprig of sweet flag. When you go down they're all bent over the table. 'It went right past you,' says {eben_friend}. 'It stopped, and it sort of waited, and then it went down the path. It's out on the road now. It's going quite fast.'", effects: [{ does: 'mark', mark: 'uncle_on_the_map' }, { does: 'sanity', by: 3 }] },
        { id: 'fold', label: "Fold up the map, and let it be", hint: "Everyone's entitled to stand at a window.", then: "You fold it in four and put it on top of the dresser. No one goes up. But someone puts a plate on the bottom stair, and someone lights the lamp on the landing. You know who used to have that room, before you were born. In the morning you look, just once. There are only the right number of crosses; and there's a path, that was never there before, inked in very black, from the door of the house to the hill.", effects: [{ does: 'mark', mark: 'uncle_on_the_map' }, { does: 'morale', by: 4 }] },
      ],
    },
  ],
  papers: [
    { title: "E. Waite: for my nephews, and you're to learn it", text: "Never you mind where the path was yesterday. It doesn't mind.\n\nLook what's growing. You put your foot first on {plants1}. From there you'll see {plants2}. From that you can get across to {plants3}, if you're quick, and then {plants4} will bring you out.\n\nIf you see white flowers all in a ring, sit down where you are, and shout for me, and don't stop shouting. I'll come. I don't care what time it is.\n\nJohn, this means you. You weren't listening." },
    { title: "E. Waite, his last sheet", text: "They tell me it's a judgement on the Waites, for having had that stone put in the marsh. It may be. I voted for it. I wanted it out of the house.\n\nI've got it narrowed down. They move about, but they go round, like stars do. I've got Peter for a Tuesday. If I were to go in at the wall by first light, and keep on to the left, then I'd come up with him by the third willow, and he'd only be nine. He'll only ever have been waiting since breakfast.\n\nI'm not lost. I should like that to be understood. I know just where I am. It's everything else that's moved." },
  ],
};

export const STRANDS: readonly Strand[] = [
  STOPPED_CLOCKS, LOOKING_GLASSES, THE_HORN, THE_IRONING, THE_SOLD_BELL, THE_FLOWER_ROTA,
  THE_DOG, THE_GRANDMOTHER, THE_LAST_POST, THE_WEDDING, THE_MOVING_MAP, THE_TOLL,
];

/** Between the name of a telling and those of the strands woven into it. */
const WOVEN_WITH = '+';
/** Papers that every strand brings. */
const PAPERS_EACH = 2;

/** A telling with each pair of the strands that could go with it. The mast has none. */
export function withStrands(telling: ChapterVariant): ChapterVariant[] {
  const strands = STRANDS.filter(({ chapter }) => chapter === telling.chapter);
  if (strands.length === 0) return [telling];
  return strands.flatMap((first, index) => strands.slice(index + 1).map((second) => weave(telling, first, second)));
}

/** Whether a name is that of a telling, with or without the strands that were woven into it. */
export function isNameOf(name: string, { id }: ChapterVariant): boolean {
  return id === name || id.startsWith(`${name}${WOVEN_WITH}`);
}

/**
 * Lays two strands through a telling so that neither is taken up and finished in one go. The later one
 * begins sooner, among the telling's own enquiries, and comes home last, just before its last decision.
 */
function weave(telling: ChapterVariant, first: Strand, second: Strand): ChapterVariant {
  const later = withPapersAfter(second, PAPERS_EACH);
  const firstEnquiry = telling.steps.findIndex((step) => step.do === 'examine');
  const steps = telling.steps.flatMap((step, index): readonly VariantStep[] => {
    if (index === firstEnquiry) return [step, ...later.approach];
    if (step.id === 'sign') return [step, ...first.approach];
    if (step.do === 'guardian') return [...later.place, ...first.place, step];
    if (step.do === 'piece') return [step, ...first.after];
    if (index === telling.steps.length - 1) return [...later.after, step];
    return [step];
  });
  return {
    ...telling, id: [telling.id, first.id, second.id].join(WOVEN_WITH), strand: `${first.title}; ${second.title}`, steps,
    papers: [...telling.papers, ...first.papers, ...second.papers],
  };
}

/** The same strand, with its papers a number of places further on among the chapter's. */
function withPapersAfter(strand: Strand, places: number): Strand {
  const move = (step: VariantStep): VariantStep => (step.do === 'read' ? { ...step, paper: step.paper + places } : step);
  return { ...strand, approach: strand.approach.map(move), place: strand.place.map(move), after: strand.after.map(move) };
}

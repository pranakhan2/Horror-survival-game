/** Scenes at the house: what comes of a number of frightened people living under one roof. */
import type { Encounter } from '../sceneTypes';

export const HOUSEHOLD_ENCOUNTERS: readonly Encounter[] = [
  {
    id: 'who_sleeps_upstairs', where: 'house', when: [{ is: 'household', atLeast: 2 }], title: "The front bedroom",
    text: "Nobody will say what the matter is, but nobody's speaking. It's about the front bedroom. It has got the good bed, and the only window that looks at the sea. One of them wants the bed. Another says that whoever sleeps there will have to be watched. They've all decided separately that it's for you to settle.",
    answers: [
      { id: 'mine', label: "Sleep there yourself", hint: "You are of the blood. If it calls anyone, it will be you.", then: "It's a very good bed. In the night you wake up with one hand flat on the window. The catch is off. You put it back on, and get in again, and lie listening to the rest of them, all along the passage, breathing. It's like having a boat full of people. You wouldn't have missed it.", effects: [{ does: 'morale', by: 8 }, { does: 'sanity', by: -4 }] },
      { id: 'board', label: "Board up the window, and draw lots", hint: "Costs two pieces of scrap wood.", when: [{ is: 'carrying', item: 'scrap_wood', count: 2 }], lacking: "You need two pieces of scrap wood with you.", then: "You use matches for the lots. The one who loses is so nice about it that by supper the one who won has given up half the blankets, and it nearly starts all over again.", effects: [{ does: 'take', item: 'scrap_wood', count: 2 }, { does: 'morale', by: 6 }] },
      { id: 'lock', label: "Lock the room, and let it stand empty", hint: "Nobody will be pleased, but they'll be equal.", then: "It works. They unite in being cross with you. That night, and every night after it, someone on the stairs stops for a moment as they go past; and from inside, regular as breathing, comes the creak of the good bed.", effects: [{ does: 'morale', by: 2 }, { does: 'sanity', by: -3 }] },
    ],
  },
  {
    id: 'stolen_tins', where: 'house', when: [{ is: 'household', atLeast: 2 }], title: "Four tins short",
    text: "Someone has been taking food. It's four tins, all peaches. They've counted, and then they've counted each other. There's a name going round. No one will tell you whose it is, but there's one person who has come to supper this evening with red eyes, and sat down in the place by the door.",
    answers: [
      { id: 'watch', label: "Sit up in the pantry and see", hint: "It will cost you a night's sleep.", then: "About three there's a scrape, and the grating in the wall comes out, and there's a hand. It's grey, and it's got too many joints. It feels along the shelf till it finds the peaches, and it takes one, and leaves something, and goes. It has left a row of shells, one for each tin, the best it could find. You show them to everybody at breakfast. The one by the door gets three helpings.", effects: [{ does: 'pass', minutes: 120 }, { does: 'morale', by: 9 }, { does: 'mark', mark: 'peach_thief' }] },
      { id: 'say', label: "Say that it was you", hint: "It's only four tins.", then: "There's an awful silence, and then somebody laughs. 'You might have asked,' they say. You're ragged about peaches for a week. Only one of them doesn't laugh. She's looking at the grating in the pantry wall, and then at you, and she goes and pushes the flour bin against it.", effects: [{ does: 'morale', by: 7 }] },
      { id: 'search', label: "Have everybody turn out their things", hint: "They'll each know that you did it.", then: "It takes an hour. You find no peaches. You find a baby's vest, and a rosary, and a letter that has never been sent, and a tin of boot polish that one of them has been eating. Nobody looks at anyone. You'd give a good deal now not to have seen that vest.", effects: [{ does: 'morale', by: -9 }, { does: 'sanity', by: -3 }] },
    ],
  },
  {
    id: 'one_of_the_changed_knocks', where: 'house_at_night', when: [{ is: 'household', atLeast: 1 }], title: "Three knocks, and a wait",
    text: "It's on the front step, one of the Changed, with its hat in its hands. It has knocked, and gone back down two steps, so as not to crowd you. 'I'm not so bad yet,' it says. It has to stop for breath. 'It's my turn soon. I only thought I'd sooner it was in a house.' Behind you, on the stairs, somebody says, 'Don't you dare.'",
    answers: [
      { id: 'in', label: "Let it in", hint: "The others are afraid of it.", then: "It has the chair by the back door, and a blanket, and won't take anything. It talks a bit: it had a boat, it had a brother. Towards dawn it goes out into the yard by itself and shuts the door after it without a sound. You find that three of them have come down, one by one, in the night, and have been sitting with it. None of them mentions it.", effects: [{ does: 'morale', by: 5 }, { does: 'sanity', by: -3 }, { does: 'mark', mark: 'sheltered_the_changed' }] },
      { id: 'yard', label: "Make up a bed in the shed", hint: "Neither one thing nor the other.", then: "It thanks you. It's quite a good shed. In the morning the blankets are folded and there's a stack of kindling by the door, split so fine and so regular that it looks like something from a shop. It must have taken all of the night.", effects: [{ does: 'give', item: 'scrap_wood', count: 5 }, { does: 'morale', by: 1 }] },
      { id: 'no', label: "Say that you can't", hint: "You have the others to think of.", then: "'No,' it says. 'No, I'd not have either.' It puts its hat on again. It goes down the path, and you hear it at the gate, having trouble with the latch, for much longer than you can bear. Nobody on the stairs says well done.", effects: [{ does: 'morale', by: -3 }, { does: 'sanity', by: -5 }, { does: 'mark', mark: 'turned_one_away' }] },
    ],
  },
  {
    id: 'sleepwalkers', where: 'house_at_night', when: [{ is: 'household', atLeast: 2 }], title: "The stairs at two in the morning",
    text: "They're all up. They're standing on the stairs, one to a step, in their night things, with their eyes shut, facing the front door. Whoever's at the bottom has a hand on the bolt. They're humming, and it's not very loud. There's one empty stair, about half way. You see that it's yours.",
    answers: [
      { id: 'song', label: "Sing something else", hint: "Anything. Loudly.", then: "All that you can think of is 'Daisy, Daisy'. You sing it at the top of your voice, in your socks. One of them frowns, and by 'bicycle made for two' somebody has joined in, in the wrong key. They wake up like that, all together, in full song. There's a moment. Then they finish the verse, because it'd be sillier not to.", effects: [{ does: 'morale', by: 10 }, { does: 'sanity', by: 4 }] },
      { id: 'stair', label: "Stand on the empty stair, and look", hint: "You'd see what they see.", then: "The wood's warm there. You shut your eyes. There's no door, there's no hall. The green staircase goes on down, and down, and there are lamps, and at the bottom of it a table's been laid for a very large family. Someone looks up. You put out your foot. Then you're on the hall floor, and they're all standing round you asking if you're hurt.", effects: [{ does: 'sanity', by: -8 }, { does: 'mark', mark: 'saw_the_table' }] },
      { id: 'bell', label: "Lead them back to bed, one at a time", hint: "They say you shouldn't wake them.", then: "It takes you until four. They come like lambs. Each of them lies down when you press on the shoulder. The last one has hold of your sleeve, and says, quite clearly, 'You'll come too, won't you, when it's time?' and you say yes, as you would to anybody.", effects: [{ does: 'pass', minutes: 60 }, { does: 'morale', by: 3 }, { does: 'sanity', by: -2 }] },
    ],
  },
  {
    id: 'birthday', where: 'house', when: [{ is: 'household', atLeast: 3 }], title: "Somebody's birthday",
    text: "It has come out that it's somebody's birthday. They'd said it in passing, and then tried to take it back. Now there's whispering in the pantry. What it comes to is, there's flour, and nobody knows how old the egg is, and could you see your way to a candle?",
    answers: [
      { id: 'candle', label: "Find them a candle", hint: "Costs one candle.", when: [{ is: 'carrying', item: 'candle' }], lacking: "You have no candle with you.", then: "It's a terrible cake. It's grey. They sing, and there's a wish, with the eyes screwed up tight, and everybody pretends not to have heard it, since it was said aloud: 'All of us, the same, next year.' You eat every crumb. The candle's put back in the box with an inch gone, and later you find that somebody has written on it, 'Jan.?'", effects: [{ does: 'take', item: 'candle' }, { does: 'morale', by: 14 }, { does: 'sanity', by: 5 }] },
      { id: 'save', label: "Say that you ought to save the flour", hint: "It's true.", then: "They see it, of course. They're very reasonable about it. The birthday's kept with an extra spoon of sugar, in the tea. No one's cross with you at all, and you go up to bed feeling as you did at eight years old when you had broken something.", effects: [{ does: 'morale', by: -4 }] },
    ],
  },
  {
    id: 'the_mirror_turned', where: 'house', title: "One of the mirrors",
    text: "All your uncle's mirrors face the wall. This morning one of them doesn't. It's the long one on the landing, and it has been turned round, and polished. There's nobody in the house who'll own to it. It's a perfectly good mirror. It's showing the landing, the stairs, and the front door, which in the glass is standing open.",
    answers: [
      { id: 'check', label: "Go and see to the front door", hint: "It's shut. You're looking at it.", then: "It's shut and barred. You go up, and look again. In the glass it's open, and there's a wet footprint on the mat. You turn the mirror to the wall. You go down; you take away the bar, and put it back so that it fits, which it hadn't, quite. Then you sit on the bottom stair till your knees are all right.", effects: [{ does: 'sanity', by: -2 }, { does: 'mark', mark: 'barred_the_glass' }, { does: 'morale', by: 2 }] },
      { id: 'break', label: "Break it", hint: "Seven years. You will take the chance.", then: "It goes in one blow. The backing's paper, and there's writing on it, your uncle's: 'If you have broken this one, well done. It was the only one that worked. Mind your feet.'", effects: [{ does: 'sanity', by: 4 }, { does: 'mark', mark: 'broke_the_mirror' }, { does: 'learn', topic: 'hope' }] },
    ],
  },
  {
    id: 'betrayer_letter', where: 'house', when: [{ is: 'atHouse', role: 'betrayer' }, { is: 'unmarked', mark: 'betrayer_confronted' }], title: "A letter under the door",
    text: "It was on the mat before anybody was up. It's from the chapel, from what's left of it, and it's addressed to {betrayer}, by name, care of your house. The flap's only stuck at the corner. Whoever sent it doesn't mind if you read it. You think that possibly they'd like you to.",
    answers: [
      { id: 'read', label: "Read it", hint: "It's your house.", then: "'We were so pleased to see you comfortably settled. We always said that you'd be useful there.' There's no more to it. It might mean what it says. It might have been written by someone who had only wanted a stranger to read it, and lie awake. You can't tell, and that's what's so good about it.", effects: [{ does: 'learn', topic: 'betrayer' }, { does: 'mark', mark: 'read_betrayers_letter' }] },
      { id: 'give', label: "Give it to {betrayer}, unopened", hint: "And watch.", then: "{betrayer} looks at the writing, and doesn't take it. Then it goes into the stove, just as it is. 'You didn't open it,' {betrayer} says. 'I'd have known.' You wait. There is nothing more, but for the rest of that day somebody's always just about to speak to you, and doesn't.", effects: [{ does: 'trust', who: 'betrayer', by: 15 }, { does: 'mark', mark: 'trusted_betrayer' }] },
      { id: 'all', label: "Read it aloud at breakfast", hint: "No secrets in this house.", then: "Nobody moves. {betrayer} has got a cup half way, and it stays there. One after another they find that they've something to do in the yard. When you're alone, {betrayer} puts down the cup, and says, 'You could just have asked me.' It's true. You could.", effects: [{ does: 'learn', topic: 'betrayer' }, { does: 'trust', who: 'betrayer', by: -20 }, { does: 'morale', by: -7 }, { does: 'mark', mark: 'shamed_betrayer' }] },
    ],
  },
  {
    id: 'heir_in_the_bath', where: 'house_at_night', when: [{ is: 'atHouse', role: 'heir' }, { is: 'unmarked', mark: 'heir_confided' }], title: "The tap running",
    text: "It's the middle of the night, and someone's running a bath. It's cold; there's been no hot since you came. The door's ajar. {heir} is lying at the bottom of it, dressed, with open eyes, looking up at you through a foot of water. There aren't any bubbles.",
    answers: [
      { id: 'towel', label: "Hold out a towel", hint: "And look at the wallpaper.", then: "There's a slosh. {heir} takes it. 'I wasn't going to do anything,' says {heir}, after a time. 'It's only that it's quiet down there. I can't hear all of you being frightened.' You sit on the edge of the bath. You say that you've been told it runs in families. {heir} looks at you, and then really looks.", effects: [{ does: 'trust', who: 'heir', by: 18 }, { does: 'learn', topic: 'heir' }, { does: 'mark', mark: 'heir_confided' }] },
      { id: 'shut', label: "Close the door, and say nothing", hint: "Some things are private.", then: "You pull it to. You go down and make a noise with the kettle, so as to give it time. When {heir} comes in, with wet hair, there are two cups out. Neither of you says one word about it, then or later. It's the start of something, all the same.", effects: [{ does: 'trust', who: 'heir', by: 10 }, { does: 'learn', topic: 'heir' }] },
    ],
  },
  {
    id: 'vote_to_go', where: 'house', when: [{ is: 'household', atLeast: 3 }, { is: 'pieces', atLeast: 2 }], title: "A deputation",
    text: "They've been talking. They've picked someone to say it, and he's got it written on his hand. It's this. They're warm, and there's food. The boards hold. What if you didn't go on with it? What if you just stopped here, all of you, and never went up that hill at all?",
    answers: [
      { id: 'truth', label: "Tell them that the fog is winning", hint: "It isn't what they want to hear.", then: "You show them the marks you've made, on the gatepost, each morning, where the fog comes to. It's eleven inches. They look at that for a long time. 'Well,' says the one with the writing on his hand; and he spits on it, and wipes it off on his trousers. 'What do you want us to carry?'", effects: [{ does: 'morale', by: 6 }, { does: 'mark', mark: 'household_resolved' }] },
      { id: 'winter', label: "Say that you'll think about it", hint: "You will, too.", then: "They're so happy. Somebody gets out the cards. You sit there, with a good hand, among people who like you, by a fire. You think about it. It's quite the most dangerous thing that has happened to you on the island.", effects: [{ does: 'morale', by: 9 }, { does: 'sanity', by: 4 }, { does: 'mark', mark: 'tempted_to_stay' }] },
    ],
  },
  {
    id: 'phonograph', where: 'house', when: [{ is: 'household', atLeast: 1 }], title: "Your uncle's phonograph",
    text: "Someone's found it in the cupboard under the stairs, with one record. It's dance music from the thirties, and he's played it so often that it's mostly hiss. They've moved the table back. They're all looking at you in the doorway, with your hat on, and your boots thick with mud, as if you'd caught them at something.",
    answers: [
      { id: 'dance', label: "Take your boots off", hint: "Things to do can wait an hour.", then: "You are not good. Nobody's good. The floor bounces, and dust comes down, and outside in the yard there are things that have stopped at the edge of the lamplight to listen. When the needle runs off the end there's your uncle's voice, very young: 'Is it going? Is it recording? Oh, damn.' And somebody laughs, who can only be your mother.", effects: [{ does: 'pass', minutes: 60 }, { does: 'morale', by: 12 }, { does: 'sanity', by: 8 }, { does: 'mark', mark: 'heard_mother_laugh' }] },
      { id: 'quiet', label: "Ask them to turn it down", hint: "Sound carries in fog.", then: "They do. They turn it down so far that you can't hear it at all, only see it, going round; and they dance to that, in their socks, not making a sound. It's you who feels like the ghost.", effects: [{ does: 'morale', by: 4 }] },
    ],
  },
  {
    id: 'uncles_machine', where: 'house', title: "Your uncle's machine",
    text: "There's a thing of your uncle's that nobody's liked to touch: brass, with a crank, and a paper roll as wide as your hand. He used to sit with it in the evenings. Now it has started up by itself. It's drawing a line, wavering up and down, up and down. There's a label. FOR HEARING IT BREATHE.",
    answers: [
      { id: 'read', label: "Look back along the roll", hint: "There are years of it.", then: "It's flat for a very long way. That's the gate, asleep. There's a small bump in 1948, and in 1954, for a week, a great many, and beside those he's written 'boy here'. Then nothing. Then October. You look at the line it's drawing now. You hold your own breath for as long as you can. So does it.", effects: [{ does: 'sanity', by: -6 }, { does: 'mark', mark: 'gate_breathes_with_you' }, { does: 'learn', topic: 'hope' }] },
      { id: 'crank', label: "Wind the crank backwards", hint: "It seems a natural thing to try.", then: "The needle jerks and the line lies down flat. Outside all the noises stop: the drip, the surf, the wind in the wires. You hadn't known there was so much of it. It lasts for about as long as it takes to be afraid. Then, somewhere underneath you, something very large turns over, and sighs, and goes back to where it was.", effects: [{ does: 'sanity', by: 5 }, { does: 'mark', mark: 'hushed_the_gate' }] },
    ],
  },
  {
    id: 'chapel_wants_somebody', where: 'house_at_night', when: [{ is: 'cast', role: 'order_child' }, { is: 'household', atLeast: 1 }, { is: 'pieces', atLeast: 2 }], title: "Voices at the wall",
    text: "There are a dozen of them at the garden wall, with lanterns, in good order. They haven't come to break anything. The one in front has a list. 'We've only come for one,' he says. '{order_child} was promised at the font. If you send {order_child} out to us we'll not trouble the rest of you again.' You believe him. That's the horrible part.",
    answers: [
      { id: 'no', label: "Tell them to go to hell", hint: "They will try the doors.", then: "'It's hardly the point,' he says, and folds the list, and nods to the others. You hear {order_child} behind you say something under the breath. It might have been thank you.", effects: [{ does: 'attack', monster: 'thrall', count: 2 }, { does: 'trust', who: 'order_child', by: 25 }, { does: 'morale', by: 6 }, { does: 'mark', mark: 'kept_order_child' }] },
      { id: 'me', label: "Ask whether you would do instead", hint: "Your own name must be on somebody's list.", then: "He turns the page over. He goes down it with a finger. He stops. You see him look up at you and count something: twenty-eight years. 'Oh, but you're spoken for already,' he says, in quite another tone; and takes off his hat; and all of them take off their hats. They go away then. They're very quiet, the way that people are going out of a church.", effects: [{ does: 'sanity', by: -10 }, { does: 'trust', who: 'order_child', by: 20 }, { does: 'mark', mark: 'spoken_for' }] },
    ],
  },
];

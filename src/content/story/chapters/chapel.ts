/** Three tellings of the chapel and its crypt: the harmony nobody wrote, the empty grave, and the children's door. */
import type { ChapterVariant } from './variantTypes';

/** The harmony that was never written down. */
const THE_HARMONY: ChapterVariant = {
  id: 'chapel_harmony', chapter: 'chapel', title: "The Chapel: the fifth part",
  description: "The Third Oath kept a piece of the seal close to their dead. My uncle marks {pieceSite} on his map. The chapel is locked, and so is what's under it, and he says the way down is opened by the organ. He has also written: 'Four parts in the hymnal. Five voices in the building. Ask who sings the fifth.' {person} may be able to tell me.",
  asks: ['penitent', 'order_child', 'witness'],
  spoken: "The chapel kept its treasures under the graves. The organ opens the way, if you play it the right way. But I'll tell you something about that organ. The choir sang four parts. Every Sunday there was a fifth. We used to look round to see who it was. Then one winter I dropped a hymnal, and bent down to get it, and it was coming up through the floor.",
  company: { title: "{person} at the organ", text: "{person} knows where the light switch is, and then looks sorry to have known it. 'I used to turn the pages,' {person} says. 'You get so you breathe with it. I'll do the pedals, if you like.' The two of you sit on the bench like people waiting for a bus." },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the chapel ({personSite})" },
    { id: 'key', do: 'key', to: 'place', task: "Find the chapel key. It should be at {keySite}" },
    { id: 'hymnal', do: 'read', paper: 0, task: "Read the organist's notes at {noteSite}" },
    { id: 'sign', do: 'read', paper: 1, task: "Find another page of the hymnal at {noteSite}" },
    {
      id: 'stops', do: 'examine', looks: ['piano', 'lever', 'altar_niche'], task: "Play the organ at {place} as the organist did", opens: true,
      scene: { title: "The organ", text: "Two manuals, a cracked bellows, a cushion embroidered by somebody with a horror of blank space: fish, and more fish. The stops have been labelled in ink, not with their names but with what they do. You sit down. Under the floor, something settles itself, as an audience does." },
      puzzle: {
        options: ["The stop marked TIDE", "The stop marked BELL", "The stop marked MOTHER", "The stop marked SMALL RAIN", "The stop marked HUSH"], length: 4,
        told: ["the tide", "the bell", "the mother", "the small rain", "the hush"],
        wrong: "It's a horrible noise. From below there comes a pause, and then, unmistakably, a polite cough. You take your hands off the keys.",
        nudge: "I have the organist's order now. He pulled out {stops}. I can hear, when I read it, how the one leads to the next.",
      },
      done: { title: "The fifth part", text: "It comes right in the third bar. The big slow tune goes out over the empty pews, and you have just time to think that it's beautiful when they join in from underneath. There must be a dozen of them. The voices aren't human, and they aren't trying to be. They're only trying to get it right. At the end, a slab beside the altar has gone down like a lift." },
    },
    { id: 'wards', do: 'bring', item: 'salt_ward', count: 1, task: "Make or find an Elder Sign ward for the crypt" },
    { id: 'keysecond', do: 'key', to: 'pieceSite', task: "Find the crypt key. It should be at {keySite}" },
    {
      id: 'flowers', do: 'examine', looks: ['altar_niche', 'gravestone', 'idol', 'cairn'], task: "See who has been keeping the graves at {pieceSite}", opens: true,
      scene: { title: "Fresh flowers", text: "There are flowers here, none more than a day old. The stems have been bitten through, and not cut. Each bunch is tied with a hair ribbon, or a bootlace, or a strip of shroud. Someone has gone along the row and put a bunch on every grave, and saved the best, the last few roses on the island, for the child's." },
      answers: [
        { id: 'bow', label: "Leave it as it is", hint: "Somebody has taken trouble here.", then: "You go round the flowers, not over them. Behind you there's a soft scrape. When you look, one of the bunches has been moved an inch, to make it straight.", effects: [{ does: 'mark', mark: 'respected_graves' }] },
        { id: 'search', label: "Look under them for anything useful", hint: "You could do with supplies.", then: "Under the third bunch there is a tin with candle ends in it, and salt, and somebody's wedding ring. You keep the candles. As you straighten up, all round you, very quietly, the ground stops humming.", effects: [{ does: 'give', item: 'candle', count: 3 }, { does: 'give', item: 'salt', count: 1 }, { does: 'mark', mark: 'robbed_graves' }] },
      ],
    },
    { id: 'verse', do: 'read', paper: 2, task: "Find the verse for burials at {noteSite}" },
    { id: 'guardian', do: 'guardian', task: "Meet the choir from under {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
  ],
  papers: [
    { title: "The organist's notes", text: "Mr. Eliot, if you are to deputise, for pity's sake don't pull them all out at once.\n\nBegin with {stops1}. Let it alone for a bar. Then you want {stops2}, quite softly, and as soon as you feel the bench shake bring in {stops3}. Last of all is {stops4}, and take your hands away.\n\nThe slab will go down. Do not look into it until they have finished. They're self-conscious." },
    { title: "Hymnal of the Third Oath: the picture verse", text: "Verse the {ordinal}. The children will point to the sign upon the wall as they sing.\n\nThe sign is {glyph}.\n\n(In pencil, in my uncle's hand: 'The {ordinal} stone in the circle{side}. They have been teaching infants how to stop them, every Sunday for fifty years, and not one of them has noticed.')" },
    { title: "Hymnal of the Third Oath: a verse for burials", text: "Below the thunders of the shore,\nBelow the reef, below the light,\nOur fathers keep an open door\nAnd call us softly in the night.\n\n(In pencil, in my uncle's hand: 'We've stopped singing this. They burn them, or they walk. No one has been properly buried here since 1961. I wonder if those below have noticed. One would miss it, I think, if one had learned all the words.')" },
    { title: "The organist's resignation", text: "After thirty years, I find I'd sooner play for them than for us. They never talk through the voluntary." },
  ],
  guardian: {
    card: { title: "The choir", text: "The ground is moving. They come up on their elbows out of the old graves, dog-faced, rubbery, blinking in your light: Ghouls, at least four. One has a hymnal. It is open at the right page, and upside down. They look at you as a choir looks at a stranger who has sat down on the wrong side." },
    monsters: [{ kind: 'gaunt_hound', count: 4 }],
    fight: { label: "Fight them", then: "The one with the hymnal closes it, and puts it carefully down behind a stone." },
    answers: [
      { id: 'sing', label: "Sing the verse for burials", hint: "It's a long time since anybody has.", when: [{ is: 'unmarked', mark: 'robbed_graves' }], lacking: "You robbed their flowers. They won't sing with you.", then: "You're no singer. You get as far as 'below the reef' by yourself, and then they come in, meeping and glibbering, all round you, a third apart and dead in tune. All four verses. Afterwards nobody claps. The largest wipes its muzzle on its arm. Then they stand aside, in two rows, and one of them holds the gate for you.", effects: [{ does: 'sanity', by: 4 }, { does: 'mark', mark: 'sang_with_ghouls' }] },
      { id: 'promise', label: "Promise them a funeral", hint: "They look after the dead. There's nobody left to bury them.", when: [{ is: 'marked', mark: 'respected_graves' }], then: "You tell them that you'll see to it that people are buried again, with the words, and the box, and something to eat afterwards. You don't know how much of it they follow. They look at each other. One comes forward on its knuckles, and gives you a rose.", effects: [{ does: 'mark', mark: 'promised_funerals' }, { does: 'give', item: 'keepsake' }] },
    ],
  },
  done: "I have the chapel's piece of the seal. It was lying on a velvet cushion with fresh flowers round it, and the velvet had been brushed. When I came away they had started again without me. There is still a fifth part. I listened for a long time, and I do not think it is one of theirs.",
  aftermath: [{ does: 'mark', mark: 'ghoul_choir' }],
};

/** The nephew has already been buried here. */
const THE_GRAVE: ChapterVariant = {
  id: 'chapel_grave', chapter: 'chapel', title: "The Chapel: a grave with nobody in it",
  description: "The Third Oath kept a piece of the seal close to their dead. My uncle marks {pieceSite} on his map, and he's written, 'Safest place on the island: under somebody who isn't there.' One of these graves is empty, then. The parish registers in the chapel ought to say which. {person} used to help with the books.",
  asks: ['mothers_friend', 'keeper', 'penitent'],
  spoken: "The chapel kept its treasures with the dead. But your uncle was cleverer than they were. I remember a funeral, a small one. It rained, and there was a very short box, and the box didn't weigh anything. I was one of the ones who carried it. I looked at your uncle, and he shook his head at me. So I went on carrying it.",
  company: { title: "{person} by the wall", text: "{person} will come as far as the wall, and not inside it. 'I'd rather you read it for yourself,' {person} says. 'I've had to think of you as dead for twenty-odd years. I kept your birthday. It isn't easy, you know, to have you turn up and be a person.'" },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the chapel ({personSite})" },
    { id: 'key', do: 'key', to: 'place', task: "Find the chapel key. It should be at {keySite}" },
    { id: 'register', do: 'read', paper: 0, task: "Read the burial register at {noteSite}" },
    { id: 'sign', do: 'read', paper: 1, task: "Find another page of the chapel's books at {noteSite}" },
    {
      id: 'names', do: 'examine', looks: ['bookshelf', 'writing_desk', 'altar_niche'], task: "Compare the two registers at {place}", opens: true,
      scene: { title: "Two registers", text: "One is for the authorities. The other's for God, or somebody. They agree about births, on the whole. They don't agree about deaths. In the second book there are a hundred and six people who are only marked 'down', with a time of day. And there's one who is in the first book and not in the second at all: buried, and never died." },
      answers: [
        { id: 'trace', label: "Trace the scraped name with a pencil", hint: "It is short.", then: "Rubbing brings it up, white on grey. First comes a surname, and it's your mother's. Then a first name, and then in brackets, 'aged 4, by drowning', and the date. You know the date. It's the day that you left the island. You put the pencil down very quietly, as if somebody were asleep.", effects: [{ does: 'sanity', by: -6 }, { does: 'mark', mark: 'read_own_death' }] },
        { id: 'plot', label: "Only take down the number of the plot", hint: "Do you want to know whose it is?", then: "You write down a number, and shut both of the books. There's no reason to think that it's anything to do with you. You think that all the way to the door, and it goes on opening in front of you.", effects: [{ does: 'mark', mark: 'would_not_look' }] },
      ],
    },
    { id: 'tools', do: 'bring', item: 'rope', count: 1, task: "Find a rope, to lift the stone at {pieceSite}" },
    { id: 'keysecond', do: 'key', to: 'pieceSite', task: "Find the crypt key. It should be at {keySite}" },
    { id: 'help', do: 'company', count: 1, task: "Have somebody living at the house, who knows where you have gone" },
    {
      id: 'stones', do: 'examine', looks: ['gravestone', 'cairn', 'altar_niche', 'well_head'], task: "Follow the sexton's directions to the empty grave", opens: true,
      scene: { title: "Among the stones", text: "They're not in rows. The sexton must have laid them out to please himself, or someone had asked him to make it difficult. He has left only his directions, from stone to stone, by what is carved on the top." },
      puzzle: {
        options: ["The stone with the anchor", "The stone with the lamb", "The stone with the open book", "The stone with two hands", "The stone with nothing on it"], length: 3,
        told: ["the anchor", "the lamb", "the open book", "the two hands", "the one with nothing on it"],
        wrong: "You come out by the compost heap. Something in the long grass, that had been following you with interest, sits down to wait while you start again.",
        nudge: "The sexton's way to the empty plot goes like this: {stones}. After that one is standing on it.",
      },
      done: { title: "A small stone", text: "It is low, and quite plain, and the moss has been kept off it. Your name. Four years old. Under that is a line that must have been your uncle's idea, as nobody else would have thought it was funny, or have cried so much when he paid for it: NOT DEAD BUT GONE TO KINGSPORT. So long as you were buried here, no one from the chapel had any reason to go looking for you." },
    },
    { id: 'guardian', do: 'guardian', task: "Meet what has come up round the grave at {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
  ],
  papers: [
    { title: "The sexton to his successor", text: "All of them are where the plan says, except one. The old scholar paid for that one, and he paid me not to put it on the plan, so I'm telling you the way and you can burn this.\n\nGo in at the gate and make for {stones1}. Turn there and keep on until you come to {stones2}. It's behind {stones3}, close up against the wall.\n\nDon't fill it in if it sinks. There isn't anything in it to sink. It has never been let sink. I don't know who sees to that. It isn't me." },
    { title: "Register of the Third Oath: a cutting in the margin", text: "'Paid to the mason for repairs, and for a small stone, inscription supplied.' And beneath, a sign has been drawn: {glyph}.\n\n(In my uncle's hand: 'The {ordinal} stone in the circle{side}. I had it cut on the underside of the boy's, facing down. Nothing that comes up will care to come up there.')" },
    { title: "The bearer's account", text: "Four of us carried, and one could have done it in his pocket. The mother didn't come. They said that she was prostrated. I saw her at five that morning, on the dock, with a bundle, and the bundle was asking in a loud clear voice why it had to be quiet." },
    { title: "Order of service for a child", text: "It is a short service. The Hierophant wept. He was fond of children. He laid something in the box himself, and nobody liked to ask what, 'to keep the little one company'. (My uncle: 'So THAT is where he put it. Oh, that's very good. I hid the boy from him, and he hid the Key from me, and it's the same hole.')" },
  ],
  guardian: {
    card: { title: "Those who keep it tidy", text: "Four Ghouls have come up out of the ground and are sitting round the small grave with their long arms about their knees. They don't look hungry. They look puzzled. This is a grave that they've weeded for years, and it has never had anybody in it, and now here you are, with the right name." },
    monsters: [{ kind: 'gaunt_hound', count: 4 }],
    fight: { label: "Drive them off", then: "They're slow to understand. One of them pats the turf beside it, twice, as if you'd only mistaken where to lie down." },
    answers: [
      { id: 'something', label: "Give them something of yours to bury", hint: "Needs a family photograph or a keepsake.", when: [{ is: 'anyOf', of: [{ is: 'carrying', item: 'family_photo' }, { is: 'carrying', item: 'keepsake' }] }], lacking: "You have nothing of your own to leave.", then: "You take up a square of turf, and put it in, and lay the turf back. The Ghouls lean over to look, and one makes a small sound, like a hinge. It's done now. There's somebody in it. They file away behind the wall, and you find that you've taken off your hat.", effects: [{ does: 'mark', mark: 'buried_the_child' }, { does: 'sanity', by: 7 }] },
      { id: 'lie', label: "Lie down on the grave for a moment", hint: "They are waiting for something.", when: [{ is: 'marked', mark: 'read_own_death' }], then: "The grass is cold, and it's quite comfortable. Four dog faces look down at you out of the fog. You lie there and count to a hundred. No one has ever watched you so kindly. Then you get up, and show them that you've got up; and they talk it over; and after that they seem to regard the matter as closed.", effects: [{ does: 'mark', mark: 'lay_in_own_grave' }, { does: 'sanity', by: -5 }] },
    ],
  },
  done: "I have the chapel's piece of the seal. It was in my own coffin, wrapped in a child's jersey that I remembered. My uncle had buried me so that they should never look for me, and the Hierophant had put the piece in with me as a kindness. Neither of them ever knew that they'd both been digging in the same place.",
  aftermath: [{ does: 'mark', mark: 'knows_own_grave' }, { does: 'learn', topic: 'hope' }],
};

/** What the Sunday school was really teaching. */
const THE_LITTLE_DOOR: ChapterVariant = {
  id: 'chapel_children', chapter: 'chapel', title: "The Chapel: the children's door",
  description: "The Third Oath kept a piece of the seal close to their dead, at {pieceSite}. My uncle's note says that there are two ways down to it from the chapel. One of them is for the congregation. The other one is three feet high. He adds that not one child of the congregation has been seen since the night of the ceremony, 'which may be the only good news on this island'. {person} went to that Sunday school, or knew somebody who did.",
  asks: ['order_child', 'penitent', 'mothers_friend'],
  spoken: "The chapel had a Sunday school, down where the crypt is. Miss Alden took it. There was a little door, just for us. She taught us games. How long can you hold your breath. How do you walk so nobody hears. What do you do if a grown-up you love comes to the window. I was thirty before I thought, what sort of a game is that?",
  company: { title: "{person} and the little door", text: "{person} has to kneel to look at it. All round the frame there are pencil marks for heights, with names. 'That's mine,' {person} says, a finger on one, about as high as a table. 'If you'd got up to the line, you had to use the big door. We all used to stand with our knees bent.'" },
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the Sunday school ({personSite})" },
    { id: 'key', do: 'key', to: 'place', task: "Find the chapel key. It should be at {keySite}" },
    { id: 'rules', do: 'read', paper: 0, task: "Read Miss Alden's rules at {noteSite}" },
    { id: 'sign', do: 'read', paper: 1, task: "Find another of Miss Alden's lessons at {noteSite}" },
    {
      id: 'catechism', do: 'examine', looks: ['altar_niche', 'loose_boards', 'bookshelf', 'portrait'], task: "Answer Miss Alden's three questions at the children's door", opens: true,
      scene: { title: "The children's door", text: "It is three feet high, and painted yellow. There's a slate on it, with a sponge on a string. As you kneel down, a voice on the other side, quite old and extremely clear, says, 'Who's there? Now, you know that I have to ask. What's first?'" },
      puzzle: {
        lastIsNever: true,
        options: ["'Shoes off.'", "'Face the wall.'", "'Hold your breath.'", "'Don't say your name.'", "'Fetch a grown-up.'"], length: 3,
        told: ["shoes off", "face the wall", "hold your breath", "don't say your name", "fetch a grown-up"],
        wrong: "'No,' says the voice, not at all crossly. 'No, dear, that would have been the end of you. Shall we start again?'",
        nudge: "Miss Alden's lesson goes like this: {catechism}. There's nothing about fetching a grown-up. I suppose that was the point of it.",
      },
      done: { title: "Good boy", text: "'Good boy,' says the voice, and a bolt goes back. When you've crawled through there isn't anybody there. The room has small chairs in it, in a ring, and fifty years of drawings on the walls. They're all drawings of boats. It takes you some time to see that they're instructions." },
    },
    { id: 'help', do: 'company', count: 2, task: "Have two people living at the house, so that somebody can come and look for you" },
    { id: 'keysecond', do: 'key', to: 'pieceSite', task: "Find the crypt key. It should be at {keySite}" },
    {
      id: 'register', do: 'examine', looks: ['writing_desk', 'altar_niche', 'gravestone', 'cairn'], task: "Look through what the children left behind", opens: true,
      scene: { title: "Pegs", text: "Twenty-three pegs at the height of your belt, with a picture over each instead of a name: a kite, a duck, a boot. There are no coats. Under every peg but one the shoes are gone as well. The last peg has a rabbit over it, and a very small pair of red galoshes underneath." },
      answers: [
        { id: 'read', label: "Find the rabbit in the register", hint: "Somebody was left behind.", then: "The rabbit is Dorothy, aged five. 'Mumps. Kept home.' The rest have been ticked off, one after another, in a firm hand, on the night of the nineteenth: 'Aboard. Aboard. Aboard.' At the foot of the page, much less firmly: 'Went back for D. Let the others go on without me. Told them to row for the light and not to answer anybody.'", effects: [{ does: 'mark', mark: 'read_the_roll' }, { does: 'sanity', by: 4 }] },
        { id: 'galoshes', label: "Take the galoshes with you", hint: "They might be wanted.", then: "They weigh nothing. They've been marked inside with a laundry pen, D. and a rabbit. You put them in your coat, one to each pocket.", effects: [{ does: 'mark', mark: 'has_galoshes' }] },
      ],
    },
    { id: 'guardian', do: 'guardian', task: "Meet who is still minding the door at {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
  ],
  papers: [
    { title: "MISS ALDEN'S RULES (to be sung)", text: "When the big ones come up from the sea, from the sea,\nThere's three things to do, and I'll do them with thee.\n\nFirst it's {catechism1}, as quick as can be.\nNext it's {catechism2}, while you count up to three.\nThen {catechism3}, and they'll never find thee.\n\n(For the parents' evening, sing 'Jesus Wants Me' instead. A.A.)" },
    { title: "Miss Alden's picture lesson", text: "Children, who can find me THIS in the big stones? It is {glyph}! It's number {ordinal}. Yes, Ruth, very good{side}.\n\nIf ever you are lost up there you're to run to that one and stand with your back against it. The big ones don't like it. We don't tell them that we know. It's a surprise." },
    { title: "Letter to {uncle}", text: "Dear {uncle},\n\nYou're quite right that they would never suspect me. I'm a spinster with a harmonium. I have got the twenty-three of them up to four minutes ten, except for Dorothy, who giggles.\n\nI'll need three boats, a night with a tide, and everybody looking the other way. You say that you can promise me the last of these. I don't care to ask how. I think you're very brave, and I shan't tell a soul. Do wear a scarf.\n\nA. Alden" },
    { title: "Drawing, in crayon", text: "A boat. In the boat there are a lot of heads. In the sky is a big yellow light. On the beach there's a lady by herself with one arm up. The arm has been drawn much too long. She's smiling. Underneath, in a grown-up's writing: 'Kingsport Children's Home, Nov. 2. He says that this is Miss, saying good night.'" },
  ],
  guardian: {
    card: { title: "Miss Alden", text: "She's sitting on one of the small chairs, with her knees up to her chin. It is a good while since the change took her. The cardigan has split down the back. Several of the congregation are standing at the wall behind her with their faces to it, quite quiet, because she's told them to. 'You're not one of mine,' she says. 'You're very late.'" },
    monsters: [{ kind: 'fogwalker', count: 3 }],
    fight: { label: "Fight your way past", then: "'Class,' says Miss Alden, sadly. Behind her they begin to turn round." },
    answers: [
      { id: 'roll', label: "Tell her they are all accounted for", hint: "You've read the roll.", when: [{ is: 'marked', mark: 'read_the_roll' }], then: "You call the register. You do the kite, and the duck, and the boot, and to each of them she says, 'Aboard.' At the rabbit she can't speak. 'Aboard,' you say for her. It might be true. The galoshes were by themselves, but the coat had gone. Miss Alden takes a long breath, in through the neck. 'Then I may go home,' she says. She takes her class with her, two by two.", effects: [{ does: 'sanity', by: 9 }, { does: 'mark', mark: 'called_the_roll' }] },
      { id: 'boots', label: "Give her the galoshes", hint: "She will know whose they are.", when: [{ is: 'marked', mark: 'has_galoshes' }], then: "She turns them over, and looks inside for the rabbit. Then she sets them side by side in front of the fire that isn't there. 'She'll be back for those,' says Miss Alden. 'Sit up straight while you wait.' You do. When it seems that she's forgotten you, you get up and go past her on your toes, with your shoes off, holding your breath.", effects: [{ does: 'mark', mark: 'left_the_galoshes' }, { does: 'sanity', by: -3 }] },
    ],
  },
  done: "I have the chapel's piece of the seal. It was at the bottom of the toy box, under the skittles. She had been teaching them for thirty years to get away from their own parents, right underneath them, and the parents had come to the prize-giving. Twenty-two got to the boats, for certain. I have decided to believe in the twenty-third.",
  aftermath: [{ does: 'mark', mark: 'children_away' }, { does: 'morale', by: 6 }],
};

export const CHAPEL_VARIANTS: readonly ChapterVariant[] = [THE_HARMONY, THE_GRAVE, THE_LITTLE_DOOR];

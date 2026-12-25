/** Three tellings of the chapel and its crypt: the harmony nobody wrote, the empty grave, and the children's door. */
import { halfOfTheTruth } from '../splitEvidence';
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
    { id: 'soprano', do: 'read', paper: 4, task: "Read what one of the choir wrote about the fifth part, at {noteSite}" },
    {
      id: 'tune', do: 'examine', at: ['village', 'farm', 'cabin', 'standing_stones'], looks: ['piano', 'bookshelf', 'gravestone', 'loose_boards', 'writing_desk'], task: "Put the fifth part together from what people remember, at {at}",
      scene: { title: "Four scraps of a tune", text: "Somebody has been trying to do this before you. There are four bits of music paper pinned up in a row, each in a different hand: what the baker whistled, what a child sang while skipping, what an old woman hummed over the washing up. They'd all been in that chapel at some time or other, and each of them had come away with a piece of it. No one had noticed that it was the same tune." },
      puzzle: {
        options: ["The bit that climbs", "The bit that waits", "The bit that turns round", "The bit that goes down"], length: 4,
        told: ["the bit that climbs", "the bit that waits", "the bit that turns round", "the bit that goes down"],
        wrong: "You hum it through. It's a tune, but it's nobody's. It might be for selling soap. A dog that had got up to listen lies down again.",
        nudge: "She wrote it out, that soprano, for anyone who could read her writing: {tune}. If I sing it so it ought to sound as though it had always been there.",
      },
      done: { title: "The fifth part", text: "You try it over, under your breath. It isn't pretty. It's a tune for people who are carrying something heavy together and need to keep in step. You get to the end, and there is a silence, and you're quite sure that you're not the only one who is counting it. Then from somewhere under the turf, a long way off, very soft, comes the next verse." },
    },
    { id: 'alto', do: 'ask', of: ['mothers_friend', 'order_child', 'witness', 'keeper'], task: "Ask {alto} about the days when people were buried ({altoSite})", spoken: "When I was small, the whole island went to a burying. There'd be ham. And afterwards, at night, you'd hear them singing in the churchyard, and my mother would say, 'That's the second service.' We thought nothing of it. Then the chapel stopped putting people in the ground. My mother said, 'Someone should go and explain.' Nobody did. The old sexton knew all of them by name. He wrote them down for whoever came after him." },
    { id: 'sexton', do: 'read', paper: 5, task: "Find the old sexton's list, at {noteSite}" },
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
    halfOfTheTruth('spoiling', 'chapel', {
      task: "Look inside the organ bench, at {place}", looks: ['piano', 'altar_niche', 'bookshelf', 'writing_desk', 'loose_boards'],
      scene: { title: "The organ bench", text: "The seat lifts up. There are peppermints in it, and a spare pair of socks, and a hymnal with the hard bits ringed. Underneath is a layer of paper that's got nothing to do with music, but had been put in there by a tidy man who meant to deal with it on Monday." },
    }),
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
    {
      id: 'places', do: 'examine', looks: ['gravestone', 'cairn', 'altar_niche', 'idol', 'loose_boards'], task: "Give out the hymnals at {pieceSite}, as the old sexton did",
      scene: { title: "Four hymnals", text: "They're in a wooden box by the wall, wrapped up against the damp, with a pair of white gloves. They have been read by people with muddy hands, over and over again. A choir that has to sing in the dark needs to know its places. It's been seventeen years since there was anybody to give them out. You put on the gloves, because it seems that one does." },
      puzzle: {
        options: ["Lay one on the midwife's grave", "Lay one on the twins' grave", "Lay one on the lamplighter's grave", "Lay one on the drowned man's grave", "Lay one on the Hierophant's plot"], length: 4, lastIsNever: true,
        told: ["the midwife", "the twins", "the lamplighter", "the drowned man", "the Hierophant"],
        wrong: "You step back. There's a shuffling, under the grass, of people being too polite to say that they're in the wrong seats. Then all of the books are in the box again, and you would swear that you'd never looked away.",
        nudge: "The sexton gave the books out like this: {places}. He never gave one to the Hierophant's plot. It hasn't got anybody in it who can sing.",
      },
      done: { title: "In their places", text: "Nothing happens at all. You feel a fool, in white gloves. Then, on the first of the graves, the cover of the hymnal lifts, as though the wind had got under it, and it falls open; and the next, and the next. There isn't any wind. They have all been opened at the same page. It's the one for burials." },
    },
    halfOfTheTruth('want', 'chapel', {
      task: "See what has been kept with the chapel's own dead, at {pieceSite}", looks: ['altar_niche', 'gravestone', 'idol', 'strongbox', 'cairn'],
      scene: { title: "The Marsh plot", text: "The biggest stone in the place has a rail round it, and no flowers. They've put flowers everywhere else. There's a tin box let into the back of the plinth, where a family might keep its candles and its trowel. The Marshes had kept some other things in it." },
    }),
    { id: 'verse', do: 'read', paper: 2, task: "Find the verse for burials at {noteSite}" },
    { id: 'guardian', do: 'guardian', task: "Meet the choir from under {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'unburied', do: 'examine', at: 'house', looks: ['writing_desk', 'loose_boards', 'portrait', 'bookshelf', 'mirror'], task: "Read the card that has been left at {house}",
      scene: { title: "A black-edged card", text: "It has been pushed under the door. It's a real one, the old kind, with a black edge, and they must have had it in a drawer for years. 'The favour of your company is requested.' There's no name of the deceased. There is a place for one, and it's been left empty. On the back there's a pawprint, and beside it, in pencil, in a human hand: 'They won't leave me alone about it. Please come. {mourner}.'" },
      also: [{ when: [{ is: 'marked', mark: 'promised_funerals' }], text: "You had promised them funerals. You hadn't really thought about who would have to be dead." }, { when: [{ is: 'marked', mark: 'fought:chapel' }], text: "The paw has bled a little on the card. They have asked you all the same." }],
      answers: [
        { id: 'coat', label: "Brush your black coat", hint: "You came here for a funeral, after all.", then: "You brought it for your uncle, and never got to wear it. He was in the ground before you were off the boat. There's still a pressed handkerchief in the pocket. You brush the collar, and somebody in the house, seeing you at it, goes without a word and gets out theirs.", effects: [{ does: 'mark', mark: 'black_coat' }, { does: 'morale', by: 3 }] },
        { id: 'ham', label: "See what there is in the house to eat", hint: "There ought to be something afterwards.", then: "There's no ham. There's a tin of something pink. You make it into sandwiches with the crusts off, enough for a good many people, and then stand there and look at the size of the plate, and wonder who exactly you've been counting.", effects: [{ does: 'mark', mark: 'funeral_sandwiches' }, { does: 'sanity', by: 2 }] },
      ],
    },
    { id: 'mourner', do: 'ask', of: ['penitent', 'witness', 'keeper', 'sceptic'], task: "Ask {mourner} who it is that has died ({mournerSite})", spoken: "It's my cousin. It was the night of the ceremony, on the way down the hill. I got as far as my own woodshed, and I've had to keep the door shut ever since. I can't dig. The ground's like iron, and there's what comes when you do dig. Every night they come and sit outside the shed, in a row. They don't scratch. They've brought flowers. I found a letter in my cousin's coat about how it ought to be done." },
    { id: 'wishes', do: 'read', paper: 6, task: "Read the letter about how it ought to be done, at {noteSite}" },
    {
      id: 'burial', do: 'examine', looks: ['gravestone', 'cairn', 'loose_boards', 'idol', 'altar_niche'], task: "Bury {mourner}'s cousin properly at {pieceSite}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "The letter says after dark, so that everybody can come.",
      scene: { title: "The first in seventeen years", text: "Someone's dug it already. It's a beautiful piece of work, square and deep, with the spoil in a neat heap, and there isn't a mark of a spade on it anywhere. {mourner} is there, and four or five others, who had heard. No one is sure who ought to begin. Beyond the lanterns, where you can only just see them, a second lot of people are standing, rather bent, with their hands folded." },
      answers: [
        { id: 'words', label: "Say the words yourself", hint: "You have the book, and your coat on.", then: "You read it badly, and too fast, and lose your place. Nobody minds. When you get to the verse, {mourner} starts it, in a thin cross voice, and the others come in; and then the fifth part comes, out of the dark, and holds all of it up from underneath like hands under a stretcher. Afterwards there's something to eat. A certain number of the sandwiches go very quietly from the end of the table that nobody is looking at.", effects: [{ does: 'mark', mark: 'buried_properly' }, { does: 'sanity', by: 6 }, { does: 'morale', by: 6 }] },
        { id: 'them', label: "Ask them to take the service", hint: "They've waited a long time, and they know it better than you.", then: "You hold out the book. After a while one of them comes, on its knuckles, into the lantern light. {mourner} makes a small noise, and stays put. It doesn't open the book. It gives the whole of the service from memory, in a voice like a drain, with all of the stops in the right places, and when it's said 'dust to dust' it reaches out and pats {mourner} on the shoe.", effects: [{ does: 'mark', mark: 'ghouls_took_the_service' }, { does: 'sanity', by: 2 }, { does: 'morale', by: 3 }] },
      ],
    },
  ],
  papers: [
    { title: "The organist's notes", text: "Mr. Eliot, if you are to deputise, for pity's sake don't pull them all out at once.\n\nBegin with {stops1}. Let it alone for a bar. Then you want {stops2}, quite softly, and as soon as you feel the bench shake bring in {stops3}. Last of all is {stops4}, and take your hands away.\n\nThe slab will go down. Do not look into it until they have finished. They're self-conscious." },
    { title: "Hymnal of the Third Oath: the picture verse", text: "Verse the {ordinal}. The children will point to the sign upon the wall as they sing.\n\nThe sign is {glyph}.\n\n(In pencil, in my uncle's hand: 'The {ordinal} stone in the circle{side}. They have been teaching infants how to stop them, every Sunday for fifty years, and not one of them has noticed.')" },
    { title: "Hymnal of the Third Oath: a verse for burials", text: "Below the thunders of the shore,\nBelow the reef, below the light,\nOur fathers keep an open door\nAnd call us softly in the night.\n\n(In pencil, in my uncle's hand: 'We've stopped singing this. They burn them, or they walk. No one has been properly buried here since 1961. I wonder if those below have noticed. One would miss it, I think, if one had learned all the words.')" },
    { title: "The organist's resignation", text: "After thirty years, I find I'd sooner play for them than for us. They never talk through the voluntary." },
    { title: "From a soprano, to her mother", text: "Dear Mum, you ask what the new hymns are like. They're all right. I'll tell you what isn't, there's a tune in it that nobody's singing. I've got it down on paper now, by sitting on the end and only moving my mouth.\n\nIt starts off with {tune1}. Then you get {tune2}, and you think it's stopped. Next comes {tune3}. And it finishes on {tune4}, every time.\n\nI showed the organist, and he went white and said, 'It's descant, dear.' It isn't descant. It's lower than the basses. And I've caught myself humming it while I peg out, and Mum, so do you." },
    { title: "The old sexton's list", text: "WHERE THEY LIKE TO SIT.\n\nThey can't abide a muddle. Gloves on, and give the books out in this order. First {places1}. Next {places2}, and don't forget to say good evening. After that {places3}. Last of all is {places4}, and then get back behind the wall, for they're shy of being watched until they've warmed up.\n\nNothing for old Marsh. He was put down there with a great deal of brass, but they tell me he is not at home.\n\nThey aren't what you'd choose for neighbours. But I've dug here for forty years, and I never once had to do the weeding." },
    { title: "To be opened if I'm dead", text: "You'll think it's morbid. But I've sat through what they do nowadays, with the singing on the beach and the shoes left behind, and I don't want it.\n\nI want a hole. I want it after dark, so that everyone can come, and I do mean everyone. Have the real words. Have the old verse. I should like somebody to be a bit bored and somebody to cry, and for there to be a row about the sandwiches.\n\nI don't care for the idea of living for ever down there in the wet. I'd rather be missed." },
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
  closed: "We buried somebody last night, and did it properly. I had come to this island for a funeral, and it's taken me until now to get to one. I know who sings the fifth part. It is anyone who has stood at the edge of one of those, and gone home afterwards, and found themselves humming.",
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
    { id: 'godmother', do: 'read', paper: 4, task: "Read what was written down about the morning you left, at {noteSite}" },
    {
      id: 'route', do: 'examine', at: ['ferry_dock', 'village', 'fishing_camp', 'cabin'], looks: ['loose_boards', 'cairn', 'strongbox', 'mirror', 'tide_pool'], task: "Follow the way your mother went that morning, at {at}",
      scene: { title: "Five in the morning, 1954", text: "She'd have come by here. There was a funeral to be held at eleven, with your name on it, and she had to have you off the island before the guests were up. You have an account of it, but it's been written by somebody who was frightened, and she has put down what she saw and not where it was. A light. A noise. You stand at the corner, and try to be a woman with a heavy bundle that won't stop talking." },
      puzzle: {
        options: ["Past the lamp in the kitchen window", "Behind the cart with the squeaking wheel", "By the dog that didn't bark", "Through the nets hung out to dry", "Along the wall with the broken glass"], length: 4,
        told: ["the lamp in the kitchen window", "the cart with the squeaking wheel", "the dog that didn't bark", "the nets", "the wall with the broken glass"],
        wrong: "It brings you out in front of the chapel steps. She'd never have come this way. You can feel at the back of your neck how much she'd not have come this way. You go back to the corner.",
        nudge: "It's clear enough, now that I've drawn it. She went by {route}, in that order, and so down to the water.",
      },
      done: { title: "Where the way comes out", text: "It comes out by the old landing, between two sheds, where you can't be seen from any window. You didn't need to count the last few turnings. Your feet had them. Low down on the shed door there's a row of small scratches, done with a nail, by somebody who had been told to stand still there and be quiet and had soon got tired of it. It's a boat. There are two people in it, and one on the shore." },
    },
    { id: 'bearer', do: 'ask', of: ['witness', 'keeper', 'sceptic', 'order_child'], task: "Ask {bearer} who made the coffin ({bearerSite})", spoken: "Everybody on the island knows about that box, but nobody will be the first to say it. The joiner came home and told his wife that he'd made a coffin with a lock. Not a lock that you'd see. He said, 'The old man wants it so that nobody'll open it by accident, and so that somebody could if they had to.' The joiner's dead now. He kept his bills, though. He was proud of that one, and he's written on it how it goes." },
    { id: 'joiner', do: 'read', paper: 5, task: "Find the joiner's bill, at {noteSite}" },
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
    halfOfTheTruth('spoiling', 'chapel', {
      task: "Look through the rest of the vestry papers, at {place}", looks: ['writing_desk', 'altar_niche', 'piano', 'bookshelf', 'strongbox'],
      scene: { title: "The vestry cupboard", text: "The registers had a cupboard to themselves. On the shelf below it's all the small change of running a chapel: rotas, and receipts, and people complaining about draughts. It would be a dull place to look. Your uncle would have thought so too, and been grateful for it." },
    }),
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
    {
      id: 'lid', do: 'examine', looks: ['altar_niche', 'gravestone', 'strongbox', 'loose_boards', 'cairn', 'idol'], task: "Undo the joiner's lid",
      scene: { title: "A very short box", text: "It has hardly rotted. It is oak, when pine would have done, and it isn't four feet long. You have to kneel to get at it. The lid's held in four different ways, for no reason that anyone would see, unless they had been told that the thing was meant to be opened. You think of the joiner, with a pencil behind his ear, being asked to make it comfortable." },
      puzzle: {
        options: ["Turn the brass screw", "Draw out the wooden peg", "Lift the plate with the name", "Break the wax", "Slide the foot of it across"], length: 4,
        told: ["the brass screw", "the wooden peg", "the plate with the name", "the wax", "the foot of it"],
        wrong: "Something inside drops back into place with a click, like a tongue against teeth. The screw turns itself in again. He'd known his trade.",
        nudge: "The joiner wrote it at the bottom of his bill, for whoever might have to: {lid}. After that a child could open it, he says, and that he'd thought of that.",
      },
      done: { title: "What they buried", text: "The lid comes up without a sound. He'd waxed the hinges. There's a pillow, and a jersey laid out flat with its arms by its sides, and a wooden duck. Your mother must have packed it, for a child who would be cold. Pushed down at one side, where a father might put a thing that he didn't want the others to see, there's a bundle, wrapped in the Hierophant's own handkerchief, and it hums. You've hardly put your hand to it when the turf begins to move." },
    },
    halfOfTheTruth('want', 'chapel', {
      task: "See what else the Hierophant left there, at {pieceSite}", looks: ['altar_niche', 'idol', 'gravestone', 'cairn', 'strongbox'],
      scene: { title: "A handkerchief drawer", text: "He'd come back. There's a place at the side of the wall where a man has been in the habit of kneeling, with a tin let into the stones to keep the wet out. You'd thought of him, up to now, as someone who stands in a pulpit. He seems to have done a good deal on his knees, when he thought there was nobody by." },
    }),
    { id: 'guardian', do: 'guardian', task: "Meet what has come up round the grave at {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'certificate', do: 'examine', at: 'house', looks: ['writing_desk', 'portrait', 'mirror', 'bookshelf', 'loose_boards'], task: "Look for your own papers at {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "I would sooner do this in the evening, when the others have gone up.",
      scene: { title: "The late nephew", text: "It's in with the insurance. 'Certificate of Death.' There's your name, and it's been signed by a doctor and two witnesses. Drowned, aged four. In law you've been dead for twenty-four years. You own nothing. You can't be arrested. While you're reading it there's a knock, slow and quite respectful; and outside the door someone clears his throat, and says, 'We've only come to pay our respects to the boy.'" },
      also: [
        { when: [{ is: 'marked', mark: 'reef_remembers' }], text: "You go to the side window. There are three of them, in green. The one at the front is holding his hand out flat in the air, at about the height of his belt, to show the others how tall you had been. So it wasn't only the reef that knew." },
        { when: [{ is: 'marked', mark: 'took_the_shoe' }], text: "You've a child's sandal in your pocket. It's as well that he can't see it. He would say that it proved something." },
      ],
      answers: [
        { id: 'dead', label: "Read them the certificate through the door", hint: "They set great store by paper.", then: "You read it out from beginning to end, with the date and both of the witnesses. There is a long silence. 'He's dead, then,' says one of them. 'It's got a stamp,' you say. There's a discussion. They're very disappointed, and they're people who believe in registers. At last something is pushed in under the door, and they go. It's a mass card. They have all signed it.", effects: [{ does: 'mark', mark: 'legally_dead' }, { does: 'sanity', by: 4 }] },
        { id: 'alive', label: "Tell them that the boy grew up", hint: "You're tired of being buried.", then: "'He grew up,' you say. 'He sells insurance. He isn't coming out.' Nobody answers. When you look, they've taken their hoods off, all of them, bareheaded in the wet, like people who've just been told of a birth. They don't try the door. You'd rather that they had. In the morning there's a silver rattle on the step.", effects: [{ does: 'mark', mark: 'boy_grew_up' }, { does: 'sanity', by: -5 }] },
      ],
    },
    { id: 'birthday', do: 'ask', of: ['mothers_friend', 'penitent', 'order_child', 'witness'], task: "Ask {birthday} who kept your grave ({birthdaySite})", spoken: "It was a few of us, turn about. Not the ones who knew. The ones who didn't. I was told that you'd drowned, and I had seen you the day before, with jam on your face. So every June I took a bun up there with a candle in it. I've been to your birthday twenty-four times. I'm not cross. I only want to know what I'm supposed to do with it now. Your mother wrote to somebody about it, I believe. It never got here." },
    { id: 'mothers_letter', do: 'read', paper: 6, task: "Find the letter your mother wrote, at {noteSite}" },
    {
      id: 'small_stone', do: 'examine', looks: ['gravestone', 'cairn', 'altar_niche', 'idol', 'loose_boards'], task: "Decide at {pieceSite} what is to be done with your grave",
      scene: { title: "NOT DEAD BUT GONE TO KINGSPORT", text: "Somebody's filled it in again, since you were here, and put back the turf and tucked in the edges. {birthday} is standing by the wall with a paper bag. 'I didn't know if I ought to come,' says {birthday}. 'It isn't June.' It's a very small stone. You could pick it up. There aren't many people who get asked what they would like to have done with their grave." },
      answers: [
        { id: 'leave', label: "Leave it as it is, bun and all", hint: "It has done a good job of work for you.", then: "You break the bun in two and share it. It has a candle in it, and neither of you has got a match, and then you find that you have. 'Well,' says {birthday}, 'many happy returns.' It's the wrong day by eight months. You stay until it has burned down. Behind the wall there's a sound like somebody trying to clap softly with large hands.", effects: [{ does: 'mark', mark: 'shared_the_bun' }, { does: 'sanity', by: 7 }, { does: 'morale', by: 3 }] },
        { id: 'give', label: "Give the plot to somebody who needs it", hint: "There are children on this island who never had one.", then: "You turn the stone round so that the blank side is to the front. {birthday} knows at once who it should be. There were seven, one winter, and the ground had been like iron, and they'd gone in all together in the corner with only a number. You spend the afternoon scratching names on it with a nail. There's just room.", effects: [{ does: 'mark', mark: 'gave_up_the_plot' }, { does: 'morale', by: 5 }, { does: 'sanity', by: 3 }] },
      ],
    },
  ],
  papers: [
    { title: "The sexton to his successor", text: "All of them are where the plan says, except one. The old scholar paid for that one, and he paid me not to put it on the plan, so I'm telling you the way and you can burn this.\n\nGo in at the gate and make for {stones1}. Turn there and keep on until you come to {stones2}. It's behind {stones3}, close up against the wall.\n\nDon't fill it in if it sinks. There isn't anything in it to sink. It has never been let sink. I don't know who sees to that. It isn't me." },
    { title: "Register of the Third Oath: a cutting in the margin", text: "'Paid to the mason for repairs, and for a small stone, inscription supplied.' And beneath, a sign has been drawn: {glyph}.\n\n(In my uncle's hand: 'The {ordinal} stone in the circle{side}. I had it cut on the underside of the boy's, facing down. Nothing that comes up will care to come up there.')" },
    { title: "The bearer's account", text: "Four of us carried, and one could have done it in his pocket. The mother didn't come. They said that she was prostrated. I saw her at five that morning, on the dock, with a bundle, and the bundle was asking in a loud clear voice why it had to be quiet." },
    { title: "Order of service for a child", text: "It is a short service. The Hierophant wept. He was fond of children. He laid something in the box himself, and nobody liked to ask what, 'to keep the little one company'. (My uncle: 'So THAT is where he put it. Oh, that's very good. I hid the boy from him, and he hid the Key from me, and it's the same hole.')" },
    { title: "Written down, in case I'm asked", text: "I never told. But I'm old, and it ought to be somewhere.\n\nI held the back door for her that morning. I couldn't go with her, but I watched, and I heard. First she went by {route1}. Then {route2}. I lost sight of her for a bit, and the next I knew she was at {route3}. She stopped there. I thought that they'd got her. And then I saw her going by {route4}, and running, with him in her arms, nearly as big as she was.\n\nThe bell for his funeral started as the boat went off. He waved. He thought that it was for him. Well, so it was." },
    { title: "Joiner's bill", text: "To one box, oak, 3 ft. 10. No plate on the outside, one on the in. $11.\nTo making it so that it would open and not look as if it did: $4.\nTo keeping my mouth shut: no charge.\n\nFor whoever has the opening of it. {lid1} is what you do first. Next it's {lid2}. Then {lid3}, and mind your fingers. {lid4} last, and lift.\n\nI've children of my own. I asked him, was it certain that there'd be nobody in it? He said, 'So certain that I've paid for the ham.' I put in a bit of a vent all the same." },
    { title: "From your mother, never posted", text: "Dear, I ought to have told you, and I hadn't the face. He's here in Kingsport with a cold. He's eating me out of house and home.\n\nI know that you'll have gone up there with a candle, because it's like you. I think about it on his birthday, when I'm lighting the ones on the real cake. There's you up there in the wind, and there's me with the matches, and we're both singing the same silly song to the same boy.\n\nI couldn't have anybody know. You'd have been so glad that it would've shown in your face, and they'd have seen it.\n\nHe says why haven't we got a grave to go to, like other people." },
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
  closed: "I have been to see my grave, and have come away from it on my own feet, which is more than most can say. I used to think that my mother never spoke of this place because she'd hated it. She'd left a friend here, in the wind, with a bun, and could not tell her. I'd not have spoken of it either.",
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
    { id: 'shopping', do: 'read', paper: 4, task: "Read what Miss Alden was buying, at {noteSite}" },
    {
      id: 'boats', do: 'examine', at: ['ferry_dock', 'fishing_camp', 'village'], looks: ['loose_boards', 'strongbox', 'tide_pool', 'mirror', 'cairn', 'ship_wheel'], task: "Find out how the boats got away, at {at}",
      scene: { title: "Three keels", text: "There are the marks of boats here, being dragged down in the dark by somebody who wasn't strong. A lot of small feet have gone back and forth. There's a chalk line on the wall, for them to hold on to, and a peppermint, trodden on. She'd have gone over it with them till they were sick of it. It must have been done in the right order, as there wasn't the water for two at once." },
      puzzle: {
        options: ["The boat with the patched sail", "The boat with an eye painted on it", "The boat called Patience", "The boat that leaks"], length: 3, lastIsNever: true,
        told: ["the patched sail", "the painted eye", "the Patience", "the one that leaks"],
        wrong: "You set it out with bits of slate, on the wet sand. The second boat grounds on the first, and the third one goes round and round. You can almost hear somebody say, 'No, dear. Think.'",
        nudge: "It's in her shopping list, of all places. {boats}, in that order, on the ebb. And not the one that leaks. She'd put that by for herself, I'm afraid.",
      },
      done: { title: "On the ebb", text: "So that's how it went: one, two, three, on the ebb, with eleven minutes between them. The marks all go down to the water, and none of them comes back. You follow the third as far as you can. It's deeper than the others. It had stopped for something, with its bow already afloat, and there's the print of one woman's shoe, going up the beach again at a run." },
    },
    { id: 'parent', do: 'ask', of: ['penitent', 'betrayer', 'order_child', 'sea_bound'], task: "Ask {parent} about the parents ({parentSite})", spoken: "My sister had two in that school. She came home from the hill that night. Her neck had started. She went up to kiss them good night, and the beds were empty, and there was a note on the pillow in crayon. It said, 'Gone out. Do not wait up.' I've never heard anybody scream like that. And then she sat down on the little bed and said, 'Oh, thank God.' She had the last lesson that Miss Alden gave them. She carries it about." },
    { id: 'last_lesson', do: 'read', paper: 5, task: "Find Miss Alden's last lesson, at {noteSite}" },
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
    halfOfTheTruth('spoiling', 'chapel', {
      task: "Look through the papers in the teacher's cupboard, at {place}", looks: ['bookshelf', 'writing_desk', 'piano', 'strongbox', 'altar_niche'],
      scene: { title: "The teacher's cupboard", text: "It's behind the blackboard. There are twenty-three slates and a box of gold stars, and a pile of old chapel notices, with sums on the back. She'd saved paper wherever she could. Nobody had thought to look at what was on the front." },
    }),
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
    {
      id: 'drawings', do: 'examine', looks: ['altar_niche', 'loose_boards', 'gravestone', 'idol', 'cairn', 'portrait'], task: "Work out what the drawings told them to do",
      scene: { title: "Fifty years of boats", text: "They go all round the walls. A boat with its oars out. A boat full of round open mouths. A boat full of faces with a line drawn across every mouth. Each class did the same ones. You lift down the newest and spread them on the floor. If you were five, and it was dark, and there was nobody grown up in the boat, you'd want to know which came first." },
      puzzle: {
        options: ["Everybody row for the light", "Everybody count heads", "Everybody sing the short hymn", "Everybody be a stone", "Everybody look back"], length: 4, lastIsNever: true,
        told: ["row for the light", "count heads", "sing the short hymn", "be a stone", "look back"],
        wrong: "You try to be five. You get muddled up, and look back at the beach, and there's your mother standing on it. She has her arms out. You pick up all the drawings with great care, and begin again.",
        nudge: "It's the last lesson that she ever gave. In the boat they were to {drawings}. They were never to look back, whoever it was that called them.",
      },
      done: { title: "Never look back", text: "Now you can read it, all the way round the room, like a frieze. In the very last picture there's a boat, small, a long way out, and in it twenty-two round heads, and they've been counted; there's a number under each. The twenty-third number has been written in, too, a little to one side, on the beach. There's no head over it. It has been left for somebody to fill in." },
    },
    halfOfTheTruth('want', 'chapel', {
      task: "Look into the place where the grown-ups kept their things, at {pieceSite}", looks: ['altar_niche', 'gravestone', 'strongbox', 'idol', 'cairn'],
      scene: { title: "The big ones' cupboard", text: "It has a padlock shaped like a fish, and it hasn't been closed. The Hierophant's robe hung here; there's the wooden hanger. You go through what is on the shelf. You keep having to remind yourself that he'd sat through every one of the prize-givings, on a chair that was much too small for him." },
    }),
    { id: 'guardian', do: 'guardian', task: "Meet who is still minding the door at {pieceSite}" },
    { id: 'piece', do: 'piece', task: "Search {pieceSite} for the piece of the seal" },
    {
      id: 'footprints', do: 'examine', at: 'house', looks: ['loose_boards', 'machine', 'grandfather_clock', 'mirror', 'writing_desk'], task: "Find out who has been in the pantry at {house}, after dark",
      when: [{ is: 'hour', from: 19, to: 6 }], notYet: "There are some crumbs, and that's all. Whoever it is comes after dark.",
      scene: { title: "Somebody has been in the pantry", text: "It's only small things: a jar with the lid not quite on, the heel of a loaf. You sit up on the stairs without a lamp. At about two there's a scratching, down low, and a square of dark comes away from the skirting board. Nobody gets in. You wait. A voice, very quiet, not at all frightened, says out of the hole in the wall, 'I can see your feet. Are you a big one?'" },
      also: [{ when: [{ is: 'marked', mark: 'has_galoshes' }], text: "You've still got the galoshes. You had put them by the stove, without thinking why. They aren't there now." }],
      answers: [
        { id: 'shoes', label: "Take off your shoes, and face the wall", hint: "You know what Miss Alden taught them.", then: "You take off your shoes. You turn your face to the wall, and hold your breath, and count. At nineteen something about the weight of a cat leans against your back. 'You did it wrong,' says the voice. 'But you did it nearly.' When you turn round there's a drawing on the step where she was. It's of a house with a farm next to it, and a rabbit in the loft.", effects: [{ does: 'mark', mark: 'passed_the_test' }, { does: 'sanity', by: 5 }] },
        { id: 'jam', label: "Push the jam across the floor", hint: "Slowly. One doesn't grab.", then: "You slide it over the boards, with a spoon in it. A hand comes out. It's a perfectly ordinary hand, very dirty. The spoon goes round the jar for some time. 'I'm not allowed to say my name,' says the voice, with its mouth full. 'I'm a rabbit.' In the morning there's a pawprint in jam on the wall, and an arrow, pointing inland.", effects: [{ does: 'mark', mark: 'fed_the_rabbit' }, { does: 'sanity', by: 4 }] },
      ],
    },
    { id: 'slate', do: 'read', paper: 6, task: "Read what a child has written on a slate, at {noteSite}" },
    {
      id: 'warren', do: 'examine', at: ['farm', 'cabin', 'campsite', 'quarry', 'village'], looks: ['loose_boards', 'trapdoor', 'cairn', 'strongbox', 'well_head', 'machine'], task: "Look for the rabbit at {at}",
      scene: { title: "The warren", text: "You'd never have found it if you had been standing up. There's a nest made of chapel cushions, and a candle in a cup. There are four tins, washed, and a register, in pencil, with one name in it and a tick for every day since the nineteenth. She has marked herself Present. And she is; she's right at the back, as small as she can make herself, with her face to the wall, holding her breath. You start to count, and get frightened, and stop at two hundred." },
      answers: [
        { id: 'roll', label: "Call the register", hint: "It is only polite.", then: "'Dorothy,' you say. Nothing. You think of who it was that used to ask. 'Dorothy, dear,' you say, clearly. 'You may breathe.' There's an enormous gasp, and then giggling. 'Four minutes ELEVEN,' says Dorothy. 'She said I never would. Is she coming?' You've been wondering since the prize-giving room what you would say to that.", effects: [{ does: 'mark', mark: 'found_dorothy' }, { does: 'sanity', by: 6 }] },
        { id: 'boat', label: "Tell her that the boats got there", hint: "It's what she'll want to know.", then: "'They got there,' you say to the back of her head. 'All three. They rowed for the light, and nobody looked back.' She thinks about it. You can see her counting. 'Then that's twenty-two,' says Dorothy; and she turns round, five years old and as black as a sweep, and holds up her arms to be lifted. 'I can be done now,' she says.", effects: [{ does: 'mark', mark: 'found_dorothy' }, { does: 'sanity', by: 6 }] },
      ],
    },
    { id: 'minder', do: 'ask', of: ['mothers_friend', 'keeper', 'heir', 'sceptic'], task: "Ask {minder} what is to be done about Dorothy ({minderSite})", spoken: "I've had her here before, you know. I put a plate out and never saw who took it. I thought it was a fox that liked jam. She can stop with me and welcome. But you'll have to settle one thing, for I can't. Her mother's down on the shingle every evening with the rest of the changed. She calls 'Dolly,' quite softly, as if it was teatime. That child hears her. She's never said a word about it. She only gets very good at a puzzle." },
    {
      id: 'teatime', do: 'examine', at: 'house', looks: ['mirror', 'portrait', 'writing_desk', 'bookshelf', 'loose_boards'], task: "Settle what to do about Dorothy's mother, at {house}",
      when: [{ is: 'hour', from: 16, to: 6 }], notYet: "She comes in the evening, {minder} said. About teatime.",
      scene: { title: "'Dolly'", text: "You can hear it from here, if you open the window. It's not a dreadful sound. It's a tired woman, at the end of the day, calling somebody in. {minder} has brought Dorothy over, and she's on the rug with a jigsaw, doing the sky. She doesn't look up. 'That's one of the big ones,' says Dorothy, to a piece of cloud. 'It does it very well, doesn't it? It nearly had me.'" },
      answers: [
        { id: 'truth', label: "Tell her that it really is her mother", hint: "She may know it already.", then: "'I know,' says Dorothy. She puts in the piece. 'Miss said that they would be. She said it would still be them, that's what makes it hard, and you mustn't be cross with them.' She goes to the window, and stays well back from it, and waves with her whole arm. The calling stops. After a time it says, 'Good night, Dolly.' It has never come since.", effects: [{ does: 'mark', mark: 'dorothy_waved' }, { does: 'sanity', by: 3 }, { does: 'morale', by: 5 }] },
        { id: 'shut', label: "Shut the window, and do the sky with her", hint: "She's five. She has done enough.", then: "You shut it, and get down on the rug. It's a hard sky, with no edges to it. You both work at it until the light's gone. Once she leans on you, and it's the whole of her weight, as a child does who has decided about something. 'You can be a big one if you want,' says Dorothy. 'You're not very good at it yet.'", effects: [{ does: 'mark', mark: 'did_the_sky' }, { does: 'sanity', by: 6 }, { does: 'morale', by: 3 }] },
      ],
    },
  ],
  papers: [
    { title: "MISS ALDEN'S RULES (to be sung)", text: "When the big ones come up from the sea, from the sea,\nThere's three things to do, and I'll do them with thee.\n\nFirst it's {catechism1}, as quick as can be.\nNext it's {catechism2}, while you count up to three.\nThen {catechism3}, and they'll never find thee.\n\n(For the parents' evening, sing 'Jesus Wants Me' instead. A.A.)" },
    { title: "Miss Alden's picture lesson", text: "Children, who can find me THIS in the big stones? It is {glyph}! It's number {ordinal}. Yes, Ruth, very good{side}.\n\nIf ever you are lost up there you're to run to that one and stand with your back against it. The big ones don't like it. We don't tell them that we know. It's a surprise." },
    { title: "Letter to {uncle}", text: "Dear {uncle},\n\nYou're quite right that they would never suspect me. I'm a spinster with a harmonium. I have got the twenty-three of them up to four minutes ten, except for Dorothy, who giggles.\n\nI'll need three boats, a night with a tide, and everybody looking the other way. You say that you can promise me the last of these. I don't care to ask how. I think you're very brave, and I shan't tell a soul. Do wear a scarf.\n\nA. Alden" },
    { title: "Drawing, in crayon", text: "A boat. In the boat there are a lot of heads. In the sky is a big yellow light. On the beach there's a lady by herself with one arm up. The arm has been drawn much too long. She's smiling. Underneath, in a grown-up's writing: 'Kingsport Children's Home, Nov. 2. He says that this is Miss, saying good night.'" },
    { title: "A. Alden, shopping", text: "Peppermints, 2 lbs.\nCompass (say it's for the nature table).\nGrease for the slip.\n\nPatience's owner is a lamb and asks nothing. Mr. Thaxter wants to know why a Sunday school needs his boat, and I've told him: Jonah.\n\nFirst away, {boats1}, with the big ones who can row. Eleven minutes. Then {boats2}, with Ruth in charge, heaven help them. Eleven minutes. Then {boats3}, and all of the babies, and me.\n\nThe one that leaks I shan't use, unless it turns out that there's someone to go back for.\n\nHair ribbons, 23, red. One can see red." },
    { title: "Miss Alden's last lesson", text: "Now, this is the last thing, and then you may have your peppermint.\n\nWhen you're in the boat there won't be a grown-up. So say it with me. The first thing we do is {drawings1}. The next thing we do is {drawings2}. When we hear them in the water, we {drawings3}. And then, and only then, we {drawings4}.\n\nWhat do we NOT do? That's right, Samuel. We don't look back. Not if it's Mummy? No. Not even if it's Mummy. Not even if it's me.\n\nI think that it would be very nice if you were all to sing something now, quite loudly, while I find my handkerchief." },
    { title: "On a slate, in chalk", text: "I AM HIDING. I AM VERY GOOD AT IT.\nI HAD MUMPS SO I MIST IT.\nI STAYD IN MY BED LIKE A STONE AND MISS CAME IN AND CALLD ME BUT I THORT IT WAS A BIG ONE DOING HER VOYCE.\nI DID NOT ANSER.\nI DID IT RITE.\n\n(There's a rabbit. There is a gold star, that has been drawn in by the same hand, and then rubbed out, and then drawn in again.)" },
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
  closed: "Twenty-three. I have written to the Children's Home at Kingsport, to go on the first boat that there is, and Dorothy has drawn the envelope. She did everything right. She lay there, holding her breath, and heard the one person she would have gone with go away down the stairs. I am not going to tell her so until she's a good deal older, and I expect that she knows.",
  aftermath: [{ does: 'mark', mark: 'children_away' }, { does: 'morale', by: 6 }],
};

export const CHAPEL_VARIANTS: readonly ChapterVariant[] = [THE_HARMONY, THE_GRAVE, THE_LITTLE_DOOR];

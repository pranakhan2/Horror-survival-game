/**
 * What survivors know, by subject. Spoken lines only; temperament is added around
 * them by the dialogue builder. Slots are the world slots plus those noted.
 */
import type { SurvivorJob, SurvivorProfession } from '../../sim/types';
import type { SiteKind } from '../../world/types';

/** "Tell me about yourself." First person, by trade. */
export const SELF_ANSWERS: Record<SurvivorProfession, readonly string[]> = {
  fisher: [
    "My father fished and his father fished, and there were two grounds they never set gear on however bad the winter. The chapel boats went there. They came back low in the water every time, and never once had bait aboard.",
    "I had a boat, the Marguerite. She's out there on her mooring still. I row past and she's always just been washed down, and it isn't me that does it.",
  ],
  doctor: [
    "I am a perfectly ordinary general practitioner. I set wrists. I delivered most of the second grade. And every so often a family from the chapel would stop bringing somebody in, and tell me he'd gone to relatives up the coast, and I would write that down.",
    "I kept a slide. Skin, from the side of a neck, taken for a biopsy in 1971. I sent half to Arkham, and they wrote asking what species. I still have the letter. I ought to have done something with the letter.",
  ],
  mechanic: [
    "I fix what's in front of me. A thing goes round or it doesn't. The chapel had me out once to look at a pump in their cellar, and I said, that's not pumping out, that's pumping in, and they thanked me and paid double.",
    "Two years on a tender in the Pacific. We logged a sound one night, all hands heard it, and next day the page was gone from the log. I came home after that. I thought home was dry land.",
  ],
  priest: [
    "I had nine in the congregation when I came. The other place had two hundred. They were very courteous. They sent a ham at Christmas. Their minister said to me, you and I are in the same trade, Reverend, but I have met my employer.",
    "I was taught that the devil wants your soul, and I find I miss him. It was a kind of compliment. Whatever is under the fog has no use for my soul whatever. I do not think it has noticed that we have them.",
  ],
  farmer: [
    "Sheep, mostly. A few cows. We had the high ground, all but the ring, and my grandfather ploughed around that and his grandfather did, and there's never been so much as a thistle in it.",
    "We're not chapel. My mother drew that little branch over the byre every spring with a burnt stick. I asked her what it was, and she said it's what we have instead of a lock.",
  ],
  shopkeeper: [
    "I had the store and the exchange both. You'd be surprised what you hear on a party line. Some nights there'd be a sixth party on a five-party line, not talking, and I'd say, this is the operator, and it would breathe out.",
    "Flour, kerosene, thread, licorice. And under the counter a cigar box of that pale gold of theirs that I took for credit. I weighed it once. I had it on the scale and went to fetch the book, and when I came back it weighed more.",
  ],
  teacher: [
    "I taught the chapel children with the others. Bright, most of them. They'd draw you the harbour from underneath. I thought it was imagination, and I gave them gold stars.",
    "I came to write a history. I had it all in card files. The oldest thing I found was a settler's letter from 1690, begging the governor's pardon for abandoning the high pasture. He gives no reason. He only asks that nobody be sent to look for the first party that he sent to look.",
  ],
  constable: [
    "I had a badge, a bicycle and a telephone. When the chapel had one of its nights I'd be sent for to the far end of the island over a stolen boat. There was never a stolen boat. I found it every time and wrote it up.",
    "My predecessor told me there were two laws on this island and I'd only been hired for the one. I thought he was drunk. He was, but that wasn't it.",
  ],
  lighthouse_keeper: [
    "Sixteen years at the light. You learn the sea's ordinary noises, and that lets you hear the others. There's a thing it does about two in the morning in October, like somebody turning over.",
    "The Coast Guard put in a machine to do my work and I stayed on to keep it company. It's a good light. There were nights I'd see others out past the reef, answering. I logged them. OTHER, I put. There was a column.",
  ],
  publican: [
    "I kept bar. People tell a barman things, and chapel folk told me by what they left out. Never touched a drop but salt water. I kept a jug of it behind the gin, by standing arrangement.",
    "There was a tall fellow came in once, years back, dark, very well spoken, off the ferry with no luggage. Bought a drink for everyone and left before anybody saw him touch his own. We all dreamed the same thing that night, and none of us would say so till closing, a week after.",
  ],
  drifter: [
    "Nobody, from nowhere. I liked it that way. Then I got here and everyone was so kind. A bed, a coat, a hot supper, and did I have any family who'd be wondering? I've been hungry in nine states, and I know what kind looks like when it's counting.",
    "I've slept in the woods west of Arkham, where they'll tell you not to. Grey dust and no birds. I had the same feeling getting off this ferry, and I got off it anyway, because it was raining.",
  ],
  ex_cultist: [
    "You'll have heard. I wore the green. My mother pinned the collar for me. The first oath is silence and the second is service, and I'd have you know that for most of us it was suppers, and visiting the sick. It was the third I couldn't say.",
    "I was brought up in it. You think there'd be a day when you find out, but there isn't. Your grandfather's room is kept locked and damp, and you say goodnight to him through the door, and one spring everyone is so happy, and the room's empty.",
  ],
};

/** "What happened here?" by trade; each an eyewitness of the night or its aftermath. */
export const FOG_ACCOUNTS: Record<SurvivorProfession, readonly string[]> = {
  fisher: ["The tide went out and forgot to stop. I could see the reef standing up like a jawbone, two miles off, and lights going about on it, unhurried. Then the fog came in where the water should have."],
  doctor: ["I had eleven patients in four days with the same presentation. Dry eyes, skin peeling at the throat, a craving for salt. By the fifth day they weren't ill any longer, and I had to stop thinking of them as mine. It should take forty years. I'd seen it take forty years."],
  mechanic: ["Every engine on the island turned over at once. No key, no crank. Ran about a minute, all in time with each other. Then my watch stopped, and the fog was there like it had always been and I'd only just looked."],
  priest: ["I heard their hymn, and I knew the tune. That's what I can't forgive. I'd been humming it for years over the washing-up. And then something sang the response, from much too far away to be so clear."],
  farmer: ["The animals knew. The dogs lay down flat about an hour before. Then up on the high ground it was light as noon, only the shadows went the wrong way, toward it, and all my flock got up and walked down to the water in single file."],
  shopkeeper: ["All the lines lit at once. Every light on the board, houses that haven't had a telephone since the war. I plugged into one and it was somebody reading out names, quite patiently. I heard my own. I heard yours, come to that. I didn't know then who you were."],
  teacher: ["I was marking compositions. All of a sudden the room had an extra corner. I can't put it better. I counted the corners of my own schoolroom, and there were five, and then I was outdoors, and it was two days later, and there was this fog."],
  constable: ["They went up the hill two by two, with lanterns, like any Sunday school. I was told to be elsewhere, and I was elsewhere. I heard two hundred people singing and then I heard perhaps thirty. In between there wasn't any scream. I'd have gone, if there'd been a scream."],
  lighthouse_keeper: ["The beam bent. I've had to think how to say that. I watched it swing round toward {ritual} and it leaned, like reeds in a current, and went in, and did not come out the other side. Then the lamp died, and by the time I'd struck a match there was fog in the room."],
  publican: ["Quiet night. Two dominoes players and me. About two o'clock both of them stood up, put on their hats and said, Well, that's us, and went out. They'd left their coats. It was forty degrees. I've seen them since, and they still haven't their coats, and I can't say it troubles them."],
  drifter: ["I'd been asked to supper at the chapel. I got as far as the porch. There was a place laid with my name on a card, very nice handwriting, but it wasn't at the table, it was up at the front. So I went out by the coal hole. I was half a mile off when the sky opened, and I didn't turn round, and it's the only clever thing I ever did."],
  ex_cultist: ["We'd sung it a hundred times with one word left out, so it would be safe. That night he put the word in. {hierophant} was standing between the stones, and then he was standing further away between them than there was any room to be. And then your uncle's voice, out of the crowd, singing a different line. And it stuck. God help us. Like a door on a carpet."],
};

/** "Did you know my uncle?" for those who did, then for those who did not. */
export const UNCLE_MEMORIES = [
  "He'd come in with ink on his cuffs and forget what he came for. Then one winter he started forgetting nothing. I liked him better the first way.",
  "He walked the ring every evening with a surveyor's chain, and wrote the figures in a little book. I asked him what he was measuring. He said, 'Whether it's the same as yesterday.' I asked was it, and he bought me a drink.",
  "They asked him to swear when he was twenty-one and he laughed. They asked again at forty, and he asked for time to consider, and moved into that house and filled it with books. I'd say he was still considering when he died.",
  "He never let anyone photograph him. After fifty, that is. He said he'd rather not have the series.",
  "He told me once the chapel had it backwards. 'They think it's a key,' he said, 'because everything looks like a key, to people outside a door.'",
  "He'd get a parcel from the university, and walk home with it held away from his body, like a man with a chamber pot. Then for three nights there'd be a lamp in the study. And then he'd come and sit in company and not say a word, just look at us all, very fondly.",
  "He spoke of you. 'My sister had the sense to take the boy inland,' he said. He said it often, and each time it sounded less as if he believed that inland was a place.",
] as const;

export const UNCLE_BY_REPUTATION = [
  "Only to nod to. He was chapel family that wasn't chapel, and there isn't a pew for that. I'll tell you what I noticed. The chapel folk stepped off the path for him, and it wasn't out of respect.",
  "He was a name on the mail. Miskatonic University Library, Restricted. You don't forget a thing like that on an envelope.",
  "I knew he was dying before I knew he was ill, if you follow me. He went round settling his bills. A man of sixty-odd, paying the milk a year ahead.",
] as const;

/**
 * What the survivors know of the Third Oath, in the order it comes out. The whole
 * island tells one story between them: whoever is asked gives the next piece.
 */
export const CULT_LORE: readonly { title: string; minimumTrust: number; spoken: string; journal: string }[] = [
  {
    title: 'The chapel people', minimumTrust: 0,
    spoken: "They called themselves a congregation. Came off three boats in the winter of '28, in the dark, with a good deal of luggage and no shoes on the old ones. Said they were from Innsmouth way and there'd been trouble over liquor. We were a dry island. We gave them blankets.",
    journal: "Half the island descends from three boatloads who came in the winter of 1928, out of Innsmouth, ahead of what the newspapers called a bootlegging raid. They built a chapel. They kept to themselves. Everyone I ask says this last part as though it were a virtue, and theirs.",
  },
  {
    title: 'The Esoteric Order of Dagon', minimumTrust: 15,
    spoken: "It had another name in Innsmouth. The Esoteric Order of Dagon. There was a Captain Marsh, before the Civil War, who'd traded out in the islands and learned a trade there that wasn't in the ledger. Fish came to him. Gold came to him. Nobody asked what went the other way. People went the other way.",
    journal: "Before it was the Third Oath it was the Esoteric Order of Dagon: Captain Obed Marsh's church, Innsmouth, 1846. He had an arrangement with something off Devil Reef. Fish and pale gold came up. I asked what went down in return and was looked at, not unkindly, as one looks at a child who has asked what is for supper on a farm.",
  },
  {
    title: 'Three oaths', minimumTrust: 25,
    spoken: "There were three oaths. The first was to keep quiet. The second was to help. And the third, well. You took a husband, or a wife. You didn't meet them beforehand. You went down to the slip in your good clothes and they came up. The children were lovely. The children were just like anyone's, until they were forty.",
    journal: "The third oath is a marriage. The bride or groom comes up the slip from Y'ha-nthlei, which is a city, and is under the reef. The children are ordinary until middle life. Then the eyes, then the throat, then a locked room, then the sea, for ever. I wrote 'for ever' as a figure of speech and have been told that it is not one.",
  },
  {
    title: 'The gate', minimumTrust: 35,
    spoken: "{hierophant} was tired of locked rooms. He wanted no more waiting to change, no more creeping down to the water. He'd got hold of some leaves out of a book the university keeps chained, and he'd found a name in it for what stands behind every door there is. He was going to have the sea and the island be one place. He asked it very politely. It isn't a thing that knows about polite.",
    journal: "The Hierophant meant to use the ring as a gate, and to call by name on that which the Necronomicon says is the gate, and the key and guardian of the gate. Yog-Sothoth. It took me three tries to write it, and the lamp did nothing whatever, and I was more frightened by that than I would have been by a gust of wind.",
  },
  {
    title: 'The four Keys', minimumTrust: 45,
    spoken: "They had four pieces of green stone they called the Keys, that came out of Innsmouth sewn into four different coats. Older than people, they said, and proud of it. They were laid out wrong. Your uncle said so for years, to anyone who'd stand still. When the thing went bad the pieces went every way. Some folk ran off with them. I don't think all of them were still folk when they stopped running.",
    journal: "Four pieces of grey-green soapstone. The Order called them the Keys. My uncle held that they were one tablet, that the mark on it was the Elder Sign, and that nobody cuts that sign on a key. It is a seal. Laid wrongly, as the rite required, it opens. Laid truly it shuts. They were scattered on the night, and the way has stood ajar ever since.",
  },
  {
    title: 'Why you', minimumTrust: 60,
    spoken: "You'll have wondered why everyone looks at you. Your mother's name was on the roll. She was promised, at nineteen, and got on the ferry instead, with you under her coat. The rite wants someone of the blood who comes willingly. They've been very patient about you. I'm sorry. I thought that somebody ought to say it to your face, while it's still your face.",
    journal: "My mother's name was on their roll. We are one of the families. She was promised to the sea at nineteen, and took the ferry, and me, and never could abide a bath deeper than her ankles. I have gone and looked in the glass over the washstand. I looked for some time. I believe that I blinked.",
  },
];

/** Once the shared story has been told out. */
export const CULT_NOTHING_MORE = [
  "You know as much as I do now, and I can see it's done you as much good.",
  "I've no more of it. There is more. I've just been careful not to have it.",
  "Ask me something else. I'd like to have been asked something else.",
] as const;

export const CULT_NEEDS_TRUST = [
  "There's more to it. There's a deal more. But I don't know you well enough to do that to you.",
  "I've said what I say to people. The rest I'd want to be surer of you for, or drunker.",
  "Not yet. You've a way of listening that reminds me of them.",
] as const;

/** The ex-congregant explains the hymn. {order} lists the signs. */
export const HYMN_ORDER_ANSWERS = [
  "The hymn has five verses, and there's a sign to each. We children pointed at them on the wall as we sang, that's how I have it. {order}. {uncle} had me sing it to him in his kitchen, over and over, and he wrote it down and went quite white. He said it was the order the pieces join in. He said we'd been teaching infants how to mend the thing, every Sunday, and none of us had ever noticed.",
] as const;

/** One other person who saw the uncle walk the ring gives the order, at higher trust. */
export const RING_ORDER_ANSWERS = [
  "I saw {uncle} up at {stones} once, at first light, putting his hand to each stone like a man counting sheep. Always the same way round it. {order}. Then he'd stand very still. I never saw a bird land there, but one did, that morning.",
] as const;

/** The person who sent the funeral notice owns up. */
export const NOTICE_CONFESSIONS = [
  "It was I that sent the card. The black-edged one. {uncle} gave me your address in the spring and said, 'After. Not before. He'll be angry.' He'd put four stamps on it, in case the price went up. I nearly burned it, you know. I stood at the stove. If you'd stayed away it might have been only us.",
  "I'd better have this out. The notice about the funeral, that was me. There wasn't anyone left to send it who'd known him and could still hold a pen. He said you were the only one who could lay the stones and have it count, on account of the blood. He said it would work or you'd curse me. I don't see that it can't be both.",
  "You never asked who wrote to you. I've been waiting for it. The ferry took the letter on the Thursday, and the fog came that same night, so it's the last thing to leave this island as itself. {uncle} wanted his work finished. I only wanted there to be somebody. You can be as angry as you like.",
] as const;

/** For people with an Order surname, about the change in themselves. */
export const BLOOD_ANSWERS = [
  "You've noticed my hands. It started on the third night of the fog. It doesn't hurt. I keep telling people that and they look so sorry. The trouble is only that I sleep, and in the sleep there are streets, and I know my way.",
  "My grandmother went down in '51. She'd been a great one for pastry. She came up the slip last week and stood under my window, not a day older, and I knew the way she held her head. She was never cruel, you know. That's what makes the window so hard to keep shut.",
  "Marsh, Waite, Gilman, Eliot. It's only four names, on paper. I used to think it was like having red hair. If I start saying 'we', I want you to stop me. If I start and you don't notice, then I want you to look to yourself.",
] as const;

/** "Is there anywhere I should look?": what each kind of place is known for. {site} {where}. */
export const SITE_DESCRIPTIONS: Record<SiteKind, readonly string[]> = {
  ferry_dock: ["You came in by {site}, {where}. The boat's Thursdays, or was. There's still a timetable, and I find that I still read it."],
  village: [
    "{site} is {where}. Most of us lived there. Most of us still do, after a fashion, so I'd go by the back lanes and I wouldn't answer to my name.",
    "You'll want {site}, {where}. Shop, bar, school. If you see lamps lit in the front rooms, that isn't hospitality. They only remember that there used to be lamps.",
  ],
  family_home: ["Your own house is {where}. {site}. There's that branch mark over every door in it, and two on the cellar."],
  church: [
    "{site}, {where}. Their chapel. The bell rings some evenings, and there hasn't been a rope on it since August. Nobody took the hymn numbers down.",
    "There's {site}, {where}, where they had their services. There's a slip at the back that goes down into the dark, with a handrail, worn quite smooth. The handrail's on the wrong side for coming down.",
  ],
  cemetery: [
    "Up at {site}, {where}, there have always been the others. Under the old slates. My grandfather called them the sextons, and left them scraps. They don't trouble the living, much, but nobody has told them lately which is which.",
    "{site} lies {where}. Mind the oldest row, where the ground sounds hollow. That's because it is. They've doors down there, and they've grown careless about closing them.",
  ],
  lighthouse: [
    "The light's {where}, at {site}. If it were burning I believe the fog would draw off some. It doesn't like a straight line. It wants fuel in the generator, and a fuse, and somebody fool enough for the stairs.",
    "{site}, {where}. Dark since that night. Sailors used to say that they could see it from Kingsport. I'd give a lot to be seen from Kingsport.",
  ],
  ritual_site: ["{site}. {where}, that's all I'll say. The grass lies flat there, all pointing in. You'll know you're close when you can hear yourself think and it isn't quite in time."],
  farm: [
    "There's {site}, {where}. Good people. Not chapel. If the well's still sweet, there'll be food in the cellar, and if it isn't, leave the cellar be.",
    "Try {site}, {where}. They kept a full larder and a loaded gun. I'd call out before I got too near to either.",
  ],
  cabin: [
    "There's a place in the trees, {site}, {where}. Belonged to a man who didn't care for the chapel, and hung bottles in the branches to hear it coming.",
    "{site}'s {where}. It isn't on the road, and that's what is good about it. It's also what's bad about it.",
  ],
  radio_tower: [
    "The relay station, {site}, is {where}. If anything on this rock can still talk to the mainland, it's that. I'd be careful what I let answer.",
    "{site}, {where}. The mast hums. It isn't connected to anything, and it hums, and if you stand under it long enough there's a beat to it like the hymn.",
  ],
  shipwreck: [
    "A coaster went ashore at {site}, {where}, the week after. Nobody aboard. The table was laid. Below the waterline, you could see where the plates had been opened, quite carefully, from outside.",
    "There's the wreck, {site}, {where}. The hold's worth the wetting. But go at low water, and don't be there when it turns, since you won't be the only one who's waited for it.",
  ],
  quarry: ["{site} is {where}. They cut the chapel's footings there, and broke through into something that was already cut. Filled it in on a Sunday. I'd never known them to work a Sunday."],
  fishing_camp: [
    "The boats lay up at {site}, {where}. There'll be rope and lamp oil. If the nets are out drying, I'd ask yourself who hung them.",
    "{site}, {where}. We used to salt cod there. You could do worse than the salt.",
  ],
  standing_stones: [
    "The ring is {where}. {site}. It isn't the chapel's, whatever they told you. It was here before the settlers, before the people that were here before the settlers. Five of the stones have marks. {uncle} said they were all one sentence, and that it said 'No'.",
    "{site}, {where}. The first families never cut turf there. I've been told five of those stones want to be touched in their right order. I've been told what comes of the wrong one, too.",
  ],
  campsite: [
    "Somebody was sleeping rough at {site}, {where}. University people, from the tents. They had instruments. They kept asking to see the old harbour charts, and then they didn't ask any more.",
    "There's a camp, {site}, {where}. The fire was still warm when I went by, and that was a week after I'd stopped seeing smoke.",
  ],
  marsh_shrine: [
    "Out in the wet, {where}, there's {site}. They left things there for what lives in the marsh. It'll talk to you, in your own voice, a little late. Salt and a candle would settle it, or that branch sign.",
    "{site}, {where}. A little altar with a bowl. Don't take from the bowl. I did, once, as a boy, and I dreamed for a month that something was very pleased with me.",
  ],
};

export const NO_MORE_SITES = [
  "I've told you every place I know that has a name. The rest of it's just fog, with ground under it if you're lucky.",
  "You've seen more of the island than I have, now. It used to be smaller.",
] as const;

/** Reactions to a present: something they wanted, and something merely kind. {item} */
export const GIFT_LOVED = [
  "For me? {Item}. Do you know, I'd been thinking about that very thing, and trying not to.",
  "Oh. That's a proper thing to be given. Give me a minute. I'd forgotten there were things.",
  "You must have gone out of your way. Nobody goes out of their way here. The way won't let them.",
] as const;
export const GIFT_ACCEPTED = [
  "That's good of you. I'll find a use for it.",
  "{Item}. Well. I'll not turn it down, and I'll not forget it either.",
  "You could have kept that. I'd have kept that.",
] as const;
/** For Innsmouth gold and other things nobody honest wants. */
export const GIFT_UNEASY = [
  "Put it away. Please. I know what that is and I know what it's payment for.",
] as const;

export const TRADE_OPENERS = [
  "Money's no good, unless you're papering a wall. But I'll swap.",
  "Lay out what you have. I'll tell you honestly what I'd miss.",
  "I'll trade. Not for any of that pale gold, mind. That can go back in the sea.",
] as const;
export const TRADE_DONE = ["Done. I think that's fair. I've lost my feel for fair.", "There. Like the old days, but quicker.", "We'll both think we were robbed, so it's a good trade."] as const;
export const TRADE_NOTHING = ["You've nothing I need, and I say that with some envy.", "Come back when your pack's heavier. I've little enough left to be tempted with."] as const;

export const INVITE_ACCEPTED = [
  "To {house}? With other people? I'd stopped picturing that. Yes. Give me a moment to stop looking as if I'd cry.",
  "{uncle}'s house. Well, he always said the door was the soundest on the island. I'll bring what I've got. It isn't much.",
  "I'll come. I'll earn my keep. And if I should start walking in my sleep, toward the water, I want it agreed now that somebody sits on me.",
] as const;
export const FOLLOW_ACCEPTED = [
  "All right. You go first, and don't stop suddenly. If we're parted, I won't call out to you. If you hear me call out, it isn't me.",
  "I'll walk with you. Two sets of footsteps. We'll count them now and again.",
  "Fine. Better out there with somebody than in here with the clock.",
] as const;
export const WAIT_ACCEPTED = ["I'll stop here. I've got quite good at it.", "Here, then. Don't be the kind of 'back soon' I've heard before."] as const;
export const GO_HOME_ACCEPTED = ["I'll see you at the house. I'll put the kettle on, and I'll know it's you by whether you want any.", "Home, then. It's odd how quick that word came back."] as const;

export const JOB_ACCEPTED: Record<SurvivorJob, readonly string[]> = {
  idle: ["I could do with sitting down. Not for long. When I sit too long I start to hear it.", "Rest. Yes. I'll try and remember how that goes."],
  guard: ["I'll take the yard. I don't sleep much, so I may as well be paid for it.", "Give me the porch and something heavy. I'll sing out. Not a hymn."],
  scavenge: ["I know which cellars are worth it, and which have started breathing. I'll be back by dark.", "I'll go round the empty houses. I'll wipe my feet. It seems the least one can do."],
  garden: ["I'll see to the beds. It's good to put something in the ground and want it to come up.", "Beans, then. If anything comes up that isn't beans, I won't mention it at supper."],
  tinker: ["I'll see what's broken. I'd like to be near something that can be mended.", "Leave me the tools and a lamp. If a thing's got a screw in it, I feel I understand it."],
  nurse: ["I'll sit with them. Mostly it is sitting. And counting their breaths, and not saying when there are pauses.", "Boil water, keep them warm, turn the mirror round. I can do that."],
};

/** Residents, asked how things are at the house: high, middling and low spirits. */
export const MOOD_ANSWERS = {
  high: ["Somebody laughed at breakfast. I won't say who. We all looked at the window, and nothing came, and then we all laughed.", "It's a good house. I'd got so used to being afraid that I didn't notice it had stopped being the first thing."],
  middling: ["We get along. There's a cough going round that nobody will own to.", "I count us at night. I expect that everyone does. We've come out even so far."],
  low: ["I've had my bag packed since Tuesday. I haven't gone. I only like to see it by the door.", "It's the food, and the noise from the shore, and it's that nobody says the word 'spring'. I don't know how long I'm good for."],
} as const;

export const ILL_ANSWERS = [
  "It's only the throat. It's tight. And the light's so loud. The medicine slows it, there was a doctor's paper about it once. Don't look at me like that. I'm not one of them. I'm not.",
  "I'm hot, and then I'm so cold it feels like being held. I keep wanting a glass of water with salt in it. Would you see if there's any medicine left on this island? I'd rather not find out what I'm getting better into.",
] as const;
export const ILL_CURED = ["It stings. Good. The things that sting are all ours. Thank you. Sit with me till it takes, will you? Talk about anything. Talk about Boston."] as const;

/** When the player's own mind is going, people notice. */
export const PLAYER_LOOKS_WRONG = [
  "Before you say anything, blink. Again. All right.",
  "You were humming just now. You came in humming. I'd as soon you didn't know the tune.",
  "You said 'we'. I asked how you were, and you said 'we are well'. You don't remember that, do you?",
] as const;

/** "Someone sent me a funeral notice." From those who did not, and from the one who did but will not say so yet. */
export const NOTICE_DENIALS = [
  "A notice? With a black edge? No. That wasn't me. I'd have told you to stay where you were.",
  "Not I. But somebody took trouble over it. There were three people left who'd have known your address, and I've seen two of them since, down on the shore.",
  "I wondered who'd got you here. I thought it might have been them. They write a lovely letter.",
] as const;
export const NOTICE_EVASIONS = [
  "Did they. Well. I expect whoever it was had a reason. I expect that they've been sorry since. Was there something else?",
  "The black-edged kind? They don't make that stock any more. I mean, I shouldn't think they do.",
] as const;

/** "The four green stones. Do you know where any of them went?" {fragmentSite} {where} */
export const FRAGMENT_LEAD_ANSWERS = [
  "One went by my window that night, wrapped in somebody's sleeve, and it lit up the inside of the cloth. He was making for {fragmentSite}, {where}. He was running, and it was as if the ground was going the other way.",
  "I'd not tell just anybody. {fragmentSite}, {where}. One of the families had a hidey-hole there from the bootlegging, the real bootlegging. If a Key's anywhere, it's in that.",
  "I found one of them dead on the road, and his hands were cupped, like this, round nothing. There was a trail in the dew where a thing had been dragged off toward {fragmentSite}, {where}. I let it go. I'm telling you so that I'm not the only one who knows.",
  "There's a hum. You can hear it when you put your head to the ground out by {fragmentSite}, {where}. I'd thought it was the generator. There's no generator there.",
] as const;
export const NO_FRAGMENT_LEADS = [
  "Green stone? No. And I've looked, too. I'd have liked to have it to throw in the sea, until I thought about who'd be there to catch it.",
] as const;

/** Short answers to being asked along when the answer is no. */
export const CLOSED_DOOR = "There is no one there. There is a coat on a chair, and for a moment that was enough.";

/** Spoken by a resident on their way back from being lost. */
export const COMING_HOME = "Take me back, would you? I know the way. That's what frightens me, I know the way everywhere.";

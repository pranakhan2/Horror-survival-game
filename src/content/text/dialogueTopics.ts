/**
 * What survivors know, by subject. Spoken lines only; temperament is added around
 * them by the dialogue builder. Slots are the world slots plus those noted.
 *
 * The rule for everything in this file: a first-time player must understand it at one
 * reading. The useful fact comes first, the atmosphere last and briefly.
 */
import type { SurvivorJob, SurvivorProfession } from '../../sim/types';
import type { SiteKind } from '../../world/types';

// ---------------------------------------------------------------------------
// First meetings
// ---------------------------------------------------------------------------

/** Name and trade, on first meeting. {name} {uncle} */
export const INTRODUCTIONS: Record<SurvivorProfession, string> = {
  fisher: "My name's {name}. I'm a fisherman here, or I was.",
  doctor: "I'm {name}. I'm the island's doctor.",
  mechanic: "I'm {name}. I fix engines and generators.",
  priest: "I'm {name}, the minister. Not at the chapel. I ran the ordinary church.",
  farmer: "My name's {name}. My family keeps sheep on this island.",
  shopkeeper: "I'm {name}. I ran the general store.",
  teacher: "I'm {name}. I taught at the island school.",
  constable: "I'm {name}, the island constable. I'm the only police there is.",
  lighthouse_keeper: "I'm {name}. I kept the lighthouse for sixteen years.",
  publican: "I'm {name}. I ran the tavern.",
  drifter: "I'm {name}. I'm not from here. I came in September looking for work.",
  ex_cultist: "I'm {name}. I used to belong to the chapel, the one they call the Third Oath. I left before the end.",
};

/** Where they have been, for someone found in a hiding place. {site} */
export const HIDING_PLACES = [
  "I've been hiding here at {site} since the fog came.",
  "I ran to {site} the night the fog came, and I've stayed here since.",
] as const;
/** The same for someone who has come to the player's door. */
export const CAME_TO_THE_HOUSE = "I saw smoke from your chimney, so I came here. I'm looking for somewhere safe to stay.";

/** One plain fact about the danger. */
export const DANGER_FACTS = [
  "Be careful out there. Some of our neighbours have been changed by the fog, and they attack people now.",
  "Stay away from the shore after dark. That's where most of them come from.",
  "If something knocks three times, don't open the door. People knock four times now, so we can tell.",
  "The things outside look for lights in windows. Cover yours at night.",
] as const;

/** Before the player has a house: where to go, and why nobody will come along yet. {house} {houseWhere} {uncle} */
export const GO_TO_THE_HOUSE_FIRST = [
  "You must be {uncle}'s nephew. Get to your uncle's house first. It's called {house}, and it's {houseWhere}. Follow the road. I won't leave here until I know there's somewhere safe to go.",
  "You're here for {uncle}'s funeral, aren't you? Go to your uncle's house before it gets dark. It's {house}, {houseWhere}. Keep to the road. I'm staying hidden here for now.",
] as const;

/** "Ask the way to my uncle's house." {house} {houseWhere} */
export const WAY_TO_THE_HOUSE = [
  "Your uncle's house is {house}. It's {houseWhere}. Stay on the road and it will take you there. Your key should still fit the front door.",
  "Follow the road. {house} is {houseWhere}. It's the safest building on the island. Your uncle put strong doors on it.",
] as const;

// ---------------------------------------------------------------------------
// Themselves, and the night
// ---------------------------------------------------------------------------

/** "Ask about their life here." First person, by trade. */
export const SELF_ANSWERS: Record<SurvivorProfession, readonly string[]> = {
  fisher: [
    "I fished these waters for twenty years, and so did my father. The chapel people had boats too. They never carried any bait, and they always came home full.",
    "I had a boat called the Marguerite. She's still at her mooring. Somebody keeps washing her down at night, and it isn't me.",
  ],
  doctor: [
    "I set broken bones and delivered babies, like any country doctor. But some chapel families would stop bringing a sick relative to me. They'd say he had moved away. I should have asked more questions.",
    "I once tested a skin sample from a chapel patient. The laboratory in Arkham wrote back and asked what kind of animal it was from. I never told anyone.",
  ],
  mechanic: [
    "If it has an engine, I can mend it. The chapel once hired me to look at a pump in their cellar. It was pumping sea water in, not out. They paid me double to forget it.",
    "I learned my trade in the Navy. Then I came home, because I wanted a quiet life. You can see how that turned out.",
  ],
  priest: [
    "I had nine people in my congregation. The chapel had two hundred. They were always polite to me. I knew something was wrong there, and I was too timid to say it.",
    "I came here to be useful. Mostly I buried people. In the last few years, some of the coffins from the chapel families felt empty.",
  ],
  farmer: [
    "We keep sheep, and a few cows. My family has always stayed away from the old stone circle. My grandfather said it was there to protect us. I think he was right.",
    "We never joined the chapel. My mother painted a mark over the barn door every spring, a stem with five branches. It keeps those things out. I've seen it work.",
  ],
  shopkeeper: [
    "I ran the store and the telephone exchange. I heard everyone's business. Late at night there was sometimes an extra person on the line. It never spoke. It only breathed.",
    "The chapel families paid me in odd pale gold. I took it, and I didn't ask where it came from. I wish I had asked.",
  ],
  teacher: [
    "I taught every child on the island. The chapel children were bright and polite. They used to draw pictures of the harbour as it looks from under the water.",
    "I came here to write a history of the island. The oldest letters all say the same thing. Leave the stone circle alone.",
  ],
  constable: [
    "I had a badge, a bicycle and a telephone. On certain nights the chapel would send me to the far end of the island. They always said a boat was stolen. They wanted me out of the way.",
    "I wrote eleven reports to the mainland about the chapel. Nobody ever came. After that I stopped writing.",
  ],
  lighthouse_keeper: [
    "I kept the light for sixteen years. Some nights I saw other lights, out past the reef, answering mine. There's nothing out there but water. I wrote them all down.",
    "The Coast Guard put in a machine to do my job. I stayed anyway. A light needs somebody to look after it.",
  ],
  publican: [
    "I ran the tavern for fifteen years. Chapel people came in, but they never drank anything except salt water. I kept a jug of it for them. I told myself it was a custom.",
    "People tell a barman everything. I knew the chapel was planning something for October. I thought it was a festival.",
  ],
  drifter: [
    "I travel around and take whatever work there is. The chapel gave me a bed and hot meals. Then they asked if I had any family who would miss me. I should have left that day.",
    "I was going to stay for one week. Then the fog came, and the ferry stopped. I don't know these people, but I want to get off this island alive.",
  ],
  ex_cultist: [
    "I was born into the chapel. We took three oaths when we grew up. The first was to keep secrets. The second was to help. The third was to marry one of the sea people. I refused that one.",
    "My grandfather lived in a locked room upstairs. He was turning into something that belongs in the sea. We were told it was an honour. I ran away because it was going to happen to me.",
  ],
};

/** "Ask what happened to the island." by trade; each an eyewitness of the night or its aftermath. {ritual} {hierophant} */
export const FOG_ACCOUNTS: Record<SurvivorProfession, readonly string[]> = {
  fisher: ["On the nineteenth of October the chapel people held a ceremony at {ritual}. That same hour the tide went out and didn't stop. I saw lights moving on the bare reef. Then the fog rolled in, and it has never left."],
  doctor: ["The fog came after the chapel's ceremony, on the nineteenth of October. Within four days I had eleven patients. Their skin was peeling and their eyes wouldn't close. After a week they walked into the sea. Those are the Changed."],
  mechanic: ["It was the night of the chapel's ceremony. Every engine on the island started by itself. They ran for one minute and stopped together. When I went outside, the fog was already here."],
  priest: ["The chapel held a ceremony at {ritual} on the nineteenth of October. I heard them singing. Then something else joined in, from very far away. The fog came down straight afterwards."],
  farmer: ["Two hundred people climbed up to {ritual} that night with lanterns. There was a flash, bright as noon. My whole flock walked down to the sea and drowned. By morning the fog was everywhere."],
  shopkeeper: ["I was at the telephone exchange that night. Every line lit up at once, even houses that had no telephone. A voice was reading out names. One of them was yours. Then the fog came."],
  teacher: ["I was marking schoolwork when it happened. There was a flash from the direction of {ritual}. The next thing I knew it was two days later, and I was outdoors. The village was empty and full of fog."],
  constable: ["The chapel asked me to stay away from {ritual} that night, and I did. I'm ashamed of that. Two hundred people went up. I heard singing, then nothing. About thirty came down again, and they weren't right."],
  lighthouse_keeper: ["I was watching from the lighthouse. The beam bent towards {ritual}, as if something was pulling it. Then the lamp went out. The fog came in, and I haven't been able to get back there since."],
  publican: ["I had two customers that night. At two in the morning they both stood up and walked out without their coats. I've seen them since, down on the shore. They have gills now."],
  drifter: ["The chapel invited me to their ceremony. I saw my name on a card at the front, beside the altar, and I ran. I was half a mile away when the sky lit up. After that there was only fog."],
  ex_cultist: ["The chapel people were trying to open a gate. {hierophant}, our leader, called on something from outside this world. Your uncle was hiding in the crowd. He had done something to spoil it, and I never found out what. The gate jammed half open. The fog comes out of it."],
};

// ---------------------------------------------------------------------------
// The uncle
// ---------------------------------------------------------------------------

/** "Ask about my uncle", from those who knew him, then from those who did not. */
export const UNCLE_MEMORIES = [
  "Your uncle was a scholar. He studied the chapel for thirty years, and he wrote everything down. If you want answers, search his desk.",
  "Your uncle measured the stone circle every evening. I asked him why. He said he was checking that it was still working. He thought it was the only thing protecting us.",
  "The chapel asked your uncle to join them twice. He said no the first time. The second time he pretended to think about it, so that he could spy on them.",
  "Your uncle never let anyone take his photograph after he turned fifty. He was afraid of changing, like the rest of his family. He covered every mirror in the house.",
  "Your uncle told me the chapel had it backwards. They owned four pieces of green stone, and they believed it was a key. He said it was a lock.",
  "Your uncle used to get parcels from the university at Arkham. They were old books about the chapel's religion. He read them all night, and he looked worse every time.",
  "Your uncle talked about you often. He was glad your mother took you away from here. He was afraid the chapel would find a way to bring you back.",
] as const;

export const UNCLE_BY_REPUTATION = [
  "I didn't know your uncle well. He came from a chapel family, but he never joined them. They were afraid of him, I think.",
  "I only knew your uncle by his mail. He got a lot of parcels from the university library at Arkham.",
  "Your uncle and I only said good morning. I know he paid all his bills in the last week, a year ahead. I think he knew he was going to die.",
] as const;

// ---------------------------------------------------------------------------
// The Third Oath
// ---------------------------------------------------------------------------

/**
 * What the survivors know of the Third Oath, in the order it comes out. The whole
 * island tells one story between them: whoever is asked gives the next piece.
 */
export const CULT_LORE: readonly { title: string; minimumTrust: number; spoken: string; journal: string }[] = [
  {
    title: 'The chapel people', minimumTrust: 0,
    spoken: "The Third Oath is what the chapel people call themselves. They came here by boat in the winter of 1928, from a town called Innsmouth. The government had raided the place. We thought they were only poor families, so we took them in.",
    journal: "The chapel people call themselves the Third Oath. They came here in 1928 from Innsmouth, a town the government raided. The newspapers said it was about bootlegging. Everyone I ask says they kept to themselves, as if that explained it, or excused it.",
  },
  {
    title: 'The Esoteric Order of Dagon', minimumTrust: 15,
    spoken: "In Innsmouth their church was called the Esoteric Order of Dagon. A sea captain named Marsh started it. He made a bargain with creatures that live under the sea. They gave the town fish and gold. The town gave them people.",
    journal: "Before it was the Third Oath it was the Esoteric Order of Dagon, founded by Captain Obed Marsh in Innsmouth in 1846. He traded with the creatures under Devil Reef, which the islanders call the Deep Ones. Fish and gold came up. People went down.",
  },
  {
    title: 'Three oaths', minimumTrust: 25,
    spoken: "Members swear three oaths. The first is to keep quiet. The second is to help. The third is to marry one of the Deep Ones, the sea people. Their children look normal until they're about forty. Then they change, and they go to live in the sea.",
    journal: "There are three oaths: silence, service, and marriage to one of the Deep Ones. The children look like anyone else until middle age. Then the eyes change, then the throat, and in the end they go into the sea and do not die. I wrote that down as a figure of speech, and was told it is not one.",
  },
  {
    title: 'The gate', minimumTrust: 35,
    spoken: "{hierophant} was their leader, the Hierophant. He was tired of waiting for people to change one by one. He found a spell in an old book, and he used it at {ritual}. He tried to open a gate and join this island to the city under the sea. It opened halfway and stuck.",
    journal: "{hierophant} meant to open a gate at {ritual}, using pages copied from the Necronomicon, and to call by name on the thing that stands behind every gate: Yog-Sothoth. It stuck half open. The fog comes through the gap. So does the change that has taken so many people here.",
  },
  {
    title: 'The four Keys', minimumTrust: 45,
    spoken: "The chapel had four pieces of green stone. They called them the Keys, and they used them in the ceremony. Your uncle said they were really a seal, broken in four. Put together the right way, it closes the gate. The pieces were scattered that night when everyone ran.",
    journal: "The Order had four pieces of grey-green stone and called them the Keys. My uncle believed they are one broken seal, carved with the Elder Sign. Laid the wrong way, as the chapel laid it, it opens the gate. Laid the right way, it shuts it. The four families carried the pieces off when they ran.",
  },
  {
    title: 'Why you', minimumTrust: 60,
    spoken: "I should tell you why they wanted you here. Your mother came from a chapel family. She was supposed to swear the third oath, but she ran away with you instead. The seal only works for someone with that blood. Your uncle knew it, and so did they.",
    journal: "My mother was born into the Third Oath. She was to be married to the sea at nineteen, and took the ferry instead, with me. The seal must be laid by someone of that blood. That is why my uncle needed me, and why they did. I have been looking at my eyes in the glass. I believe that I blinked.",
  },
];

/** Once the shared story has been told out. */
export const CULT_NOTHING_MORE = [
  "I've told you everything I know about the chapel. The rest will be in your uncle's papers.",
  "You know as much as I do now.",
] as const;

export const CULT_NEEDS_TRUST = [
  "There's more to tell, but I don't know you well enough yet. Help me with something first, and then we'll talk.",
  "I'd need to trust you more before I say the rest. People have died for talking about it.",
] as const;

/** A former chapel member explains the hymn, and where to look for the order of the stones. */
export const HYMN_ORDER_ANSWERS = [
  "Our hymn has five verses, and each verse has a sign. Those same five signs are cut into the stones at {stones}. {uncle} worked out that touching them in the right order wakes the circle. I only learned the tune. The signs are written down in the chapel, the lighthouse, the wreck and the marsh. Your uncle had the first one.",
] as const;

/** The person who sent the funeral notice owns up. */
export const NOTICE_CONFESSIONS = [
  "I sent you the funeral notice. {uncle} gave me your address and asked me to post it after he died. He said you were the only one who could close the gate. I'm sorry. I should have told you what you were coming to.",
  "It was me. I wrote to you. {uncle} made me promise, and I kept the promise. I nearly burned the letter instead. You might have been safe if I had, but the rest of us would have had no chance.",
] as const;

/** For people with an Order surname, about the change in themselves. */
export const BLOOD_ANSWERS = [
  "Yes, my family came from Innsmouth. I have their blood, so the fog is changing me faster than most. My hands have started already. It doesn't hurt. If I begin to say 'we' instead of 'I', please stop me.",
  "My grandmother changed and went into the sea in 1951. Last week she came back and stood under my window. She looked thirty years old. She was always kind to me. That's why it's so hard to keep the window shut.",
  "Marsh, Waite, Gilman and Eliot. Those are the four Innsmouth families, and I'm one of them. It means I may change one day. So may you. Your mother was one of us.",
] as const;

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

/** "Ask about places to search": what each kind of place is known for. {site} {where}. */
export const SITE_DESCRIPTIONS: Record<SiteKind, readonly string[]> = {
  ferry_dock: ["The ferry landing is {where}. That's {site}, where you came in. The boat won't come back unless someone calls it."],
  village: ["The village is {where}. It's called {site}. There's a shop, a tavern and a lot of empty houses to search. The Changed walk the main street, so use the back lanes."],
  family_home: ["Your uncle's house is {where}. It has strong doors. You should use it."],
  church: ["The chapel is {where}. It's called {site}. The Third Oath held their services there. There's a crypt underneath, and both doors are locked."],
  cemetery: ["The cemetery is {where}. It's called {site}. Be careful there. Ghouls live in tunnels under the graves. They eat the dead, and lately they've been less fussy."],
  lighthouse: ["The lighthouse is {where}. It's called {site}. If you could light the lamp, I think it would thin the fog. The generator needs fuel and a fuse."],
  ritual_site: ["The place where it happened is {where}. It's called {site}. Don't go there until you know how to close the gate."],
  farm: ["There's a farm {where}, called {site}. They kept plenty of food and a gun. Check the cellar."],
  cabin: ["There's a cabin in the woods {where}, called {site}. It's off the road, so it probably hasn't been searched."],
  radio_tower: ["The radio station is {where}. It's called {site}. It could reach the mainland if someone got it running. It needs power and a spare part. A radio set takes electronics and wire. Look for them there, and in the village shop."],
  shipwreck: ["There's a wrecked ship {where}. We call it {site}. There may be useful cargo aboard. The crew are still there too, and they've changed."],
  quarry: ["There's an old quarry {where}, called {site}. You can find tools and scrap metal there."],
  fishing_camp: ["The fishing camp is {where}. It's called {site}. Look there for rope, salt and lamp oil."],
  standing_stones: ["The old stone circle is {where}. It's called {site}. It was here before any of us. Five of the stones have signs on them. {uncle} said it protects the island."],
  campsite: ["Some university people had a camp {where}, at {site}. They vanished in September. Their supplies are still there."],
  marsh_shrine: ["There's a shrine in the marsh {where}, called {site}. The chapel left offerings there. Something in the reeds copies your voice. Salt and a candle will shut the shrine down."],
};

export const NO_MORE_SITES = [
  "I've told you about every place I know near here. Someone else might know more.",
  "I don't know anywhere else worth searching. Try asking the others.",
] as const;

// ---------------------------------------------------------------------------
// Gifts and trade
// ---------------------------------------------------------------------------

/** Reactions to a present: something they wanted, and something merely kind. {item} {Item} */
export const GIFT_LOVED = [
  "For me? I've been wanting this for weeks. Thank you.",
  "Oh, that's wonderful. I won't forget this.",
] as const;
export const GIFT_ACCEPTED = [
  "Thank you. I can use this.",
  "That's kind of you. You could have kept it for yourself.",
] as const;
/** For Innsmouth gold and other things nobody honest wants. */
export const GIFT_UNEASY = [
  "Please put that away. That's chapel gold. I don't want it near me.",
] as const;

/** Said while the player looks through a longer list of things to say. */
export const TOPICS_QUESTION = "What do you want to know?";
export const GOODS_QUESTION = "What have you got?";
export const COMPANY_QUESTION = "What do you want me to do?";

export const GIFT_QUESTION = "What did you bring?";
export const TRADE_OPENERS = [
  "Money is no use now, but I'll swap goods. Here's what I can spare today.",
  "Let's trade. These are the things I can offer.",
] as const;
export const TRADE_DONE = ["Done. That's a fair trade.", "Good. We both needed that."] as const;
export const TRADE_NOTHING = [
  "You don't have anything I need right now. Come back when you've found more.",
  "I've nothing left to trade today. Try me tomorrow.",
] as const;

// ---------------------------------------------------------------------------
// Company and work
// ---------------------------------------------------------------------------

export const INVITE_ACCEPTED = [
  "Yes. I'd like that. I'll pack my things and walk over to {house}. I'll work for my keep.",
  "Thank you. I didn't want to spend another night here alone. I'll meet you at {house}.",
] as const;
export const FOLLOW_ACCEPTED = [
  "All right, I'll come with you. You lead, and I'll stay close.",
  "Yes, I'll come. It's safer with two of us.",
] as const;
export const WAIT_ACCEPTED = ["I'll wait here. Come back for me.", "All right. I'll stay put until you get back."] as const;
export const GO_HOME_ACCEPTED = ["I'll go back to the house. See you there.", "All right. I'll see you at home."] as const;

export const JOB_QUESTION = "What would you like me to do?";
export const JOB_ACCEPTED: Record<SurvivorJob, readonly string[]> = {
  idle: ["Thank you. I could use the rest."],
  guard: ["I'll keep watch at night. If anything comes, I'll wake everyone."],
  scavenge: ["I'll search the empty houses and bring back what I find. I'll be home before dark."],
  garden: ["I'll look after the garden. We'll have food from it in a few days."],
  tinker: ["I'll repair whatever is broken, and make what I can from the scrap."],
  nurse: ["I'll look after anyone who is hurt or sick."],
};

/** Residents, asked how things are at the house: high, middling and low spirits. */
export const MOOD_ANSWERS = {
  high: ["Things are good. Someone laughed at breakfast, and nobody jumped.", "It's a good house. I feel safe here, most of the time."],
  middling: ["We're managing. More food would help, and a quiet night.", "We're all tired, but we get along."],
  low: ["Not well. People are hungry and frightened, and I've thought about leaving.", "I'm close to giving up. We need food, and we need a few nights without an attack."],
} as const;

// ---------------------------------------------------------------------------
// Sickness of body and mind
// ---------------------------------------------------------------------------

export const ILL_ANSWERS = [
  "I'm sick. It's the fever that comes with the fog. Medicine would stop it. Without it, I'll be in bed for days.",
  "My throat burns, and I keep wanting salt water. Please find me some medicine. I'm frightened of what happens if this goes on.",
] as const;
export const ILL_CURED = ["It stings, but I can feel it working. Thank you. You may have saved my life."] as const;

/** When the player's own mind is going, people notice. */
export const PLAYER_LOOKS_WRONG = [
  "You don't look well. You haven't blinked since you came in. You need to rest.",
  "You were humming the chapel's hymn just now. Did you know that? Please get some sleep.",
  "You said 'we' just now, when you meant yourself. Sit down for a while. Have something warm to drink.",
] as const;

// ---------------------------------------------------------------------------
// The notice and the pieces
// ---------------------------------------------------------------------------

/** "Ask who sent the funeral notice." From those who did not, and from the one who did but will not say so yet. */
export const NOTICE_DENIALS = [
  "I didn't send it. It must have been a friend of your uncle's. Ask the others.",
  "It wasn't me. I would have told you to stay at home.",
] as const;
export const NOTICE_EVASIONS = [
  "I can't talk about that yet. Ask me again when we know each other better.",
  "Why do you want to know? I'm sure whoever sent it meant well. Let's talk about something else.",
] as const;

/** "Ask about the pieces of the seal." {fragmentSite} {where} */
export const FRAGMENT_LEAD_ANSWERS = [
  "I saw a man running with one that night. It was glowing through his coat. He was heading for {fragmentSite}. That's {where}.",
  "One of the chapel families had a hiding place at {fragmentSite}, {where}. I'd look there.",
] as const;
export const NO_FRAGMENT_LEADS = [
  "I'm sorry, I don't know where they went. Your uncle's papers might say.",
] as const;

/** When the person spoken to is not there. */
export const CLOSED_DOOR = "There is no one here.";

/** Spoken by a resident when found. */
export const COMING_HOME = "Take me back to the house, please.";

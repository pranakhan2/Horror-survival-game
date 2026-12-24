/**
 * Every written line of the generated quests. The mechanics that go with each
 * entry are in src/sim/story/quests/templates.ts.
 *
 * `description`, `done` and `failed` are the player's journal; the rest are spoken
 * by the giver. An offer always says what is wanted, where it is, any time limit, and
 * what the player gets. Slots: the giver as {giver} {he} {him} {his} {He} {His}; a second
 * person as {other} {otherHe} {otherHim} {otherHis}; {site} {where} {item} {count}
 * {creatures} {creatureNote} {structure} {reward} {deadline}; and the world slots.
 */
import type { ItemId, MonsterKind } from '../ids';

export interface QuestText {
  titles: readonly string[];
  description: readonly string[];
  offer: readonly string[];
  accept: string;
  decline: string;
  remind: string;
  thanks: readonly string[];
  done: string;
  failed: string;
}

export const QUEST_TEMPLATE_IDS = [
  'fetch_medicine', 'missing_alive', 'missing_dead', 'clear_site', 'old_home_keepsake', 'sealed_letter',
  'scout_site', 'gather_materials', 'cleanse_shrine', 'escort', 'constables_revolver', 'light_in_window',
  'raise_structure', 'hunt_creatures', 'sit_up', 'visit_grave', 'boarded_house', 'boards_for_windows',
] as const;
export type QuestTemplateId = (typeof QUEST_TEMPLATE_IDS)[number];

/** Plural names for creatures in prose. */
export const CREATURE_PLURALS: Record<MonsterKind, string> = {
  fogwalker: 'the Changed', thrall: 'the Acolytes', gaunt_hound: 'the Ghouls', mire_lurker: 'the Shoggoth-spawn',
  whisperer: 'the Colours', tide_horror: 'the Deep Ones', unraveled: 'the Unravelled',
};

/** A sentence that tells someone who has never met them what they are. */
export const CREATURE_NOTES: Record<MonsterKind, string> = {
  fogwalker: "The Changed were islanders once. The fog did that to them.",
  thrall: "Acolytes are the chapel people in green robes. They're still trying to finish the ceremony.",
  gaunt_hound: "Ghouls look like big dogs, until they stand up.",
  mire_lurker: "Shoggoth-spawn are black things that hide in the marsh and copy voices.",
  whisperer: "Colours are drifting lights. They hurt your mind before they hurt your body.",
  tide_horror: "Deep Ones are the sea people. They're bigger than a man.",
  unraveled: "The Unravelled used to be the chapel's leader.",
};

/** Rewards and goods as people name them aloud. Anything not listed goes by its ordinary name. */
export const SPOKEN_GOODS: Partial<Record<ItemId, string>> = {
  tea_tin: 'a tin of tea', whiskey: 'a bottle of whiskey', revolver_rounds: 'some revolver rounds', shotgun_shells: 'some shotgun shells',
  first_aid_kit: 'a first-aid kit', preserves: 'some preserves', candle: 'some candles', matches: 'a box of matches',
  batteries: 'some batteries', canned_food: 'some canned food', bandage: 'some bandages', salt_ward: 'an Elder Sign ward',
  laudanum: 'a bottle of laudanum', lamp_oil: 'some lamp oil', nails: 'some nails', molotov: 'a couple of fire bottles',
};
/** What people ask to have fetched, and how much of it. */
export const WANTED_GOODS: Partial<Record<ItemId, { name: string; amount: string }>> = {
  scrap_wood: { name: 'scrap wood', amount: 'six pieces' }, cloth: { name: 'cloth', amount: 'four pieces' }, nails: { name: 'nails', amount: 'eight of them' },
  salt: { name: 'salt', amount: 'three bags' }, candle: { name: 'candles', amount: 'three of them' }, lamp_oil: { name: 'lamp oil', amount: 'two cans' },
};

export const QUEST_TEXT: Record<QuestTemplateId, QuestText> = {
  fetch_medicine: {
    titles: ["Bring medicine to {other}"],
    description: ["{other} has the fever that comes with the fog. Medicine will cure it. There should be some at {site}. If I am not back {deadline}, {otherHe} will have to get through it without."],
    offer: ["{other} is sick with the fog fever. Medicine would cure it. There should be some at {site}. That's {where}. Can you bring it back {deadline}? I'll give you {reward} for your trouble."],
    accept: "Thank you. Please hurry. I'll look after {otherHim} until you're back.",
    decline: "I understand. We'll do what we can for {otherHim} here.",
    remind: "We still need the medicine. There should be some at {site}.",
    thanks: ["You found it! Thank you. {other} should be on {otherHis} feet by tomorrow."],
    done: "The medicine worked. {other} is out of danger.",
    failed: "I did not bring the medicine in time. {other} had to face the fever without it.",
  },
  missing_alive: {
    titles: ["Find {other}"],
    description: ["{giver} asked me to look for {other}, who went to {site} and has not come back. {giver} thinks {otherHe} is still alive."],
    offer: ["My friend {other} went to {site} two days ago and hasn't come back. That's {where}. Will you look for {otherHim}? If you find {otherHim}, come and tell me. I'll give you {reward}."],
    accept: "Thank you. {other} will be hiding, so go close and speak calmly.",
    decline: "All right. I'll keep hoping {otherHe} finds the way back.",
    remind: "{other} went to {site}. Please look around there.",
    thanks: ["{other} is alive? Oh, thank God. I'd nearly given up. Here, take this. You've earned it."],
    done: "I found {other} near {site}, frightened but unhurt. {giver} cried when I said so.",
    failed: "It is too late to help {other} now. I wish I had gone sooner.",
  },
  missing_dead: {
    titles: ["{other}'s pin"],
    description: ["{giver}'s friend {other} died at {site}. {giver} would like {otherHis} gold pin to bury, since {he} cannot bury {otherHim}."],
    offer: ["My friend {other} died at {site}. That's {where}. {other} always wore a small gold pin. Will you find the body and bring me the pin? I want something to bury. I'll give you {reward}."],
    accept: "Thank you. The pin is pale gold. You can't mistake it.",
    decline: "I understand. It was a lot to ask.",
    remind: "{other}'s body is at {site}. I'd like the gold pin, if it's still there.",
    thanks: ["That's {other}'s pin. Thank you. I can say goodbye properly now. Please take this."],
    done: "I brought {other}'s pin to {giver}. We buried it together behind a wall, with salt on top.",
    failed: "{giver} will never get {other}'s pin now.",
  },
  clear_site: {
    titles: ["Trouble at {site}"],
    description: ["{giver} says {creatures} have taken over {site}. {He} asked me to kill {count} of them, so that people can use the place again. {creatureNote}"],
    offer: ["{creatures} have taken over {site}. That's {where}. {creatureNote} Nobody can get past them. Will you kill {count} of them? I'll give you {reward}."],
    accept: "Good. Take a light and a weapon, and don't let them surround you.",
    decline: "I don't blame you. We'll keep away from there.",
    remind: "{site} still isn't safe. I asked you to kill {count} of {creatures} there.",
    thanks: ["It's quiet over there now. I can hear the difference. Thank you. This is for you."],
    done: "{site} is clear. One of the dead still had a wristwatch on, and it was still running.",
    failed: "I never did clear {site}. People will have to go the long way round.",
  },
  old_home_keepsake: {
    titles: ["{giver}'s family pin"],
    description: ["{giver} left a gold pin behind at {site}. It was {his} mother's, and it is the only thing of hers {he} has."],
    offer: ["I left my mother's gold pin behind when I ran. It's at {site}. That's {where}. It's all I have of hers. Will you bring it to me? I'll give you {reward}."],
    accept: "Thank you so much. It should still be in the furniture there.",
    decline: "That's all right. It's only a pin.",
    remind: "My mother's pin is still at {site}. I'd love to have it back.",
    thanks: ["That's it. That's hers. I was starting to forget her face. Thank you. Take this, please."],
    done: "I brought {giver} the pin. {He} told me all about {his} mother, and did not forget anything.",
    failed: "{giver}'s pin will have to stay where it is.",
  },
  sealed_letter: {
    titles: ["A letter for {other}"],
    description: ["{giver} gave me a sealed letter to take to {other} at {site}. {He} says it is an apology, and long overdue."],
    offer: ["Will you take a letter to {other}? You'll find {otherHim} at {site}. That's {where}. It's an apology, and I can't get there myself. I've sent {reward} along with it, for your trouble."],
    accept: "Here it is. Please keep it dry.",
    decline: "All right. I'll hold on to it for now.",
    remind: "You still have my letter. {other} is at {site}.",
    thanks: ["A letter for me? I know that handwriting. Well. I never thought I'd hear that. Thank you for bringing it."],
    done: "I delivered {giver}'s letter. {other} read it twice, and laughed, and wiped {otherHis} eyes.",
    failed: "The letter cannot be delivered now. I have not opened it.",
  },
  scout_site: {
    titles: ["Look at {site}"],
    description: ["{giver} wants to know what has happened at {site}. I am to go there, look round, and come back and tell {him}."],
    offer: ["I need to know what's happened at {site}. That's {where}. Will you go there, have a look, and come back and tell me? You needn't fight anything. I'll give you {reward}."],
    accept: "Thank you. Just look, and get out again.",
    decline: "All right. I'll have to keep wondering.",
    remind: "Have you been to {site} yet? I still want to know what's there.",
    thanks: ["So that's how it is. Thank you. It's better to know. Here, this is for you."],
    done: "I told {giver} what I saw at {site}. {He} had feared worse.",
    failed: "{giver} no longer needs to know about {site}.",
  },
  gather_materials: {
    titles: ["{Item} for {giver}"],
    description: ["{giver} needs {item} ({count}) to repair {his} shelter before the next bad night."],
    offer: ["I need to mend my shelter before another bad night. Will you bring me some {item}? I need {count}. Any condition will do. I'll give you {reward} for it."],
    accept: "Thank you. You'll find that sort of thing in sheds and empty houses.",
    decline: "All right. I'll make do.",
    remind: "I still need the {item}. {count} will be enough.",
    thanks: ["That's just what I needed. I can finish the repairs tonight. Here you are."],
    done: "I took {giver} the {item}, and helped with the repairs. There was something breathing on the other side of the wall. There is a board over it now.",
    failed: "{giver} does not need the {item} any more.",
  },
  cleanse_shrine: {
    titles: ["The shrine at {site}"],
    description: ["There is a chapel shrine at {site}. It draws creatures to the marsh. {giver} gave me salt and a candle to shut it down."],
    offer: ["There's a chapel shrine at {site}. That's {where}. It draws those creatures to us. Will you shut it down? Put salt and a candle on it. I'll give you both now, and {reward} afterwards."],
    accept: "Here's the salt and the candle. Go in daylight, and don't take anything from the bowl.",
    decline: "I can't blame you. It's a bad place.",
    remind: "The shrine at {site} is still working. Use the salt and the candle on it.",
    thanks: ["I felt it stop. It was like a noise I'd got used to. Thank you. Take this."],
    done: "I shut down the shrine at {site}. As the candle went out, something in the reeds said 'thank you' in my voice.",
    failed: "The shrine at {site} is still in use. Someone has filled the bowl again.",
  },
  escort: {
    titles: ["Walk {giver} to {site}"],
    description: ["{giver} wants to go to {site}, and is afraid to go alone. I said I would walk with {him}."],
    offer: ["I want to go to {site}. That's {where}. Someone I loved died there, and I want to say goodbye. I'm afraid to go by myself. Will you walk with me? I'll give you {reward}."],
    accept: "Thank you. I'm ready now. You lead, and I'll follow.",
    decline: "Another day, then.",
    remind: "I'd still like to go to {site}. I need you to walk with me.",
    thanks: ["I've said what I came to say. Thank you for bringing me. I'll stay here for a while. Please take this."],
    done: "I walked {giver} to {site}. {He} spoke for a minute to an empty patch of ground, and looked better afterwards.",
    failed: "{giver} and I never made that walk.",
  },
  constables_revolver: {
    titles: ["The police revolver"],
    description: ["There is a police revolver locked away at {site}. {giver} thinks that I should have it."],
    offer: ["There's a police revolver at {site}. That's {where}. It was locked away the night of the ceremony. You should have it. Go and find it, then come back, and I'll give you {reward}."],
    accept: "Good. It's a sound gun, but it shoots a little to the left.",
    decline: "Leave it there, then. It's your choice.",
    remind: "The revolver is still at {site}, locked away.",
    thanks: ["You found it. Good. Keep it. These will go with it."],
    done: "I have the constable's revolver. I hope I never need it.",
    failed: "The revolver can stay where it is.",
  },
  light_in_window: {
    titles: ["The light at {site}"],
    description: ["{giver} has seen a lamp in a window at {site} on three nights running. {He} thinks somebody may be alive there. I said I would look."],
    offer: ["For three nights I've seen a lamp in a window at {site}. That's {where}. Somebody might be alive there. Will you go and look, and come back and tell me? I'll give you {reward}."],
    accept: "Thank you. Be careful. It may not be a person.",
    decline: "I don't blame you. I don't like it either.",
    remind: "The light was there again last night, at {site}. Did you go and look?",
    thanks: ["Nobody there? Then who lit the lamp? No, don't answer that. Thank you for going. Here."],
    done: "There was no lamp at {site}, and nobody to light one. The window {giver} described has no floor behind it.",
    failed: "I never went to look at the light at {site}. It has stopped now.",
  },
  raise_structure: {
    titles: ["Build {structure}"],
    description: ["{giver} thinks we should build {structure} at the house. {He} is probably right."],
    offer: ["I've been thinking about the house. We should build {structure} next. If you bring the materials and build it, I'll give you {reward}."],
    accept: "Good. I'll help you hold it straight.",
    decline: "All right. Maybe later.",
    remind: "We still need to build {structure}.",
    thanks: ["Look at that. We made something. Thank you. These were left over."],
    done: "It is built. We all went outside to look at it, one after another.",
    failed: "{giver}'s plan for the yard will not be carried out now.",
  },
  hunt_creatures: {
    titles: ["Hunt {creatures}"],
    description: ["{giver} asked me to kill {count} of {creatures}, anywhere on the island, so that there are fewer of them near us. {creatureNote}"],
    offer: ["There are too many of {creatures} on the island. {creatureNote} Will you kill {count} of them? It doesn't matter where. I'll give you {reward}."],
    accept: "Thank you. Fight them one at a time, if you can.",
    decline: "I understand. It's an ugly job.",
    remind: "I asked you to kill {count} of {creatures}. Anywhere on the island will do.",
    thanks: ["That's a few less of them. I'll sleep better. This is for you."],
    done: "I killed {count} of them for {giver}. It did not feel the way {he} had hoped.",
    failed: "I will not be doing {giver}'s hunting now.",
  },
  sit_up: {
    titles: ["Stay alive until morning"],
    description: ["{giver} dreamed that I walked into the sea. {He} asked me to stay alive until morning, and then come and say so."],
    offer: ["I had a dream about you. You walked into the sea. Please do one thing for me. Stay safe until morning, then come back and show me you're alive. I'll have {reward} ready for you."],
    accept: "Thank you. Bar the door tonight, and I'll see you in the morning.",
    decline: "No, of course. It was only a dream.",
    remind: "It isn't morning yet. Come and see me after sunrise.",
    thanks: ["You're alive! I know it was silly. I was up half the night worrying. Here, sit down and have this."],
    done: "I was still here in the morning, and I went and said so. {giver} pretended not to have been worried.",
    failed: "I had promised to see {giver} in the morning. {He} was not there to see.",
  },
  visit_grave: {
    titles: ["{giver}'s apology"],
    description: ["{giver} did not go to my uncle's funeral, and is ashamed of it. {He} asked me to visit the grave at {site} and tell him {he} is sorry."],
    offer: ["I didn't go to your uncle's funeral. I was afraid. He's buried at {site}. That's {where}. Will you visit his grave and tell him I'm sorry? Then come and tell me it's undisturbed. I'll give you {reward}."],
    accept: "Thank you. He's buried a little apart from the others.",
    decline: "I understand. It's your family, after all.",
    remind: "Your uncle's grave is at {site}. Please tell him I'm sorry.",
    thanks: ["And the grave is undisturbed? Good. That matters, here. Thank you. Have a drink on me."],
    done: "I passed on {giver}'s apology to my uncle. Nobody has touched the grave.",
    failed: "{giver} will have to make {his} own apology to my uncle.",
  },
  boarded_house: {
    titles: ["The boarded house"],
    description: ["{giver} thinks {other} is alive inside a boarded-up house at {site}, and too frightened to answer the door. I am to go in and talk to {otherHim}."],
    offer: ["There's a boarded-up house at {site}. That's {where}. I think {other} is hiding inside. {other} won't answer me. Will you go in and see if {otherHe} is all right? Then come and tell me. I'll give you {reward}."],
    accept: "Thank you. Knock four times, so {otherHe} knows you're a person.",
    decline: "All right. I'll try again myself.",
    remind: "{other} should be in the boarded house at {site}. Go inside and talk to {otherHim}.",
    thanks: ["{other} is alive! That's the best news I've had in weeks. Here, take these."],
    done: "{other} was behind the boards at {site}, sitting in the dark with a hammer. {otherHe} believed I was real because I tripped on the step and swore.",
    failed: "Nobody opened the boarded house at {site} in time.",
  },
  boards_for_windows: {
    titles: ["Boards for {giver}'s windows"],
    description: ["{giver} wants to board up {his} windows. {He} needs wood and nails, six of each."],
    offer: ["I want to board up my windows, but I've nothing to do it with. Will you bring me six pieces of wood and six nails? Something stands outside at night and looks in. I'll give you {reward}."],
    accept: "Thank you. I'll nail them up as soon as you bring them.",
    decline: "All right. I'll hang up blankets for now.",
    remind: "I still need six pieces of wood and six nails for the windows.",
    thanks: ["That's all of it. Now nothing can look in at me. Thank you. Please take this."],
    done: "{giver}'s windows are boarded up. {He} put {his} hand flat on the wood, and something on the outside did the same.",
    failed: "{giver} never got the boards.",
  },
};

/** How a survivor who has nothing to ask puts it. */
export const NOTHING_NEEDED = [
  "I don't need anything just now, thank you. Ask me again later.",
  "Not today. I'll tell you if that changes.",
] as const;

/** Objective lines shown in the quest list. */
export const OBJECTIVE_TEXT = {
  searchAt: "Search the {container} at {site}",
  deliver: "Take {item} to {other}",
  boarded: "Go into the boarded house at {site} and talk to {other}",
  bringTo: "Bring {item} to {giver}",
  report: "Go back and talk to {giver}",
  find: "Find {other} near {site}",
  clear: "Kill {count} of {creatures} at {site}",
  hunt: "Kill {count} of {creatures}, anywhere on the island",
  reach: "Go to {site}",
  gather: "Find {item}",
  cleanse: "Shut down the shrine at {site}",
  walk: "Walk with {giver} to {site}",
  build: "Build {structure} at the house",
  survive: "Stay alive until morning",
  grave: "Visit your uncle's grave at {site}",
} as const;

/** The search for a member of the household who has walked out into the fog. */
export const MISSING_RESIDENT_TEXT = {
  title: "Find {first}",
  description: "{name} walked out of the house in the night, towards {site}, {where}. I have to find {him} {deadline}, before the fog changes {him}.",
  objective: "Find {first} near {site}",
  done: "I found {first} at {site}, sitting and listening to the sea. {He} came home with me.",
  failed: "I did not find {first} in time. There were wet footprints on the step this morning. They stopped at the mat, as {his} always did.",
} as const;

/** What is found by going to see about the light in the window. */
export const LIGHT_IN_WINDOW_SCARE = {
  title: "Nobody home",
  text: "There is no lamp at {site}. The window is only a hole, twelve feet up, and the floor behind it fell in years ago. Then, above you, where there is nothing to stand on, somebody takes off one shoe, and then the other.",
} as const;

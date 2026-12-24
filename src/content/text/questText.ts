/**
 * Every written line of the generated quests. The mechanics that go with each
 * entry are in src/sim/story/quests/templates.ts.
 *
 * `description`, `done` and `failed` are the player's journal; the rest are spoken
 * by the giver. Slots: the giver as {giver} {he} {him} {his} {He} {His}; a second
 * person as {other} {otherHe} {otherHim} {otherHis}; {site} {where} {item} {count}
 * {creatures} {structure}; and the world slots.
 */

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

export const QUEST_TEXT: Record<QuestTemplateId, QuestText> = {
  fetch_medicine: {
    titles: ["Something for the throat", "A cardboard tray, a tidy hand"],
    description: [
      "{other} is ill. The skin at {otherHis} throat has begun to lift and {otherHe} has asked twice for salt water. Medicine slows it. There was a proper dispensary cabinet at {site}, {where}. I do not think we have long.",
    ],
    offer: [
      "It's {other}. It's the fever, the one that isn't a fever. I've seen where it goes if it's let. There's medicine that slows it. They'd some put by at {site}, {where}. A day, I'd say. A day and a half, before {otherHe} stops wanting it.",
    ],
    accept: "Bless you. Go quickly. And if {otherHe} tells you when you're back that {otherHe} feels wonderful, give it to {otherHim} anyway.",
    decline: "No. Well. I'll sit with {otherHim}, then. I'll shut the window on the sea side.",
    remind: "Is there any medicine? {other} was asking what time the tide turns. I told {otherHim} I didn't know.",
    thanks: ["That's it. That's the stuff. Look, the eyes are watering. That's good. You've no idea what a good sign that is, eyes watering."],
    done: "The medicine held. {other} wept for half an hour, from relief or otherwise, and we were all absurdly pleased, since they cannot.",
    failed: "I was too long about it. Nobody at the house reproached me. {other} was not in pain at all by the end. {otherHe} said so, in a voice with water in it, and I would have preferred to be reproached.",
  },
  missing_alive: {
    titles: ["Looking for {other}", "Not among the changed"],
    description: [
      "{giver} has lost {other}, who went out toward {site} and has not come home. {He} has looked for {otherHim} every evening among the figures on the shore, and not found {otherHim} there, and calls this hope. So shall I.",
    ],
    offer: [
      "There's {other}. We were neighbours. {otherHe} went off toward {site}, {where}, and I've watched the tide line for {otherHim} every night since, and {otherHe}'s not there. So {otherHe}'s somewhere. That follows, doesn't it? Would you look?",
    ],
    accept: "Thank you. {otherHe} won't come if you shout. We've all learned not to come when we're called.",
    decline: "No, I see that. I'll go on looking at the shore. It's nearly the same as doing something.",
    remind: "{other} went out by {site}, {where}. If you find {otherHim}, and {otherHe}'s wet, look at the eyes before you take {otherHis} arm.",
    thanks: ["Alive? And talking sense? Say it again, would you, just as you said it. I'd got so I only practised the other one."],
    done: "I found {other} sitting quite still at {site}, being polite to the fog. Told {giver}, who said nothing, and then went and washed {his} face, and then said nothing again.",
    failed: "There is no use looking for {other} any more. I have had to say so to {giver}. {He} thanked me for telling {him} before the tide did.",
  },
  missing_dead: {
    titles: ["What became of {other}", "Something to bury"],
    description: [
      "{giver} does not think {other} is alive, only unaccounted for, and wants something to put in the ground. {otherHe} was last seen at {site}, {where}. {He} asked me to be thorough, and did not look at me as {he} said it.",
    ],
    offer: [
      "I know {other}'s dead. I'm not asking you to tell me otherwise. {otherHe} fell at {site}, {where}, and {otherHe} always wore a little pin, that pale gold, a family thing. The ground here doesn't always keep what it's given. I'd like to bury something that'll stay.",
    ],
    accept: "You'll know it when you see it. {otherHe} was never without it. Say {otherHis} name first, before you put your hand in the pocket. It's only manners.",
    decline: "It was a lot to ask. Forget that I did. I shan't, but you may.",
    remind: "It'd be on {other}, at {site}. Whatever's left to be on.",
    thanks: ["That's {otherHis}. Yes. Oh, it's cold. It's only cold from outdoors, isn't it? It'll warm up. Thank you. I'll do it this afternoon, and I'll do it deep."],
    done: "Took {other}'s keepsake to {giver}. We buried it behind a wall, with a line of salt, and {he} asked me if I knew any hymns, and we agreed after a moment to do without.",
    failed: "There is nobody now to bring {other}'s keepsake to. It seems wrong to put it down, and worse to go on carrying it.",
  },
  clear_site: {
    titles: ["The trouble at {site}", "Company at {site}"],
    description: [
      "{giver} says that {creatures} have the run of {site}, {where}, and that nobody can get by. {He} asked me to deal with {count} of them, and used the word 'deal', as one would of cards.",
    ],
    offer: [
      "It's {site}, {where}. There's things moved in. {creatures}, by what I could make out, and I didn't try to make out much. Somebody'd have to see to it. {count} of them, say, and the rest might take the hint. I don't like to ask. I notice that I'm asking.",
    ],
    accept: "Then take a light and take your time, and if one of them says your name, that's not a reason to stop.",
    decline: "Nor would I. We'll go the long way round, and call it exercise.",
    remind: "{site}'s still not safe. I can hear it from here when the wind drops. It isn't a loud noise, it's just too regular.",
    thanks: ["It's quiet over there. I noticed about an hour ago, and I sat and listened to it like the radio. Thank you. Was it bad? No. Don't say."],
    done: "It is done, at {site}. One of them wore a wristwatch, still going. I have not told {giver} that, because I believe {he} already knew.",
    failed: "I never did clear {site}. We go round it. Give it time and there will be a path, and people will suppose there was always some good reason for the bend.",
  },
  old_home_keepsake: {
    titles: ["Left on the dresser", "A thing from {site}"],
    description: [
      "{giver} left {site} in a hurry and in the wrong shoes, and there is something there {he} cannot stop thinking about: a pin, of that whitish gold, that was {his} mother's. It is of no value, {he} says. {He} said that several times.",
    ],
    offer: [
      "It's foolish. There's a pin I left behind, at {site}, {where}. Pale gold. I know what it is and where it comes from, and I'd still like it. It was my mother's. Only when I try to remember my mother's face lately it's somebody else's, someone with very wide eyes, and I thought if I'd something she had held I could keep her straight.",
    ],
    accept: "Would you? Don't be brave about it. If the door's open and you didn't open it, come straight back and we'll say it was lost.",
    decline: "No, no. You're right. It's only a thing.",
    remind: "It was at {site}. In with the ordinary things, I expect. I packed the clock, you know. I left that and packed the clock.",
    thanks: ["There. Oh, there she is. Brown eyes. I'd have sworn to you they were, and I'm so glad not to have to."],
    done: "Fetched {giver}'s keepsake out of {site}. {He} looked at it for a long while and then told me about {his} mother, in order, like someone checking a list. It was all still there.",
    failed: "{giver}'s keepsake will have to stay where it is. I hope somebody remembers whose it was. I hope it is somebody and not something.",
  },
  sealed_letter: {
    titles: ["A letter for {other}", "By hand"],
    description: [
      "There is no mail now, so I am it. {giver} has given me a sealed letter for {other}, who is at {site}, {where}. {He} has written 'By hand' in the corner and underlined the word hand.",
    ],
    offer: [
      "You get about. I've a letter wants taking to {other}, at {site}, {where}. I've written it four times. Don't read it. Well, you'd have every right to wonder. It isn't anything to do with them. It's only something I should have said in the summer.",
    ],
    accept: "Here. Keep it dry. The ink's not what it was. Nothing's what it was, but I noticed it first in the ink.",
    decline: "I'll keep it by me, then. I'd got used to its being unsaid.",
    remind: "You've my letter still? It's no hurry. It's waited since August. I only find I'm listening for the answer.",
    thanks: ["For me? That's {his} hand, I'd know it anywhere. No, you needn't go. You needn't look away, either. Well. The old fool. All this time. Would you credit it, all this time."],
    done: "Delivered {giver}'s letter. {other} read it twice and laughed, and then folded it small, and has it still in a closed fist. It is the only mail I have seen do any good since I came here.",
    failed: "The letter cannot be delivered now. I have not opened it. I did hold it up to the lamp, and could make out only the word 'sorry', which could have been anybody's.",
  },
  scout_site: {
    titles: ["Have a look at {site}", "What's left of {site}"],
    description: [
      "{giver} wants to know what has become of {site}, {where}. {He} can see it from the window on a clear day, and has not had one. I am to go, look, and come back and say.",
    ],
    offer: [
      "Would you go and look at {site}? {where}. Just look. The other evening I'd have sworn that it was nearer. I had it by the chimney, and then the chimney was behind it. I'd like someone with a steady head to tell me that places stay put.",
    ],
    accept: "Only look. And pace it, coming home. If it's fewer steps back than out, I don't want to be told that.",
    decline: "I'll keep the curtain drawn on that side. It's all right. It was a poor sort of view.",
    remind: "Did you get as far as {site}? It's {where}. It was, at any rate, at breakfast.",
    thanks: ["It's where it should be? You're certain? Good. Good. Then it's just me, and I can manage if it's just me."],
    done: "Reported to {giver} that {site} is where it has always been. I did not mention that I had counted my steps, or that I had then gone back and counted them again.",
    failed: "{giver} no longer needs to know about {site}. I went on looking at it for a while from the road, on {his} behalf.",
  },
  gather_materials: {
    titles: ["A short list", "Wanted: {item}"],
    description: [
      "{giver} is short of {item}, {count} of it, for something {he} means to make fast before the next bad night. It is a relief to be asked for a thing that has a name and can be counted.",
    ],
    offer: [
      "I'm not after anything strange. {item}. {count}, if you can come by that much. There's a gap I want stopped. It's not a large gap. But I put my hand to it last night, and it was warm on the other side.",
    ],
    accept: "I'd be obliged. Any condition. I'm past being particular. I'm only particular about the gap.",
    decline: "I'll stuff it with newspaper. There's plenty of that, and none of it true.",
    remind: "{item}, it was. {count}. I've a chair against it for the present, and the chair moves a little.",
    thanks: ["That's the very thing. I'll have it stopped by supper. Go on, take these, I can't sleep for looking at them, and you might use them."],
    done: "Took {giver} the {item}. I helped to hold it in place. There was a draught from the gap, as there is from any gap, and it came and went about sixteen times to the minute.",
    failed: "{giver} is past needing the {item}. I went back to look at the gap. It is just a gap.",
  },
  cleanse_shrine: {
    titles: ["The bowl at {site}", "Salt and a candle"],
    description: [
      "There is a small altar at {site}, {where}, with a bowl that somebody goes on filling. {giver} wants it put out of use. Salt and a candle, {he} says, or the branched sign laid in salt, and not to answer if thanked.",
    ],
    offer: [
      "They'd a place out at {site}, {where}. A bowl on a stone. You put something in, and the marsh was good to you that year. I've been past and the bowl's still full, and there's nobody left who'd be filling it. I'd like it shut. Salt and a candle does it. One of those salt wards does it better.",
    ],
    accept: "Do it by daylight, and don't take anything out. Not even to be tidy.",
    decline: "I can't blame you. It's only that it's never empty, and I lie awake working out what that means.",
    remind: "The bowl, at {site}. Salt and a candle. If it's talking when you get there, let it finish. It doesn't know what it's saying, poor thing. It only has the noises.",
    thanks: ["I felt that. I was peeling a potato, and all at once my shoulders came down. I'd not known they were up. That was you, wasn't it?"],
    done: "Closed the shrine at {site}. As the candle went down, something out in the reeds said 'Thank you' in my own voice, a little late, and I am glad to say that I was brought up well enough by then not to reply.",
    failed: "The bowl at {site} is still in use. I passed at a distance, and it was full, and freshly so.",
  },
  escort: {
    titles: ["Walking {giver} to {site}", "Two sets of footsteps"],
    description: [
      "{giver} has asked me to walk with {him} to {site}, {where}. {He} has business there with someone who is not going to be in. We are to keep talking the whole way so each will know the other is the other.",
    ],
    offer: [
      "I want to go to {site}, {where}, and I can't do it by myself. I tried. I got as far as the bend, and there were my own footprints coming back. I don't need long there. There's something I've to say aloud in the place where it happened. Will you walk me?",
    ],
    accept: "I'm ready. I've been ready since Sunday. You talk first, anything, only don't stop.",
    decline: "Another day. It'll keep. The person I'd be saying it to isn't in any hurry.",
    remind: "{site}, {where}. I'd need to be walking with you. I'll not go alone. There's too much company.",
    thanks: ["That's it said. I thought there might be an answer, and I'm so very glad there wasn't. I'll stop here a while. I'd like to see if it's still like that when it's quiet."],
    done: "Walked {giver} to {site}. {He} stood with {his} hat off, spoke for perhaps a minute to a patch of ground, and came away looking like {his} own photograph.",
    failed: "{giver} and I never made that walk. I still keep up my end of the talk sometimes, on that road. It passes the time and lets things know I am spoken for.",
  },
  constables_revolver: {
    titles: ["Island property", "The constable's revolver"],
    description: [
      "The constabulary of this island owned one revolver. According to {giver} it is in a drawer at {site}, {where}, where it was put on the night itself by a man who had been asked not to bring it.",
    ],
    offer: [
      "There's a police revolver at {site}, {where}. The night they went up, the chapel sent word it'd be friendlier if nobody was armed. So it was put away. That's how it was done, you see. Nobody ever threatened. It was only ever a question of what would be friendlier. I'd like you to have it.",
    ],
    accept: "It pulls to the left. Six rounds, if he left it loaded, and he would have. He was frightened too.",
    decline: "Leave it lie, then. I don't know that it would do more than make a noise.",
    remind: "The revolver's at {site}. In among the paperwork, I should think. That'd be like us.",
    thanks: ["You've got it. No, you keep it. I'd only be tempted to use it on the past. Here, I'd some rounds put by, and I shan't ask for a receipt."],
    done: "I have the constable's revolver. Somebody had filed the initials off it, in case it should ever have to be nobody's. I do not think I have ever held anything so hopeful or so small.",
    failed: "The town's revolver can stay in the town's drawer. I doubt that anyone will be asked to account for it.",
  },
  light_in_window: {
    titles: ["The light in the window", "Somebody is up, at {site}"],
    description: [
      "There is a light in a window at {site}, {where}. {giver} has watched it for three nights. It is lit at dusk and put out at eleven by someone keeping regular hours. The trouble is that {he} went through that house a week ago, and there is no glass in the window and no floor behind it.",
    ],
    offer: [
      "Every night at {site}, {where}, there's a lamp comes on. Eleven o'clock, out it goes. Three nights I've watched it. And I thought, well, thank God, there's somebody. And then I remembered I know that house, and there's no upstairs. Would you go and see who it is that's not up there?",
    ],
    accept: "I'll watch from here. If it goes out while you're inside, I'll know that you've met.",
    decline: "I wouldn't either. I'll just say goodnight to it, as I've been doing. It seems to be company for us both.",
    remind: "It was lit again last night, at {site}. It's changed windows. I think it's found one it can see me from.",
    thanks: ["Nobody? Nobody at all. And yet you came in just now and closed the door so gently. What did it look like, the nobody? No. No, let's say that it was a reflection."],
    done: "There was no one at {site}, and no lamp, and no upstairs. There was a chair drawn up to where the window would be, twelve feet above the ground, by the marks on the wall. I told {giver} that it was a reflection.",
    failed: "I never went to see about the light at {site}. It has stopped. I should like to think it moved on, and not that it moved.",
  },
  raise_structure: {
    titles: ["What the house wants", "{structure}, by {giver}'s reckoning"],
    description: [
      "{giver} has been walking round the yard with {his} hands behind {his} back, and is of the opinion that we need this built: {structure}. I have been told so at two meals. I believe {he} is right, which has not helped.",
    ],
    offer: [
      "I've been thinking about the house. We ought to have one of these: {structure}. I've lain awake planning it, and I'll tell you honestly, half of why I want it is that it's a thing to lie awake about that has an end to it.",
    ],
    accept: "Good. I'll hold the other end of whatever wants an end held.",
    decline: "As you like. I'll go on planning it. I've got as far as the hinges.",
    remind: "{structure}, we said. I've marked where I'd put it. With string. The string's been moved, but I know where it was.",
    thanks: ["Look at that. I've been out twice just to lean on it. We made that. There's one thing on this island that's exactly as big as when we made it."],
    done: "The thing is built, and {giver} has inspected it, found fault with a corner, corrected the corner, and pronounced it sound. We all went out by turns to look. I had not known how much we needed to look at something of our own.",
    failed: "{giver}'s plan for the yard will not be carried out. The string is still there. No one likes to take it up.",
  },
  hunt_creatures: {
    titles: ["Fewer of them", "A reckoning of {count}"],
    description: [
      "{giver} has asked that there be fewer {creatures} on the island, by {count}, and does not mind where. {He} was not angry. I think I should have liked it better if {he} had been.",
    ],
    offer: [
      "{creatures}. You've seen them. I've had them round the walls every night this week, and I keep a tally in chalk, and I'd like to see it go the other way for once. {count}. That's all. I just want to rub out {count}.",
    ],
    accept: "I don't hate them. You'll think that's odd. It's only that they're here, and we're here, and somebody's got to be sorry afterwards, so let it be us.",
    decline: "No. It's an ugly thing to be asked. I expect I'll chalk up another tonight.",
    remind: "The tally's no shorter. {count} I said, of the {creatures}. Wherever you happen to meet them. You will.",
    thanks: ["There. See? I've wiped them off. It doesn't feel the way I'd thought it would. It never does, does it. But I'll sleep on the side facing the wall."],
    done: "That is {count}, and {giver} has wiped {his} slate. {He} used {his} sleeve and then did not seem to know what to do with the sleeve.",
    failed: "The tally on {giver}'s wall will stand as it was. It looks, from the door, like a child's drawing of rain.",
  },
  sit_up: {
    titles: ["Until morning", "Sitting up"],
    description: [
      "{giver} has asked for nothing but that I should still be here in the morning, and come by and say so. {He} has had a dream that I was not. I have promised, as one does, and it has weighed on me ever since like a debt.",
    ],
    offer: [
      "I dreamed about you. You were going down the beach, and you looked back, and you were so happy. I don't want anything fetched. I only want you to get through till morning, and come and tell me you have. Could you do that? Would you do just that?",
    ],
    accept: "It's a silly thing. Thank you. I'll have it to look forward to. I'd got out of the way of that.",
    decline: "No. Of course one can't promise. I'd only wanted to hear somebody do it.",
    remind: "Not yet. In the morning, we said. It doesn't count until there's a morning.",
    thanks: ["And there you are. With your hair on end. I've been up since four being quite calm. Well! That's one it got wrong."],
    done: "I was still here in the morning, and went and said so. {giver} made a great business of not having been worried. I do not know when I have done anything that was so easy or felt so much like work.",
    failed: "I had promised {giver} a morning. {He} did not have it to be told in.",
  },
  visit_grave: {
    titles: ["Paying respects", "A word with {uncle}"],
    description: [
      "{giver} was not at my uncle's funeral, and nor, when it comes to that, was I. {He} has asked me to go to the grave at {site}, {where}, and say that {he} is sorry, and then to come back and say how it looked.",
    ],
    offer: [
      "Have you been to see your uncle? He's at {site}, {where}. I didn't go to the burying. I said that I'd a cold. I'd like it if somebody told him I was sorry. And I'd like, I may as well say it, to be told that the ground's still flat.",
    ],
    accept: "Thank you. Say it out loud. He was a little deaf, on the one side.",
    decline: "He'd understand. He never cared for a fuss. He'd only have liked to be asked.",
    remind: "{uncle}'s at {site}. Not among the family. He was particular about that. He paid for a plot with nobody near him.",
    thanks: ["Flat? And the stone's straight? Well, that's all right, then. That's all anyone can ask, isn't it, to be put somewhere and still be there."],
    done: "Passed on {giver}'s apologies to my uncle, who took them well. The earth is settled, and there is grass coming. I did not know until I had seen it that I had been afraid to.",
    failed: "{giver} will have to make {his} own apologies to my uncle. I suppose that {he} may be better placed to, now.",
  },
  boarded_house: {
    titles: ["The boarded house", "Four knocks"],
    description: [
      "There is a house at {site}, {where}, with planks across every window, and {giver} is certain that {other} is still inside. {otherHe} boarded {otherHis} own windows the first night, and has not been seen to come out since. {giver} goes by, and knocks, and has had no answer; but the planks have been mended.",
    ],
    offer: [
      "You'll have passed it. At {site}, {where}, all planked up. That's {other}'s work, nobody else drives a nail so crooked. I've stood outside and called. I think {otherHe} hears me and thinks I'm one of them doing me. You've a voice that nothing here has learned yet. Would you go in, and talk to {otherHim}?",
    ],
    accept: "Four knocks, mind, and then say something dull. Say something about the price of coal. They can do voices, but they can't do dull.",
    decline: "No. I suppose that a boarded window's as good as a sign. I'll go by again on Sunday.",
    remind: "There was a new plank up yesterday, at {site}. So {otherHe}'s in there, and {otherHe}'s got nails. That's two things to be glad of.",
    thanks: ["Alive! And cross, I'll bet. {otherHe} never could stand being called on. Oh, that's done me more good than a dinner."],
    done: "{other} was behind the boards at {site}, sitting in the dark with a hammer. {otherHe} had not believed in the knocking, or the calling. {otherHe} believed in me, {otherHe} said, because I had tripped on the step and sworn.",
    failed: "I did not get anyone to open the boarded house at {site}. I hear that the planks are down now, and stacked by the door, very neatly, largest at the bottom.",
  },
  boards_for_windows: {
    titles: ["Boards for the windows", "Before it gets dark"],
    description: [
      "{giver} means to board up the windows, at {site}, and has nothing to do it with. {He} wants wood and nails. {He} has been hanging blankets, and something has taken to coming up and standing on the other side of the blankets.",
    ],
    offer: [
      "I want to board these windows. I've a hammer, and there it stops. I've had blankets up, and last night one of them breathed in. If you should come across some planks, and nails enough to hold them, I'd be able to turn my back on that wall.",
    ],
    accept: "Bless you. Don't trouble if they're not straight. I'm not going to be admiring them.",
    decline: "Well, wood's wanted everywhere. I'll nail the blankets. No, I haven't any nails. I'll hold them, then.",
    remind: "Planks, and nails. It's still coming up to the window. It's learned to stand so that there's no shadow.",
    thanks: ["There. Look at that. Not a chink. Do you know, that's the first time since it happened I haven't been able to see the sea? I could kiss you."],
    done: "The windows are boarded, at {site}, crookedly and very thoroughly. {giver} drove in the last nail and stood with a hand flat on the wood. From the other side, after a moment, something else did the same.",
    failed: "{giver} never got the boards. There are blankets in the windows still. They are hung on the outside.",
  },
};

/** How a survivor who has nothing to ask puts it. */
export const NOTHING_NEEDED = [
  "Nothing you could carry. But it was nice to be asked.",
  "Need? I've got a list as long as your arm, and none of it's to be had this side of 1950.",
  "Not just now. Ask me again when I've had time to be frightened of something new.",
] as const;

/** Objective lines shown in the quest list. */
export const OBJECTIVE_TEXT = {
  searchAt: "Search the {container} at {site}",
  deliver: "Take {item} to {other}",
  boarded: "Get inside the boarded house at {site}, and speak to {other}",
  bringTo: "Bring {item} to {giver}",
  report: "Go back and tell {giver}",
  find: "Find {other}, near {site}",
  clear: "Put down {creatures} at {site}",
  hunt: "Put down {creatures}, anywhere on the island",
  reach: "Go to {site}",
  gather: "Gather {item}",
  cleanse: "Cleanse the shrine at {site}",
  walk: "Walk {giver} to {site}",
  build: "Build this at the house: {structure}",
  survive: "Live until morning",
  grave: "Visit the grave at {site}",
} as const;

/** The search for a member of the household who has walked out into the fog. */
export const MISSING_RESIDENT_TEXT = {
  title: "Where {first} went",
  description: "{name} walked out of the house in the night, toward {site}, {where}. {He} may only be sitting somewhere. They do sit, at first. I would like to be the one who finds {him}.",
  objective: "Find {first}, near {site}",
  done: "Found {first} at {site}, sitting with {his} hands in {his} lap, listening. {He} came away with me quite readily. {He} asked me not to say how readily {he} would have gone the other way.",
  failed: "It has been two days. Somebody has made up {first}'s bed with clean sheets, and shut the door of the room, and nobody has gone in. There were wet footprints on the step this morning. They stopped at the mat, as {his} always did.",
} as const;

/** What is found by going to see about the light in the window. */
export const LIGHT_IN_WINDOW_SCARE = {
  title: "Nobody home",
  text: "There is no lamp. There is no window: a hole, twelve feet up, with weather in it, and below that the marks of a stair which was taken away for firewood years ago. A kitchen chair has been drawn up to the hole. You are standing at {site}, thinking how foolish this is, when above you, on boards that aren't there, somebody very considerately takes off one shoe, and then the other.",
} as const;

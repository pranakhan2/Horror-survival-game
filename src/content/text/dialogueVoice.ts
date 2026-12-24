/**
 * The sound of each temperament: how they greet you cold and warm, a few words they
 * may put before an answer, one they may leave after it, and how they say goodbye.
 *
 * Spoken lines are plain: short sentences, one idea each, nothing the player has to
 * decode. Character shows in attitude and in what people choose to mention.
 */
import type { Trait } from './peopleText';

export interface TraitVoice {
  greetCold: readonly string[];
  greetWarm: readonly string[];
  openers: readonly string[];
  closers: readonly string[];
  farewells: readonly string[];
}

export const TRAIT_VOICES: Record<Trait, TraitVoice> = {
  stubborn: {
    greetCold: ["If you've come to tell me to leave, save your breath.", "I'm not moving from here. What do you want?"],
    greetWarm: ["Good, you're still alive. So am I.", "Come in. You're as stubborn as I am."],
    openers: ["You may not believe me, but this is what happened.", "I'll tell you once, so listen."],
    closers: ["I know what I saw.", "I'd swear to that in court."],
    farewells: ["Go on, then. I'll be here.", "Watch yourself out there."],
  },
  devout: {
    greetCold: ["Stand in the light a moment. I want to see you blink.", "Peace be with you, stranger."],
    greetWarm: ["God keep you. I prayed for you last night.", "I'm glad to see you safe."],
    openers: ["I've prayed about this, and I'll tell you.", "I'll tell you the truth, as I'd want to be told it."],
    closers: ["I still pray every night. I just lock the door first.", "God forgive us for letting it go on."],
    farewells: ["Go with God.", "I'll light a candle for you."],
  },
  wry: {
    greetCold: ["A visitor. I'd have tidied up if I'd known.", "You're dry, and you can talk. That's better than my last visitor."],
    greetWarm: ["There you are. I was starting to worry, and I hate that.", "A friendly face. I'd forgotten what they look like."],
    openers: ["You won't like this story.", "It would be funny if it had happened to someone else."],
    closers: ["I don't eat chowder any more.", "So that was the end of the quiet life."],
    farewells: ["Mind the fog.", "Come back soon. I don't get many callers."],
  },
  nervous: {
    greetCold: ["Who's there? Are you a real person?", "Did you shut the door behind you? Please shut the door."],
    greetWarm: ["Oh, thank goodness, it's you.", "I heard footsteps. I'm so glad they were yours."],
    openers: ["Keep your voice down, please.", "I don't like talking about this."],
    closers: ["Did you hear something just then?", "I haven't slept properly since."],
    farewells: ["You're going out there? Please be careful.", "Knock four times when you come back. The things outside only knock three."],
  },
  gentle: {
    greetCold: ["You look cold. Come and sit down.", "Hello, dear. You're safe in here for the moment."],
    greetWarm: ["There you are. Have you eaten anything today?", "I'm so glad you came back."],
    openers: ["This is hard to hear, so take your time.", "Please don't think badly of them for this."],
    closers: ["They were good people, most of them.", "I'm sorry. I wish I had something kinder to tell you."],
    farewells: ["Go carefully, now.", "Come back safe."],
  },
  bitter: {
    greetCold: ["Another visitor. You picked a bad time.", "You're too late to help most of us."],
    greetWarm: ["You came back. I didn't expect that.", "You're all right, you know. Don't let it go to your head."],
    openers: ["Everyone knew something was wrong. Remember that.", "People will say nobody could have guessed. They're lying."],
    closers: ["We should have stopped them years ago.", "And we sold them groceries the whole time."],
    farewells: ["Shut the door behind you.", "Off you go, then."],
  },
  talkative: {
    greetCold: ["Company! Come in, come in. I haven't talked to anyone in days.", "Hello! You're new. Nobody's been new here in years."],
    greetWarm: ["Oh good, it's you. I've been saving up things to tell you.", "Sit down, sit down. I want to hear everything."],
    openers: ["Well, it's quite a story.", "I'll try to keep this short."],
    closers: ["There's more, but I'd be talking all night.", "I've gone on too long. I always do."],
    farewells: ["Already? Well, come back soon.", "Take care, and if you see anyone, tell them I'm here."],
  },
  taciturn: {
    greetCold: ["Ayuh. What do you need?", "You've got questions. Go ahead."],
    greetWarm: ["Good to see you.", "There's coffee, if you want it."],
    openers: ["I'll keep it short.", "Not much to tell."],
    closers: ["That's all I know.", "That's all there is to it."],
    farewells: ["Take care.", "Be careful."],
  },
  superstitious: {
    greetCold: ["Don't step on the salt line. It keeps them out.", "Touch the mark on the door frame first. Then come in."],
    greetWarm: ["Come in. You're good luck, I've decided.", "Mind the salt. Good. Sit down."],
    openers: ["I don't like to say this after dark, so I'll be quick.", "My grandmother warned me about this."],
    closers: ["I put salt on every windowsill now.", "Keep some salt in your pocket. It can't hurt."],
    farewells: ["Take a pinch of salt with you.", "Don't look back until you reach the road."],
  },
  practical: {
    greetCold: ["Are you hurt? No? Good. Then we can talk.", "Tell me what you need, and I'll see if I can help."],
    greetWarm: ["Good, you're in one piece. What did you see out there?", "You're back. Sit down and warm up first."],
    openers: ["Here is what I know for certain.", "I'll take it in order."],
    closers: ["So keep a light with you, and stay off the shore at night.", "I can't explain it. I can only tell you what it did."],
    farewells: ["Be indoors before dark.", "Check your lamp oil before you go."],
  },
  grieving: {
    greetCold: ["I thought you were someone else for a moment. I'm sorry.", "Come in. It's only me here now."],
    greetWarm: ["It's better when you visit.", "I made tea for two. I'm glad there are two of us."],
    openers: ["I haven't talked about this with anyone.", "I still find this hard to say."],
    closers: ["I lost someone that night. I expect you guessed.", "I still set out a second cup, every morning."],
    farewells: ["Don't be gone long.", "Please come back."],
  },
  proud: {
    greetCold: ["You might have knocked. We still have manners here.", "Good day. I don't believe we've been introduced."],
    greetWarm: ["I've decided that you can be relied on.", "Good. I was hoping for sensible company."],
    openers: ["You asked politely, so I'll tell you.", "We never spoke of this to outsiders. I will now."],
    closers: ["I'm not proud of that part.", "My family has lived here since 1702. I never thought I'd see this."],
    farewells: ["Good day to you.", "You may call again."],
  },
};

/** What someone who was lost says when the player finds them. */
export const FOUND_GREETINGS = [
  "You're a real person. Thank God. I got lost in the fog, and I was too frightened to move. Can you get me home?",
  "I only sat down for a minute, and then I couldn't get up. What day is it? Please don't leave me here.",
  "I followed a light into the fog, and there was nobody holding it. I've been stuck here since. Will you help me?",
  "Six of them walked right past me. I kept still, and they didn't see me. Is it safe to go now?",
] as const;

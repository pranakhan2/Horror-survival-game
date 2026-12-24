/**
 * The sound of each temperament: how they greet you cold and warm, the words they
 * reach for before an answer, and the way they let a conversation drop. The dialogue
 * builder wraps these round the answers in dialogueTopics.ts.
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
    greetCold: ["I was told to leave this place by better men than you. I'm still in it.", "If you've come to move me on, save your breath for the hill."],
    greetWarm: ["Still here. Both of us. That's two things it hasn't managed.", "You're as bad as I am. Come in out of it."],
    openers: ["I'll say this once, and I won't be argued with.", "You can believe it or not. It happened regardless."],
    closers: ["And I'd say the same in front of a judge.", "That's what I saw and I'll not have it improved on."],
    farewells: ["Go on, then. I'll be where I was.", "I don't say goodbye. It gives things ideas."],
  },
  devout: {
    greetCold: ["Stand in the light a moment, please. I like to see a person blink.", "Peace on you, if you're one that can still take it."],
    greetWarm: ["I put your name in last night. It's a short list now, so you'd have been near the top.", "God keep you. Somebody ought to be keeping a list."],
    openers: ["I've prayed over how to put this.", "Scripture has a sea in it that gives up its dead. I used to find that hopeful."],
    closers: ["I still say grace. I'm only more careful now who I say it to.", "There were no words for it in any book I was let read."],
    farewells: ["Go with God. If you're asked, on the road, whose company you keep, say that.", "I'll leave a candle. It isn't for show."],
  },
  wry: {
    greetCold: ["A visitor. I'd have baked, but the oven's started humming.", "You're not dripping. That puts you ahead of my last three callers."],
    greetWarm: ["There you are. I'd begun rehearsing something nice to say over you.", "Look at that, a face with the usual number of expressions."],
    openers: ["You'll like this. Well, you won't.", "It's a funny story, if you tell it to somebody else."],
    closers: ["I laughed at the time. I've been meaning to stop.", "So that's put me off chowder."],
    farewells: ["Mind the fog. It minds you.", "Don't be a stranger. We've several."],
  },
  nervous: {
    greetCold: ["Who is it? No. Say something only a person would say.", "Did you shut it? Did you shut the door behind you?"],
    greetWarm: ["Oh, it's you. It is you. Good. Stand there where I can keep it being you.", "I counted your footsteps coming up. There were the right number."],
    openers: ["Keep your voice down when I tell you this.", "You won't say I told you. Not out of doors."],
    closers: ["Did you hear that? No. No, nor did I.", "I shouldn't have said so much. It carries, on the wet."],
    farewells: ["You're going? Out there? Of course you are. Yes.", "Knock four times when you come back. They only ever do three."],
  },
  gentle: {
    greetCold: ["You look perished. Sit, if you're stopping. You needn't talk.", "I don't know you, dear, but you're cold, and that'll do for now."],
    greetWarm: ["There you are. Have you eaten? You'd say if you hadn't?", "I'm glad of you. I don't think I'd said so."],
    openers: ["I'll tell you as softly as I can.", "You mustn't think badly of them when I say this."],
    closers: ["They were people. I try to begin with that and end with it.", "I'm sorry. It's a hard thing to be handed."],
    farewells: ["Go carefully, now. For my sake if you can't for yours.", "Take something for the road, even if it's only my good opinion."],
  },
  bitter: {
    greetCold: ["Another one come over to see what we did to ourselves.", "You're late. Whatever you came for, you're late."],
    greetWarm: ["You came back. That's more than I'd have put money on.", "I don't dislike you. Don't make a thing of it."],
    openers: ["Everybody knew. Put that down first.", "They'll tell you nobody could have guessed. We were paid not to."],
    closers: ["And they had the best seats at the harvest supper, every year.", "Fifty years we sold them milk."],
    farewells: ["Shut the door. The good that does.", "Off you go. Everyone does."],
  },
  talkative: {
    greetCold: ["Company! You'll forgive me, I've been talking to a kettle since Tuesday and it's begun to win.", "Come in, come in, who are your people? No, wait, let me guess. I know that jaw."],
    greetWarm: ["Oh good, I've saved up three things to tell you, and one of them's even cheerful.", "Now sit down, because I've been thinking, and there's nobody here to stop me."],
    openers: ["Well, you have to understand how it was, before.", "I'll give you the short of it, which I'm told is not my gift."],
    closers: ["But I've run on. My mother used to say I'd talk through the Last Trump and ask it to repeat itself.", "There's more, there's always more, but it's the same as that and worse."],
    farewells: ["Already? Well, come back, I hadn't got to the part with the piano.", "Mind how you go, and if you see anyone, anyone at all, tell them I'm in."],
  },
  taciturn: {
    greetCold: ["Ayuh.", "You've the look of somebody with questions."],
    greetWarm: ["You. Good.", "Kept you some coffee."],
    openers: ["Not much to tell.", "I'll say it plain."],
    closers: ["That's all of it.", "Leave it there."],
    farewells: ["Well.", "Mind the step."],
  },
  superstitious: {
    greetCold: ["Don't cross that line. It's only salt, I know it's only salt. Go round.", "You came in on the left foot. Go out and come in again."],
    greetWarm: ["I turned a cup over for you last night, and it was dry underneath in the morning. That's a good sign.", "Touch the door-frame. The mark. There. Now you may sit down."],
    openers: ["You don't say these things after dark, so we'll be quick.", "My grandmother had it that naming's halfway to asking."],
    closers: ["I'd spit, if we weren't indoors.", "Turn your collar out before you go. It confuses them."],
    farewells: ["Don't look back until the second bend.", "Take a pinch of salt. In your pocket. The other pocket."],
  },
  practical: {
    greetCold: ["Are you hurt? No? Then hold this end.", "If you've come to stand about, there's plenty doing it already."],
    greetWarm: ["Good, you're in one piece. What did you see, and how many of them?", "I've sorted what we have into what's useful. You're on the first list."],
    openers: ["Take it in order.", "Here's what I actually know, as against what I think."],
    closers: ["I don't know what that means. I know what it did.", "So: salt, light, and stay off the shore. The rest is conversation."],
    farewells: ["Dry socks. People laugh until they need them.", "Be back by dark, or be somewhere with a door."],
  },
  grieving: {
    greetCold: ["I thought for a moment you were somebody. I'm sorry. It's how you stood.", "Come in. There's a chair. It isn't anyone's any more."],
    greetWarm: ["It's better when you're here. The room has the right sort of quiet.", "I'd been setting two cups. This time it's for someone."],
    openers: ["I used to tell this to someone else, at the end of the day.", "I'm not sure any longer which parts I dreamed."],
    closers: ["He waves, you know. From down there. I've stopped waving back, most nights.", "Everybody's lost somebody. It's only that mine come home in the evenings."],
    farewells: ["Don't be long. People say they won't be.", "Go on. I'm used to the sound of a door."],
  },
  proud: {
    greetCold: ["You might have knocked. We are not so far gone as that.", "I don't know what you've been told, but this was a respectable parish."],
    greetWarm: ["I have decided that you are to be relied upon. Do not make me revise it.", "You find me not at my best. I should like it noted that I have one."],
    openers: ["I shall tell you because you had the manners to ask.", "One did not speak of it. One speaks of it now."],
    closers: ["I trust that will go no further. I am aware of how little further there is.", "My family has been here since 1702. We have seen off worse, or I had always supposed so."],
    farewells: ["Good day. I insist on calling it that.", "You may call again."],
  },
};

/** What a stranger's knock at the door, or a found missing person, sounds like. */
export const FOUND_GREETINGS = [
  "You're not one of them. Say something else. No, that's enough, that'll do, thank you. I heard my own mother calling from the tide line, and I'd got as far as my shoes.",
  "I only sat down for a minute. The fog was so quiet. It's a lovely sort of quiet, isn't it, once you stop asking it things. What day is it? What month?",
  "I followed a light. It was a colour I knew from when I was small, and I've never seen it before in my life. Take my arm, would you? The hand's gone numb.",
  "They walked right by me. Six of them in their Sunday clothes, hymn books and all, and the last one turned and held the gate open for me. I've been sitting here since, being polite.",
] as const;

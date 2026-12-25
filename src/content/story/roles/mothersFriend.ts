/** Somebody who knew the player's mother, and has a box of letters that she never wrote. */
import type { RoleArc } from '../sceneTypes';

export const MOTHERS_FRIEND: RoleArc = {
  role: 'mothers_friend',
  scenes: [
    {
      id: 'her_laugh', opening: "Ask why {he} is staring at me", trust: 20,
      says: "You've got her hands. I'm sorry. Your mother's. We were at school together, she sat behind me and cut my hair off with the paper scissors. She was the worst-behaved girl on this island. I don't suppose that you'd have known that. I don't suppose she told you.",
      answers: [
        { id: 'never', label: "She never spoke about the island", then: "No. She'd have had to leave out too much. Well, there's a thing or two I could tell you, if you wanted. I've got her letters, too. She wrote to me for twenty years.", effects: [{ does: 'trust', who: 'self', by: 8 }, { does: 'mark', mark: 'mother_wrote' }] },
        { id: 'scissors', label: "What did you do to her for it?", then: "I put a crab in her desk. She called it Gerald. She kept it in her hat. You're smiling. That's exactly how she did it, on the one side.", effects: [{ does: 'trust', who: 'self', by: 12 }, { does: 'sanity', by: 4 }, { does: 'mark', mark: 'mother_wrote' }] },
      ],
    },
    {
      id: 'the_box', opening: "Ask to see my mother's letters", trust: 30,
      says: "Here. One every spring, from '54 right up to last year. She says that she's well. She says you're doing nicely at school. She always asked about the garden. There's just one thing I'd like to know. She lived in Arkham, and they're all of them posted here. I never liked to ask. Who'd be sending them on?",
      answers: [
        { id: 'uncle', label: "May I compare them with my uncle's hand?", then: "Your uncle's? Oh, don't. No, go on. I think I've wanted someone to for twenty years. He's got a desk full of paper, he will have practised somewhere.", effects: [{ does: 'trust', who: 'self', by: 5 }] },
        { id: 'died', label: "She died in 1972", then: "She can't have done. I had one last April. She said that the lilac was out. She said that you'd got a dog. Oh, my dear. Would you look in his papers for me? I think I'd sooner it was you.", effects: [{ does: 'trust', who: 'self', by: 8 }, { does: 'sanity', by: -3 }] },
      ],
      errand: { go: 'family_home', task: "Look through your uncle's drafts at {house}", title: "Twenty-four letters", description: "{first} has had a letter from my mother every spring since she left. She has been dead for six years. I would like to know what my uncle was practising, in the bottom drawer at {house}.", found: "They're in the bottom drawer. He'd made a copy-book of her handwriting: all the capitals, and a page of nothing but her g's. Then come the drafts. 'No, she would never say lovely.' 'She would ask about the garden.' On the last, for next spring, he has only put, 'Dear old thing, He is grown up now, and I believe that you would like him.'" },
    },
    {
      id: 'why_he_did', opening: "Tell {him} who wrote the letters", trust: 35, when: [{ is: 'pieces', atLeast: 1 }],
      says: "Every one. So when I told her about the operation, that was him. And when I said that I'd always been a bit in love with her. That was him as well. He wrote back such a nice letter. He must have sat there and wondered what she'd say. I could kill him. I'd so like to thank him.",
      answers: [
        { id: 'real', label: "Did she ever write to you at all?", then: "One. The first. It's different. I always thought that she'd been cross with me. It only says, 'Don't let him send for my boy. Not ever, not for anything. If he does, burn it.' You had a notice, didn't you? A black edge?", effects: [{ does: 'mark', mark: 'mothers_true_letter' }, { does: 'learn', topic: 'hope' }] },
        { id: 'kind', label: "He was trying to be kind", then: "Oh, he was kind. He'd have made a wonderful friend, if he had ever once told me the truth. Come here. You have got a thread on your collar. She never could keep a collar tidy, either.", effects: [{ does: 'trust', who: 'self', by: 10 }, { does: 'sanity', by: 3 }] },
      ],
    },
    {
      id: 'the_vestry_window', opening: "Ask about you and my mother at school", trust: 38,
      says: "We used to get out of chapel. There was a window in the vestry that didn't shut. She'd go first, and I would hand her the hats. We'd scratched our names under the sill, so there'd be something that wasn't a hymn. I went to look once, after she had gone, and somebody was coming, and I ran. I was fifty. Would you see whether we're still there?",
      answers: [
        { id: 'go', label: "I will look under the sill", then: "You'll have to lie down on the floor. She'd put hers in capitals. Mine's the one that is trying to look as if it had got there by accident.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
        { id: 'where', label: "Where did you go, the two of you?", then: "Nowhere. That was the point of it. We'd sit on the wall in our good hats and eat an apple. I've been to Boston, and to Paris once. I never got anywhere as far away as that wall.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
      ],
      errand: { go: 'church', task: "Look under the vestry window at {church}", title: "Something that wasn't a hymn", description: "{first} and my mother used to climb out of the vestry window at {church}, when they were girls, and had scratched their names under the sill. {first} would like to know if they're still there.", found: "You lie down on the floor. There's your mother, in capitals, very deep. There's {first}, a good deal smaller. And below them there's a third thing, that must be later, as the wood is paler, and it's got the date on it: June 1954. She had come back here by herself, then, the week that she went. It's a list. BOAT. MILK. HIS OTHER SHOES. And then, underlined twice, so hard that the nail has gone through: 'TELL {first}'. It hasn't been crossed off." },
    },
    {
      id: 'tell_her', opening: "Tell {him} what I found under the sill", trust: 42,
      says: "She was going to tell me. I've thought for twenty-four years that she'd clean forgotten. She'd got as far as the shoes. Do you know, I met her that week? She was outside the shop, with a bag. She said, 'I've got something to tell you,' and then the verger came by. She said, 'It'll keep.' That's the last thing that she ever said to me. It'll keep. Well, it has.",
      answers: [
        { id: 'now', label: "She would have wanted you to come too", then: "On the boat? I couldn't have. I'd got a cake in the oven. Oh, that's a silly thing to say. I'd have left it to burn. I would have been down that slip like a hare, and she knew it, and that's why she couldn't.", effects: [{ does: 'trust', who: 'self', by: 9 }, { does: 'sanity', by: 2 }] },
        { id: 'told', label: "I have told you now", then: "So you have. That's all of the list done, then. You were the milk and the shoes, I suppose. I'll go up there with a nail, when this is over, and cross myself off.", effects: [{ does: 'trust', who: 'self', by: 10 }] },
      ],
    },
    {
      id: 'keep_or_burn', opening: "Ask what {he} will do with the box", trust: 45, when: [{ is: 'pieces', atLeast: 2 }],
      says: "I don't know what they are, now. They're not hers. They're twenty-three letters from somebody who minded whether I was all right. I can't put them back on the shelf, and I can't put them on the fire. You've as much right as I have. You say.",
      answers: [
        { id: 'read', label: "Read them to me, as if she had", then: "All of them? It'll take till morning. No, I'd like that. We'll do the voices. We'll leave in 'lovely'. You make the tea, and I shall be her, and you can be you.", effects: [{ does: 'outcome', role: 'mothers_friend', ending: 'read_aloud' }, { does: 'pass', minutes: 60 }, { does: 'sanity', by: 14 }, { does: 'trust', who: 'self', by: 15 }] },
        { id: 'burn', label: "Burn them, and keep the real one", then: "Yes. She'd have said that. She was never one for pretending. Hold the lid, will you? It's odd. They don't smell of anything. Hers smelled of oranges, a bit, even after all this time.", effects: [{ does: 'outcome', role: 'mothers_friend', ending: 'burned' }, { does: 'trust', who: 'self', by: 10 }, { does: 'sanity', by: 3 }] },
        { id: 'answer', label: "Write the one for next spring yourself", then: "To her? No. To you. That's what you mean, isn't it? I could, you know. I know just what she'd say. Oh, that is wicked. I'll need to practise the g's.", effects: [{ does: 'outcome', role: 'mothers_friend', ending: 'writes_on' }, { does: 'trust', who: 'self', by: 15 }, { does: 'morale', by: 3 }, { does: 'mark', mark: 'letters_go_on' }] },
      ],
    },
  ],
  endings: {
    read_aloud: "You and {first} got as far as 1969, and then the fire was out and it was light. {He} has kept {his} place with a crab's claw. You are to do the seventies when you come next.",
    burned: "{first} kept just the one, the real one, in {his} purse. It has gone quite soft along the folds. It says never to send for you. {He} reads it whenever you are late.",
    writes_on: "Every spring there is a letter. It asks after the garden. The capitals are a little shaky, and the g's are perfect. You have always answered by return.",
    unread: "{first} still has a box of letters from your mother. {He} meant to show you. {He} says that the lilac must be out in Arkham by now.",
  },
};

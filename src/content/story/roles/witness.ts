/** Somebody who was on the hill road that night, and can count. */
import type { RoleArc } from '../sceneTypes';

export const WITNESS: RoleArc = {
  role: 'witness',
  scenes: [
    {
      id: 'counting', opening: "Ask why {he} is counting", trust: 20,
      says: "Was I? Sorry. Eleven gateposts, forty-one steps, two gulls. I've done it since that night. If I stop, I start seeing it instead. I was up on the hill road, you know, behind the wall. I'd gone up to bring a sheep in. I had a very good view.",
      answers: [
        { id: 'what', label: "What did you see from there?", then: "Lanterns. I'd rather not say any more about it out here. Would you go up and look at something for me first? Then I'd know I wasn't making it up.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
        { id: 'sheep', label: "Did you find the sheep?", then: "Nobody's asked me that. No. Well, yes. I found it, and I left it where it was. You're the first person who has asked me about the sheep. Look, would you go and see to something for me?", effects: [{ does: 'trust', who: 'self', by: 12 }] },
      ],
      errand: { go: 'standing_stones', task: "Look for lanterns near {stones}", title: "The lanterns on the wall", description: "{first} was on the hill road on the night of the nineteenth, and will not talk about it until somebody has looked at the wall near {stones}. The chapel people hung their lanterns there on the way up. {first} wants to know how many hooks there are.", found: "There's a row of hooks along the wall, new ones, screwed in by somebody who used a level. You count them. You count them again from the other end. Thirteen hooks. Twelve lanterns are still hanging, burned dry. Below the last hook there is a ring of soot on the stone, so there was one there too." },
    },
    {
      id: 'thirteen', opening: "Tell {him} about the thirteen hooks", trust: 25,
      says: "Thirteen. Then I'm not mad. Twelve families went up that road, one lantern to each. Somebody else walked up behind them with a thirteenth. Afterwards I counted them down again. Twelve lanterns came down, and one of those was in the wrong hand. You see what that means?",
      answers: [
        { id: 'uncle', label: "The one left behind was my uncle's", then: "Yes. Your uncle carried a lamp up so that he'd look like one of them. He didn't carry it down. So whoever came down with it had stood close enough to pick it up. They weren't chapel. They hadn't got a robe on.", effects: [{ does: 'learn', topic: 'betrayer' }] },
        { id: 'who', label: "Whose was the wrong hand?", then: "I know the walk. I knew it the moment I saw it, and I've been telling myself for days that I didn't. Let me have a bit longer. I want to be sure it isn't only that I don't like them.", effects: [{ does: 'trust', who: 'self', by: 5 }, { does: 'mark', mark: 'witness_knows_walk' }] },
      ],
    },
    {
      id: 'wet_lantern', opening: "Ask what is wrong", trust: 35, when: [{ is: 'pieces', atLeast: 1 }],
      says: "This was on my step this morning. It's a lantern. It's been in the sea, there's weed in it. And look, somebody's put a new wick in. It's ready to light. I think I'm being asked whether I would like to be number thirteen.",
      answers: [
        { id: 'house', label: "Come and live at the house", then: "Would you? I'd be no trouble. I'd want to be on the ground floor, by a door. I'll bring the lantern. If I leave it here, they'll know that I was frightened.", effects: [{ does: 'join', who: 'self' }, { does: 'trust', who: 'self', by: 10 }, { does: 'mark', mark: 'witness_sheltered' }] },
        { id: 'light', label: "Light it, and hang it in your window", then: "In my window? So they can see I got it. Oh, I like that. I'm terrified. I like it very much, though. All right. You'll think of me at about ten o'clock tonight, won't you?", effects: [{ does: 'mark', mark: 'witness_defiant' }, { does: 'trust', who: 'self', by: 6 }] },
        { id: 'sea', label: "Throw it back in the sea", then: "That's what I did with the last one.", effects: [{ does: 'sanity', by: -3 }] },
      ],
      errand: { fetch: 'lamp_oil', count: 1, task: "Bring {first} lamp oil", title: "Something to burn", description: "Somebody has left a lantern on {first}'s doorstep, wet from the sea, with a new wick. {He} means to keep a light in all night, and has nothing to burn.", found: "You brought it. I'd half thought that you wouldn't, and I had a candle ready. Listen, I've made up my mind. Give me tonight, and then come back and ask me straight out." },
    },
    {
      id: 'the_count_at_the_marsh', opening: "Ask if the counting has stopped", trust: 36,
      says: "It's got worse. I've been doing people. There were two hundred went up that hill, and I make it a hundred and eighty-one that came down. So that's nineteen, and I've found eighteen. Eleven dead, and seven changed. I know all of them. I can't find the last one. I think that somebody went off sideways, through the marsh. There's a stile there by the shrine. Everyone leaves something on a stile.",
      answers: [
        { id: 'go', label: "I will look at the stile", then: "Don't tell me that it doesn't matter. I know it's only one. But it's only ever one, isn't it? That's how you get to nineteen.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
        { id: 'count', label: "Did you count yourself?", then: "I was behind the wall. I wasn't one of them. No. Wait. I counted everyone who came down the road, and I came down the road. Oh, that's no good. It's still one out. It's only out the other way.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
      ],
      errand: { go: 'marsh_shrine', task: "Look at the stile by the nearest shrine in the marsh", title: "Nineteen", description: "Two hundred people went up the hill, by {first}'s count, and one of them has never been accounted for. {He} thinks that whoever it was went off through the marsh, by the stile.", found: "There's a sea-green thread caught on the top bar, and a print in the mud beyond it, a small one, going away. After about ten yards there's another beside it, coming back. She'd stood there. You can see where she had stood, for a long time, with her feet together. Then she had taken off her robe, and folded it on the step with her hymn book on top, and gone home across the fields in her petticoat. She's written inside the cover, 'I don't believe I shall.'" },
    },
    {
      id: 'one_walked_home', opening: "Tell {him} about the nineteenth", trust: 40,
      says: "She walked home. In her petticoat. In October! Two hundred of them, and one got as far as the top and thought, I don't believe I shall. I never had a number for that. I had the dead, and the changed, and the ones who won't talk. I'll need another column. I wonder who she is. She must think that she's the only one.",
      answers: [
        { id: 'find', label: "You could look for her", then: "I might know her already. I might say good morning to her every day. I'll tell you what I'll do. I'll leave the hymn book on the wall by the shop, shut, where she'll see it. If it's gone in the morning, that's two of us.", effects: [{ does: 'trust', who: 'self', by: 8 }, { does: 'mark', mark: 'nineteenth_walked_home' }] },
        { id: 'leave', label: "Let her keep it to herself", then: "You're right. She'll have her reasons. I shall write down 'one', and I shan't write who. It's a good number, one. I don't think I've ever liked it before.", effects: [{ does: 'trust', who: 'self', by: 6 }, { does: 'sanity', by: 2 }] },
      ],
    },
    {
      id: 'name', opening: "Ask {him} whose hand it was", trust: 45, when: [{ is: 'pieces', atLeast: 2 }],
      says: "It was {betrayer}. There, I've said it. {betrayer} came down that hill with your uncle's lamp, crying, and holding it well away, like something that might go off. I hid behind a wall and counted my own fingers. What do you want me to do with it?",
      answers: [
        { id: 'say_it', label: "Say it in front of everybody", hint: "", then: "In front of everybody. With {betrayer} sitting there. My legs have gone, look at that. All right. Nobody else saw. If I don't say it, then nobody saw, and he just died on his own up there.", effects: [{ does: 'learn', topic: 'betrayer' }, { does: 'learn', topic: 'betrayer' }, { does: 'outcome', role: 'witness', ending: 'testified' }, { does: 'morale', by: -4 }, { does: 'journal', title: "Thirteen lanterns", text: "{witness} stood up after supper and said it. {witness} said all of the numbers first: the hooks, the steps, the lamps. It was the only way to get to the name. Afterwards nobody spoke, and then somebody moved along the bench to make room." }] },
        { id: 'keep', label: "Leave it with me, and forget it", then: "You'll carry it, will you? People have offered to carry things for me before. They always give them back. But I'd like to forget it. I'd like to look at a wall, and just see a wall.", effects: [{ does: 'learn', topic: 'betrayer' }, { does: 'learn', topic: 'betrayer' }, { does: 'outcome', role: 'witness', ending: 'silent' }, { does: 'trust', who: 'self', by: 8 }] },
        { id: 'warn', label: "You ought to get right away from here", then: "Off the island? Now, do you mean? I've got a cousin with a boat, and a tide at four. I was only waiting for somebody to say so. I'll count the lamps on the way across. You'll be able to see one if I get there.", effects: [{ does: 'learn', topic: 'betrayer' }, { does: 'learn', topic: 'betrayer' }, { does: 'outcome', role: 'witness', ending: 'gone' }, { does: 'leave', who: 'self' }, { does: 'journal', title: "One lamp", text: "{witness} went at four in the morning, rowing badly. I stood on the shore for an hour. There was a light, a long way out. Then there were two, close together. I have been trying to remember whether there was a second lantern in the boat." }] },
      ],
    },
  ],
  endings: {
    testified: "{first} still counts, but {he} does it aloud now, and people correct {him}. The thirteenth hook is on the wall by the kitchen door. {He} hangs {his} hat on it.",
    silent: "{first} never spoke of the hill road again. Now and then you would find {him} stopped in front of a wall, with one finger lifted; and then {he} would laugh, and shake {his} head, and walk on.",
    gone: "Nobody in Kingsport remembers a rowing boat. But there is a postcard, of a pier, and it has no name on it. It says: 'One hundred and four steps from the station. Two gulls.'",
  },
};

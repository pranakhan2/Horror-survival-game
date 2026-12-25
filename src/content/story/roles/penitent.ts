/** Somebody who sang that night, and wants to be told what it costs. */
import type { RoleArc } from '../sceneTypes';

export const PENITENT: RoleArc = {
  role: 'penitent',
  scenes: [
    {
      id: 'second_row', opening: "Ask {him} where {he} was that night", trust: 20,
      says: "Second row, near the end. I had a good voice. I'm not going to tell you I was forced, because there's enough of that about. I wore a clean collar. I'd like you to know who it is that you're talking to. After that you can suit yourself.",
      answers: [
        { id: 'why', label: "Why are you telling me?", then: "Because you haven't got a face like a shut door. And because it was your uncle. I saw him. I looked straight at him, two rows off, and I knew he didn't belong. I sang louder, so nobody else would notice.", effects: [{ does: 'trust', who: 'self', by: 8 }, { does: 'learn', topic: 'spoiling' }] },
        { id: 'walk', label: "I have nothing to say to you", then: "No. That's fair. If ever you have, I'm at the bottom of the garden most days, digging. It doesn't need digging.", effects: [{ does: 'trust', who: 'self', by: 3 }, { does: 'mark', mark: 'shunned_penitent' }] },
      ],
    },
    {
      id: 'robe', opening: "Ask what {he} is burying", trust: 25,
      says: "My robe. It won't stay down. I've put it six feet under twice, and it's been on the line in the morning, washed. I don't think that anybody's doing it. I think it's only what it does. Would you take it back where it came from? They might have it, if you asked.",
      answers: [
        { id: 'yes', label: "Give it to me", then: "It's heavier than it looks. That isn't the water. Hang it on the peg marked with a herring. That was mine, from when I was six.", effects: [{ does: 'trust', who: 'self', by: 8 }] },
        { id: 'burn', label: "Have you tried burning it?", then: "It hums. Take it by daylight, is my advice, and don't put it round your shoulders, however cold you are.", effects: [{ does: 'sanity', by: -1 }] },
      ],
      errand: { go: 'church', task: "Take the robe back to {church}", title: "A peg with a herring on it", description: "{first} sang with the Third Oath on the night of the nineteenth, and cannot get rid of the robe. It has to go back to its peg at {church}.", found: "There are two hundred pegs, each with a picture over it, for the ones too young to read. You find the herring. When you hang the robe there it shivers, like a horse, and is still. All the others are there too. All of them are damp, and swinging very slightly, as though a door had just been shut on a large crowd." },
    },
    {
      id: 'trial', opening: "Ask {him} what {he} wants from me", trust: 35, when: [{ is: 'pieces', atLeast: 2 }, { is: 'household', atLeast: 2 }],
      says: "I want a trial. I'm not joking. I've been let off by everybody. They say, 'Well, it was a bad time,' and pass the salt. Nobody has ever sat me on a chair, and asked me what I did, and then told me what I owe. Would you? There's enough of you at the house.",
      answers: [
        { id: 'hold', label: "Then we will hold it tonight", then: "Tonight. I'll put a collar on. Don't let them be nice. If one of them starts to be nice, you're to send them out of the room.", effects: [{ does: 'mark', mark: 'trial_called' }, { does: 'join', who: 'self' }, { does: 'journal', title: "The trial", text: "We used the kitchen table. {penitent} sat at the end, and it took three hours. {penitent} was asked about every person who went up that hill, by name, and answered for each. Nobody was nice. At the end {penitent} asked if there was to be a sentence. They all looked at me." }] },
        { id: 'refuse', label: "I am not anybody's judge", then: "You're the only one it was done to. Well, think it over. I shan't run off. I tried that, and I just came round to the same gate.", effects: [{ does: 'trust', who: 'self', by: -4 }, { does: 'mark', mark: 'trial_refused' }] },
      ],
    },
    {
      id: 'sentence', opening: "Tell {him} what has been decided", trust: 30, when: [{ is: 'anyOf', of: [{ is: 'marked', mark: 'trial_called' }, { is: 'marked', mark: 'trial_refused' }] }],
      says: "I'm ready. I've got my good shoes on. I should say that I shan't argue, whatever it is. I've thought of most of the things you might say. I've been through them at night, one after another, like trying on hats.",
      answers: [
        { id: 'pardon', label: "You are forgiven. Go and have your supper", then: "Is that all? No, I didn't mean that. I meant, is that allowed? I had got ready for something so much heavier. I don't know what to do with my arms.", effects: [{ does: 'outcome', role: 'penitent', ending: 'pardoned' }, { does: 'trust', who: 'self', by: 20 }, { does: 'morale', by: 3 }] },
        { id: 'work', label: "One day's work for everyone who died", then: "One day for each. There were a hundred and nineteen that I'd have to answer for. I've a list. That's not even four months. I'll start with Mrs. Lunt's gutters. Yes. Oh, that's a proper sentence. Thank you.", effects: [{ does: 'outcome', role: 'penitent', ending: 'working' }, { does: 'trust', who: 'self', by: 15 }, { does: 'give', item: 'scrap_wood', count: 6 }, { does: 'morale', by: 6 }] },
        { id: 'away', label: "Go away, and don't come back", then: "Away. Yes. There's only the one direction, though, isn't there, on an island. I'd wondered if it would be that. Tell them that I took it well.", effects: [{ does: 'outcome', role: 'penitent', ending: 'marsh' }, { does: 'die', who: 'self' }, { does: 'sanity', by: -8 }, { does: 'journal', title: "The good shoes", text: "They were at the edge of the marsh, side by side, with the socks folded in them. {penitent} had walked in from there. I had only meant that I did not want to look at {penitent} any more. I suppose I could have said so." }] },
      ],
    },
  ],
  endings: {
    pardoned: "{first} has never got used to being forgiven. {He} still asks, about once a year, if you are quite sure. {He} has joined the choir at Kingsport. It took two years for {him} to open {his} mouth.",
    working: "{first} finished the hundred and nineteenth day in the spring, with Mrs. Lunt's gutters, for the second time. Then {he} turned the paper over, and went to see who else there was.",
    marsh: "There is nothing to show where {first} went in. But that part of the marsh has never been known to call out to anyone. People who are lost out there say that a voice tells them, very quietly, to go home.",
    waiting: "{first} is still at the bottom of the garden, digging. {He} looks up whenever the gate goes.",
  },
};

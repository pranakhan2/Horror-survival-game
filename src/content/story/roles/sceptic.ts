/** Somebody with a perfectly good explanation, who goes on measuring. */
import type { RoleArc } from '../sceneTypes';

export const SCEPTIC: RoleArc = {
  role: 'sceptic',
  scenes: [
    {
      id: 'marsh_gas', opening: "Ask what {he} thinks is going on", trust: 15,
      says: "Marsh gas. Bad rye. A chapel full of cousins. I've got it all down in a notebook, with columns. Nobody on this island has eaten anything fresh for three weeks, and the wind has been off the bog. I'd be surprised if people weren't seeing things. I've seen a few myself.",
      answers: [
        { id: 'what', label: "What have you seen?", then: "My brother, twice, at the pump. My brother lives in Ohio. You see? If it were really something uncanny, it wouldn't send me my brother. We don't get on.", effects: [{ does: 'trust', who: 'self', by: 7 }] },
        { id: 'agree', label: "I hope you are right", then: "Everyone says that, and then they look at me as though I had a rash. I'm often right. It's never made me popular. Come and see me if you want something measured.", effects: [{ does: 'trust', who: 'self', by: 6 }] },
      ],
    },
    {
      id: 'the_ring', opening: "Ask {him} how the measuring goes", trust: 25,
      says: "Badly. There's a stone circle up there. I've paced it at sixty-one, at fifty-eight, and at sixty-one again. That's my boots. So I left a tape there, a proper steel one, pegged down at both ends. I'd be glad if you would read it off for me. Just the number. Don't tell me anything else about it.",
      answers: [
        { id: 'go', label: "I will read you the number", then: "To the nearest eighth of an inch. And note the time. People never note the time.", effects: [{ does: 'trust', who: 'self', by: 5 }] },
        { id: 'else', label: "What else would there be to tell?", then: "Nothing. That's what I'm saying. There wouldn't be anything.", effects: [{ does: 'sanity', by: -1 }] },
      ],
      errand: { go: 'standing_stones', task: "Read the steel tape at {stones}", title: "To the nearest eighth of an inch", description: "{first} is certain that there is a natural explanation for all this, and has pegged a steel tape across the ring at {stones} to prove it. I am to read off the number, and the time, and nothing else.", found: "It's sixty-one feet and three eighths. You write that down, and the time. The tape's pegged at both ends, and it's as tight as a wire. Then you walk round the outside of the ring, to get warm, counting. It's forty paces round. You're not a mathematician. You go round again, with a hand on the stones. It is bigger across than it is round." },
    },
    {
      id: 'the_number', opening: "Give {him} the measurement", trust: 30, when: [{ is: 'pieces', atLeast: 1 }],
      says: "Sixty-one and three eighths. Thank you. That's most satisfactory. And you didn't notice anything? You've gone a funny colour. No, don't tell me. I asked you not to. Well, you might tell me one thing. Did you happen to walk round it?",
      answers: [
        { id: 'true', label: "Forty paces. You had better sit down", then: "Forty. Then it's not round. It's not anything. I got forty as well, you see. I got it four times. I put down that I'd had a temperature. I've been so careful, and all I was being careful of was that.", effects: [{ does: 'mark', mark: 'sceptic_told' }, { does: 'trust', who: 'self', by: 8 }] },
        { id: 'lie', label: "No. I came straight back", then: "Good. Good, that's quite right. No reason that you should. I'll put, 'Observer noticed nothing.' You're a decent liar. My brother used to do that for me too.", effects: [{ does: 'mark', mark: 'sceptic_spared' }, { does: 'trust', who: 'self', by: 10 }] },
      ],
    },
    {
      id: 'the_paper', opening: "Ask what the notebook is for now", trust: 40, when: [{ is: 'pieces', atLeast: 2 }],
      says: "I've crossed out marsh gas. I've crossed out rye. All I've got left is the measurements, and they're good measurements. I could send them to a journal. They'd have forty men out here by the summer, with drills. Or there's the stove. I've been sitting here looking from one to the other.",
      answers: [
        { id: 'publish', label: "People ought to know", then: "They ought. That's what it's all been for, hasn't it, all my life, that people ought to know. I'll put your name in the acknowledgements. I hope that the two of us won't be sorry.", effects: [{ does: 'outcome', role: 'sceptic', ending: 'published' }, { does: 'trust', who: 'self', by: 10 }] },
        { id: 'burn', label: "Put it in the stove", then: "I never burned a number before. It goes up just like anything else. There. I feel quite sick. I feel about nineteen. Do you want a cup of tea? I'm not going to time it.", effects: [{ does: 'outcome', role: 'sceptic', ending: 'burned' }, { does: 'trust', who: 'self', by: 15 }, { does: 'morale', by: 4 }] },
        { id: 'go_on', label: "Go on measuring. One of us should", then: "Even when it doesn't come out? Especially then. Yes, all right. You go and be brave at it, and I'll write down how far away you were standing.", effects: [{ does: 'outcome', role: 'sceptic', ending: 'measures' }, { does: 'trust', who: 'self', by: 15 }, { does: 'give', item: 'flare', count: 2 }, { does: 'mark', mark: 'sceptic_at_the_ring' }] },
      ],
    },
  ],
  endings: {
    published: "{first}'s paper came out in the spring, in a respectable journal, and nobody believed a word of it. Forty men did come. Thirty-eight of them went home again. {He} has never written another.",
    burned: "{first} keeps bees now. {He} doesn't count them.",
    measures: "{first} still goes up to the ring, on the first of every month, with the steel tape. It is sixty-one and three eighths across. It is a hundred and ninety-three round. {He} writes that down every time, with the hour, and underlines it.",
    explains: "{first} maintains to this day that it was the rye. {He} has moved a good long way inland, and will not have a tape measure in the house.",
  },
};

/** What the player writes down the first time each kind of creature is met. */
import type { MonsterKind } from '../ids';

export const BESTIARY: Record<MonsterKind, { title: string; text: string }> = {
  fogwalker: {
    title: "The Changed",
    text: "It had on a Sunday suit, and one shoe. I took it for a drowned man, and then it breathed, with a great deal of trouble, through the side of its neck. They are islanders. What ought to take forty years has been done to them in a week, and left half done, so they are drowning up here in the air. It put its hands out to me. I think it was asking. I have to remember they can break a man's arm, asking.",
  },
  thrall: {
    title: "Acolytes",
    text: "Sea-green robes, sodden to the knee, and on one a tiara of that whitish gold, which had been made for no shape of head I know. They were near the ring when it opened, and looked. They are still trying to finish the hymn. When they stop singing it is because they have seen you, and there was no anger in it, only the irritation of people interrupted in church.",
  },
  gaunt_hound: {
    title: "Ghouls",
    text: "I had supposed they were dogs. They lope, and stand up, and lope again; the hide is like rubber, and the face is a dog's as a caricature is. They make a noise among themselves, a meeping, a glibbering, and the worst of it is the give-and-take. That is conversation. The cemetery has always had them, I am told. They eat the dead, and are courteous about it. They seem lately to be unsure which of us are which.",
  },
  mire_lurker: {
    title: "Something in the marsh",
    text: "I cannot describe it, because it had not decided. A black, iridescent swell in the bog-water, and eyes coming up in it like bubbles, and bursting. It said 'Is that you?' in my voice. Then it said 'Tekeli-li', in no one's. My uncle has a note: the deep people keep such things as we keep oxen, and this is a bud, a cutting, a mere spoonful. He has underlined spoonful.",
  },
  whisperer: {
    title: "A Colour",
    text: "It was a colour. I do not mean that it was a thing of some colour. It drifted between the trees with no edges, and where it had been the grass was grey, and went to powder. There is a place like that west of Arkham where they have built a reservoir over it. It has no eyes. I was as sure that it was looking at me as I have ever been of anything, and what I felt was not malice, but appetite, and not even for me.",
  },
  tide_horror: {
    title: "A Deep One",
    text: "Full-grown. Taller than a door, grey-green and white-bellied, with a ridge along the back, and a great wide head that did not blink. It came up out of the surf in a kind of hop and stood upon the shingle, at its ease. It was neither mad nor an animal. It looked me over as one looks at a nephew. Unless they are killed they do not die, so that it may well have known my great-grandmother. I believe it was about to say so.",
  },
  unraveled: {
    title: "The Unravelled",
    text: "{hierophant} is in the gate. I had thought of him as standing in it, like a man in a doorway, but he is in it as a splinter is in a hand. The robe goes in at the waist and does not come out. Above that he opens, and goes on opening, into globes, iridescent, crowding, each of them full of a light that I could not look at and could not feel had noticed my trying. That was not the thing itself. It was only the thing showing through him.",
  },
};

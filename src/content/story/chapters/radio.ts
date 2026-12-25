/**
 * Three tellings of the radio mast, which is the road to the ferry. The way of raising it is
 * worked out from papers; who it is that answers differs. The boat comes in all of them.
 */
import type { ChapterVariant, VariantStep } from './variantTypes';

const RAISE_THE_MAST: readonly VariantStep[] = [
  { id: 'fuse', do: 'part', item: 'fuse', task: "Find a fuse for the generator at {place}" },
  { id: 'fuel', do: 'part', item: 'fuel_can', task: "Find a can of fuel for the generator at {place}" },
  { id: 'power', do: 'power', task: "Start the generator at {place}" },
  { id: 'part', do: 'bring', item: 'radio_part', count: 1, task: "Find a radio part for the transmitter" },
  { id: 'mend', do: 'transmitter', task: "Repair the transmitter at {place}" },
];

const DIAL = { options: ["Up to the red mark", "Down to the red mark", "Quarter turn left", "Quarter turn right", "Press the key once"], told: ["up to the red mark", "down to the red mark", "a quarter turn left", "a quarter turn right", "one press of the key"] } as const;

const THE_SHIPPING_FORECAST: ChapterVariant = {
  id: 'radio_operator', chapter: 'radio', title: "The Mast: a man called Pratt",
  description: "The mast at {radio} could reach the mainland. It wants power, and a part for the transmitter, and then a radio set at the house to speak through it. But everyone who has tried has only got music. The last operator found the channel that isn't music, and wrote the way to it down. If I can get through, there's a ferry for all of us.",
  asks: ['sceptic', 'witness', 'keeper'],
  spoken: "The mast still works, if you feed it. You'll need fuel, a fuse, and a part for the transmitter. But tuning it is a trick. There's a man called Pratt at Kingsport who sits up all night with a set, because nobody ever told him to stop. If you can find his channel, he'll talk. He's lonely. He'll want to tell you about his boat.",
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the mast ({personSite})" },
    { id: 'notes', do: 'read', paper: 0, task: "Read the last operator's notes at {noteSite}" },
    ...RAISE_THE_MAST,
    { id: 'set', do: 'build', structure: 'radio_set', task: "Build a radio set at the house" },
    {
      id: 'tuning', do: 'examine', at: 'house', looks: ['machine', 'writing_desk'], task: "Tune the set, as the operator did",
      scene: { title: "Between stations", text: "You put the headphones on. Dance music, very far away, with something wrong about the time. A woman reading out a list of fish. A good deal of breathing. And somewhere between them, there and gone, a man clearing his throat." },
      puzzle: { ...DIAL, length: 4, wrong: "The music swells up, all at once, as if somebody had opened the door of a ballroom. You find that your foot's tapping. You pull off the headphones.", penalty: [{ does: 'sanity', by: -3 }], nudge: "The operator's way of finding Pratt is this: {tuning}. It takes a light hand." },
      done: { title: "Pratt", text: "'...wouldn't you know it, the bilge pump,' says a flat, tired, ordinary voice. 'Hello? Is somebody there?' You can't speak for a second. You tell him where you are. There's such a long silence that you think you've lost him. 'I've been calling that island for eleven days,' says Pratt. 'They told me there was nobody on it. You sit tight. I'll go and get somebody out of bed.'" },
    },
  ],
  papers: [
    { title: "Operator's notes", text: "To raise Pratt. Warm her up first.\n\nFirst, {tuning1}. Wait for the woman with the fish to go by. {Tuning2}. Now it'll go quiet, and you'll think that you've broken it, and you haven't. {Tuning3}. And last of all, {tuning4}.\n\nWhatever you do, don't stop on the music. I stopped on it for ten minutes in August, and my wife says that I was gone for two days." },
  ],
  done: "I have spoken to the mainland. A man called Pratt has been calling this island every night for eleven days, with no orders to, because it didn't seem right to him that nobody answered. They're sending the ferry. He asked me what I'd like to hear about while we waited, so I asked him about the boat.",
  aftermath: [{ does: 'mark', mark: 'knows_pratt' }, { does: 'morale', by: 6 }],
};

const THE_RECORDING: ChapterVariant = {
  id: 'radio_recording', chapter: 'radio', title: "The Mast: the raid is still on the air",
  description: "The mast at {radio} could reach the mainland. It wants power, and a part for the transmitter, and then a radio set at the house to speak through it. The trouble is what's on the channel already. In 1928 the Navy used this mast, for the business at Innsmouth, and my uncle writes that it has never stopped sending. I'll have to find the way through underneath.",
  asks: ['witness', 'penitent', 'order_child'],
  spoken: "The mast can still send, but you won't get a word in. It's the old Navy traffic, from when they went after Innsmouth. Fifty years, and it's still going round up there. My father used to listen to it on Sundays. There's one officer who asks the same question every night at ten, and nobody's ever answered him. My father couldn't stand it. He used to shout at the wireless.",
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the mast ({personSite})" },
    { id: 'notes', do: 'read', paper: 0, task: "Read the signals clerk's page at {noteSite}" },
    ...RAISE_THE_MAST,
    { id: 'set', do: 'build', structure: 'radio_set', task: "Build a radio set at the house" },
    {
      id: 'tuning', do: 'examine', at: 'house', looks: ['machine', 'writing_desk'], task: "Get the old signals to stand aside",
      scene: { title: "February 1928", text: "'Charges away. Charges away. God, there are lights down there.' The voices are young. They come round, and round again, like horses on a carousel. Then there's a click, and one that's tired and careful, an officer's. 'Shore station, this is Farrow. Are they people? Shore station, I say again. Are they people? Request guidance.' A hiss. 'Charges away.'" },
      puzzle: { ...DIAL, length: 4, wrong: "'Charges away,' says the boy again. The cups jump on the shelf. It's not possible for a recording to do that.", penalty: [{ does: 'sanity', by: -4 }], nudge: "It's the clerk's own procedure for making a channel clear. {Tuning}. Then speak." },
      done: { title: "Guidance", text: "The traffic drops away on both sides. There's just Lieutenant Farrow, breathing, on an empty line. 'Shore station?' he says. You had meant to go straight through to Kingsport. 'Yes,' you say. 'Yes, they were.' He's quiet for a time. 'Thank you,' he says. 'I rather thought so. Out.' It never comes round again. The next voice is a girl on the Kingsport switchboard, in this year, asking who on earth's on this line." },
    },
  ],
  papers: [
    { title: "Signals clerk, U.S. Navy, 1928", text: "To clear the channel for urgent traffic, by order.\n{Tuning1}.\n{Tuning2}.\n{Tuning3}.\n{Tuning4}. Then speak.\n\n(In pencil:) Lt. F. has sent the same query nine times. I have passed it up nine times. They tell me there'll be no reply and to log it as interference. I've logged it as it was. If you're reading this and there is anyone in charge, would you please tell him something?" },
  ],
  done: "I have spoken to the mainland. They are sending the ferry. I told a dead man that he had been right to ask, and he went off the air after fifty years. I don't suppose that there is a form for it.",
  aftermath: [{ does: 'mark', mark: 'answered_farrow' }, { does: 'sanity', by: 5 }],
};

const THE_OTHER_EXCHANGE: ChapterVariant = {
  id: 'radio_below', chapter: 'radio', title: "The Mast: a very helpful voice",
  description: "The mast at {radio} could reach the mainland. It wants power, and a part for the transmitter, and then a radio set at the house to speak through it. The operator's page warns me that there are two people who may answer. One's in Kingsport. The other is quicker, and much more polite, and he says that on no account should it be told how many of us there are.",
  asks: ['betrayer', 'sea_bound', 'witness'],
  spoken: "The mast works, if you feed it. I'd be careful who you talk to. We had a lovely man on the radio all summer. He gave us the weather, and he was always right. He remembered everybody's birthday. Then somebody thought to ask him what street he lived on, and he told us, and there's no such street in Kingsport. But my grandmother used to talk about it.",
  steps: [
    { id: 'ask', do: 'ask', task: "Ask {person} about the mast ({personSite})" },
    { id: 'notes', do: 'read', paper: 0, task: "Read the operator's warning at {noteSite}" },
    ...RAISE_THE_MAST,
    { id: 'set', do: 'build', structure: 'radio_set', task: "Build a radio set at the house" },
    {
      id: 'tuning', do: 'examine', at: 'house', looks: ['machine', 'writing_desk'], task: "Get past the first voice to the second",
      scene: { title: "'Kingsport here'", text: "It answers before you've touched the dial. 'Kingsport here! We've been so worried. How are you all bearing up?' It's a warm voice, a good voice, with just a little echo on it, as though the man were speaking in a swimming bath. 'Now then. How many of you are there, and which of you can swim?'" },
      puzzle: { ...DIAL, length: 4, wrong: "'You don't want to do that,' says the voice kindly. 'You'll lose me. There. That's better. You were going to say how many.'", penalty: [{ does: 'sanity', by: -5 }], nudge: "To get by the first one, the operator did this, and did it while he was still talking: {tuning}. He's always there again next time, and never offended." },
      done: { title: "The other one", text: "'Well, it's been a pleasure,' says the voice, not at all put out. 'We'll see you, of course, whichever way you come.' Then there's a click, and a great deal of static, and a rude, cross, wonderful man who wants to know who you are and what you think you're playing at, because this channel is for the Coast Guard. You could kiss him." },
    },
  ],
  papers: [
    { title: "Operator's warning", text: "THERE ARE TWO OF THEM. The first to answer isn't Kingsport. You'll like him.\n\nWhile he's talking, and don't let him know, you do {tuning1}, and {tuning2}. He'll say something nice about your mother. {Tuning3}. Now he'll ask how many you are. DON'T TELL HIM. {Tuning4}, quick, and you'll be through to the real one, who is a pig.\n\nI told him about the crew of the Hallett boat. He was so interested. He wanted to know what they'd like for their tea." },
  ],
  done: "I have spoken to the mainland, the real one, I think. He swore at me. They are sending the ferry. The other voice came on again as I was taking off the headphones, only to wish us a smooth crossing. I hadn't told him that there was to be one.",
  aftermath: [{ does: 'mark', mark: 'voice_below' }, { does: 'sanity', by: -3 }],
};

export const RADIO_VARIANTS: readonly ChapterVariant[] = [THE_SHIPPING_FORECAST, THE_RECORDING, THE_OTHER_EXCHANGE];

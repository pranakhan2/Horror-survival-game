/** Encounters on the road and in the open: people, animals and other things, met once and not again. */
import type { Encounter } from '../sceneTypes';

export const ROAD_ENCOUNTERS: readonly Encounter[] = [
  {
    id: 'hierophant_asks_the_way', where: 'road', when: [{ is: 'truth', topic: 'fate', value: 'walking' }, { is: 'hour', from: 16, to: 21 }], title: "A man in green",
    text: "He's barefoot, in a long green robe with grass on it, and he waits until you are close, so as not to startle you. 'Good evening,' he says. 'I wonder if I'm right for the chapel? They'll be waiting. I have the strangest feeling that I've been already.' Along one side of him, where there ought to be a shadow, there isn't one.",
    answers: [
      { id: 'point', label: "Send him to the chapel", hint: "It is where he thinks he is going.", then: "'You're very kind,' says {hierophant}, and goes off the other way. After twenty steps he stops, and looks at his feet, and then at the road, and you can see him getting ready to ask somebody. There isn't anybody but you. You've already gone.", effects: [{ does: 'mark', mark: 'hierophant_walks_on' }] },
      { id: 'tell', label: "Tell him that it is over", hint: "He may not thank you.", then: "You tell him all of it. He listens with his head on one side. 'And did anybody get hurt?' he asks at last. You say that they did. He nods, for a long time, as if somebody were going down a list. Then he takes off the robe, folds it, and gives it to you. Under it there's only an old man in a nightshirt, and then not that.", effects: [{ does: 'mark', mark: 'hierophant_released' }, { does: 'sanity', by: 4 }, { does: 'learn', topic: 'want' }] },
      { id: 'home', label: "Ask him to come home with you", hint: "The household will not like it.", then: "He sits by your fire that evening with his hands in his lap, thanking people. Nobody will sit on that side of the room. In the morning the chair's empty, and the blanket's folded on it, and somebody has swept the hearth.", effects: [{ does: 'mark', mark: 'sheltered_hierophant' }, { does: 'morale', by: -8 }, { does: 'learn', topic: 'fate' }] },
    ],
  },
  {
    id: 'milk_float', where: 'road', when: [{ is: 'hour', from: 6, to: 11 }], title: "The milk",
    text: "A handcart's coming up the road with nobody pushing it. It stops outside a house that has no door, and there's a clink, and it goes on to the next. When it gets level with you, it stops. There are eleven full bottles in it, and one empty, with a note rolled up in the neck.",
    answers: [
      { id: 'read', label: "Read the note", hint: "It isn't addressed to you.", then: "'None today, thank you, we have all gone to the sea. Please go on leaving it for Mrs. Lunt, as she is too old to change and will only fret.' You think of Mrs. Lunt, whoever she is, coming out each morning to a full bottle. You push the cart to the top of the hill for it.", effects: [{ does: 'sanity', by: 3 }] },
      { id: 'take', label: "Take a bottle", hint: "It's milk.", then: "It's cold, and good, and you drink it standing in the road. When you look down, there's a saucer's worth of coins in the cart that wasn't there before. It's your change.", effects: [{ does: 'sanity', by: 4 }] },
    ],
  },
  {
    id: 'car_with_radio', where: 'road', title: "A car with its lights on",
    text: "It's in the ditch, with both doors open. The dashboard's lit. A ball game is on the radio, and the crowd is happy about something. You know the voice. It's the World Series, and you know the score too, because you listened to this game in your own kitchen a fortnight ago. It went to six. This one's going to a seventh.",
    answers: [
      { id: 'listen', label: "Sit in the car and hear the end of it", hint: "It will take a while.", then: "You stay to the last out. It's a wonderful game. When it's over the announcer says good night to the listeners at home, and then, in the same voice, 'and to the gentleman in the car'. The lights go out. In the glove box there are batteries, still warm.", effects: [{ does: 'pass', minutes: 40 }, { does: 'give', item: 'batteries', count: 2 }, { does: 'sanity', by: -2 }] },
      { id: 'off', label: "Turn it off", hint: "You know how it ended.", then: "It takes three goes at the knob. In the quiet you can hear a second one, faintly, down the road, with the same game on; and past it another." },
    ],
  },
  {
    id: 'dog_that_counts', where: 'road', title: "A sheepdog",
    text: "A black and white dog has the road blocked. It isn't growling. It runs round behind you, and lies down, and stares, and when you move the wrong way it's there before you. You understand after a minute that you're being brought in. There's a gate ahead, standing open, and a field, and in the field about a dozen people are standing in a neat bunch, facing inward.",
    answers: [
      { id: 'whistle', label: "Whistle it off", hint: "You'd want to know how a farmer does it.", then: "You try two notes, up and then down. The dog drops as if you'd shot it, and gives you such a look of relief. No one's told it to stop since the nineteenth. It lies there with its chin on its paws. When you look back it's asleep in the middle of the road, and the people in the field have started to wander off.", effects: [{ does: 'mark', mark: 'rested_the_dog' }, { does: 'sanity', by: 4 }] },
      { id: 'over', label: "Go over the wall, quickly", hint: "You'll tear something.", then: "You leave part of your sleeve on the wire. Behind you the dog barks twice, not angrily. It's counting. It has got to thirteen, and it knows that's right, and one of them is on the wrong side of the wall." },
    ],
  },
  {
    id: 'procession', where: 'road', when: [{ is: 'hour', from: 18, to: 24 }], title: "People going by",
    text: "You hear them before you see them, a lot of feet, not in step. You get down in the ditch. They come by carrying things: a mattress, a clock, a birdcage with a cloth on it. It takes ten minutes. They're moving house. They're all going down to the harbour, in the dark, and nobody's speaking, and the last of them is a small boy with a goldfish bowl, walking with tremendous care.",
    answers: [
      { id: 'boy', label: "Speak to the boy", hint: "Quietly.", then: "'Where are you taking him?' you say. He stops. He's got the eyes already, but he's not old. 'He was only little,' says the boy, about the goldfish. 'They said we'd got to take him back where there's room.' He looks at you, and at the bowl, and at the others getting further off. Then he puts it into your hands and runs.", effects: [{ does: 'mark', mark: 'has_goldfish' }, { does: 'morale', by: 5 }, { does: 'journal', title: "A goldfish", text: "I have been given a goldfish. I walked home with it in the dark, at about the pace of a bride. It is on the kitchen window sill. Nobody at the house has asked me anything about it, but somebody has given it a stone to look at." }] },
      { id: 'down', label: "Keep down until they have passed", hint: "There are a great many of them.", then: "You lie there with your face in the wet grass. After they've gone, there's a teaspoon in the road. You pick it up, and then you put it back, in case they should miss it.", effects: [{ does: 'sanity', by: -2 }] },
    ],
  },
  {
    id: 'telephone_box', where: 'road', title: "A telephone",
    text: "The kiosk's leaning over, and the wire goes nowhere; you can see the end of it hanging. The telephone is ringing. It has been ringing for some time, by the sound of it, because whoever it is has got into the way of letting it go on.",
    answers: [
      { id: 'answer', label: "Answer it", hint: "It's what one does.", then: "'There you are,' says a woman. She sounds out of breath. 'Now, have you had your supper? And is he looking after you?' It is your mother. She's asking for a small boy. She must have rung your uncle's, that first summer, every night. You say that you've had fish fingers. 'Good boy,' she says. 'I'll come and get you soon.' And of course she did.", effects: [{ does: 'sanity', by: 6 }, { does: 'mark', mark: 'mother_rang' }] },
      { id: 'leave', label: "Let it ring", hint: "It can't be for you.", then: "It stops when you're about a hundred yards off. You find that you've been holding your breath. Then from the next kiosk, further along, it starts again.", effects: [{ does: 'sanity', by: -3 }] },
    ],
  },
  {
    id: 'postman', where: 'road', when: [{ is: 'pieces', atLeast: 1 }], title: "The post",
    text: "The postman is sitting on a wall with his bag between his feet. He's one of the Changed, very far gone. He can't have been able to read the addresses for a week. He's put a letter into every hole he could find on this road: a drain, a hollow tree, a dead man's coat. He holds one out to you, hopefully, upside down.",
    answers: [
      { id: 'help', label: "Take the bag, and read them out to him", hint: "You could do the rest of the road together.", then: "'Waite, the Beeches,' you say, and he's off up the path like a boy. You do nineteen houses. At the last there's just one left in the bag, with your own name on it, posted in August. It's a gas bill. You sign for it. He gets down off his wall and stands to attention.", effects: [{ does: 'pass', minutes: 45 }, { does: 'sanity', by: 5 }, { does: 'give', item: 'sealed_letter' }] },
      { id: 'take', label: "Take the one that he is offering", hint: "He'd like you to.", then: "It's for a Miss Snow, at a house that you have passed, that hasn't got a roof. He watches until you've put it away safely in your pocket. He touches his cap; and there's a sort of comb of bone where the peak ought to be.", effects: [{ does: 'give', item: 'sealed_letter' }] },
    ],
  },
  {
    id: 'woman_with_pram', where: 'road', title: "A pram",
    text: "She's well dressed, and she's pushing the pram with one hand. With the other she keeps the hood down. 'Don't look at him,' she says pleasantly, when she's near. 'He's only just dropped off.' The pram's dripping. Something in there turns over, with a noise like wet leather, and gives a perfectly ordinary baby's sigh.",
    answers: [
      { id: 'admire', label: "Say that he sounds like a good baby", hint: "It's the usual thing.", then: "She goes quite pink. No one's said it, you can see that. 'He is,' she says. 'He's ever so good. It's only that he can't be let get dry.' She tells you what he weighs. She asks if you've any of your own. When she's gone on there's a line of wet down the road, with four neat wheels, and beside them the marks of a very sensible pair of shoes.", effects: [{ does: 'sanity', by: 3 }, { does: 'morale', by: 2 }] },
      { id: 'look', label: "Look under the hood", hint: "You would only wonder.", then: "He's looking straight up at you. He has got no eyelids, and his hands are already the wrong shape, and he's wearing a yellow knitted hat. You're the first thing he has seen today that isn't fog. He laughs. She has him covered again, and she's away down the road, running, before you can think of what you ought to have said.", effects: [{ does: 'sanity', by: -5 }, { does: 'mark', mark: 'saw_the_baby' }] },
    ],
  },
  {
    id: 'road_menders', where: 'road', title: "Road works",
    text: "MEN AT WORK, says the sign, and there's a lamp on it, lit. Behind it somebody has dug a trench, dead straight, across the road, and through a garden, and through the front room of a cottage. It's very well done. There's a spade standing up in the end of it, and the handle's still warm. The trench is heading for the hill.",
    answers: [
      { id: 'follow', label: "Look along the bottom of it", hint: "There's something laid in there.", then: "It's a bell wire. It goes from somewhere down on the shore to somewhere up on the hill. Every few yards it's been tacked down, by a tradesman, with a little brass staple. So that someone at one end can ring, and somebody at the other end will know to come. You cut it. You take the length that's loose.", effects: [{ does: 'give', item: 'wire', count: 2 }, { does: 'mark', mark: 'cut_the_bell_wire' }] },
      { id: 'lamp', label: "Take the lamp oil and leave it alone", hint: "It would be a pity to waste it.", then: "You fill your bottle, and the lamp goes out. A long way down the trench, in the dark, somebody says, 'Oi.'", effects: [{ does: 'give', item: 'lamp_oil' }, { does: 'sanity', by: -2 }] },
    ],
  },
  {
    id: 'your_own_footprints', where: 'road', when: [{ is: 'dreading', sanityBelow: 60 }], title: "Footprints",
    text: "There are footprints ahead of you in the mud. You put your boot beside one. It's your boot. The left heel's worn in the same place. They're fresh, and you haven't been here. You follow them for a bit, and you see where you stopped, and stood, and turned round. After that they get further apart.",
    answers: [
      { id: 'turn', label: "Turn round, as they did", hint: "He must have had a reason.", then: "You do it at the very place. Nothing's there. There is only the road, and the fog, and, about fifty yards behind, a man in your coat who has stopped too, and is looking down, and putting his boot beside something in the mud." , effects: [{ does: 'sanity', by: -5 }] },
      { id: 'scuff', label: "Scuff them out as you go", hint: "So that nobody else need see them.", then: "It takes you a while, and you feel a fool, and also a good deal better. At the last of them there's a button in the mud. You look down at your coat. It's got all of its buttons. You keep it, all the same, against the day.", effects: [{ does: 'sanity', by: 3 }] },
    ],
  },
  {
    id: 'the_suspect_at_night', where: 'road', when: [{ is: 'unmarked', mark: 'accused_wrongly' }, { is: 'hour', from: 19, to: 24 }], title: "{suspect}, digging",
    text: "You see the lantern first. {suspect} is on the verge, with a spade, filling something in. It's about the length of a small dog. {suspect} sees you, and stands there, and doesn't say anything at all, which is worse than if there had been some story ready.",
    answers: [
      { id: 'ask', label: "Ask what is in the hole", hint: "You've a right to know.", then: "'A dog,' says {suspect}. 'It was your uncle's. It's been sitting on his grave since the funeral, and it wouldn't eat, and this morning it had stopped.' There's a collar in the lantern light. 'I didn't tell you, because I thought that you'd had enough to be going on with.'", effects: [{ does: 'mark', mark: 'suspect_buried_dog' }, { does: 'sanity', by: -2 }] },
      { id: 'help', label: "Pick up the other end, and ask nothing", hint: "It's heavy work alone.", then: "You finish it between you. {suspect} stamps the turf down, and stands with bent head for as long as it takes to say something short. 'He'd have liked you,' {suspect} says, on the way back, and you don't find out until later that it was the dog.", effects: [{ does: 'mark', mark: 'suspect_buried_dog' }, { does: 'sanity', by: 3 }] },
    ],
  },
];

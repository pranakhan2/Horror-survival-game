/** Encounters that belong to a kind of place. */
import type { Encounter } from '../sceneTypes';

export const PLACE_ENCOUNTERS: readonly Encounter[] = [
  {
    id: 'school_register', where: ['village'], title: "The school",
    text: "All the small chairs have been put up on the desks, as they are on a Friday. The blackboard's clean, but for one corner: 'DO NOT RUB OUT'. Under it there is a list of who feeds the hamster. You count back through the days. It's today, and it's nobody.",
    answers: [
      { id: 'feed', label: "Feed the hamster", hint: "If there's still a hamster.", then: "There is. It has been stuffing its face for a fortnight on a burst bag, and is as round as a ball. You give it water. You write your name on the board, against today, and stand back. Then, as nobody else is going to, you put it down for tomorrow.", effects: [{ does: 'sanity', by: 6 }] },
      { id: 'desks', label: "Look through the desks", hint: "Children keep things.", then: "You get string, a compass, a dead beetle in cotton wool, and a box of matches that some boy had no business with. There's a drawing, too, in every single desk, of the same tall lady. She's got her finger to her lips.", effects: [{ does: 'give', item: 'matches' }] },
    ],
  },
  {
    id: 'barber', where: ['village'], title: "The barber's",
    text: "The pole's turning. Inside, the barber has a customer under a hot towel, and he's stropping a razor. He has been one of the Changed for some time, and he's working by memory. 'Be with you in a minute, sir,' he says, in a voice full of water. The man under the towel lifts one finger off the arm of the chair. Then he does it again. It's a signal.",
    answers: [
      { id: 'next', label: "Say that you're in a hurry, and sit down", hint: "It might get the other man out of the chair.", then: "He's a professional. He whips off the towel, and there's a farmer under it, grey in the face, who says that that will do very nicely, and goes out of the door like a hare. That leaves you. The razor's cold and quite steady. It is, you have to say, the best shave that you've ever had. He won't take anything for it.", effects: [{ does: 'sanity', by: -4 }, { does: 'morale', by: 6 }, { does: 'mark', mark: 'shaved' }] },
      { id: 'mirror', label: "Turn his mirror round to face him", hint: "He may not know.", then: "He looks. He leans in, and turns his head, this way and that; he feels under the jaw where the skin's come up in folds. You'd thought that he might scream. He only sighs, and he reaches for the brush. When you leave he's lathering himself with enormous care, and the other man's gone.", effects: [{ does: 'sanity', by: -2 }, { does: 'morale', by: 6 }] },
    ],
  },
  {
    id: 'jury_of_gulls', where: ['fishing_camp', 'ferry_dock'], title: "The gulls",
    text: "They're standing in a ring on the shingle, forty or fifty of them, every one facing inward, and none of them is making a sound. There is one gull in the middle. It looks like any other. When you come up they all turn their heads to you, and wait, as if you'd been sent for.",
    answers: [
      { id: 'guilty', label: "Point at the one in the middle", hint: "They seem to want somebody to.", then: "It's over in a moment, and you wish that you hadn't. Then they fly up, screaming, quite like gulls. There's a ring of shingle left with not a feather on it, and in the middle, where it had been standing on it, is a pale gold ear-ring.", effects: [{ does: 'give', item: 'keepsake' }, { does: 'sanity', by: -4 }] },
      { id: 'pardon', label: "Take off your hat to it, and walk on", hint: "Whatever it did.", then: "There's a sort of mutter. They look at each other. The one in the middle walks out through the ring, not hurrying, and as it goes past you it says 'Obliged,' or you think it does. For days afterwards, whenever you're on the shore there's one gull that keeps up.", effects: [{ does: 'sanity', by: 3 }, { does: 'mark', mark: 'pardoned_gull' }] },
    ],
  },
  {
    id: 'net_menders', where: ['fishing_camp'], title: "Nets",
    text: "Four old men in a shed, mending a net. They nod to you, and shove up. They've been at it since before the war, they say, and which war doesn't seem to be settled. It's the biggest net that you've ever seen. It goes out of the back of the shed and over the hill. The mesh is about a yard across. 'It's what they asked for,' says one of them.",
    answers: [
      { id: 'mend', label: "Sit down and do a few knots", hint: "They'll show you.", then: "You learn it quickly. There's no talk. After an hour the man next to you leans over and undoes your last three without a word, and does them again. 'You want them so they'd hold a man,' he says, 'but not so he'd mind.' They give you a coil to practise on.", effects: [{ does: 'pass', minutes: 60 }, { does: 'give', item: 'rope' }, { does: 'sanity', by: -1 }] },
      { id: 'cut', label: "Ask them what they'll do when it's finished", hint: "It must be nearly done.", then: "They stop. It's plain that this has never come up. They look at the net, and at each other, and one of them begins to laugh, wheezing, and wipes his eyes on a hand with webs. 'Finished!' he says. Then he takes out his knife, and picks a place, and begins quite cheerfully to unpick it.", effects: [{ does: 'sanity', by: 4 }, { does: 'mark', mark: 'net_unfinished' }] },
    ],
  },
  {
    id: 'scarecrow_with_watch', where: ['farm'], title: "A scarecrow",
    text: "It has a good suit on, and a wristwatch, and the watch is right. The hands are gloves stuffed with straw. All round it, in a wide circle, the crows are sitting on the ground, listening. You get the feeling that you've come in during a pause.",
    answers: [
      { id: 'pocket', label: "Go through its pockets", hint: "It's a very good suit.", then: "There's a wallet, with a farmer's licence, and a snapshot of the farmer in that suit. There's a note, too: 'Mary, I feel so much better out here. I will be in for supper if I remember how. Do not let them take the watch.' You button the pocket up again. On your way to the gate, something behind you clears its throat, drily.", effects: [{ does: 'sanity', by: -4 }] },
      { id: 'hat', label: "Put its hat straight", hint: "It has slipped.", then: "You do it as you would for anybody. Next day there's a sack at your gate, with a turnip lantern on it to say who it's from; and there's straw all the way down the drive, and in the yard, up to the kitchen window, and away.", effects: [{ does: 'give', item: 'canned_food', count: 2 }, { does: 'mark', mark: 'scarecrow_grateful' }] },
    ],
  },
  {
    id: 'cow_in_parlour', where: ['farm'], title: "The best room",
    text: "There's a cow in the farmhouse parlour. She has been there for days, by the state of the carpet. The door has been wedged, from inside, with a chair, and beside the chair there is a farmer's wife, sitting bolt upright, with a shotgun, asleep. The cow looks at you over the top of her with a kind of plea.",
    answers: [
      { id: 'wake', label: "Wake the woman gently", hint: "Stand to one side.", then: "She doesn't shoot. 'It's her they want,' she says, before she's got her eyes open. 'Everything that they've touched gives salt. She's the last one that gives milk.' You milk her between you, into a coal scuttle. You stay until it's light. She gives you the shells out of the gun, as she's found out she couldn't.", effects: [{ does: 'pass', minutes: 60 }, { does: 'give', item: 'shotgun_shells', count: 2 }, { does: 'morale', by: 4 }, { does: 'mark', mark: 'saved_the_cow' }] },
      { id: 'leave', label: "Wedge the door from the outside too", hint: "It will hold better.", then: "You use a harrow, and part of a gate. It's a good job. From inside, very low, you can hear somebody waking up, and a voice saying, 'There, girl, there, it's only the wind.' And then it sings to her." , effects: [{ does: 'sanity', by: 3 }] },
    ],
  },
  {
    id: 'cabin_table_for_you', where: ['cabin'], title: "Dinner is on the table",
    text: "The stove's lit. There's one place laid, with a napkin, and a chop. It's hot. On the plate, instead of a name card, there is a photograph of you coming up the path, taken from this window, about a minute and a half ago.",
    answers: [
      { id: 'eat', label: "Eat it", hint: "You are hungry.", then: "It's delicious. You wash up after yourself, since that seems right. When you turn to hang the cloth up, there's a second photograph on the draining board. It's you, from behind, washing up. Somebody's hand is just coming into the edge of the picture, holding out a clean dish towel.", effects: [{ does: 'sanity', by: -3 }, { does: 'mark', mark: 'dined_alone' }] },
      { id: 'camera', label: "Look for the camera", hint: "There must be one.", then: "You find it in the bread bin. You wind it on. There are nineteen pictures on the roll already, and one to go. You stand it on the sill and set the timer, and stand beside the empty chair, and put your arm around where a person would be. You never do get it developed. But it did feel warm, on that side.", effects: [{ does: 'sanity', by: 4 }] },
    ],
  },
  {
    id: 'deserter', where: ['cabin', 'campsite', 'quarry'], title: "A man under the bed",
    text: "'Don't sit down,' says a voice underneath you. He's about nineteen, and he's in what's left of an Acolyte's robe. He has been here since the night of the nineteenth, on dried apples. 'I ran,' he says. 'When it opened. I trod on people.' He's got a knife. He's holding it by the wrong end.",
    answers: [
      { id: 'coat', label: "Give him somewhere to go", hint: "The mainland boats will come one day. He could row.", then: "You tell him about the boathouse, and which way is west. He takes off the robe, then stands there in his vest, shaking, until you see what the matter is, and give him your scarf. 'What do I say?' he asks. 'If they want to know what I am?' You tell him to say that he's from the island. It's not a lie. In the morning there's a boat gone.", effects: [{ does: 'mark', mark: 'let_deserter_go' }, { does: 'sanity', by: 3 }] },
      { id: 'question', label: "Make him tell you what he saw", hint: "He was there.", then: "It comes out all in a rush, and you write it down. Then he says, 'Can I stop now?' and you find you have been standing on the hem of his robe. You move your foot. He doesn't look up again. When you've gone, you hear the bed being dragged against the door.", effects: [{ does: 'learn', topic: 'spoiling' }, { does: 'sanity', by: -4 }] },
    ],
  },
  {
    id: 'campfire_company', where: ['campsite'], when: [{ is: 'hour', from: 18, to: 24 }], title: "Company at the fire",
    text: "There are five of them round the campfire, backs to you, blankets on. One's telling a story. It's a ghost story, and he's telling it well. A man comes to an island to bury his uncle. The others make small noises in the right places. He's come to the part where the man walks up behind some people sitting by a fire.",
    answers: [
      { id: 'listen', label: "Stay, and hear how it comes out", hint: "He hasn't noticed you. He says so.", then: "'And he stood there,' says the storyteller, 'and he heard it all, right to the end, and it wasn't as bad as he had been afraid of. But he could never remember it afterwards.' There's a sigh, all round. The fire's out. It has been out for years. You're standing in the dark, by a ring of cold stones, feeling oddly comforted, and you've no idea why.", effects: [{ does: 'pass', minutes: 60 }, { does: 'sanity', by: 7 }] },
      { id: 'interrupt', label: "Say 'Good evening'", hint: "Before he gets any further.", then: "They all turn round. That's to say that the blankets do. 'You've spoiled it,' says the storyteller, out of an empty hood, with real grief. 'Now it could be anything.'", effects: [{ does: 'sanity', by: -4 }, { does: 'mark', mark: 'spoiled_the_story' }] },
    ],
  },
  {
    id: 'quarry_echo', where: ['quarry'], title: "The echo",
    text: "It's a famous echo; there's a sign, and a bench. You say 'Hello.' 'Hello,' says the quarry. You say 'Anybody there?' There's a pause that's a good deal longer than the last. 'How many are you?' says the quarry.",
    answers: [
      { id: 'many', label: "Shout 'Hundreds!'", hint: "It can't see you. You hope.", then: "'Hundreds,' says the quarry, thoughtfully. Then it says it to somebody else. You hear a lot of things that you'd taken for boulders getting up, and going rather quickly away. You sit down on the bench. You're trembling, and grinning.", effects: [{ does: 'sanity', by: 5 }, { does: 'mark', mark: 'fooled_the_quarry' }] },
      { id: 'same', label: "Ask it the same question", hint: "Fair is fair.", then: "'Only me,' it says. You talk for quite some time. It's been there since they stopped blasting. It says that people used to come on Sundays with sandwiches, and it always knew what they were going to say. It asks you to tell it one new word. You tell it 'marmalade'. You can hear it all the way back to the road.", effects: [{ does: 'pass', minutes: 30 }, { does: 'sanity', by: 6 }] },
    ],
  },
  {
    id: 'foreman_ghost', where: ['quarry'], when: [{ is: 'unmarked', mark: 'knows_quarry_tunnel' }], title: "Danger money",
    text: "In the hut there's a pay table, with sixteen envelopes laid out, for a gang that went down in 1928 to stop up a hole. Every one of them has been collected and signed for, week after week, in better and better handwriting. The latest is dated Friday.",
    answers: [
      { id: 'sign', label: "Go through the ledger", hint: "Fifty years of Fridays.", then: "They asked for boots, at first. Then it was longer gloves. In 1941 they asked for no more lamps, and in 1950 'to be let alone at Christmas, as we have families now.' On the last page the foreman has written: 'All stopped up, sir, and we've gone on down and are stopping up the one behind it. It's bigger. Kindly send rope.' You leave them some, and you take the lamp oil that they'd no use for.", effects: [{ does: 'give', item: 'lamp_oil', count: 2 }, { does: 'mark', mark: 'knows_quarry_tunnel' }, { does: 'sanity', by: 2 }] },
      { id: 'envelope', label: "Open one of Friday's envelopes", hint: "They've not been touched.", then: "It isn't money. It's a white pebble, perfectly round, and a slip with your own name printed on it, and 'Start Monday'." , effects: [{ does: 'sanity', by: -5 }] },
    ],
  },
  {
    id: 'stones_tourist', where: ['standing_stones'], title: "A gentleman with a camera",
    text: "He's in tweeds, and he's measuring the stones with a tape. 'Hold the end, would you?' he says. He's from the Society. He has been meaning to come for years. He's delightful, and he knows everything, and it's a good ten minutes before you notice his hat's a fashion from before the First War, and that he hasn't said yet that there's any fog.",
    answers: [
      { id: 'hold', label: "Hold the end of the tape", hint: "It would be rude not to.", then: "'Nineteen feet two,' he calls. 'Splendid. It was nineteen one last time.' He writes it down. He's found out, he tells you, that they're growing. If you go back far enough you get to a day when they weren't there. 'And I should so like to be there for that.' You wind in the tape. There's no one at the other end, only a hat on the grass; and no, there isn't a hat.", effects: [{ does: 'sanity', by: -1 }, { does: 'mark', mark: 'stones_grow' }] },
      { id: 'date', label: "Ask him what the date is", hint: "It might be a kindness. It might not.", then: "'The ninth,' he says. 'No, I tell a lie.' He takes out a pocket diary, and turns the page, and then turns another; and you see him go on turning them, faster and faster, all of them blank. 'Oh dear,' he says. 'I'll have missed the ferry.'", effects: [{ does: 'sanity', by: -4 }] },
    ],
  },
  {
    id: 'penny_shrine', where: ['marsh_shrine'], title: "Somebody else's offering",
    text: "There's a paper bag on the shrine beside the bowl, with a twist in the top. Barley sugar. Pinned to it is a page from an exercise book. 'Dear Marsh Thing, Please may I have my brother back. He is seven and he has a scar on his knee. He does not like it when you do his voice. I will bring another bag on Sunday. Yours truly.'",
    answers: [
      { id: 'write', label: "Write back", hint: "Somebody should.", then: "You think about it for a long time, with your pencil in your mouth. In the end you put, 'Dear friend, He is not cold and he is not by himself. Please don't come here any more. Eat the next bag yourself, he would want you to.' You don't sign it. You take the barley sugar away with you, so that it'll look as if it was accepted.", effects: [{ does: 'sanity', by: -2 }, { does: 'mark', mark: 'answered_the_child' }, { does: 'morale', by: 3 }] },
      { id: 'call', label: "Call out for a boy with a scar on his knee", hint: "Just in case.", then: "The reeds are quiet. Then, a long way in, someone says, 'I'm not allowed.' You try everything you can think of. You tell him about the barley sugar. 'I'm not allowed,' he says again, further off; and then, in quite another voice, low, and pleased with itself: 'That's a good one. I'll keep that one.'", effects: [{ does: 'sanity', by: -7 }] },
    ],
  },
  {
    id: 'gravedigger', where: ['cemetery', 'church'], title: "A man in a grave",
    text: "He's digging, and he's up to his shoulders, and whistling. 'Nearly done,' he says. 'You're early.' You say that you're only passing through. He gets out a list. He licks his thumb, and goes down it, and up it, and looks at you, and his face falls. 'Well, that's a nuisance,' he says. 'I've done it to your measurements.'",
    answers: [
      { id: 'mistake', label: "Tell him that there's been a mistake", hint: "Be firm.", then: "'There often is,' he says, and he's quite nice about it. He asks if you know of anybody about your size. You say that you don't. He sighs, and climbs out, and starts to fill it in. 'I'll put the turf back loose,' he says, 'so it won't be such a job for me.'", effects: [{ does: 'sanity', by: -3 }] },
      { id: 'try', label: "Get in and try it", hint: "It'd be only civil, after the trouble he's gone to.", then: "It's very well made. The sides are as smooth as a drawer. You lie there looking at a long grey piece of sky. 'How's that for length?' he calls. 'You want a bit extra, for boots.' You tell him that it's a beautiful piece of work, and you mean it, and he's so pleased that he gives you a hand up out of it, which you don't think, afterwards, he was supposed to.", effects: [{ does: 'sanity', by: 4 }, { does: 'mark', mark: 'tried_the_grave' }] },
    ],
  },
  {
    id: 'bride', where: ['church'], title: "A wedding",
    text: "The bride's sitting on the chapel steps in all her lace with her elbows on her knees, smoking. 'He's not coming,' she says. 'It's been since June.' She's got a veil over her face, and she's put the cigarette through a hole in it. Inside someone starts up the organ, gets to the seventh bar, stops, and has a cough.",
    answers: [
      { id: 'dance', label: "Offer her your arm", hint: "It's a pity to waste the music.", then: "She thinks about that. She treads out the cigarette. You go up the aisle and down it again, to the seventh bar, over and over; she's light as a coat. At the door she lifts the veil just far enough to kiss you on the cheek, and you're careful, and look only at the top of her head. 'That'll do me,' she says. 'Tell them I went off with somebody.'", effects: [{ does: 'sanity', by: 5 }, { does: 'mark', mark: 'danced_with_bride' }] },
      { id: 'sit', label: "Sit down, and have one with her", hint: "You gave up in the spring.", then: "You smoke it down to the end between you. She tells you about him. He sold brushes. 'He'd a lovely speaking voice,' she says. 'He went out in a boat with those chapel men to see what the noise was.' When you look round there's only the lace, on the step, with nothing in it, and one end still glowing.", effects: [{ does: 'sanity', by: -1 }] },
    ],
  },
  {
    id: 'lighthouse_child', where: ['lighthouse'], when: [{ is: 'pieces', atLeast: 1 }], title: "A child on the rocks",
    text: "She's about seven, with a bucket, and a very correct sou'wester. 'You're the one who lives at the scholar's,' she says. 'You ought to come down off there, it's slippery.' She's sorting whelks. Every so often she puts one to her ear, and listens, and either she keeps it or she throws it back.",
    answers: [
      { id: 'listen', label: "Ask what they say", hint: "She might let you try one.", then: "She picks one out for you, taking her time. You put it up to your ear. It's a man, reading out the names of towns: Ipswich, Rowley, Newburyport, Salisbury. 'That's a dull one,' says the child, watching your face. 'He's only going home.' She gives you it to keep. You can still hear him if you're by yourself. He never does get there, but he's always quite cheerful.", effects: [{ does: 'sanity', by: 4 }, { does: 'mark', mark: 'has_whelk' }] },
      { id: 'home', label: "Ask her where her people are", hint: "She shouldn't be out here alone.", then: "She points, straight out over the water, without looking up. 'They're having their dinner. I'm to be in by dark.' She counts what she has in the bucket. 'You can come if you like,' she adds. 'They've got your chair.'", effects: [{ does: 'sanity', by: -5 }] },
    ],
  },
  {
    id: 'cinema', where: ['village'], title: "The picture house",
    text: "It's showing tonight, says the board: COMING ATTRACTIONS. The projector's running. It's a film of this street, taken from up high, with small figures hurrying about. There are three people in the seats, well apart. As you watch, a man on the screen comes along the street, and stops outside the picture house, and goes in.",
    answers: [
      { id: 'stay', label: "Watch to see him come out again", hint: "It's only a film.", then: "He does. He comes out by the side door, where there's a crate that somebody had meant to come back for, and he takes something out of it, and he looks straight up at the camera and mouths a word. You try the side door. There's the crate. And there, up on the wall, is nothing at all; you say 'Thank you' to it anyway, and only then know what the word was.", effects: [{ does: 'give', item: 'batteries' }, { does: 'give', item: 'flare' }, { does: 'sanity', by: -1 }] },
      { id: 'usher', label: "Speak to one of the people in the seats", hint: "They're very still.", then: "'Ssh,' she says, not turning her head. 'This is the bit where they get away.' You look up. It's the harbour now, and the ferry, and the sun shining. There is a crowd on the deck, all waving. You don't recognise anyone. But then you're a long way off, and it isn't a very good print." , effects: [{ does: 'sanity', by: 3 }] },
    ],
  },
  {
    id: 'ring_picnic', where: ['ritual_site'], title: "What they left on the grass",
    text: "They'd brought rugs. You hadn't thought of that. There are rugs, and flasks, and a hamper with the Third Oath's fish on the lid, all laid out in families, as people do for fireworks. Two hundred of them. Somebody had brought a cake. It says ALL ONE in icing sugar, and there's one slice gone.",
    answers: [
      { id: 'pack', label: "Take what is still good", hint: "They won't be back for it.", then: "You go from rug to rug like a bailiff. There are tins, and a jar of plums, and a flask of tea, which can't be hot, and is. Under the last rug somebody small has hidden the crusts that they'd been told to finish.", effects: [{ does: 'give', item: 'canned_food', count: 2 }, { does: 'give', item: 'preserves' }, { does: 'sanity', by: -3 }] },
      { id: 'fold', label: "Fold up the rugs", hint: "It looks so untidy.", then: "It's ridiculous. You do it, though, all of them, edge to edge, and stack them under the thorn tree where they'll keep dry. By the end you know who was next to whom. You know which family sat with their backs to which. You'd come up here hating them, and now you can't do it properly.", effects: [{ does: 'pass', minutes: 45 }, { does: 'mark', mark: 'folded_the_rugs' }, { does: 'sanity', by: 4 }, { does: 'learn', topic: 'want' }] },
    ],
  },
  {
    id: 'radio_birthday', where: ['radio_tower'], title: "Requests",
    text: "There's a speaker up on the mast, for calling the engineers in. It crackles. 'And now a request,' it says, 'for all of us here down below. It's from a lady in Arkham, for her little boy, who's gone back to see his uncle. She says that she's sorry about the piano lessons.' And it plays the tune that you never could get right.",
    answers: [
      { id: 'stay', label: "Hear it through to the end", hint: "Nobody else ever knew about the piano.", then: "It's played by a child, or by somebody playing as a child would, and at the hard bar it goes wrong, exactly as you did, and stops, and begins that bar again. It gets it. You'd never known that it could be done. You stand under the mast, with your face wet, and applaud.", effects: [{ does: 'sanity', by: 5 }, { does: 'mark', mark: 'heard_the_request' }] },
      { id: 'cut', label: "Pull down the speaker", hint: "It has no right to that.", then: "It comes away with a yard of wire, and it goes on for a bar or two in your hands. 'Suit yourself,' says the speaker, quite mildly. You put the wire in your pack.", effects: [{ does: 'give', item: 'wire' }, { does: 'give', item: 'electronics' }, { does: 'sanity', by: -1 }] },
    ],
  },
  {
    id: 'sea_fate_visitor', where: ['ferry_dock', 'shipwreck', 'fishing_camp'], when: [{ is: 'truth', topic: 'fate', value: 'sea' }], title: "A head above the water",
    text: "It's an elderly face, with a beard that floats, about ten yards out. 'Is the wall still up in the lower field?' it calls. 'I always meant to see to that wall.' It's {hierophant}. He looks extremely well. He sees that you don't know what to do with your face, and he treads water, politely, and waits.",
    answers: [
      { id: 'sorry', label: "Ask him if he is sorry", hint: "You would like to know.", then: "'I keep trying to be,' he says. 'It's like trying to be sad about something that you did in a dream. I can see that it was dreadful.' He thinks. 'There's a bit of me up on the hill that's sorry enough for two. If you should be going that way, I wish you'd put it out of its misery. I'd be obliged.'", effects: [{ does: 'learn', topic: 'fate' }, { does: 'mark', mark: 'hierophant_asked_release' }, { does: 'sanity', by: -3 }] },
      { id: 'stone', label: "Throw a stone at him", hint: "It would make you feel better.", then: "It's a good shot. He goes under. When he comes up he's rubbing his ear, and laughing. 'Quite right,' he says. 'Quite right. That's the first person who has.' And you find that it did, a little.", effects: [{ does: 'sanity', by: 5 }] },
    ],
  },
  {
    id: 'cellar_fate_knock', where: ['farm', 'cabin', 'village'], when: [{ is: 'truth', topic: 'fate', value: 'cellar' }, { is: 'pieces', atLeast: 1 }], title: "Under the floor",
    text: "Someone's knocking, underneath. It isn't loud. It's how you knock at a sickroom door. There's a rug, and a ring in the boards. When you've got it up there's a very old man in the hole, no heavier than a coat, with a clean bandage where his eyes were. 'Is it the soup?' he says. He's wearing what is left of the Hierophant's robe.",
    answers: [
      { id: 'feed', label: "Give him something to eat", hint: "Needs food in your pack.", when: [{ is: 'anyOf', of: [{ is: 'carrying', item: 'canned_food' }, { is: 'carrying', item: 'preserves' }, { is: 'carrying', item: 'fresh_fish' }] }], lacking: "You have no food with you.", then: "He eats like a bird. He doesn't ask who you are. After a time he feels for your face with his fingers, and gets as far as the nose. It's your uncle's nose. He takes away his hand as if it had been burned. 'I ask pardon,' says {hierophant}. He's said it so many times that there's a groove worn in it.", effects: [{ does: 'mark', mark: 'fed_hierophant' }, { does: 'learn', topic: 'fate' }, { does: 'learn', topic: 'want' }, { does: 'sanity', by: 2 }] },
      { id: 'tell', label: "Tell him who you are", hint: "Let him know it.", then: "He doesn't say anything. He gets himself down on his knees, in stages, holding on to the ladder, and puts his forehead on the lowest rung, and stays there. You'd had a good deal ready to say to him. After a while you put the boards back, gently, as you'd draw up a blanket.", effects: [{ does: 'mark', mark: 'faced_hierophant' }, { does: 'learn', topic: 'fate' }, { does: 'sanity', by: -2 }] },
      { id: 'neighbours', label: "Tell the neighbours where he is", hint: "They have a right to know. They will not be kind.", then: "You don't stay to watch. You tell yourself that it's for them to settle. In the evening there's smoke, over that way, and people singing, not a hymn. Whoever had been bringing the soup has set the bowl down in the middle of the road, and left it there.", effects: [{ does: 'mark', mark: 'gave_up_hierophant' }, { does: 'learn', topic: 'fate' }, { does: 'sanity', by: -9 }, { does: 'morale', by: -4 }] },
    ],
  },
  {
    id: 'drowned_fate_tailor', where: ['church', 'cemetery', 'village'], when: [{ is: 'truth', topic: 'fate', value: 'drowned' }], title: "The undertaker's boy",
    text: "He's sixteen, he's got a black tie on, and he wants to tell somebody. 'I did his buttons,' he says. '{hierophant}. The Wednesday. He was as dead as mutton. I did his buttons up, and folded his hands, and I went to wash mine. When I came back in he'd undone the top one.'",
    answers: [
      { id: 'believe', label: "Tell him that you believe him", hint: "It fits.", then: "He sits down on the kerb all at once. 'Mr. Snow said I'd done it wrong,' he says. 'He docked me.' He gives you a small envelope that he's been carrying about. It has a pair of cuff links in it, that were meant to go in the ground. 'It isn't him wearing those clothes,' says the boy. 'It hadn't got the way of the sleeves.'", effects: [{ does: 'learn', topic: 'fate' }, { does: 'give', item: 'keepsake' }, { does: 'sanity', by: -2 }] },
      { id: 'comfort', label: "Tell him that it was only the gases", hint: "He has to sleep.", then: "'That's what it'd be,' he says, slowly. You can see him putting it away, somewhere that it'll keep. 'Gases.' He thanks you. He's half way down the street when he looks down and does up his own top button, and undoes it, and does it up.", effects: [{ does: 'mark', mark: 'lied_kindly' }, { does: 'sanity', by: 1 }] },
    ],
  },
  {
    id: 'gate_fate_counting', where: ['ritual_site', 'standing_stones'], when: [{ is: 'truth', topic: 'fate', value: 'gate' }], title: "Four hundred thousand and six",
    text: "The wind's off the hill, and it brings a man's voice with it. He's counting. He sounds like someone who has a long way to carry something full. 'Four hundred thousand and six. Four hundred thousand and seven. Is that somebody? No. Four hundred thousand and seven.' He's lost his place, and you hear him begin to cry.",
    answers: [
      { id: 'count', label: "Call out the next number", hint: "He only wants the next one.", then: "'Four hundred thousand and eight!' you shout. There's a silence. '...and nine,' he says. You go on. You take turns. It's a hundred and sixty before the wind changes, and by that time his voice is quite steady, and he's managing the evens on his own.", effects: [{ does: 'pass', minutes: 20 }, { does: 'mark', mark: 'counted_with_marsh' }, { does: 'learn', topic: 'fate' }, { does: 'sanity', by: 3 }] },
      { id: 'stop', label: "Tell him to stop", hint: "It isn't helping him.", then: "He stops. You had not known how much worse it would be. For the rest of the way home you're listening for it; and all night; and towards morning, quite against your will, you find that you're doing it for him.", effects: [{ does: 'learn', topic: 'fate' }, { does: 'sanity', by: -6 }] },
    ],
  },
];

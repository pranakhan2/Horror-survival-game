/**
 * The island's papers. Each note found in the world is a body from its theme's
 * list plus, when it has something to give away, one closing passage: the digits of
 * a lock, the order of the ring stones, or where a piece of the seal went.
 *
 * Slots: the world slots; {personA} {personB} (real islanders in this game),
 * {correspondent}, {librarian}, {siteA} {siteB}; and in closings {code}, {order},
 * {fragmentSite}.
 */
import type { NoteSpot } from '../../world/types';

export interface NoteBody {
  title: string;
  text: string;
}

export const NOTE_BODIES: Record<NoteSpot['theme'], readonly NoteBody[]> = {
  villager: [
    { title: "Shopping list", text: "Flour\nMolasses\nLamp oil, 2 qts\nStarch for his collar\nSalt\nSalt\nSalt, as much as they will let me have\nSomething for the smell\nBeeswax for the keyhole\nAsk {personA} whether the baby blinks" },
    { title: "Letter, never posted", text: "Dear {correspondent},\n\nYou ask is Father better. He is not in any discomfort. He has moved down to the cellar, where it's cooler, and we pass the time of day through the door. He asked after you, by name, and then by a different name. The minister came from the chapel, and was so very pleased with him. He said not many go so gracefully at fifty-eight.\n\nDon't come home for it. I know that you'll want to. There is nothing to see any more but the top step, which is wet." },
    { title: "Child's composition", text: "WHAT I DID ON SUNDAY. On Sunday we went to chapel and I sang loud. After chapel there was cake. Then the big ones went down to the slip and we had to face the wall. I did not peek. My brother peeked. He says that Aunt has got a new husband and he had no shirt on, and he did not look cold. I like chapel because of the cake.\n\n(In red ink: 'Very neat, but see me.')" },
    { title: "Kitchen diary", text: "Tues. Fog. Baked.\nWeds. Fog. Bread would not rise, or rose and then thought better of it.\nThurs. Fog. No boat. {personA} by to borrow the clock, to see if ours was wrong the same way.\nFri. Harold came up the path at suppertime. I set his place before I remembered that we'd had the service in June.\nSat. He ate the fish and left the potato. He never did like a potato. I don't know what to do. He was so tidy." },
    { title: "Note pinned to a door", text: "{correspondent}, I have gone up to {siteA} with the others. There is soup. Do not wait for me and do NOT open to me. I'll have my key. If it's me I will have my key." },
    { title: "Letter in pencil", text: "They say down here it's a sickness in the water, and that is partly so. It began with Lois from the end house. Her eyes were sore. By the third night she'd quit shutting them. She sat up in bed bright as a button and told us about the streets, all lit, and somebody always at home. She said our mother was there and wanted to know why we didn't come. {personB} says it used to take them until they were old. I don't know who's being so quick about it, or why they can't wait." },
    { title: "Back of a seed catalogue", text: "Things I have heard it say, out in the marsh, in my own voice:\n'Is that you?'\n'Is that you?'\n'Come in, you'll catch your death.'\n'Tekeli-li.'\n'Is that me?'" },
    { title: "Letter to the mainland", text: "Dear {correspondent},\n\nThank you for the parcel. The Bicentennial mug came broken, but I have glued it. You'd laugh at us out here, we've only just stopped having the ice delivered. You asked about church. We do go. It isn't what you would call a cheerful service, but there is good singing, and everyone is so sure of where they are going. I envy them that. You never saw people so fond of the sea.\n\nPlease don't send the boys this summer. There isn't anything wrong. They just take such an interest in other people's children." },
    { title: "Household inventory", text: "2 beds, iron. 1 good table. 4 chairs. 1 brooch, pale gold, fish or possibly woman, from his grandmother: NOT to be worn. 1 mirror, turned round. 1 ditto, broken by me. 1 mother. She is still in the bath. She says that she's only waiting for the right night, and would we stop fussing with the towel." },
    { title: "Torn page", text: "...{personA} says the thing to remember is that they are not dead and it isn't kind to call them that. They know us. That is what's so terrible about the evenings. They come up as far as the wall, and stand, breathing the way you'd breathe with a wet cloth on your face, and my cousin lifts his hand as if to say that he can't stop long..." },
  ],
  cult: [
    { title: "From the hymnal of the Third Oath", text: "FIFTH EVENSONG\n\nBelow the thunders of the shore,\nBelow the reef, below the light,\nOur fathers keep an open door\nAnd call us softly in the night.\n\nWe shall not sicken, shall not cease,\nNor lie in any hill or loam;\nIä! Dagon grant us of thy peace,\nAnd Mother Hydra bring us home.\n\n(Children will omit the third line of the second verse until confirmed.)" },
    { title: "A tract: 'To the One Who Is Afraid'", text: "Friend, you have seen a kinsman at his change and been troubled. Be easy. You were troubled at your own teeth, once. Consider what you are asked to give up: rheumatism, winter, and the grave. Consider what is offered in exchange. We do not promise you a heaven. We are not in a position to promise. We only say that it is forty fathoms down, that it has streets, and that your grandmother is there and has kept your room." },
    { title: "Leaf in a copyist's hand", text: "...Nor is it to be thought that man is either the oldest or the last of earth's masters. The Old Ones were, the Old Ones are, and the Old Ones shall be. Not in the spaces we know, but between them...\n\n...YOG-SOTHOTH knows the gate. YOG-SOTHOTH is the gate. YOG-SOTHOTH is the key and guardian of the gate...\n\n(From the Latin of Wormius, by a clear clerk's hand. Beneath, in a different ink: 'Copied faithfully. I should like to be excused the next leaf.')" },
    { title: "Order of service", text: "For the Night of the Rite.\n1. All to be in their places by one o'clock. Galoshes may be worn.\n2. First Hymn. The choir will face inward.\n3. The four Keys to be carried up by the four families.\n4. The Hierophant will say the Long Name. There is no response to this. Do NOT respond.\n5. Second Hymn, with the word restored.\n6. Tea will not be served as usual, since it is not expected that we shall want it." },
    { title: "Minutes of the vestry", text: "Present: {hierophant} in the chair, and eleven. Apologies: Mrs. Gilman (gone down). The roof fund stands at $212. It was asked whether the roof was still needed. After discussion it was resolved to mend it for the look of the thing.\n\nThe matter of the nephew. He's of the blood by the mother and has not been told. {hierophant} said that the invitation need not come from us. A man will always come to a funeral. Carried." },
    { title: "Instruction for the confirmed", text: "THE FIRST OATH is of silence, and it is sworn by children. THE SECOND OATH is of service, and it is sworn by the grown. THE THIRD OATH binds thee to one of the deep people, in marriage and in love, and it is by the third that we take our name; for in Innsmouth there were many who swore the first two and called themselves faithful. When the soldiers came in the winter of '28, it was those of two oaths who talked." },
    { title: "Letter in green ink", text: "My dear cousin,\n\nYou ask what we are to say to those who are not of the blood. Say nothing hard. They will be frightened, and they'll be right to be, in the way that a candle is right about the morning. We bear them no ill will. Nor does He whom we shall call. I've been a long time at the leaves, and I tell you what I would not tell the congregation, that He does not bear us any will at all. I found that very hard. And then I found it restful.\n\n{hierophantFirst}" },
    { title: "Choir practice", text: "Altos are flat at 'Ph'nglui'. It is a breath, not a word. Think of a wave going back down shingle.\n\nMr. Eliot to bring his own lantern.\n\nWould whoever keeps singing the harmony that is not written please come and see me afterward. We're all very struck by it, and no one will say who it is." },
    { title: "Scratched on slate", text: "Iä! Iä! The gate stands. He stands in it. We finish the hymn and it is not finished. We finish the hymn and it is not finished. Our knees have grown to the stone. We are so happy. Will somebody tell us how it ends?" },
    { title: "A mother's prayer (printed card)", text: "Father Dagon, Mother Hydra, take the little one Thou hast lent. Let his eyes open and not close. Let his breath be easy. Let him not be ashamed before the neighbours. And when his hour comes, let me go down first, so there will be someone he knows. Shub-Niggurath, Black Goat of the Woods with a Thousand Young, make us many. Amen." },
  ],
  uncle: [
    { title: "{uncle}'s diary: the figures", text: "Chained the ring again tonight. The circumference is 311 feet outside and 319 feet within. I've done it with the steel tape. I have done it with string. I've had the constable in to hold the other end, on pretence of a wager, and he read off the same. I bought him his drink. One can live a long time beside a fact like that if one doesn't lean on it." },
    { title: "{uncle}'s diary: the library", text: "To Arkham and back in two days. {librarian} permitted me an hour with the Wormius, chained, and with an attendant who sat facing the wall. I had supposed that I'd feel horror. What I felt was the embarrassment of a man who has been reading another person's mail, and comes on a mention of himself, and finds that it's only in a list." },
    { title: "{uncle}'s diary: my sister", text: "A letter from my sister. The boy is nine and does well at school. She's had the bath taken out. She doesn't say why, and mentions it between the weather and the price of shoes. He asked her how it was that he knew the way to a house with a green stair in it. I've written to say that all children dream of houses. I did not say which house." },
    { title: "{uncle}'s diary: concerning the Keys", text: "They let me handle one at last, as a mark of confidence. Steatite, grey-green, greasy to the thumb. Broken, not cut. The incised lines are a short stroke with others branching from it, and one had only to have seen the marks over the farm doors! They've carried it fifty years in a velvet bag, and called it a Key, and it is the ELDER SIGN. No one ever yet put that upon a thing he hoped to open." },
    { title: "{uncle}'s diary: a visitor", text: "{hierophantFirst} called. He has aged well, or has stopped. We were boys together, and stole apples. He asked when I'd stop reading and begin believing, and I told him it was some years since I had been able to tell the difference. He laughed. Then he said, very gently, 'We do want the lad, you know. We would so much rather that he came of himself.' I offered him more tea. I couldn't think of anything else to do with my hands." },
    { title: "{uncle}'s diary: the mirror", text: "Sixty-one. By rights it should have started twenty years since. I had begun to think I'd been let off. This morning I timed it, by the kitchen clock, looking in the shaving glass. One minute and fifty seconds between blinks, and it was no effort at all. I've turned the glass round. I must be quicker about the work, that's all. There's always been a term to it." },
    { title: "{uncle}'s diary: the line", text: "I have it. It turns on one line, the ninth, where the copyist wrote 'let it stand' for 'let it be still'. A slip of a letter. The Order has sung the slip for a hundred and thirty years. If on the night one voice out of two hundred were to sing it truly, I do not know what would happen, and I've written to {librarian}, and {librarian} does not know, either. We are both of us being very scholarly about it." },
    { title: "{uncle}'s diary: last entry but one", text: "Paid the milk. Paid the coal. Had supper at {siteA} with {personA} and enjoyed it so much I was poor company. All of them so real, with butter on their chins. It has struck me lately that what's behind the gate is not wicked, and that this is no comfort. We say 'uncaring' as though it had thought of us, and decided against." },
    { title: "Draft of a letter", text: "My dear nephew,\n\nYou won't remember me, or you will remember a hat. (Struck out.)\n\nMy dear boy, you've had a right to know this for some time. (Struck out.)\n\nDear nephew, I hope you are well. When you were four you walked into the sea in your shoes, and it wasn't you that screamed, it was your mother. You were quite cross to be fetched back. (Struck out.)\n\nCome and see the island some time. It's at its best in" },
    { title: "Notes on door-marks", text: "Of forty-one houses standing before 1928, thirty-three have the sign somewhere above the door: one upright, five branches, like a twig in January. Ask what it's for, and they tell you, 'It's just what we do.' Of nineteen houses built by the congregation, none. But four have a place on the lintel, neatly planed, where one has been taken out." },
  ],
  official: [
    { title: "Newspaper cutting, February 1928", text: "FEDERAL MEN CLOSE INNSMOUTH 'RUM ROW'\n\nBoston, Feb. 18. A number of arrests were made this week in the decayed seaport of Innsmouth, in what officers describe as the largest liquor action yet undertaken on this coast. Several unoccupied houses along the waterfront, said to be worm-eaten and a danger, were burned or dynamited. Asked why a Navy submarine had discharged torpedoes toward the deep water beyond Devil Reef, a spokesman said that the vessel was exercising. No prisoners have been brought to trial, and none is expected to be." },
    { title: "Ferry company notice", text: "KINGSPORT & OUTER ISLANDS STEAM FERRY CO.\n\nPatrons are reminded that sailings are THURSDAYS ONLY, weather allowing. The Company accepts no liability for passengers who, having booked a return, elect not to use it. This has occurred on forty-four occasions since 1950. The Company thinks it right to mention that it is above the usual figure." },
    { title: "Miskatonic University Library", text: "Dear Sir,\n\nI return your transcription with corrections. The leaves held by your neighbours are indeed after Wormius, and are more complete than I'd have liked. The passage that you query comes where the 751st page would fall in a whole copy. We had some trouble over that page in 1928, with a young man from Dunwich, and since then it has been the policy of this Library that nobody reads it alone.\n\nMust you live there?\n\n{librarian}\nRestricted Collections" },
    { title: "County medical officer", text: "Re: elevated incidence of 'relocation' among residents aged 40 to 60.\n\nWe thank the clinic for its letters of March, June and September. The figures have been examined and no pattern has been found that would justify the expense of a visit. The condition of the skin in the enclosed photographs is consistent with outdoor work. Kindly send no more photographs." },
    { title: "Constable's daybook", text: "Oct. 9. Lost dog. Found dog.\nOct. 10. Complaint of singing. Spoke to the chapel. Very civil. Offered cake.\nOct. 11. Lost dog, same dog.\nOct. 12. Twelve pairs of shoes on the slip, neatly set side by side. Nobody missing. I've asked at every house, and they all say that nobody is missing, and in five of them there's a chair turned to the wall. Entered as lost property." },
    { title: "Coast Guard memorandum", text: "Subject: automation of the light at {lighthouse}.\n\nThe keeper's log for the period contains 212 entries under a heading not recognised by this office. As the entries describe lights on Devil Reef, where there is no installation, they've been disregarded. Following a visit to the station Lt. Farrow recommends the log be not returned to the keeper, and that somebody else be sent next time." },
    { title: "Newspaper cutting, 1846", text: "Capt. Obed MARSH, late of the brig Columby and the bark Sumatra Queen, has purchased the old Masonic Hall upon New Church Green, Innsmouth, for the use of a Society of which he is the founder, to be called the ESOTERIC ORDER OF DAGON. The town, which has suffered greatly by the epidemic, is reported to be much recovered in its fishery. Our correspondent was not admitted. He remarks on the quality of the gold." },
    { title: "Deed of settlement (copy)", text: "...convey to the said Trustees all that parcel of high pasture lying to the north of the Island, EXCEPTING the ring and forty paces about it; which the Proprietors do not sell, inasmuch as they never owned it, nor their fathers, nor (as they were told on inquiry) did any that were here before them, who being asked whose it was, answered only that it was in use..." },
    { title: "Telegram, undelivered", text: "KINGSPORT NOV 2 1978\n\nREGRET NO SAILING THIS WEEK STOP MASTER REPORTS ISLAND NOT AT CHARTED POSITION STOP WILL TRY AGAIN THURSDAY STOP KINDLY CONFIRM YOU ARE STILL THERE" },
    { title: "Harbour master's tide table", text: "Printed for the year 1978, with corrections by hand. After October 19 the heights have been struck through, and in their place somebody has written, in the box for each day: 'in', 'in', 'in', 'in', 'in'." },
  ],
  warning: [
    { title: "Chalked on a wall", text: "THEY KNOCK 3 TIMES\nWE KNOCK 4\nIF IT KNOCKS 4 AND THEN 3\nBE VERY QUIET" },
    { title: "Paint, on boards", text: "DO NOT ANSWER THE TELEPHONE. IT IS NOT CONNECTED. IT WAS NEVER CONNECTED." },
    { title: "Scratched on a door", text: "The mark is short one down, five off it. If there's four off it, THEY cut it. COUNT." },
    { title: "Note under a stone", text: "To whoever's next. The dog-faced ones won't bother you if you've a light and you keep moving. They laugh. Don't let on that you've understood any of it. My grandfather is with them now, I think. He was always one for digging. He looked well." },
    { title: "Inside a matchbook", text: "saw a light in the trees and it was not any color. not a color I don't know the name of. NOT A COLOR. the grass was grey after and broke when I walked on it. my left hand touched the grass" },
    { title: "Daubed on a gatepost", text: "THE FOG IS NOT WEATHER. Pace from here to the wall. 30 going. If it's 30 coming back you may go on. If it's 28 you go home, and if it's 28 at home, sit down and hold on to something" },
    { title: "Page from a pocketbook", text: "Rules. 1, Salt. 2, Don't go down to the shore to help anybody. 3, If they're wearing green, they won't look round while they are singing. So go when it's singing. 4, If one looks round, then it has stopped singing FOR you. 5, I had a 5." },
    { title: "Tag tied to a boathook", text: "Took this off the slip. Used it once. It was my brother-in-law. He was drowning, I think, I mean up here, in the air, he'd got the gills but they didn't work yet. He looked at me so relieved. You take it. I'm done with it." },
    { title: "Lipstick on a mirror", text: "BLINK" },
    { title: "Carved in a table", text: "{personA} SAYS THE TALL MAN CAME ON THE FERRY IN '53 AND STOOD EVERYONE A DRINK AND THAT IS WHEN THE DREAMS\n\n(The carving stops here, tidily, at a full stop's distance from the edge.)" },
  ],
};

/** Closings that give away a lock's digits. */
export const CODE_CLOSINGS: Record<NoteSpot['theme'], readonly string[]> = {
  villager: [
    "P.S. You will need the safe. I've set it to {code}, since that's what the clock in the hall said when it stopped, and I knew we'd neither of us forget that.",
    "On the back, in a hurried hand: 'the safe, for when I'm not myself: {code}'.",
  ],
  cult: [
    "In the margin, very small: 'Offertory safe {code}. That is the hymn number, and the verse. Even Mr. Gilman can remember it.'",
    "Beneath is written: 'The gold to be kept under {code} until it's wanted. It will not be wanted.'",
  ],
  uncle: [
    "Have changed the safe to {code}. It is my nephew's birthday, done backward. He'll think me sentimental, if he thinks of it at all.",
    "Memorandum. The safe is {code}. I chose it because it doesn't mean anything. One comes to prize that in a number.",
  ],
  official: [
    "(Clipped to this, a memo slip: 'New combination for the safe is {code}. Please do NOT write it down.')",
    "Stamped across the foot: FILE COPY, SAFE. A clerk has added the combination, {code}, and then, with some feeling, 'again'.",
  ],
  warning: [
    "And below that, smaller: SAFE IS {code}. TAKE IT ALL. NOBODY IS COMING BACK FOR IT",
    "Under it, in the same hand: 'what's in the safe is yours, {code}, I would only have spent it on staying'.",
  ],
};

/** Closings that give the order of the ring stones. {order} */
export const RUNE_CLOSINGS: Record<NoteSpot['theme'], readonly string[]> = {
  villager: ["At the foot, copied out like a recipe: 'What the old man did at {stones} of a morning. {order}. He never once varied it.'"],
  cult: ["At the foot, for the infants' class: 'The signs, as sung. Point to each on the wall. {order}.'"],
  uncle: ["The order in which the fragments join is the order of the verses, and is the order of the stones at {stones}. {order}. The children have been singing it for fifty years. I laughed till {personA} came in to see what was wrong."],
  official: ["Someone has used the back for a list, in my uncle's writing: 'The ring at {stones}. {order}. Touch, do not press.'"],
  warning: ["Lower down: 'THE STONES AT {stones} GO IN ORDER. {order}. GET IT WRONG & IT COMES INTO YOUR HEAD & LOOKS ROUND'"],
};

/** Closings that say where a piece of the seal went. {fragmentSite} */
export const FRAGMENT_CLOSINGS: Record<NoteSpot['theme'], readonly string[]> = {
  villager: ["Under the last line, in a different pencil: 'He came by with something green wrapped in his robe, and wouldn't set it down. He'd have gone to {fragmentSite}. He had a cousin there.'"],
  cult: ["Below is added, with a shaking pen: 'One Key is gone to {fragmentSite}. We heard it go. We can't get up to fetch it.'"],
  uncle: ["On a slip pasted in: 'If it goes badly they will scatter, and take the pieces with them. The families have their own bolt-holes. I'd look first at {fragmentSite}.'"],
  official: ["Pencilled on the reverse: 'Man in green robe seen making for {fragmentSite}, carrying a stone. Did not stop when called. Did not appear to be using his feet.'"],
  warning: ["And beneath: 'I left the green stone at {fragmentSite}. I had to. It was never heavy until I tried to put it down.'"],
};

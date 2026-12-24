/**
 * Every survivor's own story: three favours that lead to the truth about what they did
 * on the night of the ceremony. The favours themselves are ordinary quests; the lines
 * here come before each request and tie them together.
 *
 * Slots: the world slots and the person's own ({name} {first} {he} {his} ...).
 */
import type { SurvivorProfession } from '../../sim/types';
import type { QuestTemplateId } from './questText';

export interface PersonalStage {
  /** Favours that suit this moment, best first; the first that the island can support is used. */
  templates: readonly QuestTemplateId[];
  /** Said before the request itself. */
  leadIn: string;
}

export interface PersonalStory {
  stages: readonly [PersonalStage, PersonalStage, PersonalStage];
  /** Said with the thanks for the last favour. */
  truth: string;
  /** The journal afterwards. */
  journal: string;
}

export const PERSONAL_STORIES: Record<SurvivorProfession, PersonalStory> = {
  fisher: {
    stages: [
      { templates: ['gather_materials', 'scout_site'], leadIn: "I want to be useful again, but I need some help to start." },
      { templates: ['missing_dead', 'old_home_keepsake'], leadIn: "I haven't told you about my crew. There were three of us." },
      { templates: ['clear_site', 'hunt_creatures'], leadIn: "I know where the rest of my crew went. They came ashore, but not as themselves." },
    ],
    truth: "I should tell you what I did that night. I heard men shouting for help on the reef, and I was afraid to go out. Those were my own crew. You've helped me put it right, as far as I can.",
    journal: "{name} heard {his} own crew calling for help from the reef on the night of the ceremony, and did not go. {He} has told nobody else. I said that nobody could have reached them. I do not know whether that is true.",
  },
  doctor: {
    stages: [
      { templates: ['scout_site', 'gather_materials'], leadIn: "I want to know how far this sickness has spread." },
      { templates: ['sealed_letter', 'missing_alive', 'old_home_keepsake'], leadIn: "There's something from before the fog that I need to deal with." },
      { templates: ['missing_dead', 'visit_grave'], leadIn: "I had eleven patients that week. I owe one of them something." },
    ],
    truth: "I knew about the change for years. I saw it in my patients, and I wrote 'moved away' on their records. If I'd told the truth, someone might have come. I won't hide anything from you again.",
    journal: "{name} knew for years what was happening to the chapel families, and wrote 'moved away' on the records. {He} showed me the second set of books, the true ones. There are a hundred and six names.",
  },
  mechanic: {
    stages: [
      { templates: ['gather_materials', 'raise_structure'], leadIn: "Give me something to build and I'll feel better." },
      { templates: ['scout_site', 'light_in_window'], leadIn: "There's a machine I need to know about. I built it, and I'm worried about it." },
      { templates: ['clear_site', 'cleanse_shrine'], leadIn: "I need one more thing put right, and I can't do it by myself." },
    ],
    truth: "The chapel had a pump in the cellar, to fill the crypt with sea water for the ones who were changing. I built it. I never asked what it was for. I knew that I should ask, and I took the money.",
    journal: "{name} built the pump that brought sea water into the chapel crypt, for the people who were changing. {He} was paid double and asked no questions. {He} asked me whether that makes {him} one of them. I said that it did not.",
  },
  priest: {
    stages: [
      { templates: ['visit_grave', 'sit_up'], leadIn: "I ought to have done this myself." },
      { templates: ['cleanse_shrine', 'scout_site'], leadIn: "I've been a coward for a long time. I'd like to stop." },
      { templates: ['missing_dead', 'escort'], leadIn: "One of my own people died because of me. I want to do right by them." },
    ],
    truth: "On the night of the ceremony, a girl from the chapel came to my door and begged to be let in. I was frightened, and I told her to go home. She went up the hill with the rest. I hear her knocking every night.",
    journal: "A girl from the chapel came to {name}'s door on the night of the ceremony and asked to be hidden. {He} sent her home. {He} has asked me not to say that it is forgiven, and I have not.",
  },
  farmer: {
    stages: [
      { templates: ['boards_for_windows', 'gather_materials'], leadIn: "I'd like to get this place safe before I think about anything else." },
      { templates: ['old_home_keepsake', 'scout_site'], leadIn: "My family had a farm here for two hundred years. I walked out of it in one night." },
      { templates: ['clear_site', 'hunt_creatures'], leadIn: "My brother went up the hill that night. I know what he is now." },
    ],
    truth: "My brother joined the chapel to marry a girl he loved. I never spoke to him again. That night he waved to me on the road, and I turned my back. I'd give the farm to have that minute again.",
    journal: "{name}'s brother joined the chapel, and {he} never forgave him. The last thing {he} did was turn {his} back. We looked for a while at the hill he had gone up. The grass is growing there as if nothing had happened.",
  },
  shopkeeper: {
    stages: [
      { templates: ['gather_materials', 'scout_site'], leadIn: "I used to have a full stockroom. Now I have to ask for help." },
      { templates: ['sealed_letter', 'missing_alive', 'old_home_keepsake'], leadIn: "I heard a lot of private things on the telephone exchange. One of them matters." },
      { templates: ['missing_dead', 'light_in_window'], leadIn: "There was one last telephone call that night. I've been trying to forget it." },
    ],
    truth: "Your uncle telephoned me that night. He asked me to connect him to the Coast Guard. The chapel had paid me to cut the line for one evening, so I told him that it was broken. He said, 'Never mind, my dear.' Then he went up the hill alone.",
    journal: "My uncle tried to call the Coast Guard that night, and {name} told him that the line was broken. The chapel had paid {him} to. {He} remembers that he was very polite about it. I was angry for an hour. Then I helped {him} carry the water in.",
  },
  teacher: {
    stages: [
      { templates: ['scout_site', 'sit_up'], leadIn: "I'm writing down everything that has happened. I need your eyes." },
      { templates: ['missing_alive', 'old_home_keepsake'], leadIn: "I keep thinking about my pupils. There were fourteen in the last class." },
      { templates: ['cleanse_shrine', 'missing_dead'], leadIn: "I've worked out where the children were taken that night." },
    ],
    truth: "One of my chapel pupils wrote a composition about the ceremony, a week before it happened. She put in the date and the place. I corrected her spelling, and gave her a gold star. I thought she had a wonderful imagination.",
    journal: "A child told {name} the date and the place a week beforehand, in a school composition, and got a gold star for it. {He} has kept it. It is very well written. She wanted to know whether there would be cake.",
  },
  constable: {
    stages: [
      { templates: ['constables_revolver', 'clear_site'], leadIn: "I'm still the constable, for what that's worth. Let's start with some police work." },
      { templates: ['missing_alive', 'light_in_window', 'scout_site'], leadIn: "I have a list of missing people. It's the only police work I have left." },
      { templates: ['visit_grave', 'hunt_creatures'], leadIn: "I owe your uncle an apology. This is part of it." },
    ],
    truth: "Your uncle came to the station that afternoon and told me what they were going to do. He asked me to stop it. I said that I'd look into it. Then the chapel asked me to stay away, and I did as I was told. I could have saved his life.",
    journal: "My uncle asked {name} for help on the last afternoon, and {he} said that {he} would look into it. {He} has written it all in the daybook, with the time, and signed it. {He} says that somebody ought to be charged.",
  },
  lighthouse_keeper: {
    stages: [
      { templates: ['gather_materials', 'scout_site'], leadIn: "It's hard to sit still when you've worked nights for sixteen years." },
      { templates: ['light_in_window', 'old_home_keepsake'], leadIn: "I watch for lights. I can't stop doing it." },
      { templates: ['clear_site', 'missing_dead'], leadIn: "There's something about the last night that I haven't told anyone." },
    ],
    truth: "The lamp didn't fail that night. I put it out. A voice on the radio asked me to, and it sounded like my wife. She's been dead for nine years. If I'd left the light burning, the fog might never have come in.",
    journal: "{name} put out the light {himself}. Something on the radio asked {him} to, in a voice that {he} could not refuse. {He} has never told anyone. I said that I had heard my mother calling from the tide line, and that I had very nearly gone.",
  },
  publican: {
    stages: [
      { templates: ['gather_materials', 'boards_for_windows'], leadIn: "I miss having people around. Help me make this place fit for company." },
      { templates: ['scout_site', 'sealed_letter', 'missing_alive'], leadIn: "People told me their troubles for fifteen years. I never did anything about them." },
      { templates: ['sit_up', 'visit_grave'], leadIn: "This is harder to ask." },
    ],
    truth: "Your uncle came in for a drink before he went up the hill. He was shaking. He asked me to go with him, so that he wouldn't be alone. I said that I couldn't leave the bar. There were two people in it.",
    journal: "My uncle asked {name} to go with him that night. {He} said {he} could not leave the bar. {He} has kept the glass. {He} poured us each a drink out of the good bottle, and put the third in front of the empty chair.",
  },
  drifter: {
    stages: [
      { templates: ['gather_materials', 'boards_for_windows'], leadIn: "I don't like owing people. But I need a hand." },
      { templates: ['constables_revolver', 'scout_site'], leadIn: "I slept in a lot of places on this island before the fog. I know where some things are." },
      { templates: ['missing_dead', 'hunt_creatures'], leadIn: "There was another traveller here with me. We came on the same boat." },
    ],
    truth: "The chapel wanted a stranger for the ceremony, somebody nobody would miss. There were two of us. When I ran, I didn't warn the other one. I told myself there wasn't time. There was time.",
    journal: "Two travellers came over on the September boat, and the chapel only needed one. {name} ran, and did not warn the other. {He} told me his name, which was Eddie. {He} thought that somebody ought to know it.",
  },
  ex_cultist: {
    stages: [
      { templates: ['cleanse_shrine', 'scout_site'], leadIn: "I helped to build some of this. I'd like to help take it apart." },
      { templates: ['old_home_keepsake', 'missing_dead'], leadIn: "I left everything behind when I ran. I don't regret it, except for one thing." },
      { templates: ['hunt_creatures', 'clear_site'], leadIn: "Some of the people in green robes are my family. They won't stop by themselves." },
    ],
    truth: "I was supposed to carry one of the four pieces that night. I gave my place to my sister and ran. She's still up there, singing. Everyone thinks I was brave to leave. I only left because she let me.",
    journal: "{name} should have been one of the four who carried the pieces, and {his} sister took the place so that {he} could run. She is still at the gate. {He} would like it, if I ever get that far, if I did not hurt her more than I must.",
  },
};

/** Added when the person who tells their story also sent the funeral notice. */
export const TRUTH_AND_NOTICE = "There's one more thing. I sent you the funeral notice. Your uncle asked me to. I'm sorry, and I'm glad you came.";
export const PERSONAL_JOURNAL_TITLE = "{name}'s story";

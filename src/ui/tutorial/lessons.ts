/**
 * Every lesson of the tutorial, in the order they are given when more than one is due.
 * Plain words, one or two sentences. The same texts make up "How to play" in the menu.
 */
import type { GridPoint } from '../../core/grid';
import type { LessonGroup } from './lessonGroups';
import type { FightSituation, Situation } from './situation';

/** What a lesson points at: part of the interface, a place on the ground, or nothing. */
export type LessonTarget = { selector: string } | { tile: GridPoint } | null;

export interface Lesson {
  id: string;
  group: LessonGroup;
  title: string;
  text: string;
  /** Whether now is the time for it. */
  isDue: (now: Situation) => boolean;
  target: (now: Situation) => LessonTarget;
  /** For a lesson that waits for the player to do the thing: whether he has, since it was shown. */
  isDone?: (now: Situation, shown: Situation) => boolean;
}

const PLAY_SECONDS_BEFORE_VITALS = 240;
const PLAY_SECONDS_BEFORE_MENU = 720;

const ui = (selector: string) => (): LessonTarget => ({ selector });
const place = (find: (now: Situation) => GridPoint | null | undefined) => (now: Situation): LessonTarget => {
  const tile = find(now);
  return tile ? { tile } : null;
};
const opened = (panel: string) => (now: Situation): boolean => now.openedPanels.has(panel);
const exploring = (when: (now: Situation) => boolean) => (now: Situation): boolean => now.fight === null && when(now);
/** Due on the player's own turn. */
const onTurn = (when: (fight: FightSituation, now: Situation) => boolean) => (now: Situation): boolean =>
  now.fight !== null && now.fight.isPlayersTurn && when(now.fight, now);
/** Due on the player's own turn, but not in his first fight, which has enough in it. */
const laterOnTurn = (when: (fight: FightSituation, now: Situation) => boolean) => onTurn((fight, now) => now.deeds.fightsFinished > 0 && when(fight, now));

export const LESSONS: readonly Lesson[] = [
  // -- A fight ----------------------------------------------------------------
  {
    id: 'fight.order', group: 'fighting', title: 'Turns', text: 'A fight goes in turns. The row at the top shows who acts, from left to right. The bright one is acting now.',
    isDue: onTurn(() => true), target: ui('.turn-order'),
  },
  {
    id: 'fight.points', group: 'fighting', title: 'Action points', text: 'The diamonds are your action points for this turn. Each step costs one. Each attack costs what your weapon button says.',
    isDue: onTurn(() => true), target: ui('.combat__status'),
  },
  {
    id: 'fight.move', group: 'fighting', title: 'Moving in a fight', text: 'The blue ground is where you can walk this turn. Tap a blue tile to go there.',
    isDue: onTurn((fight) => !fight.canAttack && fight.stepTile !== null), target: place((now) => now.fight?.stepTile),
    isDone: (now, shown) => now.deeds.turnsTaken !== shown.deeds.turnsTaken || now.playerTile.x !== shown.playerTile.x || now.playerTile.y !== shown.playerTile.y,
  },
  {
    id: 'fight.attack', group: 'fighting', title: 'Attacking', text: 'A red ring marks an enemy you can hit. The number is your chance of hitting it. Tap the enemy to attack.',
    isDue: onTurn((fight) => fight.canAttack), target: place((now) => now.fight?.targetTile),
    isDone: (now, shown) => now.deeds.blowsStruck > shown.deeds.blowsStruck,
  },
  {
    id: 'fight.end', group: 'fighting', title: 'Ending your turn', text: 'When your points run out, your turn ends by itself. If you want to stop sooner, tap End turn.',
    isDue: onTurn((fight, now) => now.deeds.blowsStruck > 0 || !fight.canAttack), target: ui('.action--end'),
    isDone: (now, shown) => now.deeds.turnsTaken > shown.deeds.turnsTaken || now.fight?.isPlayersTurn === false,
  },
  {
    id: 'fight.theirs', group: 'fighting', title: 'Their turn', text: 'After your turn, the others move and attack. A number over someone is the harm they took. Your turn will come round again.',
    isDue: (now) => now.fight !== null && !now.fight.isPlayersTurn && now.deeds.turnsTaken > 0, target: ui('.turn-order'),
  },
  {
    id: 'fight.aim', group: 'fighting', title: 'Aim', text: 'Aim before you attack to hit more often. It costs one more point.',
    isDue: onTurn((fight) => fight.round >= 2 && fight.canAttack), target: ui('[data-action="aim"]'),
  },
  {
    id: 'fight.provoke', group: 'fighting', title: 'Amber ground', text: 'If you step away from an enemy beside you, it gets a free attack. Striped amber tiles warn you of this. Tap one twice if you still want to go.',
    isDue: onTurn((fight) => fight.provokingTile !== null), target: place((now) => now.fight?.provokingTile),
  },
  {
    id: 'fight.guard', group: 'fighting', title: 'Guard', text: 'Guard ends your turn, but you get a free attack on the first enemy that comes close. It works well in a doorway.',
    isDue: onTurn((fight) => fight.round >= 2 && (!fight.canAttack || fight.round >= 4)), target: ui('[data-action="guard"]'),
  },
  {
    id: 'fight.brace', group: 'fighting', title: 'Brace', text: 'Brace ends your turn, and you take less harm until your next one. Use it when something strong is about to hit you.',
    isDue: onTurn((fight) => fight.round >= 3), target: ui('[data-action="brace"]'),
  },
  {
    id: 'fight.flee', group: 'fighting', title: 'Getting away', text: 'You do not have to win. Flee tries to get you away, and the number is your chance. If it fails, you lose the turn.',
    isDue: onTurn((fight, now) => fight.round >= 3 || now.healthShare < 0.5), target: ui('[data-action="flee"]'),
  },
  {
    id: 'fight.use', group: 'fighting', title: 'Using things in a fight', text: 'You can use a remedy or eat in a fight, but it costs action points. The cost is written beside each one. Tap Use item to see everything you carry.',
    isDue: onTurn((_, now) => now.hasRemedy && now.healthShare < 0.9), target: ui('.slot-group--use, [data-action="use"]'),
  },
  {
    id: 'fight.colour', group: 'tactics', title: 'The Colour', text: 'Ordinary weapons do little to the Colour. Throw an Elder Sign at it. It harms your sanity, not your body, so do not stay near it.',
    isDue: onTurn((fight) => fight.isColourPresent), target: place((now) => now.fight?.targetTile),
  },
  {
    id: 'fight.swap', group: 'tactics', title: 'Changing places', text: 'If a companion is in your way, tap them to change places.',
    isDue: onTurn((fight) => fight.swapTile !== null), target: place((now) => now.fight?.swapTile),
  },
  {
    id: 'fight.flank', group: 'tactics', title: 'Flanking', text: 'When you and a companion stand on opposite sides of an enemy, you flank it. You are both more likely to hit.',
    isDue: laterOnTurn((fight) => fight.isFlanking), target: place((now) => now.fight?.targetTile),
  },
  {
    id: 'fight.cover', group: 'tactics', title: 'Cover', text: 'When something solid stands between you and an enemy, shots are more likely to miss. That protects you too.',
    isDue: laterOnTurn((fight) => fight.isTargetInCover), target: place((now) => now.fight?.targetTile),
  },
  {
    id: 'fight.shove', group: 'tactics', title: 'Shove', text: 'Shove pushes an enemy beside you back a step. Use it to get free, or to push something into a fire.',
    isDue: laterOnTurn((fight) => fight.isEnemyBeside), target: ui('[data-action="shove"]'),
  },
  {
    id: 'fight.throw', group: 'tactics', title: 'Throwing', text: 'Flares, molotovs and Elder Signs can be thrown. Tap Throw, choose one, then tap where it should land.',
    isDue: laterOnTurn((fight) => fight.hasThrowable), target: ui('[data-action="throw"]'),
  },
  {
    id: 'fight.fire', group: 'tactics', title: 'Fire', text: 'Burning ground hurts anyone who stands in it, you too. Most creatures will not walk through it.',
    isDue: onTurn((fight) => fight.isGroundBurning), target: () => null,
  },
  {
    id: 'fight.conditions', group: 'tactics', title: 'Lasting harm', text: 'The row at the top shows what is wrong with each fighter. Bleeding costs health every round, staggered means fewer points, and afraid means it will keep away.',
    isDue: onTurn((fight) => fight.hasConditions), target: ui('.turn-order'),
  },
  {
    id: 'fight.doorway', group: 'tactics', title: 'Doorways', text: 'Indoors, stand where only one enemy can reach you, such as just inside a door. Then use Guard.',
    isDue: laterOnTurn((fight) => fight.isIndoors), target: () => null,
  },

  // -- After one ----------------------------------------------------------------
  {
    id: 'collapse', group: 'fighting', title: 'Collapsing', text: 'Collapsing is not the end. You wake somewhere safe, having lost some time. Rest, and look after your wounds.',
    isDue: exploring((now) => now.deeds.collapses > 0), target: ui('.vitals'),
  },
  {
    id: 'fight.after', group: 'fighting', title: 'After a fight', text: 'Use bandages for wounds, or rest behind a barred door. You gain little by fighting, so walking away is often the right choice.',
    isDue: exploring((now) => now.deeds.fightsFinished > 0), target: ui('.vitals'),
  },

  // -- Finding the house ------------------------------------------------------------
  {
    id: 'run', group: 'survival', title: 'Running', text: 'When something has seen you, you run. The word Running shows here while you do. Running is noisier, and you cannot keep it up for long: when you are out of breath, you walk. You also walk again once it loses you.',
    isDue: exploring((now) => now.deeds.tilesRun > 0), target: ui('.vitals'),
  },
  {
    id: 'move', group: 'basics', title: 'Walking', text: 'Tap the ground to walk there. You can tap a place far off, and you will find the way.',
    isDue: exploring(() => true), target: place((now) => now.playerTile),
    isDone: (now, shown) => now.deeds.tilesWalked >= shown.deeds.tilesWalked + 3,
  },
  {
    id: 'look', group: 'basics', title: 'Looking around', text: 'Drag with one finger to look around, and pinch to move closer or further away. The Turn view buttons, Left and Right, turn it round so you can see behind things.',
    isDue: exploring(() => true), target: ui('.hud__turning'),
  },
  {
    id: 'objective', group: 'basics', title: 'What to do next', text: 'The line at the top always tells you what to do next. Tap it to read more in your journal.',
    isDue: exploring(() => true), target: ui('.clock__objective'),
  },
  {
    id: 'hands', group: 'basics', title: 'Your weapon, light and quick use', text: 'In hand shows your weapon and your light: tap to change weapon, or to turn the light on or off. Quick use holds remedies and food: tap one to use it. Hold a finger on any button to read about it.',
    isDue: exploring((now) => now.deeds.tilesWalked >= 5), target: ui('.quick-slots'),
  },
  {
    id: 'map', group: 'basics', title: 'The map', text: 'Open the map. The arrow is you, and the thick dark lines are roads. Tap a place you know, then Walk here.',
    isDue: exploring((now) => now.deeds.tilesWalked >= 8), target: ui('[data-panel="map"]'), isDone: opened('map'),
  },
  {
    id: 'watchers', group: 'basics', title: 'Something out there', text: 'They are keeping their distance, for now. Get to the house.',
    isDue: exploring((now) => now.isOpeningGrace && now.monsterTile !== null), target: place((now) => now.monsterTile),
  },
  {
    id: 'road', group: 'basics', title: 'The road', text: 'Keep to the road. It goes through the town and on to your uncle\'s house. You can look round the town on the way, or come back later.',
    isDue: exploring((now) => now.isOpeningGrace && now.deeds.tilesWalked >= 20), target: () => null,
  },
  {
    id: 'search', group: 'basics', title: 'Searching', text: 'You can search cupboards, crates and other things that glint. Tap one to walk over and open it. The button "Take everything" puts it all in your pack.',
    isDue: exploring((now) => now.containerTile !== null), target: place((now) => now.containerTile),
    isDone: (now, shown) => now.deeds.containersOpened > shown.deeds.containersOpened,
  },
  {
    id: 'curio', group: 'basics', title: 'Things worth a look', text: 'Some things are worth a closer look. Tap to examine.',
    isDue: exploring((now) => now.curioTile !== null), target: place((now) => now.curioTile),
  },
  {
    id: 'door.locked', group: 'basics', title: 'Locked and sealed doors', text: 'This door will not open yet. Hold a finger on it to see what it needs. A locked door wants its key. A sealed one opens when you have done something else first.',
    isDue: exploring((now) => now.lockedDoorTile !== null), target: place((now) => now.lockedDoorTile),
  },
  {
    id: 'door', group: 'basics', title: 'Rooms and doors', text: 'There is another room behind this door. Tap the door, or anything beyond it, and you will open it on your way.',
    isDue: exploring((now) => now.shutDoorTile !== null && now.lockedDoorTile === null), target: place((now) => now.shutDoorTile),
  },
  {
    id: 'pack', group: 'basics', title: 'Your pack', text: 'What you find goes into your pack. Open it to use things, to choose a weapon, or to drop what you do not need. Keep in quick use puts a remedy at the bottom right of the screen.',
    isDue: exploring((now) => now.deeds.itemsFound > 0), target: ui('[data-panel="pack"]'), isDone: opened('pack'),
  },
  {
    id: 'talk', group: 'people', title: 'Talking', text: 'Tap a person to go and talk to them. Helping people makes them trust you, and someone who trusts you may come to live at your house.',
    isDue: exploring((now) => now.personTile !== null), target: place((now) => now.personTile),
    isDone: (now, shown) => now.deeds.conversations > shown.deeds.conversations || now.openedPanels.has('dialogue'),
  },
  {
    id: 'decide', group: 'basics', title: 'Making up your mind', text: 'Something is waiting for your answer. Tap Decide to see the choices again. The button goes when you walk away.',
    isDue: exploring((now) => now.hasDecision), target: ui('.context-actions'), isDone: (now) => !now.hasDecision,
  },
  {
    id: 'journal', group: 'basics', title: 'The journal', text: 'Everything you read and learn is kept in your journal. The eye opens when there is something new in it. The page What I believe puts together what you have found out.',
    isDue: exploring((now) => now.hasJournalEntries), target: ui('[data-panel="journal"]'), isDone: opened('journal'),
  },
  {
    id: 'vitals', group: 'survival', title: 'Health and sanity', text: 'Being hurt lowers health; bandages and sleep restore it. Darkness and terrible sights lower sanity; light, company, tea and sleep restore it.',
    isDue: exploring((now) => now.healthShare < 0.95 || now.sanityShare < 0.95 || now.playSeconds > PLAY_SECONDS_BEFORE_VITALS), target: ui('.vitals'),
  },
  {
    id: 'light', group: 'survival', title: 'Your light', text: 'Tap this button to turn your light on or off. It says which it is, and how much fuel is left. The dark lowers sanity, but a light makes you easier to see.',
    isDue: exploring((now) => now.hasLight && (now.isDark || now.isDuskNear)), target: ui('[data-slot="light"]'),
  },
  {
    id: 'night', group: 'survival', title: 'Night', text: 'The small sun beside the clock is sinking, and it will soon be dark. More creatures come out at night, and they are bolder. Try to be indoors with the door barred.',
    isDue: exploring((now) => now.isDuskNear || now.isDark), target: ui('.clock__row'),
  },

  // -- The house ------------------------------------------------------------------
  {
    id: 'base', group: 'house', title: 'Your house', text: 'Your uncle\'s house is your base now. Open Base, choose something to build, then choose a place for it. Build the campfire first.',
    isDue: exploring((now) => !now.isOpeningGrace), target: ui('[data-panel="base"]'), isDone: opened('base'),
  },
  {
    id: 'shelter', group: 'house', title: 'Making it safe', text: 'Inside a building you can bar the door and board the windows. After that it is safe to rest. Boards need wood and nails.',
    isDue: exploring((now) => now.canFortify), target: ui('.context-action--shelter'), isDone: opened('shelter'),
  },
  {
    id: 'stash', group: 'house', title: 'Stash and crafting', text: 'At home, your pack has a Stash tab for storing things. The Crafting tab makes new things from what you carry.',
    isDue: exploring((now) => now.isAtHome), target: ui('[data-panel="pack"]'), isDone: opened('pack'),
  },
  {
    id: 'level', group: 'people', title: 'Talents', text: 'You learn by finding places, reading, and helping people. When you have a talent to choose, tap Yourself.',
    isDue: exploring((now) => now.hasPerkToChoose), target: ui('[data-panel="character"]'), isDone: opened('character'),
  },
  {
    id: 'menu', group: 'basics', title: 'Difficulty and saving', text: 'The game saves by itself. In the menu you can keep extra copies, change the difficulty at any time, and look all of this up again.',
    isDue: exploring((now) => now.playSeconds > PLAY_SECONDS_BEFORE_MENU), target: ui('[data-panel="menu"]'),
  },
];

/** The lesson to give now, or null. */
export function nextLesson(now: Situation, learned: ReadonlySet<string>): Lesson | null {
  return LESSONS.find((lesson) => !learned.has(lesson.id) && lesson.isDue(now)) ?? null;
}

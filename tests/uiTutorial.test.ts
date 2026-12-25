/** Which lesson the tutorial gives, and where it puts it. */
import { describe, expect, it } from 'vitest';
import { placeSlip } from '../src/ui/tutorial/coachMark';
import { LESSONS, nextLesson } from '../src/ui/tutorial/lessons';
import type { FightSituation, Situation } from '../src/ui/tutorial/situation';
import { dreadAt } from '../src/ui/unease/unease';

const CALM: Situation = {
  deeds: { tilesWalked: 0, tilesRun: 0, containersOpened: 0, itemsFound: 0, conversations: 0, blowsStruck: 0, turnsTaken: 0, fightsFinished: 0, collapses: 0 },
  playSeconds: 5, openedPanels: new Set(), playerTile: { x: 10, y: 10 }, healthShare: 1, sanityShare: 1, isOpeningGrace: true, isAtHome: false, canFortify: false,
  hasLight: true, hasRemedy: true, isDark: false, isDuskNear: false, hasJournalEntries: false, hasPerkToChoose: false, hasDecision: false, containerTile: null, curioTile: null, shutDoorTile: null, lockedDoorTile: null, personTile: null, monsterTile: null, fight: null,
};
const FIGHT: FightSituation = {
  isPlayersTurn: true, round: 1, canAttack: false, targetTile: null, stepTile: { x: 11, y: 10 }, provokingTile: null, swapTile: null, isEnemyBeside: false,
  isFlanking: false, isTargetInCover: false, hasThrowable: true, isGroundBurning: false, hasConditions: false, isIndoors: false, isColourPresent: false,
};
const situation = (changes: Partial<Situation>): Situation => ({ ...CALM, ...changes });
const inFight = (fight: Partial<FightSituation>, changes: Partial<Situation> = {}): Situation => situation({ ...changes, fight: { ...FIGHT, ...fight } });
const deeds = (changes: Partial<Situation['deeds']>): Situation['deeds'] => ({ ...CALM.deeds, ...changes });
const lesson = (id: string) => LESSONS.find((candidate) => candidate.id === id)!;

/** Everything taught in turn while nothing changes. */
function allDue(now: Situation): string[] {
  const learned = new Set<string>();
  for (let next = nextLesson(now, learned); next; next = nextLesson(now, learned)) learned.add(next.id);
  return [...learned];
}

describe('the order of lessons', () => {
  it('has a name of its own for every lesson', () => expect(new Set(LESSONS.map(({ id }) => id)).size).toBe(LESSONS.length));

  it('begins with walking, looking and what to do next, and then waits', () => expect(allDue(CALM)).toEqual(['move', 'look', 'objective']));

  it('explains the weapon, light and quick-use buttons before the map', () => {
    const due = allDue(situation({ deeds: deeds({ tilesWalked: 8 }) }));
    expect(due).toContain('hands');
    expect(due.indexOf('hands')).toBeLessThan(due.indexOf('map'));
  });

  it('speaks of running as soon as it has happened, before anything else', () => {
    expect(allDue(CALM)).not.toContain('run');
    expect(allDue(situation({ deeds: deeds({ tilesRun: 1 }) }))[0]).toBe('run');
  });

  it('explains curios and doors when they are met, and a locked door as locked', () => {
    const tile = { x: 12, y: 10 };
    expect(allDue(situation({ curioTile: tile, shutDoorTile: tile }))).toEqual(expect.arrayContaining(['curio', 'door']));
    const besideLocked = allDue(situation({ shutDoorTile: tile, lockedDoorTile: tile }));
    expect(besideLocked).toContain('door.locked');
    expect(besideLocked).not.toContain('door');
  });

  it('explains the Decide button while something waits for an answer', () => {
    expect(allDue(CALM)).not.toContain('decide');
    expect(allDue(situation({ hasDecision: true }))).toContain('decide');
  });

  it('never gives a lesson twice', () => expect(nextLesson(CALM, new Set(['move', 'look', 'objective']))).toBeNull());

  it('speaks of the watchers only until the house is reached, and of the base only after', () => {
    const monsterTile = { x: 20, y: 10 };
    expect(allDue(situation({ monsterTile }))).toContain('watchers');
    expect(allDue(situation({ monsterTile, isOpeningGrace: false }))).not.toContain('watchers');
    expect(allDue(CALM)).not.toContain('base');
    expect(allDue(situation({ isOpeningGrace: false }))).toContain('base');
  });

  it('explains the light and the night as dusk comes on', () => expect(allDue(situation({ isDuskNear: true }))).toEqual(expect.arrayContaining(['light', 'night'])));
});

describe('the first fight', () => {
  it('goes from turns to points to moving when no enemy is in reach', () => {
    expect(allDue(inFight({}))).toEqual(['fight.order', 'fight.points', 'fight.move', 'fight.end']);
  });

  it('teaches attacking instead once an enemy can be hit', () => {
    const due = allDue(inFight({ canAttack: true, targetTile: { x: 11, y: 10 } }));
    expect(due).toContain('fight.attack');
    expect(due).not.toContain('fight.move');
  });

  it('keeps the finer points for the second round, and tactics for later fights', () => {
    const secondRound = { round: 2, canAttack: true, targetTile: { x: 11, y: 10 }, provokingTile: { x: 9, y: 10 }, isEnemyBeside: true };
    expect(allDue(inFight(secondRound))).toEqual(expect.arrayContaining(['fight.aim', 'fight.provoke']));
    expect(allDue(inFight(secondRound))).not.toContain('fight.shove');
    expect(allDue(inFight(secondRound, { deeds: deeds({ fightsFinished: 1 }) }))).toEqual(expect.arrayContaining(['fight.shove', 'fight.throw']));
  });

  it('explains what quick use costs in a fight once the player is hurt', () => {
    expect(allDue(inFight({}, { healthShare: 0.8 }))).toContain('fight.use');
    expect(allDue(inFight({}))).not.toContain('fight.use');
  });

  it('says nothing about exploring during a fight, nor about points while others act', () => {
    expect(allDue(inFight({ isPlayersTurn: false }, { containerTile: { x: 9, y: 9 }, deeds: deeds({ turnsTaken: 1 }) }))).toEqual(['fight.theirs']);
  });

  it('waits for the player to do the thing', () => {
    const shown = inFight({ canAttack: true });
    expect(lesson('fight.attack').isDone!(shown, shown)).toBe(false);
    expect(lesson('fight.attack').isDone!(inFight({}, { deeds: deeds({ blowsStruck: 1 }) }), shown)).toBe(true);
    expect(lesson('fight.move').isDone!(situation({ playerTile: { x: 11, y: 10 }, fight: FIGHT }), shown)).toBe(true);
  });
});

describe('placing a slip', () => {
  const screen = { width: 1194, height: 834 };
  const slip = { width: 340, height: 150 };

  it('puts it below its target, or above when there is no room', () => {
    expect(placeSlip({ left: 500, top: 20, right: 600, bottom: 80 }, slip, screen)).toEqual({ left: 380, top: 94 });
    expect(placeSlip({ left: 500, top: 760, right: 600, bottom: 820 }, slip, screen)).toEqual({ left: 380, top: 596 });
  });

  it('never lets it leave the screen', () => {
    const { left, top } = placeSlip({ left: 1150, top: 0, right: 1190, bottom: 834 }, slip, screen);
    expect(left + slip.width).toBeLessThanOrEqual(screen.width);
    expect(top + slip.height).toBeLessThanOrEqual(screen.height);
  });
});

describe('unease', () => {
  it('starts at half sanity and is complete at none', () => {
    expect([1, 0.5, 0.25, 0].map(dreadAt)).toEqual([0, 0, 0.5, 1]);
  });
});

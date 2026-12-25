/** What the tutorial needs to know about the moment, gathered into plain facts so that the lessons can be judged (and tested) without a game. */
import { type GridPoint, chebyshevDistance, distance } from '../../core/grid';
import { ITEMS } from '../../content/items';
import type { Game } from '../../game/game';
import {
  attackableTargets, combatSummary, fortificationOptions, innerDoorRefusal, isOpeningGrace, isPlayerHome, isPlayerTurn, movementOptions, throwableTiles,
} from '../../sim/gameplay';
import { availableStoryChoices } from '../../sim/story';
import { buildingAtTile, livingMonsters, minuteOfDay } from '../../sim/queries';
import { DAWN_MINUTE, DUSK_MINUTE } from '../../sim/types';
import { shutDoorsOf } from '../innerDoorWords';
import { isLookedAt } from '../wording';

const CONTAINER_SIGHT = 7;
const CURIO_SIGHT = 6;
const DOOR_SIGHT = 6;
const PERSON_SIGHT = 9;
const MONSTER_SIGHT = 14;
/** Dusk is spoken of this many minutes ahead. */
const DUSK_WARNING_MINUTES = 120;

/** What has happened since the session began, counted from the game's events. */
export interface Deeds {
  tilesWalked: number;
  tilesRun: number;
  containersOpened: number;
  itemsFound: number;
  conversations: number;
  blowsStruck: number;
  turnsTaken: number;
  fightsFinished: number;
  collapses: number;
}

/** Facts that matter only during a fight. */
export interface FightSituation {
  isPlayersTurn: boolean;
  round: number;
  canAttack: boolean;
  targetTile: GridPoint | null;
  /** A safe tile within reach, as near as can be to an enemy. */
  stepTile: GridPoint | null;
  provokingTile: GridPoint | null;
  swapTile: GridPoint | null;
  isEnemyBeside: boolean;
  isFlanking: boolean;
  isTargetInCover: boolean;
  hasThrowable: boolean;
  isGroundBurning: boolean;
  hasConditions: boolean;
  isIndoors: boolean;
  isColourPresent: boolean;
}

export interface Situation {
  deeds: Readonly<Deeds>;
  playSeconds: number;
  /** The panel open now or opened since the last look, so that a lesson about it can end. */
  openedPanels: ReadonlySet<string>;
  playerTile: GridPoint;
  healthShare: number;
  sanityShare: number;
  isOpeningGrace: boolean;
  isAtHome: boolean;
  canFortify: boolean;
  hasLight: boolean;
  hasRemedy: boolean;
  isDark: boolean;
  isDuskNear: boolean;
  hasJournalEntries: boolean;
  hasPerkToChoose: boolean;
  /** Something waits for the player's answer. */
  hasDecision: boolean;
  containerTile: GridPoint | null;
  /** The nearest curio not yet examined. */
  curioTile: GridPoint | null;
  /** The nearest shut door inside the building he is in, and the nearest that he cannot open. */
  shutDoorTile: GridPoint | null;
  lockedDoorTile: GridPoint | null;
  personTile: GridPoint | null;
  monsterTile: GridPoint | null;
  fight: FightSituation | null;
}

export function readSituation(game: Game, deeds: Deeds, openedPanels: ReadonlySet<string>): Situation {
  const { context, state } = game;
  const { player } = state;
  const minute = minuteOfDay(state);
  const isDark = minute < DAWN_MINUTE || minute >= DUSK_MINUTE;
  const nearestTo = (tiles: readonly GridPoint[], within: number): GridPoint | null => nearest(player.tile, tiles, within);
  const shutDoors = shutDoorsOf(context, buildingAtTile(game.island, player.tile));
  return {
    deeds, openedPanels, isDark, playSeconds: state.playSeconds, playerTile: player.tile,
    healthShare: player.health / player.maxHealth, sanityShare: player.sanity / player.maxSanity,
    isOpeningGrace: isOpeningGrace(state), isAtHome: isPlayerHome(context), canFortify: fortificationOptions(context) !== null,
    hasLight: player.equippedLight !== null, hasRemedy: player.inventory.some(({ item }) => ITEMS[item].use !== undefined),
    isDuskNear: !isDark && minute >= DUSK_MINUTE - DUSK_WARNING_MINUTES,
    hasJournalEntries: state.journal.length > 0, hasPerkToChoose: player.unspentPerkPoints > 0,
    hasDecision: availableStoryChoices(context).length > 0,
    containerTile: nearestTo(unsearchedContainers(game), CONTAINER_SIGHT),
    curioTile: nearestTo(unexaminedCurios(game), CURIO_SIGHT),
    shutDoorTile: nearestTo(shutDoors.map(({ tile }) => tile), DOOR_SIGHT),
    lockedDoorTile: nearestTo(shutDoors.filter(({ id }) => innerDoorRefusal(context, id) !== null).map(({ tile }) => tile), DOOR_SIGHT),
    personTile: nearestTo(state.survivors.filter(({ status }) => status === 'stranger').map(({ tile }) => tile), PERSON_SIGHT),
    monsterTile: nearestTo(livingMonsters(state).filter(({ mood, isHallucination }) => mood !== 'dormant' && !isHallucination).map(({ tile }) => tile), MONSTER_SIGHT),
    fight: state.combat ? readFight(game) : null,
  };
}

function readFight({ context, state, island }: Game): FightSituation {
  const { player } = state;
  const combat = state.combat!;
  const summary = combatSummary(context);
  const enemies = summary.filter(({ ref }) => ref.type === 'monster').map(({ tile }) => tile);
  const isPlayersTurn = isPlayerTurn(context);
  const targets = isPlayersTurn ? attackableTargets(context) : [];
  const moves = isPlayersTurn ? movementOptions(context) : [];
  const nearestEnemyTo = (tile: GridPoint): number => Math.min(Infinity, ...enemies.map((enemy) => distance(enemy, tile)));
  const [stepTile] = moves.filter((move) => !move.provokes && move.swapsWith === null).map(({ tile }) => tile).sort((a, b) => nearestEnemyTo(a) - nearestEnemyTo(b));
  return {
    isPlayersTurn, round: combat.round, canAttack: targets.length > 0, targetTile: targets[0]?.tile ?? null, stepTile: stepTile ?? null,
    provokingTile: moves.find((move) => move.provokes)?.tile ?? null, swapTile: moves.find((move) => move.swapsWith !== null)?.tile ?? null,
    isEnemyBeside: enemies.some((tile) => chebyshevDistance(tile, player.tile) === 1),
    isFlanking: targets.some(({ flanked }) => flanked), isTargetInCover: targets.some(({ inCover }) => inCover),
    hasThrowable: isPlayersTurn && player.inventory.some(({ item }) => throwableTiles(context, item).length > 0),
    isGroundBurning: combat.burningTiles.length > 0, hasConditions: combat.conditions.length > 0,
    isIndoors: buildingAtTile(island, player.tile) >= 0,
    isColourPresent: summary.some(({ ref }) => ref.type === 'monster' && state.monsters.some(({ id, kind }) => id === ref.id && kind === 'whisperer')),
  };
}

/** Containers not yet looked into, in the same building as the player, or outdoors if he is. */
function unsearchedContainers({ island, state }: Game): GridPoint[] {
  const room = buildingAtTile(island, state.player.tile);
  return island.interactables
    .filter(({ id, type, tile }) => type === 'container' && state.interactables[id]?.contents === undefined && buildingAtTile(island, tile) === room)
    .map(({ tile }) => tile);
}

/** Curios still to be examined, in the same building as the player, or outdoors if he is. */
function unexaminedCurios({ context, island, state }: Game): GridPoint[] {
  const room = buildingAtTile(island, state.player.tile);
  return island.interactables
    .filter((thing) => thing.type === 'device' && thing.kind === 'curio' && !isLookedAt(context, thing) && buildingAtTile(island, thing.tile) === room)
    .map(({ tile }) => tile);
}

function nearest(from: GridPoint, tiles: readonly GridPoint[], within: number): GridPoint | null {
  let best: GridPoint | null = null;
  let bestDistance = within;
  for (const tile of tiles) {
    const away = distance(from, tile);
    if (away > bestDistance) continue;
    best = tile;
    bestDistance = away;
  }
  return best;
}

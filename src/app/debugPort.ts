/**
 * The one door between the debug panel and the simulation's debug tools. The panel
 * knows only this interface, so the tools may change shape without the panel noticing.
 */
import type { GridPoint } from '../core/grid';
import type { ItemId, MonsterKind } from '../content/ids';
import type { Game } from '../game/game';
import {
  type ActionResult, type DebugKitTier, type DebugOption, debugAdvanceTime, debugEndCombat, debugGiveItem, debugGiveStarterKit,
  debugGrantPerkPoint, debugKillNearbyMonsters, debugOptions, debugRevealMap, debugSetClock, debugSetHealth, debugSetLevel,
  debugSetOption, debugSetSanity, debugSpawnMonster, debugTeleport, debugUnlockAll,
} from '../sim/gameplay';
import { type OmenDebugPort, createOmenDebugPort } from './omenDebugPort';
import { type StoryDebugPort, createStoryDebugPort } from './storyDebugPort';

export interface DebugPort {
  readonly story: StoryDebugPort;
  readonly omens: OmenDebugPort;
  options(): Record<DebugOption, boolean>;
  setOption(option: DebugOption, isOn: boolean): ActionResult;
  advanceTime(minutes: number): ActionResult;
  /** Lets time pass until the clock next shows this minute of the day. */
  setClock(minuteOfDay: number): ActionResult;
  teleport(tile: GridPoint): ActionResult;
  revealMap(): ActionResult;
  /** Full health and a calm mind. */
  restorePlayer(): ActionResult;
  setLevel(level: number): ActionResult;
  grantPerkPoint(): ActionResult;
  giveItem(item: ItemId, quantity: number): ActionResult;
  giveKit(tier: DebugKitTier): ActionResult;
  spawnMonster(kind: MonsterKind, distance: number): ActionResult;
  killNearbyMonsters(radius: number): ActionResult;
  endCombat(outcome: 'victory' | 'fled' | 'defeat'): ActionResult;
  unlockAll(): ActionResult;
}

export function createDebugPort({ context }: Game): DebugPort {
  return {
    story: createStoryDebugPort(context),
    omens: createOmenDebugPort(context),
    options: () => debugOptions(context),
    setOption: (option, isOn) => debugSetOption(context, option, isOn),
    advanceTime: (minutes) => debugAdvanceTime(context, minutes),
    setClock: (minuteOfDay) => debugSetClock(context, minuteOfDay),
    teleport: (tile) => debugTeleport(context, tile),
    revealMap: () => debugRevealMap(context),
    restorePlayer: () => {
      const { maxHealth, maxSanity } = context.state.player;
      const healed = debugSetHealth(context, maxHealth);
      return healed.ok ? debugSetSanity(context, maxSanity) : healed;
    },
    setLevel: (level) => debugSetLevel(context, level),
    grantPerkPoint: () => debugGrantPerkPoint(context),
    giveItem: (item, quantity) => debugGiveItem(context, item, quantity),
    giveKit: (tier) => debugGiveStarterKit(context, tier),
    spawnMonster: (kind, distance) => debugSpawnMonster(context, kind, distance),
    killNearbyMonsters: (radius) => debugKillNearbyMonsters(context, radius),
    endCombat: (outcome) => debugEndCombat(context, outcome),
    unlockAll: () => debugUnlockAll(context),
  };
}

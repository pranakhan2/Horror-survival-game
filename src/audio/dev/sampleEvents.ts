/** Example payloads for every event that makes a sound, used by the audition page and its checks. */
import type { EventBus } from '../../core/events';
import type { GameEventMap } from '../../sim/events';

export type Fire = (events: EventBus<GameEventMap>) => void;

const PLAYER = { type: 'player' } as const;
const MONSTER = { type: 'monster', id: 1 } as const;

/** Device ids understood by `sampleDeviceKind`. */
const DEVICE_KINDS = ['generator', 'rune_stone', 'lighthouse_lamp', 'radio_transmitter', 'ferry_ramp'] as const;

export function sampleDeviceKind(interactableId: number): string | null {
  return DEVICE_KINDS[interactableId] ?? null;
}

function send<Name extends keyof GameEventMap>(name: Name, payload: GameEventMap[Name]): Fire {
  return (events) => events.emit(name, payload);
}

function attack(attackName: string, hit: boolean, damage: number, sanityDamage = 0): Fire {
  return send('attackResolved', { attacker: PLAYER, target: MONSTER, attackName, hit, damage, sanityDamage, killed: false });
}

export const SAMPLE_EVENTS: Readonly<Record<string, Fire>> = {
  'footstep': send('playerArrived', { tile: { x: 0, y: 0 } }),
  'site discovered': send('siteDiscovered', { siteId: 1 }),
  'item acquired': send('itemAcquired', { item: 'rope', quantity: 1 }),
  'item used': send('itemUsed', { item: 'bandage' }),
  'item crafted': send('itemCrafted', { item: 'torch', quantity: 1 }),
  'container opened': send('containerOpened', { interactableId: 1 }),
  'door unlocked': send('doorUnlocked', { buildingId: 1 }),
  'note read': send('noteRead', { interactableId: 1, title: '', text: '' }),
  'structure built': send('structureBuilt', { kind: 'workbench', plotId: 1 }),
  'barricade built': send('barricadeBuilt', { buildingId: 1, part: 'door' }),
  'barricade removed': send('barricadeRemoved', { buildingId: 1, part: 'door' }),
  'barricade battered': send('barricadeBattered', { buildingId: 1, strengthLeft: 2 }),
  'barricade broken': send('barricadeBroken', { buildingId: 1 }),
  'level gained': send('levelGained', { level: 2 }),
  'structure damaged': send('structureDamaged', { kind: 'barricades', plotId: 1 }),
  'device: generator': send('deviceActivated', { interactableId: 0 }),
  'device: rune stone': send('deviceActivated', { interactableId: 1 }),
  'device: lighthouse lamp': send('deviceActivated', { interactableId: 2 }),
  'device: radio': send('deviceActivated', { interactableId: 3 }),
  'device: other': send('deviceActivated', { interactableId: 4 }),
  'device: unknown kind': send('deviceActivated', { interactableId: 99 }),
  'monster noticed player': send('monsterNoticedPlayer', { monsterId: 1 }),
  'combat started': send('combatStarted', { enemies: [1] }),
  'combat ended: victory': send('combatEnded', { outcome: 'victory' }),
  'combat ended: fled': send('combatEnded', { outcome: 'fled' }),
  'combat ended: defeat': send('combatEnded', { outcome: 'defeat' }),
  'attack: miss': attack('Hatchet', false, 0),
  'attack: hit': attack('Hatchet', true, 9),
  'attack: heavy hit': attack('Fire axe', true, 26),
  'attack: on the mind': attack('Tekeli-li', true, 0, 7),
  'attack: revolver': attack('Revolver', true, 22),
  'attack: rifle miss': attack('Hunting rifle', false, 0),
  'attack: flare gun': attack('Flare gun', true, 9),
  'attack: molotov': attack('Molotov', true, 18),
  'monster killed': send('monsterKilled', { monsterId: 1, kind: 'fogwalker', tile: { x: 0, y: 0 }, siteId: null }),
  'hallucination dispelled': send('hallucinationDispelled', { monsterId: 1 }),
  'quest started': send('questStarted', { questId: 1 }),
  'quest completed': send('questCompleted', { questId: 1 }),
  'incident': send('incident', { id: '', title: '', text: '' }),
  'night fell': send('nightFell', { day: 1 }),
  'day began': send('dayBegan', { day: 2 }),
  'player collapsed': send('playerCollapsed', { cause: 'health', wokeAt: { x: 0, y: 0 } }),
};

/** Kept apart because each one ends the ambience for good; the page starts a fresh director afterwards. */
export const SAMPLE_ENDINGS: Readonly<Record<string, Fire>> = {
  'ending: seal': send('gameEnded', { ending: 'ritual_undone' }),
  'ending: escaped': send('gameEnded', { ending: 'escaped' }),
  'ending: joined the fog': send('gameEnded', { ending: 'joined_the_fog' }),
  'ending: died': send('gameEnded', { ending: 'died' }),
  'ending: lost mind': send('gameEnded', { ending: 'lost_mind' }),
};

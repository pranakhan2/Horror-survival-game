/**
 * Keeps the 3D scene in step with the game: opened chests, running machines,
 * barricades, structures and the ferry. Creatures and light are handed over every
 * frame by `Game`; everything here changes only now and then.
 */
import type { WorldView } from '../render/api';
import type { Game } from '../game/game';
import type { InteractableState } from '../sim/types';
import { isFerryAtDock } from './ferry';
import type { Stage } from './stage';

/** Shows the whole state of a game in a view that has just been built. */
export function dressScene(view: WorldView, game: Game): void {
  const { state, island } = game;
  for (const [id, interactable] of Object.entries(state.interactables)) showInteractable(view, Number(id), interactable);
  for (const { plotId, kind } of state.base.structures) view.setStructure(plotId, kind);
  for (const buildingId of Object.keys(state.fortifications)) showFortification(view, game, Number(buildingId));
  for (const buildingId of state.unlockedBuildings) view.setBuildingUnlocked(buildingId);
  for (const innerDoorId of state.openInnerDoors) view.setInnerDoorOpen(innerDoorId);
  view.setFerryPose(island.ferryBerth.x, island.ferryBerth.y, island.ferryBerth.rotation);
  view.setFerryVisible(isFerryAtDock(state));
  const place = game.state.player.tile;
  view.setCameraTarget(place.x + 0.5, place.y + 0.5, true);
}

/** Follows the game's events for as long as it is played. Returns a function that stops. */
export function keepSceneDressed(stage: Stage, game: Game): () => void {
  const { events, state, island } = game;
  const refresh = (id: number): void => {
    const interactable = state.interactables[id];
    if (interactable) showInteractable(stage.view, id, interactable);
  };
  const subscriptions = [
    events.on('containerOpened', ({ interactableId }) => refresh(interactableId)),
    events.on('deviceActivated', ({ interactableId }) => refresh(interactableId)),
    events.on('interactableUsed', ({ interactableId }) => {
      refresh(interactableId);
      const used = island.interactables[interactableId];
      if (used?.type === 'device' && used.kind === 'rune_stone') stage.view.playEffect('rune', used.tile);
    }),
    events.on('doorUnlocked', ({ buildingId }) => stage.view.setBuildingUnlocked(buildingId)),
    events.on('innerDoorOpened', ({ innerDoorId }) => stage.view.setInnerDoorOpen(innerDoorId)),
    events.on('structureBuilt', ({ kind, plotId }) => stage.view.setStructure(plotId, kind)),
    events.on('barricadeBuilt', ({ buildingId }) => showFortification(stage.view, game, buildingId)),
    events.on('barricadeRemoved', ({ buildingId }) => showFortification(stage.view, game, buildingId)),
    events.on('barricadeBroken', ({ buildingId }) => showFortification(stage.view, game, buildingId)),
    events.on('omen', (omen) => stage.view.showOmen(omen)),
    events.on('itemAcquired', () => stage.view.playEffect('pickup', state.player.tile)),
    events.on('monsterKilled', ({ tile }) => stage.view.playEffect('dispel', tile)),
    events.on('hallucinationDispelled', ({ monsterId }) => {
      const figment = state.monsters.find((monster) => monster.id === monsterId);
      if (figment) stage.view.playEffect('dispel', figment.tile);
    }),
  ];
  return () => subscriptions.forEach((unsubscribe) => unsubscribe());
}

function showInteractable(view: WorldView, id: number, { opened, activated }: InteractableState): void {
  view.setInteractableState(id, { opened: opened ?? false, activated: activated ?? false });
}

function showFortification(view: WorldView, { state }: Game, buildingId: number): void {
  const { doorStrength, windowsBoarded } = state.fortifications[buildingId] ?? { doorStrength: 0, windowsBoarded: false };
  view.setBuildingFortification(buildingId, { doorBarred: doorStrength > 0, windowsBoarded });
}

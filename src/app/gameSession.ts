/**
 * One sitting with one game: joins the simulation, the 3D scene, the interface and
 * the player's hands together, and runs the frame loop until the player leaves.
 */
import type { GridPoint } from '../core/grid';
import { Game } from '../game/game';
import { deleteStoredGame } from '../game/saveSlot';
import { createStoryPort } from '../game/storyPortAdapter';
import { type ActionResult, endTurn } from '../sim/gameplay';
import { nearestFreeTile } from '../sim/queries';
import { CombatHud } from '../ui/combat/combatHud';
import { showAttackFeedback } from '../ui/combat/attackFeedback';
import { element, prefersReducedMotion } from '../ui/dom';
import { DebugReadout } from '../ui/debug/debugReadout';
import { createDebugSheet } from '../ui/debug/debugSheet';
import { Hud } from '../ui/hud/hud';
import { Nameplate } from '../ui/hud/nameplate';
import type { PanelName } from '../ui/hud/navigation';
import { createMapSheet } from '../ui/map/mapSheet';
import { startNarrator } from '../ui/narrator';
import { createBaseSheet } from '../ui/panels/baseSheet';
import { createCharacterSheet } from '../ui/panels/characterSheet';
import { createDialogueSheet } from '../ui/panels/dialogueSheet';
import { createJournalSheet } from '../ui/panels/journalSheet';
import { createMenuSheet } from '../ui/panels/menuSheet';
import { createPackSheet } from '../ui/panels/packSheet';
import { createShelterSheet } from '../ui/panels/shelterSheet';
import { decisionCard } from '../ui/panels/decisionCard';
import { StoryDecisions } from '../ui/storyDecisions';
import { QuickUseChoices } from '../ui/quickUse';
import { ReadingMarks } from '../ui/readingMarks';
import { ArrivalSequence } from '../ui/screens/arrival';
import { createEpilogue } from '../ui/screens/epilogue';
import { Tutorial } from '../ui/tutorial/tutorial';
import { Unease } from '../ui/unease/unease';
import type { UiContext } from '../ui/uiContext';
import { Banner } from '../ui/widgets/banner';
import { Curtain } from '../ui/widgets/curtain';
import { PanelHost, type Sheet } from '../ui/widgets/panelHost';
import { Toasts } from '../ui/widgets/toasts';
import { WorldLabels } from '../ui/widgets/worldLabels';
import { Autosave } from './autosave';
import { DebugMode } from './debugMode';
import { Explorer } from './explorer';
import { FerryDeparture, isFerryAtDock } from './ferry';
import { GestureRecogniser } from './input/gestures';
import { type KeyCommand, Keyboard } from './input/keyboard';
import { dressScene, keepSceneDressed } from './sceneDressing';
import { SessionAudio } from './sessionAudio';
import type { SettingsStore } from './settings';
import { Stage } from './stage';

/** A frame longer than this is treated as a pause, not as time passing. */
const LONGEST_FRAME_SECONDS = 0.1;
/** How long a fallen player is left lying there before the last page is turned. */
const EPILOGUE_DELAY_MILLISECONDS = 1400;
/** The camera is remembered once the player has left it alone this long. */
const CAMERA_SETTLED_MILLISECONDS = 600;

const PANEL_SHEETS: Record<PanelName, (ui: UiContext) => Sheet> = {
  pack: createPackSheet, map: createMapSheet, journal: (ui) => createJournalSheet(ui), base: createBaseSheet,
  character: createCharacterSheet, menu: createMenuSheet,
};

export interface GameSessionOptions {
  game: Game;
  /** A new game opens with the arrival by ferry. */
  isNew: boolean;
  sceneRoot: HTMLElement;
  interfaceRoot: HTMLElement;
  settings: SettingsStore;
  onLeave: () => void;
  /** Opens another game, given as saved text, in place of this one. */
  onLoad: (save: string) => ActionResult;
}

export class GameSession {
  readonly game: Game;
  readonly stage: Stage;
  private readonly root = element('div', { class: 'session' });
  private readonly ui: UiContext;
  private readonly hud: Hud;
  private readonly debugReadout: DebugReadout;
  private readonly combatHud: CombatHud;
  private readonly explorer: Explorer;
  private readonly nameplate: Nameplate;
  private readonly unease: Unease;
  private readonly tutorial: Tutorial;
  private readonly worldLabels = new WorldLabels();
  private readonly toasts = new Toasts();
  private readonly keyboard: Keyboard;
  private readonly gestures: GestureRecogniser;
  private readonly autosave: Autosave;
  private readonly audio: SessionAudio;
  private readonly cleanUps: (() => void)[];
  private arrival: ArrivalSequence | null = null;
  private departure: FerryDeparture | null = null;
  private cameraTimer = 0;
  private isFerryShown: boolean;
  private frameRequest = 0;
  private lastFrameAt = performance.now();

  constructor(private readonly options: GameSessionOptions) {
    const { game, sceneRoot, interfaceRoot, settings, isNew } = options;
    this.game = game;
    this.ui = this.createUiContext();
    this.audio = new SessionAudio(game, settings);
    this.stage = new Stage(sceneRoot, game.island, settings.current, (view) => dressScene(view, game),
      { zoom: settings.current.cameraZoom, quarterTurns: settings.current.cameraTurns });
    this.isFerryShown = isFerryAtDock(game.state);

    this.combatHud = new CombatHud(this.ui, this.stage, this.worldLabels);
    this.unease = new Unease(this.root, settings);
    this.tutorial = new Tutorial({ game, settings, isNew, panels: this.ui.panels });
    this.debugReadout = new DebugReadout(this.ui);
    this.hud = new Hud(this.ui, {
      openPanel: (panel) => this.openPanel(panel),
      openShelter: () => this.ui.panels.toggleSheet('shelter', () => createShelterSheet(this.ui)),
      decide: () => this.ui.panels.showCardNext(decisionCard(this.ui)),
      openDebug: () => this.openDebug(),
      turnCamera: (quarterTurns) => this.turnCamera(quarterTurns),
    });
    this.root.prepend(this.unease.element, this.worldLabels.element, this.hud.element, this.combatHud.element, this.ui.banner.element, this.debugReadout.element, this.tutorial.element);
    this.root.append(this.toasts.element, this.ui.curtain.element);
    interfaceRoot.replaceChildren(this.root);

    this.nameplate = new Nameplate(game, this.stage, this.worldLabels);
    this.explorer = new Explorer({
      game, stage: this.stage, attempt: this.ui.attempt,
      startConversation: (survivorId) => this.ui.panels.openSheet(createDialogueSheet(this.ui, survivorId)),
    });
    this.keyboard = new Keyboard((command) => this.obey(command));
    this.gestures = this.listenToGestures(sceneRoot);
    this.autosave = new Autosave(game, () => this.toasts.show('This browser will not keep your progress. Private browsing, perhaps.'));
    this.cleanUps = [
      keepSceneDressed(this.stage, game),
      showAttackFeedback(game, this.stage, this.worldLabels),
      startNarrator({ ui: this.ui, log: this.hud.log, toasts: this.toasts, shake: () => this.shake() }),
      game.events.on('gameEnded', () => this.finish()),
      settings.subscribe(({ quality, resolution }, previous) => {
        if (resolution !== previous.resolution) this.stage.setResolution(resolution);
        if (quality === previous.quality) return;
        this.stage.setQuality(quality);
        this.combatHud.refresh();
      }),
    ];
    if (isNew) this.beginArrival();
    this.frameRequest = requestAnimationFrame(this.frame);
  }

  /** Stops everything and clears the screen. */
  dispose(): void {
    cancelAnimationFrame(this.frameRequest);
    window.clearTimeout(this.cameraTimer);
    this.rememberCamera();
    this.cleanUps.forEach((cleanUp) => cleanUp());
    this.ui.debug.dispose();
    this.tutorial.dispose();
    this.nameplate.hide();
    this.keyboard.dispose();
    this.gestures.dispose();
    this.autosave.dispose();
    this.audio.dispose();
    this.ui.panels.destroy();
    this.stage.dispose();
    this.game.events.clear();
    this.root.remove();
  }

  // -- The frame -------------------------------------------------------------

  private readonly frame = (now: number): void => {
    this.frameRequest = requestAnimationFrame(this.frame);
    const startedAt = performance.now();
    const milliseconds = now - this.lastFrameAt;
    const seconds = Math.min(milliseconds / 1000, LONGEST_FRAME_SECONDS);
    this.lastFrameAt = now;
    const { game, ui } = this;

    // Letters and incidents wait for a fight to finish.
    ui.panels.holdCards(game.state.combat !== null);
    this.audio.update(seconds);
    if (this.arrival) this.updateArrival(this.arrival, seconds);
    else if (!this.isPaused) this.play(seconds);
    this.explorer.update();
    this.combatHud.update();
    this.moveFerry(seconds);

    const { view } = this.stage;
    const subject = this.arrival ? game.island.ferryBerth : Game.positionOf(game.state.player);
    view.setCameraTarget(subject.x, subject.y);
    view.render(game.entityViews(), game.sceneConditions(), seconds);
    this.hud.update(seconds);
    this.unease.update(seconds, game.state.player.sanity / game.state.player.maxSanity);
    this.worldLabels.update(view);
    this.tutorial.update(seconds, view, this.isPaused || this.arrival !== null);
    this.debugReadout.update(seconds, view.frameStatistics);
    ui.debug.frames.record(milliseconds, performance.now() - startedAt);
  };

  private get isPaused(): boolean {
    return this.ui.panels.isPausing || this.ui.curtain.isActive;
  }

  private play(seconds: number): void {
    const { steering } = this.keyboard;
    if (steering) this.explorer.steer(steering);
    this.game.update(seconds);
    this.autosave.update(seconds);
  }

  /** The ferry goes away while the player finds his feet, and can come back late in the story. */
  private moveFerry(seconds: number): void {
    if (this.departure?.update(this.stage.view, seconds)) {
      this.departure = null;
      this.stage.view.setFerryVisible(false);
    }
    const isAtDock = isFerryAtDock(this.game.state);
    if (this.arrival || this.departure || isAtDock === this.isFerryShown) return;
    this.isFerryShown = isAtDock;
    dressScene(this.stage.view, this.game);
  }

  // -- Arrival and ending ------------------------------------------------------

  private beginArrival(): void {
    this.arrival = new ArrivalSequence(this.game.island);
    this.root.classList.add('is-arriving');
    this.root.append(this.arrival.element);
    this.audio.playArrivalCue(() => this.arrival !== null);
    this.stage.view.setFerryVisible(true);
    const { x, y } = this.game.island.ferryBerth;
    this.stage.view.setCameraTarget(x, y, true);
  }

  private updateArrival(arrival: ArrivalSequence, seconds: number): void {
    arrival.update(seconds);
    if (!arrival.isFinished) return;
    this.arrival = null;
    arrival.element.remove();
    this.root.classList.remove('is-arriving');
    this.departure = new FerryDeparture(this.game.island);
    this.autosave.saveNow();
  }

  private finish(): void {
    const { ending, journal, playSeconds } = this.game.state;
    if (!ending) return;
    deleteStoredGame();
    window.setTimeout(() => {
      this.ui.panels.closeEverything();
      this.root.append(createEpilogue(ending, journal[journal.length - 1], playSeconds, () => this.options.onLeave()));
    }, EPILOGUE_DELAY_MILLISECONDS);
  }

  // -- The player's hands --------------------------------------------------------

  private listenToGestures(surface: HTMLElement): GestureRecogniser {
    const { stage } = this;
    return new GestureRecogniser(surface, {
      onTap: (x, y) => {
        this.nameplate.hide();
        if (this.arrival || this.game.isOver) return;
        const picked = stage.view.pick(x, y);
        if (this.ui.debug.isTeleportArmed) { if (picked) this.ui.attempt(this.ui.debug.teleport(picked.tile)); }
        else if (this.game.state.combat) this.combatHud.tap(picked);
        else this.explorer.tap(picked);
      },
      onDrag: (deltaX, deltaY) => stage.view.panBy(deltaX, deltaY),
      onPinch: (factor) => this.zoomCamera(factor),
      // Turning the ground clockwise under the fingers turns the camera the other way.
      onTwist: (direction) => this.turnCamera(-direction),
      onWheel: (factor) => this.zoomCamera(factor),
      onHover: (x, y) => this.nameplate.showAt(x, y),
      onLongPress: (x, y) => this.nameplate.showAt(x, y),
      onHoverEnd: () => this.nameplate.hideSoon(),
    });
  }

  private zoomCamera(factor: number): void {
    this.stage.zoomBy(factor);
    this.rememberCameraSoon();
  }

  private turnCamera(quarterTurns: number): void {
    this.stage.rotateBy(quarterTurns);
    this.rememberCameraSoon();
  }

  private rememberCameraSoon(): void {
    window.clearTimeout(this.cameraTimer);
    this.cameraTimer = window.setTimeout(() => this.rememberCamera(), CAMERA_SETTLED_MILLISECONDS);
  }

  private rememberCamera(): void {
    const { zoom, quarterTurns } = this.stage.framing;
    this.options.settings.update({ cameraZoom: zoom, cameraTurns: quarterTurns });
  }

  private obey(command: KeyCommand): void {
    if (command === 'endTurn' && this.ui.curtain.isActive) this.ui.curtain.lift();
    else if (command === 'endTurn') this.arrival?.advance();
    if (this.arrival || this.game.isOver) return;
    if (command === 'close') this.ui.panels.dismissTopmost();
    else if (command === 'turnLeft') this.turnCamera(-1);
    else if (command === 'turnRight') this.turnCamera(1);
    else if (command === 'endTurn') { if (this.game.state.combat && !this.isPaused) this.ui.attempt(endTurn(this.game.context)); }
    else if (command === 'debug') this.openDebug();
    else if (command !== 'base' || this.game.state.base.established) this.openPanel(command);
  }

  private openPanel(panel: PanelName): void {
    if (this.ui.panels.isShowingCard || this.ui.curtain.isActive) return;
    this.ui.panels.toggleSheet(panel, () => PANEL_SHEETS[panel](this.ui));
  }

  private openDebug(): void {
    if (!this.ui.debug.isEnabled || this.ui.panels.isShowingCard || this.ui.curtain.isActive) return;
    this.ui.panels.toggleSheet('debug', () => createDebugSheet(this.ui));
  }

  /** The camera glides after a walking player, but must jump after one who has been moved. */
  private bringCameraToPlayer(): void {
    const { x, y } = Game.positionOf(this.game.state.player);
    this.stage.view.setCameraTarget(x, y, true);
  }

  // -- What the interface may do ---------------------------------------------------

  private createUiContext(): UiContext {
    const { game, settings } = this.options;
    return {
      game, settings, story: createStoryPort(game), decisions: new StoryDecisions(),
      debug: new DebugMode(game, settings, () => this.bringCameraToPlayer()),
      notify: (text) => this.toasts.show(text),
      loadGame: this.options.onLoad,
      panels: new PanelHost(this.root), curtain: new Curtain(), banner: new Banner(),
      readingMarks: new ReadingMarks(game.state.seed), quickUse: new QuickUseChoices(game.state.seed),
      attempt: (result: ActionResult) => {
        if (!result.ok) this.toasts.show(result.reason);
        return result.ok;
      },
      walkTo: (tile: GridPoint) => this.explorer.walkTo(nearestFreeTile(game.context, tile) ?? tile),
      highlightArea: (tiles) => this.stage.view.setHighlights({ reachable: tiles }),
      leaveGame: ({ deleteSave }) => {
        if (deleteSave) deleteStoredGame();
        else this.autosave.saveNow();
        this.options.onLeave();
      },
    };
  }

  private shake(): void {
    if (prefersReducedMotion()) return;
    const { surface } = this.stage;
    surface.classList.remove('is-shaken');
    void surface.offsetWidth; // restarts the animation
    surface.classList.add('is-shaken');
  }
}

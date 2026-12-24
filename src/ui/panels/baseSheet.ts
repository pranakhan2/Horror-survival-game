/** The family home: its defences, what has been built, who lives there, and sleep. */
import { STRUCTURES } from '../../content/structures';
import type { ItemId, StructureKind } from '../../content/ids';
import { rectCentre } from '../../core/grid';
import { isPlayerHome } from '../../sim/gameplay';
import { countItem } from '../../sim/inventory';
import type { SurvivorJob } from '../../sim/types';
import type { BuildPlot } from '../../world/types';
import { element, fillWith } from '../dom';
import type { UiContext } from '../uiContext';
import type { BuildChoice } from '../storyPort';
import { button, meter, sectionHeading, tabRow } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { JOB_NAMES, conditionInWords } from '../wording';
import { fortificationControls } from './fortificationControls';
import { costList } from './itemSlots';
import { restControls } from './restControls';

type BaseTab = 'house' | 'build' | 'people';
const JOBS: readonly SurvivorJob[] = ['idle', 'guard', 'scavenge', 'garden', 'tinker', 'nurse'];
/** Side of a build plot, in tiles. */
const PLOT_SIZE = 2;

export function createBaseSheet(ui: UiContext): Sheet {
  const { context, state, island } = ui.game;
  const toolbar = element('div', { class: 'sheet__toolbar' });
  const body = element('div', { class: 'sheet__body scroll' });
  let tab: BaseTab = 'house';
  /** The structure being placed, while the player chooses its plot. */
  let placing: BuildChoice | null = null;
  let chosenPlot: BuildPlot | null = null;

  const owned = (item: ItemId): number => countItem(state.player.inventory, item) + countItem(state.base.stash, item);

  const draw = (): void => {
    fillWith(toolbar, tabRow<BaseTab>([{ id: 'house', label: 'The house' }, { id: 'build', label: 'Build' }, { id: 'people', label: 'People' }], tab,
      (id) => { tab = id; stopPlacing(); draw(); }));
    fillWith(body, tab === 'house' ? drawHouse() : tab === 'people' ? drawPeople() : placing ? drawPlots(placing) : drawBuildMenu());
  };

  const stopPlacing = (): void => { placing = null; chosenPlot = null; ui.highlightArea([]); };

  // -- The house ------------------------------------------------------------

  const drawHouse = (): HTMLElement => {
    const summary = ui.story.baseSummary();
    const isHome = isPlayerHome(context);
    return element('div', { class: 'stack' },
      element('div', { class: 'figures' },
        figure('Defence', String(summary.defence)), figure('Beds', `${summary.residents.length} of ${summary.beds}`),
        figure('Built', `${state.base.structures.length} of ${island.buildPlots.length}`)),
      ...summary.notes.map((note) => element('p', { class: 'hint', text: note })),
      sectionHeading('Rest'),
      isHome ? restControls(ui) : element('p', { class: 'hint', text: 'You will only sleep behind a door you know. Go inside first.' }),
      sectionHeading('Door and windows'),
      (isHome ? fortificationControls(ui, draw) : null) ?? describeHomeFortification(),
      state.base.structures.length > 0 && sectionHeading('In the yard'),
      ...state.base.structures.map(({ kind, condition }) => element('div', { class: 'structure-row' },
        element('span', { class: 'structure-row__name', text: STRUCTURES[kind].name }),
        element('span', { class: 'hint', text: conditionInWords(condition) }), meter(condition / 100, 'meter--wood'),
        condition < 100 && button({ label: 'Mend', onPress: () => { ui.attempt(ui.story.repairStructure(kind)); draw(); } }))));
  };

  const describeHomeFortification = (): HTMLElement => {
    const fortification = state.fortifications[island.familyHomeBuildingId];
    const door = fortification && fortification.doorStrength > 0 ? 'The door is barred.' : 'The door is on the latch.';
    return element('p', { class: 'hint', text: `${door} ${fortification?.windowsBoarded ? 'The windows are boarded.' : 'The windows are bare.'}` });
  };

  // -- Building ---------------------------------------------------------------

  const drawBuildMenu = (): HTMLElement => {
    const options = ui.story.buildOptions();
    if (options.length === 0) return element('p', { class: 'hint', text: 'You cannot think what to build yet.' });
    const describe = (option: BuildChoice): HTMLElement => {
      const { def, canBuild, unmetRequirements } = option;
      return element('li', { class: `build-option${canBuild ? '' : ' is-unavailable'}` },
        element('div', { class: 'build-option__text' },
          element('h4', { text: def.name }), element('p', { class: 'build-option__benefit', text: def.benefit }),
          element('p', { class: 'prose prose--small', text: def.description }),
          costList(def.cost, owned),
          unmetRequirements.length > 0 && element('p', { class: 'recipe__need', text: `First: ${listStructures(unmetRequirements)}` })),
        button({ label: 'Build', kind: canBuild ? 'primary' : 'plain', disabled: !canBuild, onPress: () => { placing = option; draw(); } }));
    };
    const waiting = options.filter((option) => !option.alreadyBuilt);
    // What can be built now comes first, then what only wants materials, then the rest.
    const rank = (option: BuildChoice): number => (option.canBuild ? 0 : option.unmetRequirements.length === 0 ? 1 : 2);
    return element('ul', { class: 'build-options' }, ...waiting.sort((a, b) => rank(a) - rank(b)).map(describe));
  };

  const drawPlots = ({ def }: BuildChoice): HTMLElement => {
    const isTaken = (plot: BuildPlot): boolean => state.base.structures.some((structure) => structure.plotId === plot.id);
    const choose = (plot: BuildPlot): void => { chosenPlot = plot; ui.highlightArea(tilesOfPlot(plot)); draw(); };
    const build = (): void => {
      if (!chosenPlot || !ui.attempt(ui.story.buildStructure(def.kind, chosenPlot.id))) return;
      stopPlacing();
      ui.panels.closeSheet();
    };
    return element('div', { class: 'stack' },
      element('p', { class: 'prose', text: `Where should the ${def.name.toLowerCase()} stand?` }),
      yardPlan(island.buildPlots, island.buildings[island.familyHomeBuildingId]!.footprint, {
        isTaken, isChosen: (plot) => plot.id === chosenPlot?.id, onChoose: choose,
      }),
      element('div', { class: 'actions' },
        button({ label: `Build it here`, kind: 'primary', icon: 'hammer', disabled: !chosenPlot, onPress: build }),
        button({ label: 'Something else', onPress: () => { stopPlacing(); draw(); } })));
  };

  // -- People -------------------------------------------------------------------

  const drawPeople = (): HTMLElement => {
    const { residents, beds } = ui.story.baseSummary();
    if (residents.length === 0) {
      return element('p', { class: 'hint', text: `No one but you, and ${beds} beds. There are others on the island; some of them might come, if they were asked by someone they trusted.` });
    }
    return element('ul', { class: 'residents' }, ...residents.map(({ survivorId, name, job }) => element('li', { class: 'resident' },
      element('h4', { text: name }),
      element('div', { class: 'segments segments--wrap' }, ...JOBS.map((option) => element('button', {
        class: `segment${option === job ? ' is-selected' : ''}`, attributes: { type: 'button', 'aria-pressed': String(option === job) },
        onClick: () => { ui.attempt(ui.story.assignJob(survivorId, option)); draw(); },
      }, JOB_NAMES[option]))))));
  };

  draw();
  return { id: 'base', title: island.sites[island.landmarks.familyHome]?.name ?? 'The house', className: 'sheet--side', toolbar, body, onClose: stopPlacing };
}

function figure(label: string, value: string): HTMLElement {
  return element('div', { class: 'figure' }, element('span', { class: 'figure__value', text: value }), element('span', { class: 'figure__label', text: label }));
}

function listStructures(kinds: readonly StructureKind[]): string {
  return kinds.map((kind) => STRUCTURES[kind].name.toLowerCase()).join(', ');
}

function tilesOfPlot({ tile }: BuildPlot): { x: number; y: number }[] {
  return [0, 1].flatMap((dy) => [0, 1].map((dx) => ({ x: tile.x + dx, y: tile.y + dy })));
}

interface YardPlanOptions {
  isTaken: (plot: BuildPlot) => boolean;
  isChosen: (plot: BuildPlot) => boolean;
  onChoose: (plot: BuildPlot) => void;
}

/** A little plan of the yard, north upwards, with the plots numbered where they lie around the house. */
function yardPlan(plots: readonly BuildPlot[], house: { x: number; y: number; w: number; h: number }, options: YardPlanOptions): HTMLElement {
  const left = Math.min(house.x, ...plots.map((plot) => plot.tile.x));
  const top = Math.min(house.y, ...plots.map((plot) => plot.tile.y));
  const width = Math.max(house.x + house.w, ...plots.map((plot) => plot.tile.x + PLOT_SIZE)) - left;
  const height = Math.max(house.y + house.h, ...plots.map((plot) => plot.tile.y + PLOT_SIZE)) - top;
  const place = (centreX: number, centreY: number): Record<string, string> => ({
    '--across': `${((centreX - left) / width) * 100}%`, '--down': `${((centreY - top) / height) * 100}%`,
  });
  const centre = rectCentre(house);
  return element('div', { class: 'yard', variables: { '--shape': `${width} / ${height}` } },
    element('div', {
      class: 'yard__house', text: 'House',
      variables: { ...place(centre.x, centre.y), '--wide': `${(house.w / width) * 100}%`, '--tall': `${(house.h / height) * 100}%` },
    }),
    ...plots.map((plot, index) => {
      const node = element('button', {
        class: `yard__plot${options.isChosen(plot) ? ' is-selected' : ''}`, text: String(index + 1),
        attributes: { type: 'button', 'aria-label': `Plot ${index + 1}` },
        variables: place(plot.tile.x + PLOT_SIZE / 2, plot.tile.y + PLOT_SIZE / 2), onClick: () => options.onChoose(plot),
      });
      node.disabled = options.isTaken(plot);
      return node;
    }));
}

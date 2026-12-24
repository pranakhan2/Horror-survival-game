/** The family home: its defences, what has been built, who lives there, and sleep. */
import { STRUCTURES } from '../../content/structures';
import type { ItemId, StructureKind } from '../../content/ids';
import { rectCentre } from '../../core/grid';
import { isPlayerHome } from '../../sim/gameplay';
import { countItem } from '../../sim/inventory';
import { type BuildOption, JOB_LABELS } from '../../sim/story';
import type { BuildingFortification, SurvivorJob } from '../../sim/types';
import type { BuildPlot } from '../../world/types';
import { element, fillWith } from '../dom';
import type { UiContext } from '../uiContext';
import { button, meter, sectionHeading, tabRow } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { PROFESSION_NAMES, conditionInWords } from '../wording';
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
  let placing: BuildOption | null = null;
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
        figure('Defence', String(summary.defence)), figure('Beds', `${summary.beds.used} of ${summary.beds.total}`),
        figure('Built', `${summary.structures.length} of ${island.buildPlots.length}`),
        summary.residents.length > 0 && figure('Spirits', moraleInWords(summary.averageMorale))),
      element('p', { class: 'hint', text: 'Defence is how well the house would stand up to an attack. A barred door, boarded windows, barricades and people on guard all raise it.' }),
      sectionHeading('Rest'),
      isHome ? restControls(ui) : element('p', { class: 'hint', text: 'You will only sleep behind a door you know. Go inside first.' }),
      sectionHeading('Door and windows'),
      (isHome ? fortificationControls(ui, draw) : null) ?? describeFortification(summary.fortification),
      summary.structures.length > 0 && sectionHeading('In the yard'),
      ...summary.structures.map(({ def, condition, repairCost }) => element('div', { class: 'structure-row' },
        element('div', { class: 'structure-row__text' },
          element('h4', { text: def.name }),
          element('p', { class: 'hint', text: conditionInWords(condition) }), meter(condition / 100, 'meter--wood'),
          condition < 100 && costList(repairCost, owned)),
        condition < 100 && button({ label: 'Mend', onPress: () => { ui.attempt(ui.story.repairStructure(def.kind)); draw(); } }))));
  };

  // -- Building ---------------------------------------------------------------

  const drawBuildMenu = (): HTMLElement => {
    const describe = (option: BuildOption): HTMLElement => {
      const { def, cost, canBuild, unmetRequirements } = option;
      return element('li', { class: `build-option${canBuild ? '' : ' is-unavailable'}` },
        element('div', { class: 'build-option__text' },
          element('h4', { text: def.name }), element('p', { class: 'build-option__benefit', text: def.benefit }),
          element('p', { class: 'prose prose--small', text: def.description }),
          costList(cost, owned),
          unmetRequirements.length > 0 && element('p', { class: 'need', text: `First: ${listStructures(unmetRequirements)}` })),
        button({ label: 'Build', kind: canBuild ? 'primary' : 'plain', disabled: !canBuild, onPress: () => { placing = option; draw(); } }));
    };
    const waiting = ui.story.buildOptions().filter((option) => !option.alreadyBuilt);
    if (waiting.length === 0) return element('p', { class: 'hint', text: 'Everything you can think of has been built.' });
    // What can be built now comes first, then what only wants materials, then the rest.
    const rank = (option: BuildOption): number => (option.canBuild ? 0 : option.unmetRequirements.length === 0 ? 1 : 2);
    return element('ul', { class: 'build-options' }, ...waiting.sort((a, b) => rank(a) - rank(b)).map(describe));
  };

  const drawPlots = ({ def }: BuildOption): HTMLElement => {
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
      element('p', { class: 'hint', text: 'North is at the top. Each number is a place to build. Those marked Built are taken.' }),
      element('div', { class: 'actions' },
        button({ label: `Build it here`, kind: 'primary', icon: 'hammer', disabled: !chosenPlot, onPress: build }),
        button({ label: 'Something else', onPress: () => { stopPlacing(); draw(); } })));
  };

  // -- People -------------------------------------------------------------------

  const drawPeople = (): HTMLElement => {
    const { residents, beds, dailyProduction } = ui.story.baseSummary();
    if (residents.length === 0) {
      const empty = beds.total === 1 ? 'one bed' : `${beds.total} beds`;
      return element('p', { class: 'hint', text: `No one but you, and ${empty}. There are others on the island; some of them might come, if they were asked by someone they trusted.` });
    }
    return element('div', { class: 'stack' },
      element('ul', { class: 'residents' }, ...residents.map(({ survivor, isIll }) => element('li', { class: 'resident' },
        element('div', { class: 'section-heading' }, element('h4', { text: survivor.name }),
          element('span', { class: 'count', text: isIll ? 'Ill' : PROFESSION_NAMES[survivor.profession] })),
        jobPicker(survivor.id, survivor.job)))),
      dailyProduction.length > 0 && sectionHeading('What a day brings'),
      ...dailyProduction.map((line) => element('p', { class: 'hint', text: line })));
  };

  /** The jobs a resident could do, and beneath them why any that are greyed out cannot be chosen. */
  const jobPicker = (survivorId: number, current: SurvivorJob): HTMLElement => {
    const refusals = new Set<string>();
    const choices = JOBS.map((job) => {
      const refusal = job === current ? undefined : ui.story.jobRefusal(survivorId, job);
      if (refusal !== undefined) refusals.add(refusal);
      const node = element('button', {
        class: `segment${job === current ? ' is-selected' : ''}`, attributes: { type: 'button', 'aria-pressed': String(job === current) },
        onClick: () => { ui.attempt(ui.story.assignJob(survivorId, job)); draw(); },
      }, JOB_LABELS[job]);
      node.disabled = refusal !== undefined;
      return node;
    });
    return element('div', {}, element('div', { class: 'segments segments--wrap' }, ...choices), refusals.size > 0 && element('p', { class: 'hint', text: [...refusals].join(' ') }));
  };

  draw();
  return { id: 'base', title: 'Home', className: 'sheet--side', ornament: 'signs', toolbar, body, onClose: stopPlacing };
}

function moraleInWords(morale: number): string {
  if (morale >= 70) return 'Good';
  if (morale >= 45) return 'Steady';
  return morale >= 25 ? 'Low' : 'Failing';
}

function describeFortification({ doorStrength, windowsBoarded }: BuildingFortification): HTMLElement {
  const door = doorStrength > 0 ? 'The door is barred.' : 'The door is on the latch.';
  return element('p', { class: 'hint', text: `${door} ${windowsBoarded ? 'The windows are boarded.' : 'The windows are bare.'}` });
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
        class: `yard__plot${options.isChosen(plot) ? ' is-selected' : ''}`, text: options.isTaken(plot) ? 'Built' : String(index + 1),
        attributes: { type: 'button', 'aria-label': `Plot ${index + 1}` },
        variables: place(plot.tile.x + PLOT_SIZE / 2, plot.tile.y + PLOT_SIZE / 2), onClick: () => options.onChoose(plot),
      });
      node.disabled = options.isTaken(plot);
      return node;
    }));
}

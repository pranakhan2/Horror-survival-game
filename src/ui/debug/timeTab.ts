/** Debug: how fast time runs, and jumping ahead in it. */
import { TIME_SCALES } from '../../app/debugMode';
import { minuteOfDay } from '../../sim/queries';
import { DAWN_MINUTE, DUSK_MINUTE } from '../../sim/types';
import { element } from '../dom';
import { segmentedChoice } from '../widgets/button';
import { clockTime, dayAndTime } from '../wording';
import { type DebugTab, buttonRow, dropDown, group, toolButtons } from './debugControls';

const HOURS = Array.from({ length: 24 }, (_, hour) => ({ id: String(hour), label: clockTime(hour * 60) }));

export const timeTab: DebugTab = (ui, redraw) => {
  const { debug, game } = ui;
  const { port } = debug;
  const tool = toolButtons(ui, redraw);
  let hour = String(Math.floor(minuteOfDay(game.state) / 60));
  return element('div', { class: 'stack debug__tab' },
    group('Speed',
      segmentedChoice(TIME_SCALES.map((scale) => ({ id: String(scale), label: scale === 0 ? 'Paused' : `${scale}×` })), String(debug.timeScale),
        (scale) => { debug.setTimeScale(Number(scale)); redraw(); }),
      element('p', { class: 'hint', text: 'Walking, monsters and fights all speed up together. Takes effect when this panel is closed.' })),
    group(`Now ${dayAndTime(game.state.clockMinutes)}`,
      buttonRow(
        tool('1 hour on', () => port.advanceTime(60)), tool('6 hours on', () => port.advanceTime(360)),
        tool('To dawn', () => port.setClock(DAWN_MINUTE)), tool('To dusk', () => port.setClock(DUSK_MINUTE))),
      buttonRow(dropDown('Hour', HOURS, hour, (chosen) => { hour = chosen; }), tool('Go to this hour', () => port.setClock(Number(hour) * 60)))));
};

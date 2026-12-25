/** The things inked onto the map: names, arrows, marks and the compass. All positions are in CSS pixels. */
import type { GridPoint } from '../../core/grid';

const INK = '#2f281e';
const PAPER = 'rgba(214, 203, 174, 0.92)';
const LAMPLIGHT = '#b8651f';
const LABEL_HEIGHT = 15;
const DISPLAY_FACE = "'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif";

export interface MapLabel {
  name: string;
  /** Where the name would like to be centred. */
  place: GridPoint;
  isSelected: boolean;
}

/**
 * Writes place names in letter-spaced capitals. A name
 * that would run over an earlier one steps down or up out of its way; where there is no room at
 * all a dot stands for it, until the player zooms in or taps it.
 */
export function drawLabels(pen: CanvasRenderingContext2D, labels: readonly MapLabel[], mapWidth: number): void {
  pen.save();
  pen.letterSpacing = '1.4px';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  pen.lineWidth = 4;
  pen.strokeStyle = PAPER;
  const written: { x: number; y: number; halfWidth: number }[] = [];
  for (const { name, place, isSelected } of labels) {
    pen.font = `${isSelected ? '700' : '600'} 12.5px ${DISPLAY_FACE}`;
    const text = name.toUpperCase();
    const halfWidth = pen.measureText(text).width / 2;
    const isInView = place.x > 0 && place.x < mapWidth;
    const x = isInView ? Math.min(mapWidth - halfWidth - 6, Math.max(halfWidth + 6, place.x)) : place.x;
    const isClear = (y: number): boolean =>
      written.every((other) => Math.abs(other.y - y) >= LABEL_HEIGHT || Math.abs(other.x - x) >= other.halfWidth + halfWidth + 4);
    const step = [0, 1, -1, 2, -2].find((candidate) => isClear(place.y + candidate * LABEL_HEIGHT));
    if (step === undefined) {
      drawDot(pen, place);
      continue;
    }
    const y = place.y + step * LABEL_HEIGHT;
    written.push({ x, y, halfWidth });
    pen.fillStyle = isSelected ? LAMPLIGHT : INK;
    pen.strokeText(text, x, y);
    pen.fillText(text, x, y);
  }
  pen.restore();
}

function drawDot(pen: CanvasRenderingContext2D, { x, y }: GridPoint): void {
  pen.beginPath();
  pen.arc(x, y, 3.5, 0, Math.PI * 2);
  pen.fillStyle = INK;
  pen.stroke();
  pen.fill();
}

/** The double ruled border of a printed chart. */
export function drawNeatLine(pen: CanvasRenderingContext2D, { x, y }: GridPoint, extent: number): void {
  pen.save();
  pen.strokeStyle = INK;
  pen.lineWidth = 1;
  pen.strokeRect(x, y, extent, extent);
  pen.lineWidth = 2.5;
  pen.strokeRect(x - 5, y - 5, extent + 10, extent + 10);
  pen.restore();
}

/** Where the player stands, pointing the way he faces (0 is south). */
export function drawPlayerArrow(pen: CanvasRenderingContext2D, { x, y }: GridPoint, facing: number): void {
  pen.save();
  pen.translate(x, y);
  pen.rotate(Math.PI - facing);
  pen.beginPath();
  pen.moveTo(0, -12);
  pen.lineTo(8, 9);
  pen.lineTo(0, 4.5);
  pen.lineTo(-8, 9);
  pen.closePath();
  pen.fillStyle = LAMPLIGHT;
  pen.strokeStyle = '#fdf3dc';
  pen.lineWidth = 3;
  pen.stroke();
  pen.fill();
  pen.restore();
}

/** A red-brown cross within a ring: somewhere a quest wants the player to go. The one he has asked for is larger. */
export function drawQuestMark(pen: CanvasRenderingContext2D, { x, y }: GridPoint, isLarge: boolean): void {
  const trace = (width: number, colour: string): void => {
    pen.lineWidth = width;
    pen.strokeStyle = colour;
    pen.beginPath();
    pen.arc(0, 0, 8, 0, Math.PI * 2);
    pen.moveTo(-3.5, -3.5);
    pen.lineTo(3.5, 3.5);
    pen.moveTo(3.5, -3.5);
    pen.lineTo(-3.5, 3.5);
    pen.stroke();
  };
  pen.save();
  pen.translate(x, y);
  if (isLarge) pen.scale(1.7, 1.7);
  trace(5, PAPER);
  trace(2, '#8c3a24');
  pen.restore();
}

export function drawHomeMark(pen: CanvasRenderingContext2D, { x, y }: GridPoint): void {
  pen.save();
  pen.translate(x, y);
  pen.beginPath();
  for (const [cornerX, cornerY] of [[-9, 0], [0, -9], [9, 0], [6, 0], [6, 8], [-6, 8], [-6, 0]] as const) pen.lineTo(cornerX, cornerY);
  pen.closePath();
  pen.lineJoin = 'round';
  pen.lineWidth = 4;
  pen.strokeStyle = PAPER;
  pen.stroke();
  pen.fillStyle = INK;
  pen.fill();
  pen.restore();
}

export function drawPersonMark(pen: CanvasRenderingContext2D, { x, y }: GridPoint): void {
  pen.beginPath();
  pen.arc(x, y, 4, 0, Math.PI * 2);
  pen.fillStyle = '#3f6a63';
  pen.strokeStyle = '#efe6cd';
  pen.lineWidth = 1.5;
  pen.fill();
  pen.stroke();
}

/** A small speech bubble at the shoulder of somebody with something to say. */
export function drawWaitingMark(pen: CanvasRenderingContext2D, { x, y }: GridPoint): void {
  pen.save();
  pen.translate(x + 9, y - 10);
  pen.beginPath();
  pen.ellipse(0, 0, 8, 6, 0, Math.PI * 0.85, Math.PI * 2.6);
  pen.lineTo(-7, 9);
  pen.closePath();
  pen.fillStyle = '#fdf3dc';
  pen.strokeStyle = '#3f6a63';
  pen.lineWidth = 2;
  pen.fill();
  pen.stroke();
  pen.restore();
}

export function drawCompass(pen: CanvasRenderingContext2D, x: number, y: number): void {
  const longPoint = 30;
  const shortPoint = 17;
  pen.save();
  pen.translate(x, y);
  pen.strokeStyle = INK;
  pen.lineWidth = 0.8;
  for (const radius of [20, 23]) {
    pen.beginPath();
    pen.arc(0, 0, radius, 0, Math.PI * 2);
    pen.stroke();
  }
  // Short points first, so the long ones lie over them.
  for (const point of [1, 3, 5, 7, 0, 2, 4, 6]) {
    pen.save();
    pen.rotate((point * Math.PI) / 4);
    drawCompassPoint(pen, point % 2 === 0 ? longPoint : shortPoint);
    pen.restore();
  }
  pen.fillStyle = INK;
  pen.font = `600 13px ${DISPLAY_FACE}`;
  pen.textAlign = 'center';
  pen.fillText('N', 0, -longPoint - 5);
  pen.restore();
}

/** One point of the rose, half inked and half bare. */
function drawCompassPoint(pen: CanvasRenderingContext2D, length: number): void {
  for (const side of [-1, 1]) {
    pen.beginPath();
    pen.moveTo(0, -length);
    pen.lineTo(side * 4.5, -4.5);
    pen.lineTo(0, 0);
    pen.closePath();
    pen.fillStyle = side < 0 ? INK : 'rgb(222, 211, 182)';
    pen.fill();
    pen.stroke();
  }
}

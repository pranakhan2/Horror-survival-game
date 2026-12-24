/** The blank part of the chart: bare paper, faintly hatched, with a soft edge where the player's knowledge ends. */
import { createCanvas } from './cartography';

/** Pixels per tile. The edge is meant to be soft, so this can be coarse. */
const MASK_SCALE = 4;
const HATCH_SPACING = 7;
/** Each pass softens the edge by about another tile. */
const EDGE_BLUR_PASSES = 2;

/** A square overlay covering everything not in `explored`. */
export function paintUnexplored(explored: Uint8Array, size: number): HTMLCanvasElement {
  const overlay = createCanvas(size * MASK_SCALE);
  const pen = overlay.getContext('2d')!;
  pen.fillStyle = 'rgb(203, 192, 163)';
  pen.fillRect(0, 0, overlay.width, overlay.height);
  pen.strokeStyle = 'rgba(96, 82, 60, 0.13)';
  pen.beginPath();
  for (let offset = -overlay.width; offset < overlay.width; offset += HATCH_SPACING) {
    pen.moveTo(offset, 0);
    pen.lineTo(offset + overlay.width, overlay.width);
  }
  pen.stroke();

  pen.globalCompositeOperation = 'destination-out';
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(exploredMask(explored, size), 0, 0, overlay.width, overlay.height);
  return overlay;
}

/** One pixel a tile, opaque where explored, blurred at the edges. */
function exploredMask(explored: Uint8Array, size: number): HTMLCanvasElement {
  let coverage = Array.from(explored);
  for (let pass = 0; pass < EDGE_BLUR_PASSES; pass++) coverage = softened(coverage, size);
  const mask = createCanvas(size);
  const pen = mask.getContext('2d')!;
  const image = pen.createImageData(size, size);
  coverage.forEach((amount, tile) => { image.data[tile * 4 + 3] = Math.round(amount * 255); });
  pen.putImageData(image, 0, 0);
  return mask;
}

/** Averages every tile with its neighbours. */
function softened(values: readonly number[], size: number): number[] {
  return values.map((_, tile) => {
    const column = tile % size;
    const row = Math.floor(tile / size);
    let sum = 0;
    let count = 0;
    for (let y = Math.max(0, row - 1); y <= Math.min(size - 1, row + 1); y++) {
      for (let x = Math.max(0, column - 1); x <= Math.min(size - 1, column + 1); x++) {
        sum += values[y * size + x]!;
        count++;
      }
    }
    return sum / count;
  });
}

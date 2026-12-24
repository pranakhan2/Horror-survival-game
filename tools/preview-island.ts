/**
 * Draws islands to PNG files so their shape and layout can be judged by eye.
 *
 *   npx vite-node tools/preview-island.ts <output folder> <seed> [more seeds...]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateIsland } from '../src/worldgen';
import { renderIslandPng } from './previewImage';

const [outputFolder, ...seeds] = process.argv.slice(2);
if (!outputFolder || seeds.length === 0) {
  console.error('Usage: npx vite-node tools/preview-island.ts <output folder> <seed> [more seeds...]');
  process.exit(1);
}
mkdirSync(outputFolder, { recursive: true });
for (const seed of seeds) {
  const startedAt = performance.now();
  const island = generateIsland(seed);
  const elapsed = Math.round(performance.now() - startedAt);
  const file = join(outputFolder, `island-${seed}.png`);
  writeFileSync(file, renderIslandPng(island));
  console.log(`${file}: ${island.name}, ${elapsed} ms`);
  for (const site of island.sites) {
    console.log(`  ${site.kind.padEnd(16)} ${site.name} (${site.centre.x},${site.centre.y}) danger ${site.danger.toFixed(2)}`);
  }
}

/**
 * Draws islands to PNG files so their shape and layout can be judged by eye.
 *
 *   npx vite-node tools/preview-island.ts <output folder> <seed> [more seeds...]
 *
 * Besides the whole island, each place with several rooms gets a floor plan of its own.
 * Inner doors are green (ordinary), yellow (keyed) or red (the story's); curios are teal,
 * containers blue, notes white and other devices magenta.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateIsland } from '../src/worldgen';
import { rectAround } from '../src/worldgen/draft';
import type { SiteKind } from '../src/world/types';
import { renderIslandPng } from './previewImage';

const PLANNED_SITES: ReadonlySet<SiteKind> = new Set([
  'church', 'cemetery', 'lighthouse', 'shipwreck', 'marsh_shrine', 'family_home', 'ritual_site', 'radio_tower',
]);
const PLAN_PIXELS_PER_TILE = 14;
const PLAN_MARGIN = 5;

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
    if (!PLANNED_SITES.has(site.kind)) continue;
    const reach = (site.radius + PLAN_MARGIN) * 2 + 1;
    const plan = renderIslandPng(island, rectAround(site.centre, reach, reach), PLAN_PIXELS_PER_TILE);
    writeFileSync(join(outputFolder, `plan-${seed}-${site.kind}-${site.id}.png`), plan);
  }
}

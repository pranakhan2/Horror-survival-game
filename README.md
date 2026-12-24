# Horror survival game (working title)

A slow-burn, procedurally generated island horror game. You take a rare vehicle ferry to a
remote island for your uncle's funeral and find it smothered in fog. A cult's ritual has gone
wrong. Work your way to the old family home, make it a refuge, find the survivors, and decide
how it ends.

- Isometric 3D in the browser (Three.js + TypeScript), built tap-first for iPad, also plays on desktop
- A new island, new people and a new story from every seed
- Free-roam exploration, scavenging, light crafting, an island map that fills in as you walk
- Turn-based combat on the world grid; sanity as a second health bar
- Survivors to meet and recruit, a base to build, and a storyteller that generates quests and incidents

## Run it

```sh
npm install
npm run dev      # then open the printed URL
npm test         # unit tests for world generation and simulation
npm run build    # production build in dist/
```

Every push to `main` is built and published by GitHub Actions to GitHub Pages
(enable once under Settings → Pages → Source: GitHub Actions).

## How the code is organised

See [CLAUDE.md](CLAUDE.md) for the architecture, the rules that keep the simulation
deterministic and testable, and the code style.

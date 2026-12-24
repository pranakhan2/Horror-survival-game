# Horror survival game: working notes for contributors (human or AI)

A slow-burn, procedurally generated island horror game. Isometric 3D in the browser
(Three.js + TypeScript + Vite), tap-first for iPad, with turn-based combat.
The player arrives by ferry for an uncle's funeral and finds the island fogbound
and overrun after a cult ritual went wrong.

## Fiction

The game is set in Lovecraft's own mythos, as a quiet sequel to *The Shadow over Innsmouth*.
`docs/LORE.md` is the lore bible: all player-facing text, names and visual motifs must agree with it.

## Design intent

Casual, exploratory, about looking and finding. Not a roguelike: the default difficulty is forgiving and
collapse is a setback, not the end. Difficulty levels live in `src/sim/difficulty.ts`; any number that makes
the game harder or easier should be scaled through `difficultyOf(state)`.

The target length is 16 to 24 hours; `docs/PACING.md` is the plan for how that time is filled.

## Commands

- `npm run dev`: dev server
- `npm run typecheck`: TypeScript, strict
- `npm test`: Vitest unit tests (simulation and world generation run headless in Node)
- `npm run build`: typecheck, then production build into `dist/`

## Architecture

| Folder | Role | May import |
|---|---|---|
| `src/core` | seeded RNG, grid maths, A* pathfinding, event bus | nothing |
| `src/content` | data: items, recipes, monsters, structures, loot tables, text | core |
| `src/world` | the `IslandData` contract (static generated island) | core, content |
| `src/worldgen` | `generateIsland(seed)` builds an `IslandData` | core, content, world |
| `src/sim` | `GameState` and the systems that change it; no DOM, no Three.js | core, content, world |
| `src/render` | Three.js: model library and world view | core, content (ids), world, sim *types only* |
| `src/ui` | DOM overlay: HUD, panels, touch input | everything, via the `Game` facade |
| `src/audio` | procedural Web Audio ambience and effects | core, sim events |

Key contracts, read these first: `src/world/types.ts`, `src/sim/types.ts`,
`src/sim/events.ts`, `src/sim/context.ts`, `src/render/api.ts`, `src/content/ids.ts`.

Rules that keep it working:

- **Determinism.** All randomness goes through `Rng` (`src/core/rng.ts`). Never `Math.random()`
  in worldgen or sim. Same seed, same island.
- **State is plain data.** `GameState` is JSON-serialisable (plus one `Uint8Array`). Systems are
  functions over a `SimContext`; they mutate state and emit events on the bus. The sim never
  touches the DOM or Three.js, so it is unit-testable.
- **Presentation reacts.** UI, renderer and audio listen to events and read state. They never
  hold game rules.

## Code style

The owner wants code that is human-readable and self-documenting.

- Full, descriptive names (`remainingActionPoints`, not `ap`). No abbreviations beyond the obvious.
- Every file opens with a short comment saying what it is for. Exported functions and types get a
  doc comment explaining intent, not mechanics.
- Small functions with one job. Named constants instead of magic numbers, with units in the name
  or comment.
- British spelling in identifiers that already use it (`colour`, `centre`, `defence`); stay consistent.
- Player-facing prose is restrained and atmospheric: slow-burn dread, never gore-for-shock, never camp.
- Strict TypeScript; no `any`. Prefer discriminated unions to flags.

## Art direction

Stylised low-poly, flat-shaded, built in code for now behind `ModelLibrary` (`src/render/api.ts`)
so any model can later be replaced with a Blender/glTF asset. Cold, desaturated sea-greens and
slate; the only warm colours are lamplight and fire. Heavy fog is the main character. All colours
come from `src/render/palette.ts`.

## Platform

Primary test device is an iPad Pro in Safari: touch first, big tap targets (44 px minimum),
no hover-only affordances, safe-area insets respected, 60 fps target with device pixel ratio capped at 2.

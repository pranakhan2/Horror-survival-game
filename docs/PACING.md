# Pacing: a 16 to 24 hour game

The owner's target is 16 to 24 hours of play from the dock to an ending, at a casual,
exploratory pace. That length has to come from things worth doing, not from walking
further or grinding. This document is the shared plan; every system should agree with it.

## Shape of a playthrough (about 20 hours for a thorough player on Islander)

| Part | Hours | What the player does |
|---|---|---|
| **Act I – Homecoming** | 1.5–2 | Dock, the road, the silent village, one frightened survivor, the house. Establish the base, light a fire, bar the door, survive the first night, open the uncle's study. No serious combat before the house. |
| **Act II – The Four Pieces** | 12–15 | Four chapters, one per piece of the seal, each 2.5–3.5 hours, playable in any order the player can unlock. Side arcs run between them. |
| **Act III – The Gate** | 2–3 | Assemble the seal, prepare, go to the ring, choose an ending. |
| Side arcs (optional) | 3–5 | Survivors' personal stories, the radio tower, the stone ring, the remaining base. |

A game day lasts 48 real minutes (`GAME_MINUTES_PER_SECOND = 0.5`), so a full game is
roughly 20–30 island days. Nothing in the fiction should promise a fixed date
(the ferry returns "when it is called", not "in a week").

## Act II chapters

Each chapter belongs to one region and has the same five beats, so it feels like a short
story of its own: **an approach problem** (something must be found, made or built before
the place can be entered), **a site puzzle**, **a person** whose story belongs there,
**a guardian** encounter that rewards preparation and tactics, and **the piece**.

| Chapter | Region | Approach problem | Puzzle | Guardian |
|---|---|---|---|---|
| **The Chapel** | church, cemetery, crypt | church key (in the village), crypt key (in the church) | the hymnal: verse order opens the crypt's inner door (code lock; clues in the Order's tracts) | ghouls from the tunnels under the graves |
| **The Light** | lighthouse headland | lighthouse key; generator needs fuel and a fuse | restart the generator, climb, relight the lamp | a Deep One on the shore below |
| **The Wreck** | shipwreck, fishing camp | rope and a repaired rowboat or boarding plank (built at the workbench) | the captain's safe (code from the ship's log, scattered as notes) | the Changed who crewed her |
| **The Marsh** | marsh shrines, deep marsh | Elder Sign wards (crafted; needs salt, candles and the workbench) | cleanse the outer shrines in the right order to reach the inner one | Shoggoth-spawn, and a Colour over the water |

Lighting the lamp in **The Light** visibly thins the fog island-wide and makes travel
safer; it is the natural first chapter but not forced.

**The base and the people are structural, not optional.** Chapters need things only the
base provides: a workbench (wards, the boarding plank, lockpicks), the radio set, storage
for materials, and at least two specialists among the residents (for example a mechanic
for the generator, the ex-congregant or the priest for the hymnal). The player should
never be told "reach level N"; gates are always a thing to find, make, build or learn.

## Threads that run across chapters

- **The stone ring.** Five rune signs; one clue to their order is found in each chapter
  and one in the uncle's study. Solving it grants a lasting boon and is required for the
  seal ending.
- **The corrected line.** The uncle's three journal pages together give the line of the
  chant that must be spoken. Needed for the seal ending.
- **The radio tower.** Generator, a radio part, then the set at the base: calls the ferry
  back and opens the escape ending.
- **Personal stories.** Every survivor has a chain of two or three quests (about 20–30
  minutes each) that reveals who they were on the night of the rite. One of them sent the
  funeral notice.
- **The base.** A complete base should take most of the game: costs and scavenging yields
  are tuned so that all eleven structures are standing only late in Act II.

## Act III

Assemble the seal in the study (all four pieces, the corrected line, the ring's boon).
The approach to the ritual site is the hardest ground on the island; allies, wards and a
fortified fallback matter. Then the choice: seal the gate, leave on the ferry if it was
called, or, at low sanity, accept the inheritance.

## Tuning targets

- Level cap 12, reached near the end of Act II; roughly a level every 90 minutes.
- Storyteller incidents: 3–5 per game day (a day is now twice as long in real time).
- A first-time player should always have one clear main objective and two or three
  optional ones in the journal.
- Playtime is recorded in `GameState.playSeconds` and shown on the save and at the ending.

## Measuring it

Two tools keep this honest:

- **Debug mode** (`?debug=1`, or the toggle in Settings) for jumping around a long game.
- **The autoplayer** (`npm run playthrough`), a headless bot that plays whole games on many
  seeds and reports the real-time length of each act and chapter.

## Measured length, and how the game is deepened

`npm run playthrough` (see `docs/PLAYTHROUGH.md`) measured the first three-act build at about 4 hours
for a typical player and 7.5 for a thorough one. Chapters took 10 to 35 minutes each. The owner's two
further requirements: reach the target through things to do, and make each playthrough a new-ish story.
His own word for the first build was "mechanical over creative": too much of it was visibly assembled
from a few templates.

The answer to both is the same. Variety comes from **drawing from a deck of authored pieces**, not from
filling slots in templates. Each piece is written as a one-off, with its own premise, voice and twist;
the seed chooses which pieces this island gets and binds them to its people and places.

- **The truth of the island varies.** A playthrough fixes a handful of facts the player must work out:
  who among the survivors betrayed the uncle, who is secretly of the blood, how the uncle spoiled the
  rite, what the Hierophant wanted, what became of him. Notes, testimony and curios are evidence for
  this seed's truth. Survivors may be mistaken or lie, in character.
- **People are cast into roles.** Roles such as the betrayer, the witness, the penitent, the heir and
  the keeper are dealt to survivors each game; each role is an authored arc with scenes, a secret and
  more than one outcome. The same doctor is a different person in the next game.
- **Each chapter has several authored variants**: a different premise, route in, puzzles, guardian and
  twist for the same location. Four chapters with three variants each is 81 combinations before casting.
- **Chapter locations are places to explore**: several rooms behind inner doors (`IslandData.innerDoors`),
  with curios (`DeviceSpot.kind === 'curio'`) that the story gives meaning to per seed.
- **Each telling has three movements**: finding out elsewhere on the island what is wrong; the place itself; and what
  comes of it at the house. Two of three further strands (`chapters/strands.ts`, `moreStrands.ts`) are woven through it,
  so a chapter has nine possible shapes. The last act waits until the aftermath has been lived through.
- **Within a movement the steps are open together** (`ChapterStep.needs`) and may be done in any order; the journal lists them
  along a short round. People, papers, curios and spare parts are chosen for being near that round (`chapters/rounds.ts`),
  and whoever is asked hands over a paper if they have one. Never send the player there and back for one line.
- **Puzzles are reasoned out, not read off** (`chapters/reasoning/`). Each has versions that call for different reasoning. The
  paper is wrong in a way that can be discovered: two entries changed places, a list kept backwards, one begun late, a stranger
  among the names, or rules that fall short. A second source of another kind (something seen, somebody's word) sets it right.
  Entering what the paper says gets an answer that is itself a clue. Every wrong try costs ten minutes and a little sanity (scaled by difficulty), and
  hints come in three stages: where to look, what to compare, the answer (after 1, 2 and 3 wrong tries on Wanderer; 1, 3
  and 5 on Islander; 1, 4 and 7 on Harrowed; see `WRONG_TRIES_BEFORE_HINTS`).
- **Every choice comes back** (`chapters/afterwards.ts`): on some morning after its chapter has closed, or in the last pages.
  What was easy at the time is apt to have a price, and what was hard to be repaid, so no answer is plainly the right one.
- **Some facts are split between two chapters** (`splitEvidence.ts`), so the order the player takes them in matters.
- **One-off encounters** are drawn from a deck and never repeat within a game; the better ones have a sequel later,
  which depends on what was done the first time.
- A chapter aims at about two hours for a typical player: an approach that needs preparing for at the
  base, three to five rooms, two or three puzzles, a person's scene, a guardian, an aftermath.

Every round is checked with the automated player before it is called done.

After this round (20 typical games on Wanderer): 12.7 hours in all (11.2 to 14.0), each chapter's own steps about 65 minutes
(41 to 110, by telling and by order), the mast 10 to 20. Thorough games take about 17 hours. A chapter's length should be
added to, if at all, with things to work out or decide; never with larger counts, distances or timers.
What a telling should be made of, for a typical player: 60 to 75 minutes, of which at most a quarter is walking.

# Playthrough survey

Whole games played by the automated player in `src/autoplay`. Generated; run the command again rather than editing this file.

Command: `npm run playthrough -- --seeds 1 --profile typical`

## The answer

| Games | Finished | Estimated hours | Of which simulated | Days on the island | Level |
| --- | --- | --- | --- | --- | --- |
| typical | 0 of 1 | n/a | n/a | n/a | n/a |

## How far to trust it

The simulated part is exact for the route taken. The rest is a model of a person that nobody has checked against one.

## Hours by part of the game

Estimated hours: median (least to most), finished games only. Parts are charged by what the player was busy with, so they add up to the whole.

| Part | typical |
| --- | --- |
| Act I: arrival to setting out | n/a |
| Chapter: the light | n/a |
| Chapter: the chapel | n/a |
| Chapter: the wreck | n/a |
| Chapter: the marsh | n/a |
| Between chapters | n/a |
| Act III: all four pieces to the ending | n/a |
| Side: meeting people and their favours | n/a |
| Side: radio and ferry | n/a |
| Side: building for comfort | n/a |
| Side: searching off the road | n/a |
| Upkeep: rest, stash, retreat | n/a |

## When things happen

Estimated hours from the start: median (least to most) over the games that got there.

| Moment | typical |
| --- | --- |
| house reached | 0.07 (0.07 to 0.07) |
| shelter made | 0.36 (0.36 to 0.36) |
| study read | 0.36 (0.36 to 0.36) |
| set out | 0.46 (0.46 to 0.46) |
| first fight done | 0.62 (0.62 to 0.62) |
| light started | 0.43 (0.43 to 0.43) |
| light done | n/a |
| chapel started | 0.43 (0.43 to 0.43) |
| chapel done | n/a |
| wreck started | 0.43 (0.43 to 0.43) |
| wreck done | n/a |
| marsh started | 0.43 (0.43 to 0.43) |
| marsh done | n/a |
| all pieces | n/a |
| seal assembled | n/a |
| ferry called | n/a |
| ending | n/a |

## What the time goes on

Median minutes per finished game. "Simulated" is what the game itself measured; the rest is the model of a person.

|  | typical |
| --- | --- |
| Simulated | n/a |
| Added for reading | n/a |
| Added for menus | n/a |
| Added for fighting | n/a |
| Added for looking | n/a |
| Added for walking | n/a |
| Added in all | n/a |

## The course of a game

Medians over finished games.

|  | typical |
| --- | --- |
| Tiles walked | n/a |
| Fights won | n/a |
| Fights fled | n/a |
| Fights lost | n/a |
| Collapses | n/a |
| Damage taken | n/a |
| Sanity lost | n/a |
| Items used | n/a |
| Notes read | n/a |
| Containers opened | n/a |
| Containers never opened | n/a |
| Places never visited | n/a |
| People met | n/a |
| People lost | n/a |
| Living at the house at the end | n/a |
| Favours done | n/a |
| Favours failed | n/a |
| Structures built | n/a |
| Night attacks | n/a |
| Perk points unspent | n/a |
| Nights slept waiting for scavengers | n/a |

Night attacks over all games: none.

## Each part in detail

### typical

No game was finished.

## Where the economy runs short

Nothing was ever wanting for as long as 5 minutes.

## What was left at the end

Median quantity in the pack and at the house. The player throws away what he has far too much of, so high numbers are cut off.

| Item | typical |
| --- | --- |
| scrap wood | n/a |
| nails | n/a |
| scrap metal | n/a |
| cloth | n/a |
| salt | n/a |
| candle | n/a |
| rope | n/a |
| wire | n/a |
| electronics | n/a |
| lamp oil | n/a |
| herbs | n/a |
| bandage | n/a |
| first aid kit | n/a |
| canned food | n/a |
| preserves | n/a |
| batteries | n/a |
| molotov | n/a |
| salt ward | n/a |
| revolver rounds | n/a |

## Games that did not finish

- **play-1** (typical, wanderer, ritual_undone), after 4.1 estimated hours: stuck (dithering): 1500 decisions and nothing new since killing something
  - UNCLEAR: probably the automated player, which is simple; play the seed by hand to be sure
  - Quest: The Light: the fifth window (chapter:light); step: Ask Lillian about the lighthouse (Allerton's Light) (talk_to, 0/1)
  - At (200, 198) on day 5, The Wreck: the last watch: Ring the end of the watch, as the log gives it
  - `npm run playthrough -- --seed play-1 --profile typical --difficulty wanderer --ending ritual_undone`

## Suspected faults in the game

- On 0 of 1 seeds at least one of the uncle's three pages, which the ending needs, lies well outside the place the quest marks for it (0 pages in all).

## Every game

| Seed | Profile | Difficulty | Ending sought | Hours | Simulated | Days | Level | Won/fled/lost | Structures | Outcome |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| play-1 | typical | wanderer | ritual undone | 4.15 | 1.56 | 5 | 8 | 14/0/0 | 4 | stuck (dithering): 1500 decisions and nothing new since killing something |

## The time model

Judgements, not measurements. These are the defaults; see `src/autoplay/humanTime.ts`.

| Constant | Value |
| --- | --- |
| `readingWordsPerMinute` | 200 |
| `secondsPerCard` | 1.5 |
| `shareOfJournalRead` | 1 |
| `secondsPerDialogueChoice` | 2 |
| `secondsPerContainer` | 3 |
| `secondsPerLockCode` | 8 |
| `secondsPerInventoryAction` | 2.5 |
| `secondsPerCraft` | 5 |
| `secondsPerBuild` | 12 |
| `secondsPerFortification` | 4 |
| `secondsPerRest` | 6 |
| `secondsPerPerk` | 20 |
| `secondsPerDestination` | 6 |
| `secondsPerFight` | 6 |
| `secondsPerCombatTurn` | 4 |
| `secondsPerCombatAction` | 2.5 |
| `secondsPerNewSite` | 25 |
| `secondsPerNewBuilding` | 6 |
| `walkingInefficiency` | 1.25 |

## Where the automated player is not like a person

- Routes come from the game's own path-finder, which knows the whole map, as tapping a far-off spot does for a person. Walks start only for places seen, marked on the map or named by a quest.
- Once at a place where somebody is hiding, or where the last of some monsters are, he goes straight to them.
- He leaves a box holding a piece of the seal alone until the story sends him to it, and keeps clear of the ritual site until then.
- He never forgets a box he has seen, never misreads an objective, and never puts the game down and has to pick up the thread.
- Time spent looking about, reading maps and wandering is added to the estimate but does not move the island's clock. A person would see more nights go by than the days given here.
- He does not trade, take companions along except when a favour asks it, or read the running log and the tutorials.
- He does not avoid fights by sneaking or going round. On the harder levels this makes him worse than a careful person, so his deaths there prove little.
- He asks each person for the three favours of their own story and no more. The game goes on offering favours without end, and a person who enjoyed them could go on.

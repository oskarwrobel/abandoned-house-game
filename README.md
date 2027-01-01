Abandoned House Game
====================

A short point-and-click mystery played inside interactive SVG illustrations. You came in to look around, and the door
fell shut.

[![Build status](https://github.com/oskarwrobel/abandoned-house-game/actions/workflows/CI-CD.yaml/badge.svg?event=push)](https://github.com/oskarwrobel/abandoned-house-game/actions/workflows/CI-CD.yaml)

## Credits

Illustrations by [Joanna Ławniczak](https://joannalawniczak.com/). These are not hers: `scene-cellar`, `scene-study`,
`scene-outside`, `scene-box`, `knife`, `crowbar` and `fuse` are drawn by Claude after her style. `man`, `hall-paint-empty`,
`key-study` and `key-front` are cut or recoloured from her files.

## Running it

```bash
npm ci
npm run dev
npm run lint
npm test
```

## How it is built

| Part | What it does |
| --- | --- |
| [`src/game/story.ts`](src/game/story.ts) | The plot as data: every step, what it needs, which item it uses and gives. No imports, no DOM. |
| [`src/game/scenes/`](src/game/scenes) | The rooms: where things are, what they say, when they show. |
| [`src/game/Game.ts`](src/game/Game.ts) | Connects the story, the scenes, the controls and the save. |
| [`src/engine/`](src/engine) | What knows nothing about this house: scenes, light, sound, inventory. |

**Progress is one set of finished steps.** The inventory, the look of each room, the electricity and the save all follow
from it, so they can't disagree.

**The tests solve the game.** They walk through every state a player can reach, in any order of play, and check that none
is a dead end. The hint button uses the same graph: it walks back from the exit to the first thing that can be done now,
so hints need no upkeep.

**Light is two canvases over the artwork.** One multiplies it, one adds glow and dust. A clue that only the flashlight
shows needs no code: it is drawn on a dark wall.

**Ambience is synthesised** in [`Sounds.ts`](src/engine/Sounds.ts). Only the short effects are recordings.

### Adding a puzzle

1. Add the step to `story.ts`, with its hint.
2. Run `npm test`: it says if the step can't be reached or blocks the exit.
3. Add the spot to its scene and call `game.do("yourStep")` from it.

## Walkthrough (spoilers)

Push the portrait, take the key, open the near right door. Read the letter, take the knife, cut the box and take the crowbar and the fuse out of it. The cabinet code
is 782. Break the boards with the crowbar, go down with the flashlight. Read the scratched clock, fit
the fuse: it opens the cage with the orange key. In the study set the clock to 4:10, take the yellow key and leave by the near left door.

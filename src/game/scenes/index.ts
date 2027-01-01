import type { Scene } from "../../engine/Scene";
import type { Game } from "../Game";
import type { SceneId } from "../story";
import { Basement, Cabinet, CabinetClosed, Keypad } from "./basement";
import { Bedroom, Letter } from "./bedroom";
import { Box } from "./box";
import { Cellar } from "./cellar";
import { Hall, Portrait } from "./hall";
import { Outside } from "./outside";
import { Study } from "./study";

export function createScenes(game: Game): Record<SceneId, Scene> {
  return {
    hall: new Hall(game),
    portrait: new Portrait(game),
    basement: new Basement(game),
    cabinetClosed: new CabinetClosed(game),
    keypad: new Keypad(game),
    cabinet: new Cabinet(game),
    bedroom: new Bedroom(game),
    letter: new Letter(game),
    box: new Box(game),
    cellar: new Cellar(game),
    study: new Study(game),
    outside: new Outside(game),
  };
}

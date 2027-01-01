import "@fontsource/oranienbaum/latin-400.css";
import "@fontsource/la-belle-aurore/latin-400.css";
import "./main.css";

import { html } from "./engine/dom";
import { Sounds } from "./engine/Sounds";
import images from "./game/assets/images";
import soundPaths from "./game/assets/sounds";
import { Game } from "./game/Game";

const root = document.querySelector<HTMLElement>("#root")!;
const sounds = new Sounds();

await Promise.all([sounds.load(soundPaths), ...Object.values(images).map(loadImage)]);

const game = new Game(sounds);
const title = html("section", { class: "title" });
const save = Game.save;

title.append(html("h1", {}, "Abandoned House"));
addChoice(save ? "New game" : "Enter", () => game.start());

if (save) {
  addChoice("Continue", () => game.start(save));
}

game.element.append(title);
root.replaceChildren(game.element);

function addChoice(text: string, start: () => void) {
  const button = html("button", { type: "button", class: "choice" }, text);

  button.addEventListener("click", () => {
    sounds.start();
    sounds.play("doorOpen");
    title.remove();
    start();
  });
  title.querySelector("h1")!.after(button);
}

function loadImage(path: string) {
  const image = new Image();
  image.src = path;
  return image.decode();
}

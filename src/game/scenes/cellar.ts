import { svg } from "../../engine/dom";
import type { Light, Rgb } from "../../engine/Lights";
import { Scene } from "../../engine/Scene";
import images from "../assets/images";
import type { Game } from "../Game";
import { clockTime } from "../story";

/** The darkest places of the cellar, where the eyes show up. */
const lairs = [
  [655, 545],
  [1215, 560],
  [300, 640],
  [935, 215],
];

export class Cellar extends Scene {
  readonly back = "basement";
  private readonly game: Game;
  readonly overlay = svg("svg", { viewBox: "0 0 1600 900", class: "scene" });
  private readonly eyes = svg("g", { class: "eyes shut" });
  private readonly pupils = svg("g", { fill: "#0b0912" });
  private lair = 0;
  private openAt = 0;

  constructor(game: Game) {
    super(images.sceneCellar);
    this.game = game;

    const angle = (turn: number, length: number) => {
      const radians = turn * Math.PI * 2;
      return `L${Math.sin(radians) * length} ${-Math.cos(radians) * length}`;
    };
    const { hour, minute } = clockTime;

    this.add({
      label: "Clock scratched into the wall",
      at: [185, 400],
      shape: [
        [-100, -145],
        [100, -95],
        [100, 145],
        [-100, 95],
      ],
      draw: [
        svg("path", {
          // The same transform as the dial in the background.
          transform: "matrix(.82 .2 0 1.05 0 0)",
          d: `M0 0${angle((hour + minute / 60) / 12, 48)}M0 0${angle(minute / 60, 80)}`,
          fill: "none",
          stroke: "#fffbf0",
          "stroke-width": 7,
          "stroke-linecap": "round",
        }),
      ],
      click: () =>
        this.ifLit(() => {
          if (!game.do("readScratches", "A clock. Ten past four. Scratched over and over, with fingernails.")) {
            game.say("Ten past four.");
          }
        }),
    });
    this.add({
      draw: [
        svg("rect", { x: 781, y: 300, width: 18, height: 56, fill: "#fffbf0" }),
        svg("rect", { x: 781, y: 320, width: 18, height: 16, fill: "#f27050" }),
      ],
      when: () => game.story.has("fitFuse"),
    });
    this.add({
      label: "Fuse box",
      at: [704, 256],
      size: [172, 196],
      click: () =>
        this.ifLit(() =>
          game.say(
            game.story.has("fitFuse")
              ? "Humming. I hope it was a good idea."
              : "Three slots, two fuses. Somebody took the middle one on purpose.",
          ),
        ),
      use: (item) => {
        if (item !== "fuse") {
          return false;
        }

        game.sounds.powerUp();
        return game.do("fitFuse", "Light! The cage clicked open. And upstairs, something heavy got up from a chair.");
      },
    });
    this.addCage();
    this.add({
      label: "Boiler",
      at: [388, 264],
      size: [208, 360],
      click: () => this.ifLit(() => game.say("Cold for years. The ashes inside are all shaped like paper.")),
    });
    this.add({
      label: "Jars on the shelves",
      at: [974, 284],
      size: [218, 196],
      click: () => this.ifLit(() => game.say("Plums, 1974. Plums, 1981. Plums, tomorrow.")),
    });

    const body = svg("g", { class: "body" });

    for (const x of [-17, 17]) {
      const tilt = Math.sign(x) * -9;
      const almond = "M-12 1C-7-8 6-9 12 0 6 7-6 8-12 1z";

      body.append(svg("path", { d: almond, transform: `translate(${x}) rotate(${tilt})`, fill: "#cfc8c4" }));
      this.pupils.append(svg("circle", { cx: x, r: 4.2 }));
    }

    body.append(this.pupils);
    this.eyes.append(body);
    this.overlay.append(this.eyes);
  }

  /** The key hangs behind bars with an electric lock, so the fuse is the only way to it. */
  private addCage() {
    const { game } = this;
    const open = () => game.story.has("fitFuse");
    const iron = { fill: "none", stroke: "#251c2f", "stroke-linejoin": "round" };
    const lamp = (color: string) => svg("circle", { cx: 1483, cy: 372, r: 6, fill: color });

    this.add({
      draw: [
        svg("path", { d: "M1366 318l96-18v196l-96-16z", fill: "#56474e" }),
        svg("path", { d: "M1408 312h26v10h-26z", fill: "#251c2f" }),
        svg("path", { d: "M1421 320v28c0 8-10 8-10 1", ...iron, "stroke-width": 5 }),
        svg("path", { d: "M1464 350l38-8v92l-38-6z", fill: "#c1b9ac" }),
        svg("path", { d: "M1470 412l26 2v10l-26-3z", fill: "#f27050" }),
      ],
    });
    this.add({ draw: [lamp("#56474e")], when: () => !open() });
    this.add({ draw: [lamp("#d1c14a")], when: open });
    this.add({
      label: "Orange key in the open cage",
      at: [1392, 350],
      size: [42, 98],
      image: images.keyStudy,
      when: () => !game.story.has("takeStudyKey"),
      click: () =>
        this.ifLit(() =>
          game.do("takeStudyKey", "An orange key. Somebody locked it away from whoever lives in the dark."),
        ),
    });
    this.add({
      draw: [
        svg("path", { d: "M1366 318l96-18v196l-96-16z", ...iron, "stroke-width": 9 }),
        svg("path", {
          d: "M1385 315v168M1404 311v175M1424 307v182M1443 304v188M1366 396l96 2",
          ...iron,
          "stroke-width": 5,
        }),
      ],
      when: () => !open(),
    });
    this.add({
      draw: [
        svg("path", { d: "M1366 318l96-18v196l-96-16z", ...iron, "stroke-width": 5 }),
        svg("path", { d: "M1366 318l-62 26v182l62-46z", ...iron, "stroke-width": 9 }),
        svg("path", { d: "M1351 325v166M1335 332v170M1319 339v175M1366 396l-62 34", ...iron, "stroke-width": 5 }),
      ],
      when: open,
    });
    this.add({
      label: "Key in a locked cage",
      at: [1360, 296],
      size: [146, 206],
      when: () => !open() && !game.story.has("takeStudyKey"),
      click: () =>
        this.ifLit(() => {
          game.sounds.play("doorLocked");
          game.say("A key behind bars. The lock is electric, and there is no current down here.");
        }),
    });
  }

  private ifLit(action: () => void) {
    if (this.game.power === "on" || this.game.flashlight) {
      action();
    } else {
      this.game.say("I can't see my own hands.");
    }
  }

  enter() {
    if (this.game.power === "weak") {
      this.game.say("It goes deeper than it should.");
    }
  }

  light(): { ambient: Rgb; lights: Light[] } {
    if (this.game.power === "on") {
      return {
        ambient: [92, 84, 100],
        lights: [{ x: 800, y: 110, radius: 1000, color: [160, 140, 100], halo: 0.25 }],
      };
    }

    return { ambient: [8, 7, 16], lights: [] };
  }

  /** The eyes follow the light, shut when it comes close and open again somewhere else. */
  frame(time: number, { x, y }: { x: number; y: number }, flashlight: boolean) {
    const [left, top] = lairs[this.lair];
    const distance = Math.hypot(x - left, y - top);
    const isOpen = !this.eyes.classList.contains("shut");

    if (this.game.power !== "weak" || (flashlight && isOpen && distance < 330)) {
      this.eyes.classList.add("shut");
      this.openAt = time + 1600;
    } else if (!isOpen && time > this.openAt) {
      const far = lairs.findIndex(
        ([a, b], index) => index !== this.lair && (!flashlight || Math.hypot(x - a, y - b) > 480),
      );

      if (far >= 0) {
        this.lair = far;
        this.eyes.setAttribute("transform", `translate(${lairs[far].join(" ")})`);
        this.eyes.classList.remove("shut");
      }
    } else if (isOpen) {
      const look = 5 / Math.max(distance, 1);
      this.pupils.setAttribute("transform", `translate(${(x - left) * look} ${(y - top) * look * 0.4})`);
    }
  }
}

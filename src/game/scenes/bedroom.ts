import { svg } from "../../engine/dom";
import { flicker } from "../../engine/Lights";
import { Scene } from "../../engine/Scene";
import images from "../assets/images";
import type { Game } from "../Game";

export class Bedroom extends Scene {
  readonly back = "hall";
  private readonly game: Game;

  constructor(game: Game) {
    super(images.sceneRoomLight);
    this.game = game;

    // The knife and the closed box belong to the background, so these patches redraw the place they leave.
    this.add({
      draw: [svg("polygon", { points: "1150,636 1240,628 1240,672 1204,674 1150,646", fill: "#412f3d" })],
      when: () => game.story.has("takeKnife"),
    });
    this.add({
      label: "Handle under the mattress",
      at: [1160, 628],
      size: [80, 48],
      when: () => !game.story.has("takeKnife"),
      click: () => game.do("takeKnife", "A kitchen knife. Who sleeps on a kitchen knife?"),
    });

    this.add({
      draw: [
        svg("path", { d: "M645 707l74 30-74 30-73-30z", fill: "#251c2f" }),
        svg("path", { d: "M645 767v-12l60-22 14 4z", fill: "#412f3d" }),
        svg("path", { d: "M572 737l73 30-34 22-74-32z", fill: "#d4d1cc" }),
        svg("path", { d: "M719 737l-74 30 36 20 72-30z", fill: "#fff" }),
        svg("path", { d: "M572 737l73-30-22-32-70 32z", fill: "#aaa298" }),
        svg("path", { d: "M719 737l-74-30 24-30 72 30z", fill: "#c6c1ba" }),
      ],
      when: () => game.story.has("cutBox"),
    });
    // In the picture the flaps stand ajar. Closed and taped, the box asks for a blade.
    this.add({
      draw: [
        // One flap sticks out behind the box: this is the floor over it.
        svg("path", { d: "M644 705h38l38 33z", fill: "#412f3d" }),
        svg("path", { d: "M571.9 736.8 645.2 706.6l73.4 30.2-73.4 30.3z", fill: "#fff" }),
        svg("path", { d: "M571.9 736.8l73.3 30.3v73.8l-73.3-30.1z", fill: "#aaa298" }),
        svg("path", { d: "M571.9 736.8 645.2 706.6l36.7 15.1-73.4 30.2z", fill: "#e6e2dc" }),
        // Along the seam and down both sides.
        svg("path", { d: "M600.5 748.6l73.4-30.2 16 6.6-73.4 30.2z", fill: "#d1c14a" }),
        svg("path", { d: "M600.5 748.6l16 6.6v31l-4-4-4 1-4-5-4 1z", fill: "#a8993a" }),
        // Across the seam.
        svg("path", { d: "M600.9 724.9l14-5.8 73.4 30.3-14 5.8z", fill: "#dccd5c" }),
        svg("path", { d: "M674.3 755.2l14-5.8v29l-4 5-3-2-4 6-3-3z", fill: "#bfae40" }),
        svg("path", { d: "M604 750l73-30M604 726l73 30", stroke: "#a8993a", "stroke-width": 1 }),
      ],
      when: () => !game.story.has("cutBox"),
    });
    this.add({
      label: "Cardboard box",
      at: [571, 706],
      size: [148, 136],
      click: () =>
        game.story.has("cutBox") ? game.go("box") : game.say("Taped all the way around. I need something sharp."),
      use: (item) => {
        if (item !== "knife" || !game.do("cutBox", "The blade broke off in the tape. It's open.")) {
          return false;
        }

        game.sounds.tear();
        setTimeout(() => game.scene === this && game.go("box"), 1300);
        return true;
      },
    });

    this.add({
      label: "Letter on the table",
      at: [222, 596],
      size: [156, 68],
      click: () => {
        game.sounds.paper();
        void game.go("letter");
      },
    });
    this.addWindow();
    this.add({
      label: "Abstract painting",
      at: [544, 166],
      size: [156, 190],
      click: () => game.say("Modern art. It's the only thing here that doesn't look back."),
    });
    this.add({
      label: "Picture of a plant",
      at: [450, 400],
      size: [151, 195],
      click: () => game.say("Six berries. Taken down, and never hung anywhere else."),
    });
    this.add({
      label: "Mattress",
      at: [758, 560],
      shape: [
        [0, 40],
        [210, -10],
        [400, 86],
        [575, 180],
        [570, 235],
        [340, 300],
        [0, 82],
      ],
      click: () => game.say("Still warm."),
    });
  }

  /** What the blind hides. It is revealed from the bottom up, which looks like the blind going up. */
  private addWindow() {
    const { game } = this;
    const blood = { fill: "none", stroke: "#f27050", "stroke-linecap": "round", "stroke-linejoin": "round" };
    const rough = svg("filter", { id: "blood", x: "-10%", y: "-10%", width: "120%", height: "130%" });

    // Ragged edges and dry patches, as in the handprint.
    rough.append(
      svg("feTurbulence", { type: "fractalNoise", baseFrequency: 0.09, numOctaves: 3, seed: 4, result: "noise" }),
      svg("feDisplacementMap", { in: "SourceGraphic", in2: "noise", scale: 7, result: "ragged" }),
      svg("feColorMatrix", { in: "noise", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -16 9.6", result: "holes" }),
      svg("feComposite", { in: "ragged", in2: "holes", operator: "in" }),
    );

    const word = svg("g", { transform: "translate(1338 262) skewY(9)", filter: "url(#blood)" });

    word.append(
      svg("path", { d: "M8 8L12 100M4 10C50-8 62 40 14 54M18 54L50 100", ...blood, "stroke-width": 12 }),
      svg("path", { d: "M66 46C62 92 70 102 84 92 94 84 95 66 95 46M95 50L99 98", ...blood, "stroke-width": 10 }),
      svg("path", { d: "M116 46L118 98M117 64C126 42 146 42 146 64L149 102", ...blood, "stroke-width": 10 }),
      svg("path", { d: "M12 98v46M50 100v22M78 96v58M118 98v30M149 102v44", ...blood, "stroke-width": 4 }),
    );

    const view = this.add({
      draw: [
        rough,
        svg("path", { d: "M1310 203h16v259.5l-16 3.5z", fill: "#9d909e" }),
        svg("path", { d: "M1325.5 203h175v323.5l-175-64z", fill: "#251c2f" }),
        svg("path", { d: "M1325.5 410l40-16 30 14 44-20 61 30v108.5l-175-64z", fill: "#412f3d" }),
        svg("path", {
          d: "M1470 480c-4-60 4-120-2-190M1468 380l-30-50M1469 350l22-50M1452 354l-20-4",
          fill: "none",
          stroke: "#412f3d",
          "stroke-width": 6,
          "stroke-linecap": "round",
        }),
        word,
        // The blind, rolled up, with its cord.
        svg("path", { d: "M1310 203h190.5v24H1310z", fill: "#fff" }),
        svg("path", { d: "M1310 221h190.5v6H1310z", fill: "#c6c1ba" }),
        svg("path", { d: "M1405 227v26", stroke: "#fff", "stroke-width": 2 }),
        svg("rect", { x: 1401, y: 252, width: 8, height: 20, rx: 4, fill: "#fff" }),
      ],
      className: "window-view",
    });
    this.onUpdate(() => view.classList.toggle("raised", game.story.has("raiseBlind")));

    this.add({
      label: "Window",
      at: [1296, 198],
      shape: [
        [0, 0],
        [204, 0],
        [204, 357],
        [0, 270],
      ],
      click: () => {
        if (game.do("raiseBlind")) {
          game.sounds.roll();
          setTimeout(() => game.scene === this && game.say("…So the hand was only the signature."), 1100);
        } else {
          game.say("It's written on the outside of the glass. And the right way round for me.");
        }
      },
    });
  }

  light(time: number) {
    return this.game.lamp(855, 205, flicker(time + 3000));
  }
}

const letter = [
  "To whoever reads this,",
  "",
  "Seven years I kept this house.",
  "Eight rooms, though I only ever count five.",
  "Two of us, and one of us casts no shadow.",
  "",
  "I wrote it on the wall so I would remember.",
  "He moved the cabinet.",
  "",
  "Do not mend the lights. He likes to walk.",
];

export class Letter extends Scene {
  readonly back = "bedroom";
  private readonly game: Game;

  constructor(game: Game) {
    super();
    this.game = game;

    const sheet = svg("g", { transform: "rotate(-3 800 450)" });

    sheet.append(
      svg("rect", { x: 462, y: 52, width: 700, height: 830, fill: "#251c2f", opacity: 0.5 }),
      svg("rect", { x: 450, y: 40, width: 700, height: 830, fill: "#fffbf0" }),
      svg("rect", { x: 470, y: 60, width: 660, height: 790, fill: "none", stroke: "#c44a41", "stroke-width": 3 }),
      ...letter.map((line, index) =>
        svg("text", { x: 510, y: 140 + index * 60, class: "handwriting", "font-size": 32 }, line),
      ),
      svg("path", {
        d: "M880 800c20-60 40-60 34-20s-20 40-8 10 40-50 42-20-20 30 0 10 40-30 50-10 20 10 44-6",
        fill: "none",
        stroke: "#251c2f",
        "stroke-width": 4,
      }),
    );
    this.element.append(
      svg("rect", { width: 1600, height: 900, fill: "#c6c1ba" }),
      svg("ellipse", { cx: 800, cy: 470, rx: 900, ry: 560, fill: "#d4d1cc" }),
      sheet,
    );
  }

  enter() {
    this.game.do("readLetter");
  }

  light(time: number) {
    return this.game.lamp(900, 100, flicker(time + 3000));
  }
}

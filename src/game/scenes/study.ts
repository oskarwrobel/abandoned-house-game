import { svg } from "../../engine/dom";
import { flicker, type Light, type Rgb } from "../../engine/Lights";
import { Scene } from "../../engine/Scene";
import images from "../assets/images";
import type { Game } from "../Game";
import { clockTime } from "../story";

const CENTER = { x: 1160, y: 300 };

export class Study extends Scene {
  readonly back = "hall";
  private readonly game: Game;
  private readonly hourHand = svg("path", { d: "M0 10V-46", stroke: "#251c2f", "stroke-width": 9, class: "hand" });
  private readonly minuteHand = svg("path", { d: "M0 14V-70", stroke: "#251c2f", "stroke-width": 5, class: "hand" });
  private minutes = 9 * 60 + 35;

  constructor(game: Game) {
    super(images.sceneStudy);
    this.game = game;

    const marks = Array.from({ length: 12 }, (_, index) =>
      svg("path", {
        d: index % 3 ? "M0-80v8" : "M0-82v16",
        transform: `rotate(${index * 30})`,
        stroke: "#412f3d",
        "stroke-width": index % 3 ? 3 : 6,
      }),
    );

    this.add({
      at: [CENTER.x, CENTER.y],
      draw: [...marks, this.hourHand, this.minuteHand, svg("circle", { r: 8, fill: "#f27050" })],
    });
    this.addKnob("Hour hand: one hour forward", 1108, "H", 60);
    this.addKnob("Minute hand: five minutes forward", 1212, "M", 5);

    this.add({
      draw: [svg("rect", { x: 1094, y: 452, width: 132, height: 166, fill: "#968b7c" }), this.panelLines()],
      when: () => !game.story.has("setClock"),
      className: "panel",
    });
    this.add({
      label: "Clock case",
      at: [1094, 452],
      size: [132, 166],
      when: () => !game.story.has("setClock"),
      click: () => {
        game.sounds.play("doorLocked");
        game.say("The case is shut. It has no keyhole, only the clock above it.");
      },
    });
    this.add({
      label: "Yellow key in the clock case",
      at: [1136, 480],
      size: [48, 114],
      image: images.keyFront,
      when: () => game.story.has("setClock") && !game.story.has("takeFrontKey"),
      click: () => {
        if (game.do("takeFrontKey")) {
          game.sounds.powerDown();
          game.say("…The lights. He knows I have it.");
        }
      },
    });

    this.add({
      label: "Armchair",
      at: [196, 394],
      size: [268, 396],
      click: () => game.say("The seat is warm, and there are white hairs on the backrest."),
    });
    this.add({
      label: "Window",
      at: [654, 148],
      size: [212, 252],
      click: () => game.say("The garden, and a path to the gate. It's painted on the glass."),
    });
    this.add({
      label: "Papers on the desk",
      at: [620, 400],
      size: [190, 84],
      click: () => game.say("A list of visitors. The last line is my name, with today's date."),
    });
    this.add({
      label: "Bookcase",
      at: [320, 180],
      size: [210, 212],
      click: () => game.say("Every book is the same book. In every one the last page is torn out."),
    });
    this.onUpdate(() => this.turnHands());
  }

  private panelLines() {
    return svg("path", {
      d: "M1106 464h108v64h-108zM1106 540h108v66h-108z",
      fill: "none",
      stroke: "#66555c",
      "stroke-width": 3,
    });
  }

  private addKnob(label: string, x: number, letter: string, step: number) {
    this.add({
      label,
      at: [x - 30, 404],
      size: [60, 46],
      draw: [
        svg("rect", { x: 6, y: 6, width: 48, height: 34, rx: 6, fill: "#251c2f" }),
        svg("rect", { x: 6, y: 3, width: 48, height: 32, rx: 6, fill: "#d1c8ba" }),
        svg("text", { x: 30, y: 27, "text-anchor": "middle", class: "knob" }, letter),
      ],
      click: () => this.turn(step),
      className: "key",
    });
  }

  private turn(step: number) {
    const { game } = this;

    if (game.story.has("setClock")) {
      game.say("It won't move any more. It has the time it wanted.");
      return;
    }

    if (game.power !== "on") {
      game.say("Nothing. It's an electric clock, and the house has hardly any current.");
      return;
    }

    // The minute hand does not carry the hour, so each knob has one job.
    this.minutes += step === 60 ? 60 : (this.minutes % 60) + step >= 60 ? step - 60 : step;
    game.sounds.tick();
    this.turnHands();

    if (this.minutes % 720 === clockTime.hour * 60 + clockTime.minute && game.do("setClock")) {
      game.sounds.chime(clockTime.hour);
      game.say("Four strokes, and the case springs open.");
    }
  }

  private turnHands() {
    if (this.game.story.has("setClock")) {
      this.minutes = clockTime.hour * 60 + clockTime.minute;
    }

    this.hourHand.style.transform = `rotate(${this.minutes / 2}deg)`;
    this.minuteHand.style.transform = `rotate(${(this.minutes % 60) * 6}deg)`;
  }

  light(time: number): { ambient: Rgb; lights: Light[] } {
    const moon: Light = { x: 760, y: 270, radius: 420, color: [40, 46, 78] };

    if (this.game.power === "on") {
      const room = this.game.lamp(896, 410);
      return { ambient: [104, 94, 118], lights: [{ ...room.lights[0], radius: 900, color: [150, 125, 80] }, moon] };
    }

    if (this.game.power === "weak") {
      const level = flicker(time) * 0.6;
      return {
        ambient: [40, 36, 66],
        lights: [{ x: 896, y: 410, radius: 420, color: [205 * level, 150 * level, 80 * level], halo: 0.2 }, moon],
      };
    }

    return { ambient: [13, 11, 24], lights: [moon] };
  }
}

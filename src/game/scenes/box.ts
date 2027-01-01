import { svg } from "../../engine/dom";
import { flicker } from "../../engine/Lights";
import { Scene } from "../../engine/Scene";
import images from "../assets/images";
import type { Game } from "../Game";

const DOLL = { x: 985, y: 430 };
const EYES = [-44, 40];

/** The inside of the cardboard box, seen from above. */
export class Box extends Scene {
  readonly back = "bedroom";
  private readonly game: Game;
  private readonly pupils = EYES.map((x) => svg("g", { transform: `translate(${x} 8)` }));

  constructor(game: Game) {
    super(images.sceneBox);
    this.game = game;

    this.add({
      label: "Photograph",
      at: [708, 226],
      size: [150, 184],
      draw: [
        svg("path", { d: "M8 10l144-8 10 178-144 8z", fill: "#251c2f", opacity: 0.5 }),
        svg("path", { d: "M0 6l144-8 10 178-144 8z", fill: "#fffbf0" }),
        svg("path", { d: "M12 18l120-7 7 124-120 7z", fill: "#66555c" }),
        svg("path", { d: "M48 44l46-3 5 96-46 3z", fill: "#f27050" }),
        svg("path", { d: "M54 138c0-34 6-42 16-45-14-10-8-29 5-30s20 17 8 29c10 2 17 9 21 43z", fill: "#251c2f" }),
      ],
      click: () => game.say("Me, at the front door, an hour ago. Taken from the inside."),
    });

    this.addDoll();

    this.add({
      label: "Crowbar",
      at: [410, 250],
      size: [330, 330],
      shape: [
        [20, 290],
        [200, 70],
        [150, 60],
        [170, 20],
        [270, 20],
        [280, 100],
        [80, 330],
      ],
      image: images.crowbar,
      when: () => !game.story.has("takeCrowbar"),
      click: () => this.take("takeCrowbar", "A crowbar. Somebody else wanted to get through something."),
    });
    this.add({
      label: "Fuse",
      at: [690, 530],
      size: [150, 150],
      image: images.fuse,
      when: () => !game.story.has("takeFuse"),
      click: () => this.take("takeFuse", "A fuse. The glass is still warm."),
    });
  }

  private addDoll() {
    const { game } = this;
    const line = { fill: "none", stroke: "#251c2f", "stroke-linecap": "round" };
    const awake = [() => this.taken > 0, () => this.taken > 1];

    this.add({
      at: [DOLL.x, DOLL.y],
      draw: [
        // Dress, collar, arm.
        svg("path", { d: "M-70 104h130l70 166h-262z", fill: "#bc3026" }),
        svg("path", { d: "M-30 130l-26 138M0 130v140M32 130l34 138", stroke: "#8f2019", "stroke-width": 4 }),
        svg("path", { d: "M-62 102c20 34 42 34 58 8 16 26 40 26 60-8z", fill: "#fffbf0" }),
        svg("path", { d: "M-70 130c-44 20-62 60-54 92l22-4c0-26 20-44 44-52z", fill: "#d6503c" }),
        svg("circle", { cx: -114, cy: 232, r: 16, fill: "#f3e6da" }),
        // Hair, face, fringe.
        svg("path", {
          d: "M-110 96c-30-120-10-226 106-226s138 110 104 226c-20 14-44 4-50-16H-62c-6 20-30 30-48 16z",
          fill: "#251c2f",
        }),
        svg("path", { d: "M-88-10c0-70 40-96 86-96s84 26 84 96c0 76-40 118-84 118S-88 66-88-10z", fill: "#f3e6da" }),
        svg("path", {
          d: "M-92 0c-6-84 40-116 90-116s94 32 88 116c-14-34-28-50-44-58l-8 22-16-28-14 26-18-26-16 28-14-24c-22 10-38 28-48 60z",
          fill: "#251c2f",
        }),
        svg("circle", { cx: -56, cy: 46, r: 17, fill: "#f27050", opacity: 0.55 }),
        svg("circle", { cx: 52, cy: 46, r: 17, fill: "#f27050", opacity: 0.55 }),
        svg("path", { d: "M-5 34c-4 8 2 12 7 9", ...line, "stroke-width": 3 }),
        svg("path", { d: "M-16 66c8-8 12-6 14-2 4-4 8-6 16 2-8 12-22 12-30 0z", fill: "#bc3026" }),
        // The crack, with a piece missing.
        svg("path", { d: "M34-50l20 12 6-22z", fill: "#251c2f" }),
        svg("path", { d: "M50-40l-8 22 14 14-6 30 16 18-8 26M56-4l20 8", ...line, "stroke-width": 3 }),
      ],
    });

    EYES.forEach((x, index) => {
      this.add({
        at: [DOLL.x, DOLL.y],
        draw: [
          svg("path", { d: `M${x - 20} 6c8 12 32 12 40 0`, ...line, "stroke-width": 4 }),
          svg("path", { d: `M${x - 14} 12l-5 8M${x} 15v9M${x + 14} 12l5 8`, ...line, "stroke-width": 3 }),
        ],
        when: () => !awake[index](),
      });
      this.pupils[index].append(
        svg("circle", { r: 10, fill: "#66555c" }),
        svg("circle", { r: 6, fill: "#0b0912" }),
        svg("circle", { cx: -3, cy: -4, r: 2, fill: "#fff" }),
      );
      this.add({
        at: [DOLL.x, DOLL.y],
        draw: [
          svg("ellipse", { cx: x, cy: 8, rx: 21, ry: 18, fill: "#fff", stroke: "#251c2f", "stroke-width": 4 }),
          this.pupils[index],
          svg("path", {
            d: `M${x - 20}-4l-6-7M${x - 7}-10l-2-8M${x + 7}-10l2-8M${x + 20}-4l6-7`,
            ...line,
            "stroke-width": 3,
          }),
        ],
        when: awake[index],
      });
    });

    this.add({
      label: "Porcelain doll",
      at: [DOLL.x - 130, DOLL.y - 130],
      size: [250, 400],
      click: () =>
        game.say(
          [
            "A porcelain doll. Asleep, I hope.",
            "One of her eyes is open. It was the weight of the box. It must have been.",
            "She was asleep when I opened this box. I'm sure she was.",
          ][this.taken],
        ),
    });
  }

  private get taken() {
    return Number(this.game.story.has("takeCrowbar")) + Number(this.game.story.has("takeFuse"));
  }

  private take(step: "takeCrowbar" | "takeFuse", text: string) {
    if (this.game.do(step, text)) {
      // The small click of a porcelain eyelid.
      setTimeout(() => this.game.sounds.tick(), 450);
    }
  }

  enter() {
    if (!this.taken) {
      this.game.say("Newspapers, with tomorrow's date. And something wrapped in them.");
    }
  }

  frame(_time: number, { x, y }: { x: number; y: number }) {
    EYES.forEach((eye, index) => {
      const [dx, dy] = [x - DOLL.x - eye, y - DOLL.y - 8];
      const reach = Math.min(8, Math.hypot(dx, dy) / 20) / Math.max(1, Math.hypot(dx, dy));

      this.pupils[index].setAttribute("transform", `translate(${eye + dx * reach} ${8 + dy * reach})`);
    });
  }

  light(time: number) {
    return this.game.lamp(760, 120, flicker(time + 3000));
  }
}

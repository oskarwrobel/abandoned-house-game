import { reducedMotion, svg } from "../../engine/dom";
import { flicker } from "../../engine/Lights";
import { type Point, Scene } from "../../engine/Scene";
import images from "../assets/images";
import type { Game } from "../Game";
import type { ItemId, SceneId, StepId } from "../story";

const nearShape: Point[] = [
  [0, 0],
  [172, 0],
  [172, 458],
  [0, 538],
];
const farShape: Point[] = [
  [0, 0],
  [127, 0],
  [127, 337],
  [0, 396],
];
const mirrored = (shape: Point[]): Point[] => {
  const width = shape[1][0];
  return shape.map(([x, y]) => [width - x, y]);
};

interface Door {
  label: string;
  /** The place and size of the door's picture, and of the part that reacts to a click. */
  picture: { at: Point; size: Point; closed: string; open: string };
  at: Point;
  shape: Point[];
  target: SceneId;
  key: ItemId;
  step: StepId;
  locked: string;
  unlocked: string;
}

const doors: Door[] = [
  {
    label: "Front door",
    picture: { at: [103, 278], size: [217, 585], closed: images.hallLeftDoor, open: images.hallLeftDoorOpen },
    at: [103, 287],
    shape: nearShape,
    target: "outside",
    key: "frontKey",
    step: "unlockFrontDoor",
    locked: "This is where I came in. Locked. I didn't lock it.",
    unlocked: "It turns. Go. Don't look back.",
  },
  {
    label: "Far door on the right",
    picture: { at: [1023, 279], size: [160, 432], closed: images.hallRightDoor, open: images.hallRightDoorOpen },
    at: [1056, 286],
    shape: mirrored(farShape),
    target: "study",
    key: "studyKey",
    step: "unlockStudy",
    locked: "Locked. I can smell pipe tobacco through the keyhole.",
    unlocked: "The orange key. It opens as if somebody oiled it yesterday.",
  },
  {
    label: "Near door on the right",
    picture: { at: [1284, 277], size: [217, 585], closed: images.hallRightDoor, open: images.hallRightDoorOpen },
    at: [1329, 287],
    shape: mirrored(nearShape),
    target: "bedroom",
    key: "hallKey",
    step: "unlockBedroom",
    locked: "Locked. An old lock, for an old key.",
    unlocked: "The key fits.",
  },
];

/** How long the light has to rest on him. */
const GHOST_PATIENCE = 650;

export class Hall extends Scene {
  private readonly game: Game;
  private readonly ghost: SVGGElement;
  private ghostGone = false;
  private ghostLitSince?: number;
  private readonly spider: SVGGElement;

  constructor(game: Game) {
    super(images.sceneHall);
    this.game = game;

    const portrait = { at: [723, 225] as Point, size: [153, 200] as Point };
    const empty = () => game.power !== "weak";
    const paint = this.add({
      ...portrait,
      label: "Portrait of an old man",
      image: images.hallPaint,
      when: () => !empty(),
      click: () => game.go("portrait"),
      className: "portrait",
    });

    this.add({
      ...portrait,
      label: "Empty picture frame",
      image: images.hallPaintEmpty,
      when: empty,
      click: () => game.go("portrait"),
    });
    this.onUpdate(() => paint.classList.toggle("tilted", game.story.has("tiltPortrait")));

    for (const door of doors) {
      this.addDoor(door);
    }

    this.add({ at: [425, 279], size: [160, 432], image: images.hallLeftDoorOpen });
    this.add({
      label: "Open door on the left",
      at: [425, 286],
      shape: farShape,
      click: () => game.go("basement", "doorOpen"),
    });

    this.add({
      label: "Cobweb",
      at: [950, 75],
      shape: [
        [66, 0],
        [185, 10],
        [196, 118],
        [100, 196],
        [0, 176],
      ],
      click: () => game.say("The only one here who pays attention to visitors."),
    });
    this.spider = this.add({
      at: [1035, 183],
      draw: [
        svg("path", { d: "M0-112V0", stroke: "#fff", "stroke-width": 1 }),
        svg("path", {
          d: "M-4 2-15-8l-5 8M-4 5l-15 1-4 8M4 2 15-8l5 8M4 5l15 1 4 8M-3 9l-9 8M3 9l9 8",
          fill: "none",
          stroke: "#251c2f",
          "stroke-width": 2,
        }),
        svg("ellipse", { cy: 6, rx: 7, ry: 9, fill: "#251c2f" }),
        svg("circle", { cy: -4, r: 4.5, fill: "#251c2f" }),
      ],
      className: "spider",
    });
    this.add({
      label: "Stain on the ceiling",
      at: [1206, 36],
      size: [124, 76],
      click: () => game.say("It is dripping upwards. I'm going to stop looking at it."),
    });

    this.ghost = this.add({
      at: [655, 318],
      draw: [
        svg("path", { d: "M82 262h214c16 40 22 150 24 262H62c0-112 6-222 20-262z", fill: "#412f3d" }),
        svg("path", { d: "M186 300v224", stroke: "#251c2f", "stroke-width": 3 }),
        svg("image", { href: images.man, width: 297, height: 307 }),
      ],
      when: () => game.power === "off" && !this.ghostGone,
      className: "ghost",
    });
  }

  private addDoor({ label, picture, at, shape, target, key, step, locked, unlocked }: Door) {
    const { game } = this;

    this.add({ at: picture.at, size: picture.size, image: picture.closed, when: () => !game.story.has(step) });
    this.add({ at: picture.at, size: picture.size, image: picture.open, when: () => game.story.has(step) });
    this.add({
      label,
      at,
      shape,
      click: () => {
        if (!game.story.has(step)) {
          game.sounds.play("doorLocked");
          game.say(locked);
          return;
        }

        if (target === "outside") {
          game.do("escape");
        }

        void game.go(target, "doorOpen");
      },
      use: (item) => {
        if (item !== key) {
          game.sounds.play("doorLocked");
          game.say("It doesn't fit.");
          return true;
        }

        game.sounds.play("doorUnlock");
        return game.do(step, unlocked);
      },
    });
  }

  light(time: number) {
    return this.game.lamp(805, 140, flicker(time));
  }

  enter() {
    const { story, power } = this.game;

    if (power === "off" && !this.ghostGone) {
      this.game.say("Somebody is breathing.");
    } else if (power === "on" && !story.has("unlockStudy")) {
      this.game.say("The light is back. Wasn't there somebody in that picture?");
    }
  }

  frame(time: number, { x, y }: { x: number; y: number }, flashlight: boolean) {
    this.spider.classList.toggle("scared", Math.hypot(x - 1035, y - 190) < 130);

    if (this.game.power !== "off" || this.ghostGone || !this.game.playing) {
      // A new game starts with the old man back in his frame.
      this.ghostGone &&= this.game.power === "off";
      this.ghostLitSince = undefined;
      return;
    }

    if (!flashlight || Math.hypot(x - 800, y - 470) > 190) {
      this.ghostLitSince = undefined;
      return;
    }

    this.ghostLitSince ??= time;

    if (time - this.ghostLitSince > GHOST_PATIENCE) {
      this.ghostGone = true;
      this.game.sounds.sting();
      this.ghost.classList.add("vanishing");
      setTimeout(
        () => {
          this.ghost.classList.remove("vanishing");
          this.update();
        },
        reducedMotion.matches ? 50 : 420,
      );
    }
  }
}

export class Portrait extends Scene {
  readonly back = "hall";
  private readonly game: Game;

  constructor(game: Game) {
    super(images.sceneHallWall);
    this.game = game;

    const frame = { at: [525, 100] as Point, size: [550, 712] as Point };
    const empty = () => game.power !== "weak";

    this.add({
      label: "Key on the wall",
      at: [912, 562],
      size: [65, 150],
      image: images.key,
      when: () => game.story.has("tiltPortrait") && !game.story.has("takeHallKey"),
      click: () => game.do("takeHallKey", "A key. He was sitting on it all this time."),
    });
    this.add({
      label: "Writing under the frame",
      at: [1100, 470],
      draw: [
        svg("text", { class: "scrawl", "font-size": 64, transform: "rotate(-6)" }, "out for"),
        svg("text", { class: "scrawl", "font-size": 64, y: 66, transform: "rotate(-6)" }, "a walk"),
      ],
      size: [190, 80],
      when: empty,
      click: () => game.say("The paint is still wet."),
    });

    const paint = this.add({
      ...frame,
      label: "Portrait of an old man",
      image: images.hallPaint,
      when: () => !empty(),
      click: () => {
        game.sounds.play("swipe");

        if (!game.do("tiltPortrait")) {
          game.say("He didn't like that.");
        }
      },
      className: "portrait",
    });
    this.add({
      ...frame,
      label: "Empty picture frame",
      image: images.hallPaintEmpty,
      when: empty,
      click: () => game.say("Canvas, a grey background, nobody. The dust has the shape of his shoulders."),
      className: "portrait tilted",
    });
    this.onUpdate(() => paint.classList.toggle("tilted", game.story.has("tiltPortrait")));
  }

  light(time: number) {
    return this.game.lamp(800, 60, flicker(time));
  }
}

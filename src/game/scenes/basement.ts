import { svg, wait } from "../../engine/dom";
import { flicker } from "../../engine/Lights";
import { type Point, Scene } from "../../engine/Scene";
import images from "../assets/images";
import type { Game } from "../Game";
import { keypadCode, type StepId } from "../story";

export class Basement extends Scene {
  readonly back = "hall";
  private readonly game: Game;

  constructor(game: Game) {
    super(images.sceneRoomBasement);
    this.game = game;

    this.add({
      label: "Dark doorway",
      at: [536, 230],
      shape: [
        [0, 4],
        [224, 0],
        [224, 420],
        [0, 430],
      ],
      click: () => {
        if (!game.story.has("breakLowBoard") || !game.story.has("breakHighBoard")) {
          game.say("Boarded up. From this side. Cold air comes through the gaps.");
        } else if (!game.story.canEnter("cellar")) {
          game.say("Stairs, going down into nothing. Not without a light.");
        } else {
          void game.go("cellar");
        }
      },
      use: (item) => {
        if (item !== "crowbar") {
          return false;
        }

        return this.breakBoard("breakLowBoard") || this.breakBoard("breakHighBoard");
      },
    });

    this.addBoard("breakLowBoard", {
      at: [463, 536],
      size: [357, 74],
      whole: images.board3,
      broken: images.board3Crashed,
    });
    this.addBoard("breakHighBoard", {
      at: [468, 240],
      size: [358, 217],
      whole: images.board1,
      broken: images.board1Crashed,
    });

    this.add({
      label: "Cabinet on the wall",
      at: [1250, 224],
      shape: [
        [0, 16],
        [105, 0],
        [170, 7],
        [170, 178],
        [105, 192],
        [0, 160],
      ],
      click: () => (game.story.has("openCabinet") ? game.go("cabinet", "closetDoors") : game.go("cabinetClosed")),
    });
    this.add({
      label: "Broken chair",
      at: [210, 570],
      size: [280, 160],
      click: () => game.say("Somebody stood on it. Then somebody didn't."),
    });
    this.add({
      label: "Yellow shoe",
      at: [212, 727],
      size: [92, 56],
      click: () => game.say("One shoe, size 43. Mine are 43. Mine are also yellow."),
    });
  }

  private addBoard(step: StepId, board: { at: Point; size: Point; whole: string; broken: string }) {
    const { game } = this;
    const [width, height] = board.size;
    const planks: Point[] =
      step === "breakLowBoard"
        ? [
            [3, 0],
            [355, 28],
            [353, 74],
            [0, 46],
          ]
        : [
            [0, height - 42],
            [width - 10, height - 117],
            [width, height - 76],
            [10, height],
          ];

    this.add({
      label: "Board across the doorway",
      at: board.at,
      size: board.size,
      shape: planks,
      image: board.whole,
      when: () => !game.story.has(step),
      click: () => game.say("Long nails, hammered in by somebody in a hurry. Bare hands won't do."),
      use: (item) => item === "crowbar" && this.breakBoard(step),
    });
    this.add({ at: board.at, size: board.size, image: board.broken, when: () => game.story.has(step) });
  }

  private breakBoard(step: StepId) {
    if (!this.game.do(step)) {
      return false;
    }

    this.game.sounds.crack();
    this.element.classList.remove("shake");
    requestAnimationFrame(() => this.element.classList.add("shake"));
    this.game.say(
      this.game.story.items.includes("crowbar")
        ? "One down."
        : "The way is open. The crowbar fell in, and I didn't hear it land.",
    );

    return true;
  }

  light(time: number) {
    return this.game.lamp(867, 160, flicker(time + 7000));
  }
}

export class CabinetClosed extends Scene {
  readonly back = "basement";
  private readonly game: Game;

  constructor(game: Game) {
    super(images.sceneRoomBasementClosetClosed);
    this.game = game;
    this.add({
      label: "Red digits on the wall: 7, 8 and one hidden by the cabinet",
      at: [205, 340],
      size: [195, 275],
      click: () => game.say("7, 8… and the rest is behind the cabinet. It won't move an inch."),
    });
    this.add({
      label: "Cabinet doors",
      at: [412, 140],
      size: [740, 578],
      click: () => {
        game.sounds.play("doorLocked");
        game.say("An electronic lock on a cabinet older than me.");
      },
    });
    this.add({ label: "Keypad", at: [817, 464], size: [96, 145], click: () => game.go("keypad") });
  }

  light(time: number) {
    return this.game.lamp(620, 120, flicker(time + 7000));
  }
}

const DIGIT_SPACE = 33;

export class Keypad extends Scene {
  readonly back = "cabinetClosed";
  private readonly game: Game;
  private value = "";
  private checking = false;
  private readonly display = svg("g");

  constructor(game: Game) {
    super(images.sceneRoomBasementClosetClosedUnlockCode);
    this.game = game;
    this.element.append(this.display);

    for (const [index, key] of [..."123456789", "clear", "0"].entries()) {
      this.add({
        label: key === "clear" ? "Clear" : `Key ${key}`,
        at: [712 + (index % 3) * 103, 240 + Math.floor(index / 3) * 73],
        size: [90, 58],
        click: () => this.press(key),
        className: "key",
      });
    }

    window.addEventListener("keydown", ({ key }) => {
      if (this.element.isConnected && game.playing) {
        if (/^\d$/.test(key)) {
          void this.press(key);
        } else if (key === "Backspace") {
          void this.press("clear");
        }
      }
    });
  }

  enter() {
    this.type("");
  }

  private type(value: string) {
    this.value = value;
    this.display.replaceChildren(
      ...[...value].map((digit, index) =>
        svg("image", {
          href: images[`digit${digit}` as keyof typeof images],
          x: 985 - (value.length - index) * DIGIT_SPACE,
          y: 166,
          width: 41,
          height: 55,
          preserveAspectRatio: "none",
        }),
      ),
    );
  }

  private async press(key: string) {
    const { game } = this;

    if (this.checking) {
      return;
    }

    game.sounds.play("keyBeep");

    if (key === "clear") {
      this.type("");
      return;
    }

    this.type(this.value + key);

    if (this.value.length < keypadCode.length) {
      return;
    }

    this.checking = true;
    await wait(500);

    if (this.value === keypadCode) {
      game.sounds.play("keyBeepCorrect");
      await wait(900);
      game.do("openCabinet");

      // The player can walk away while the lock thinks.
      if (this.element.isConnected) {
        await game.go("cabinet", "closetDoors");
      }
    } else {
      game.sounds.play("keyBeepWrong");
      await wait(300);
    }

    this.type("");
    this.checking = false;
  }

  light(time: number) {
    const light = this.game.lamp(880, 80, flicker(time + 7000));
    light.lights.push({ x: 880, y: 190, radius: 260, color: [70, 40, 30], halo: 0.15 });
    return light;
  }
}

export class Cabinet extends Scene {
  readonly back = "basement";
  private readonly game: Game;

  constructor(game: Game) {
    super(images.sceneRoomBasementCloset);
    this.game = game;

    const duck = this.add({
      label: "Rubber duck",
      at: [594, 288],
      shape: [
        [17, 9],
        [33, 12],
        [52, 0],
        [72, 7],
        [79, 26],
        [72, 47],
        [101, 50],
        [116, 45],
        [121, 53],
        [112, 78],
        [78, 106],
        [26, 102],
        [6, 90],
        [0, 71],
        [11, 45],
        [26, 37],
        [12, 22],
      ],
      click: () => {
        const last = ++game.ducks;

        game.sounds.play("rubberDuck", 1, game.power === "off" ? 0.45 : 1);
        duck.classList.remove("squeeze");
        requestAnimationFrame(() => duck.classList.add("squeeze"));
        game.update();

        if (last === 1) {
          game.say("Three digits of security, for this.");
        } else if (last === 10) {
          game.say("Ten. Something in the cellar squeaked back.");
        }
      },
    });

    this.add({
      label: "Two books",
      at: [780, 350],
      size: [258, 52],
      click: () => game.say("“Clocks and How to Stop Them”. The other one is a phone book with one number in it."),
    });
    this.add({
      label: "Flashlight",
      at: [640, 570],
      size: [287, 100],
      image: images.flashlightBig,
      // The glass in the picture is bright, as if the flashlight were on.
      draw: [
        svg("path", {
          d: "M10.5,48.6c-1.9,20.4,0.7,37.9,5.9,44c6.3-5,12.1-21.8,14-42.1s-0.7-37.9-5.9-44C18.2,11.4,12.4,28.2,10.5,48.6z",
          fill: "#2b2433",
        }),
        svg("path", {
          d: "M17 62c0-16 2-28 7-40",
          fill: "none",
          stroke: "#66555c",
          "stroke-width": 3,
          "stroke-linecap": "round",
        }),
      ],
      when: () => !game.story.has("takeFlashlight"),
      click: () => {
        game.flashlight = true;
        game.do("takeFlashlight", "It works. The batteries are new.");
        game.sounds.play("flashlight");
      },
    });
  }

  light(time: number) {
    return this.game.lamp(780, 60, flicker(time + 7000));
  }
}

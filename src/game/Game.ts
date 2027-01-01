import { html, reducedMotion, wait } from "../engine/dom";
import { Inventory } from "../engine/Inventory";
import { type Light, Lights, type Rgb } from "../engine/Lights";
import { HEIGHT, type Scene, type Spot, WIDTH } from "../engine/Scene";
import type { Sounds } from "../engine/Sounds";
import images from "./assets/images";
import { createScenes } from "./scenes";
import { type ItemId, type SceneId, type StepId, stepIds, steps, Story } from "./story";

const SAVE_KEY = "abandoned-house";

const itemImages: Record<ItemId, string> = {
  hallKey: images.key,
  knife: images.knife,
  crowbar: images.crowbar,
  fuse: images.fuse,
  flashlight: images.flashlight,
  studyKey: images.keyStudy,
  frontKey: images.keyFront,
};

const itemNames: Record<ItemId, string> = {
  hallKey: "Dark key",
  knife: "Knife",
  crowbar: "Crowbar",
  fuse: "Fuse",
  flashlight: "Flashlight",
  studyKey: "Orange key",
  frontKey: "Yellow key",
};

interface Save {
  done: StepId[];
  scene: SceneId;
  seconds: number;
  hints: number;
  ducks: number;
}

export class Game {
  readonly element = html("main", { class: "game" });
  readonly sounds: Sounds;
  story = new Story();
  flashlight = false;
  seconds = 0;
  hints = 0;
  ducks = 0;
  /** The title screen and the ending take the controls away. */
  playing = false;

  private readonly stage = html("div", { class: "stage" });
  private readonly view = html("div", { class: "view" });
  private readonly overlay = html("div", { class: "overlay" });
  private readonly caption = html("p", { class: "caption", "aria-live": "polite" });
  private readonly hud = html("div", { class: "hud" });
  private readonly backButton = html("button", { type: "button", class: "back", "aria-label": "Back" });
  private readonly lights = new Lights();
  private readonly inventory: Inventory;
  private readonly scenes: Record<SceneId, Scene>;
  private sceneId: SceneId = "hall";
  private moving = false;
  private captionTimer = 0;
  private readonly pointer = { x: 800, y: 420 };
  private readonly beam = { x: 800, y: 420 };
  private lastFrame = 0;

  constructor(sounds: Sounds) {
    this.sounds = sounds;
    this.inventory = new Inventory({
      images: itemImages,
      names: itemNames,
      onDrop: (item, x, y) => this.use(item, this.scene.spotAt(document.elementFromPoint(x, y))),
      onClick: (item) => item === "flashlight" && this.toggleFlashlight(),
    });
    this.scenes = createScenes(this);

    this.backButton.append(html("img", { src: images.backButton, alt: "" }));
    this.hud.append(this.inventory.element, this.createMenu(), this.backButton);
    this.stage.append(this.view, this.lights.shade, this.lights.glow, this.overlay);
    this.element.append(this.stage, this.caption, this.hud);

    this.listen();
    this.show("hall");
    requestAnimationFrame((time) => this.frame(time));
  }

  get scene() {
    return this.scenes[this.sceneId];
  }

  /** The state of the electricity: the whole house follows it. */
  get power(): "weak" | "on" | "off" {
    if (this.story.has("takeFrontKey")) {
      return "off";
    }

    return this.story.has("fitFuse") ? "on" : "weak";
  }

  static get save(): Save | undefined {
    try {
      const save = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as Save | null;
      return save?.done.length && save.done.every((id) => stepIds.includes(id)) ? save : undefined;
    } catch {
      return undefined;
    }
  }

  start(save?: Save) {
    this.story = new Story(save?.done);
    this.seconds = save?.seconds ?? 0;
    this.hints = save?.hints ?? 0;
    this.ducks = save?.ducks ?? 0;
    this.flashlight = this.story.has("takeFlashlight");
    this.playing = true;
    this.element.classList.add("playing");
    this.show(save && save.scene in this.scenes && this.story.canEnter(save.scene) ? save.scene : "hall");

    if (save) {
      this.scene.enter();
    } else {
      this.say("The door fell shut behind me. I only wanted to look around.");
    }
  }

  /** Takes a step of the story. Does nothing when the story does not allow it yet. */
  do(id: StepId, text?: string) {
    if (!this.story.take(id)) {
      return false;
    }

    if (steps[id].gives) {
      this.sounds.play("button");
    }

    this.update();

    if (text) {
      this.say(text);
    }

    return true;
  }

  async go(id: SceneId, sound = "button") {
    if (this.moving) {
      return;
    }

    this.moving = true;
    this.sounds.play(sound);
    this.say("");
    const origin = `${(this.pointer.x / WIDTH) * 100}% ${(this.pointer.y / HEIGHT) * 100}%`;
    this.view.style.transformOrigin = origin;
    this.overlay.style.transformOrigin = origin;
    this.stage.classList.add("leaving");
    await wait(reducedMotion.matches ? 120 : 380);

    this.show(id);
    // The first decoding of a big SVG leaves one blank frame: it must happen while the stage is dark.
    await wait(140);
    this.stage.classList.remove("leaving");
    this.moving = false;
    this.scene.enter();
  }

  say(text: string) {
    clearTimeout(this.captionTimer);
    this.caption.classList.toggle("visible", Boolean(text));

    if (text) {
      this.caption.textContent = text;
      this.captionTimer = window.setTimeout(() => this.caption.classList.remove("visible"), 2200 + text.length * 55);
    }
  }

  update() {
    this.scene.update();
    this.inventory.update(this.story.items);
    this.inventory.mark("flashlight", this.flashlight);
    this.updateAmbience();

    if (this.playing) {
      this.store();
    }
  }

  /** What a lamp at the given place does to a room, for the current state of the electricity. */
  lamp(x: number, y: number, level = 1): { ambient: Rgb; lights: Light[] } {
    if (this.power === "off") {
      return { ambient: [13, 11, 24], lights: [] };
    }

    if (this.power === "on") {
      return {
        ambient: [140, 130, 142],
        lights: [{ x, y, radius: 1250, color: [135, 122, 92], halo: 0.16 }],
      };
    }

    return {
      ambient: [62, 56, 92],
      lights: [{ x, y, radius: 980, color: [205 * level, 158 * level, 92 * level], halo: 0.3 * level }],
    };
  }

  finish() {
    this.playing = false;
    this.element.classList.remove("playing");
    this.inventory.release();
    localStorage.removeItem(SAVE_KEY);
  }

  private show(id: SceneId) {
    this.scenes[this.sceneId].leave();
    this.sceneId = id;
    this.view.replaceChildren(this.scene.element);
    this.overlay.replaceChildren(...(this.scene.overlay ? [this.scene.overlay] : []));
    this.backButton.hidden = !this.scene.back;
    this.update();
  }

  private updateAmbience() {
    const cellar = this.sceneId === "cellar";
    const outside = this.sceneId === "outside";

    this.sounds.ambience({
      wind: outside ? 0.1 : cellar ? 0.1 : 0.28,
      drone: outside ? 0 : this.power === "off" ? 0.07 : cellar ? 0.06 : 0.025,
      hum: this.power === "on" && !outside ? (cellar ? 0.03 : 0.008) : 0,
      heart: this.power === "off" && !outside && this.playing,
    });
  }

  private toggleFlashlight() {
    this.inventory.release();
    this.flashlight = !this.flashlight;
    this.sounds.play("flashlight");
    this.inventory.mark("flashlight", this.flashlight);
    return true;
  }

  private activate(spot: Spot | undefined) {
    if (this.moving || !this.playing) {
      return;
    }

    if (this.inventory.held) {
      const item = this.inventory.held;
      this.inventory.release();
      this.use(item, spot);
    } else if (spot?.click) {
      spot.click();
    } else if (spot) {
      this.say("There must be a way to use something here.");
    }
  }

  private use(item: string, spot: Spot | undefined) {
    if (spot && !spot.use?.(item)) {
      this.say("That does nothing here.");
    }
  }

  private goBack() {
    if (this.scene.back && this.playing) {
      void this.go(this.scene.back as SceneId);
    }
  }

  private hint() {
    const next = this.story.next();

    if (next && this.playing) {
      this.hints++;
      this.say(steps[next].hint);
      this.store();
    }
  }

  private createMenu() {
    const menu = html("div", { class: "menu" });
    const hint = html("button", { type: "button", title: "Hint", "aria-label": "Hint" }, "?");
    const sound = html(
      "button",
      { type: "button", title: "Sound", "aria-label": "Sound", "aria-pressed": "true" },
      "♪",
    );

    hint.addEventListener("click", () => this.hint());
    sound.addEventListener("click", () => {
      this.sounds.mute(!this.sounds.muted);
      sound.setAttribute("aria-pressed", String(!this.sounds.muted));
    });
    menu.append(hint, sound);

    return menu;
  }

  private listen() {
    const point = (x: number, y: number) => {
      const bounds = this.stage.getBoundingClientRect();
      this.pointer.x = ((x - bounds.left) / bounds.width) * WIDTH;
      this.pointer.y = ((y - bounds.top) / bounds.height) * HEIGHT;
    };

    window.addEventListener("pointermove", (event) => point(event.clientX, event.clientY));
    window.addEventListener("pointerdown", (event) => point(event.clientX, event.clientY));
    this.view.addEventListener("click", (event) => this.activate(this.scene.spotAt(event.target)));
    this.backButton.addEventListener("click", () => this.goBack());

    // The light follows the keyboard focus, or the dark rooms could not be played without a mouse.
    this.view.addEventListener("focusin", (event) => {
      const target = event.target as Element;

      if (target.matches(":focus-visible")) {
        const { left, top, width, height } = target.getBoundingClientRect();
        point(left + width / 2, top + height / 2);
      }
    });

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (this.inventory.held) {
          this.inventory.release();
        } else {
          this.goBack();
        }
      } else if (event.key === "Enter" || event.key === " ") {
        const spot = this.scene.spotAt(event.target);

        if (spot) {
          event.preventDefault();
          this.activate(spot);
        }
      }
    });

    document.addEventListener("visibilitychange", () => this.playing && this.store());
  }

  private frame(time: number) {
    // A tab in the background pauses the frames: the break must not count as play.
    const delta = Math.min(time - this.lastFrame, 100);
    const ease = 1 - Math.exp(-delta / 55);
    const { ambient, lights } = this.scene.light(time);

    this.lastFrame = time;
    this.seconds += this.playing ? delta / 1000 : 0;
    this.beam.x += (this.pointer.x - this.beam.x) * ease;
    this.beam.y += (this.pointer.y - this.beam.y) * ease;

    if (this.flashlight && this.sceneId !== "outside") {
      const tremble = reducedMotion.matches ? 0 : Math.sin(time / 310) * 3;
      // In a lit room the same flashlight barely shows; at full strength it would burn the white walls out.
      const strength = ambient[0] > 30 ? 0.3 : 1;
      const at = { x: this.beam.x + tremble, y: this.beam.y + Math.cos(time / 270) * 2 };

      lights.push(
        { ...at, radius: 430, color: [235 * strength, 225 * strength, 190 * strength] },
        { ...at, radius: 190, color: [110 * strength, 105 * strength, 90 * strength], halo: 0.1 },
      );
    }

    this.scene.frame?.(time, this.beam, this.flashlight);
    this.lights.draw(time, this.playing || this.sceneId === "outside" ? ambient : [10, 9, 20], lights);
    requestAnimationFrame((next) => this.frame(next));
  }

  private store() {
    const save: Save = {
      done: [...this.story.done],
      scene: this.sceneId,
      seconds: this.seconds,
      hints: this.hints,
      ducks: this.ducks,
    };

    // Storage throws in some private modes. The game then plays on without a save.
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      return;
    }
  }
}

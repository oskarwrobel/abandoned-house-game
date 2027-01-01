import { svg } from "./dom";
import type { Light } from "./Lights";

export const WIDTH = 1600;
export const HEIGHT = 900;

export type Point = [number, number];

export interface Spot {
  /** What a screen reader calls it. Without `click` the spot is decoration and has no label. */
  label?: string;
  at?: Point;
  shape?: Point[];
  size?: Point;
  image?: string;
  /** Extra drawing, in the spot's own coordinates. */
  draw?: SVGElement[];
  when?: () => boolean;
  click?: () => void;
  /** Called with the item the player drops here. Returns false when the item does nothing. */
  use?: (item: string) => boolean;
  className?: string;
}

/** One illustrated screen. Everything in it is in the units of the 1600×900 artwork. */
export abstract class Scene {
  readonly element = svg("svg", { viewBox: `0 0 ${WIDTH} ${HEIGHT}`, class: "scene" });
  private readonly spots = new Map<Element, Spot>();

  /** Drawn above the darkness: what can be seen without any light. */
  readonly overlay?: SVGSVGElement;

  /** Where the BACK button leads. */
  readonly back?: string;

  constructor(background?: string) {
    if (background) {
      this.element.append(
        svg("image", { href: background, width: WIDTH, height: HEIGHT, preserveAspectRatio: "none" }),
      );
    }
  }

  /** The light in the room, asked for on every frame. */
  abstract light(time: number): { ambient: [number, number, number]; lights: Light[] };

  enter() {}
  leave() {}
  frame?(time: number, pointer: { x: number; y: number }, flashlight: boolean): void;

  add(spot: Spot) {
    const [left, top] = spot.at ?? [0, 0];
    const group = svg("g", { transform: `translate(${left} ${top})`, class: spot.className ?? "" });
    const body = svg("g", { class: "body" });

    if (spot.image && spot.size) {
      const [width, height] = spot.size;
      body.append(svg("image", { href: spot.image, width, height, preserveAspectRatio: "none" }));
    }

    body.append(...(spot.draw ?? []));
    group.append(body);

    if (spot.click || spot.use) {
      const [width, height] = spot.size ?? [0, 0];
      const shape = spot.shape ?? [
        [0, 0],
        [width, 0],
        [width, height],
        [0, height],
      ];

      body.append(svg("polygon", { points: shape.join(" "), class: "hit" }));
      group.setAttribute("role", "button");
      group.setAttribute("tabindex", "0");
      group.setAttribute("aria-label", spot.label ?? "");
      this.spots.set(group, spot);
    } else {
      group.classList.add("decoration");
    }

    this.element.append(group);
    this.updates.push(() => group.classList.toggle("gone", !(spot.when?.() ?? true)));

    return group;
  }

  spotAt(target: EventTarget | null) {
    const group = target instanceof Element ? target.closest("[role=button]") : null;
    return group ? this.spots.get(group) : undefined;
  }

  /** Runs now and after every change in the story. */
  protected onUpdate(update: () => void) {
    this.updates.push(update);
  }

  update() {
    this.updates.forEach((update) => update());
  }

  private readonly updates: (() => void)[] = [];
}

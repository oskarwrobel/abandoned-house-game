import { html, svg, wait } from "../../engine/dom";
import type { Light, Rgb } from "../../engine/Lights";
import { Scene } from "../../engine/Scene";
import images from "../assets/images";
import type { Game } from "../Game";

export class Outside extends Scene {
  private readonly game: Game;
  private readonly window: SVGGElement;

  constructor(game: Game) {
    super(images.sceneOutside);
    this.game = game;

    const clip = svg("clipPath", { id: "window-clip" });

    clip.append(svg("rect", { width: 70, height: 92 }));
    this.window = this.add({
      at: [968, 400],
      draw: [
        clip,
        svg("rect", { width: 70, height: 92, fill: "#d1c14a" }),
        svg("image", {
          href: images.man,
          x: 4,
          y: 22,
          width: 68,
          height: 72,
          class: "silhouette",
          "clip-path": "url(#window-clip)",
        }),
        svg("path", { d: "M35 0v92M0 46h70", stroke: "#251c2f", "stroke-width": 4 }),
      ],
      className: "last-window",
    });
  }

  enter() {
    void this.end();
  }

  private async end() {
    const { game } = this;
    const { seconds, hints, ducks } = game;

    game.finish();
    await wait(3200);
    this.window.classList.add("dark");
    game.sounds.tick();
    await wait(1400);

    const minutes = Math.max(1, Math.round(seconds / 60));
    const count = (value: number, noun: string) => `${value} ${noun}${value === 1 ? "" : "s"}`;
    const ending = html("section", { class: "ending" });
    const again = html("button", { type: "button", class: "choice" }, "Play again");

    again.addEventListener("click", () => location.reload());
    ending.append(
      html("h2", {}, "You got out"),
      html("p", {}, "Somebody has to keep the house."),
      html(
        "p",
        { class: "stats" },
        [count(minutes, "minute"), count(hints, "hint"), count(ducks, "duck squeak")].join(" · "),
      ),
      again,
    );
    game.element.append(ending);
  }

  light(): { ambient: Rgb; lights: Light[] } {
    return { ambient: [255, 255, 255], lights: [] };
  }
}

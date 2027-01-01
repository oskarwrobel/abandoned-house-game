import { html, reducedMotion } from "./dom";
import { HEIGHT, WIDTH } from "./Scene";

export type Rgb = [number, number, number];

export interface Light {
  x: number;
  y: number;
  radius: number;
  color: Rgb;
  /** The visible glow around the source, 0 to 1. */
  halo?: number;
}

// Light is soft, so a smaller canvas looks the same and keeps phones at full frame rate.
const SCALE = 0.4;

interface Mote {
  x: number;
  y: number;
  size: number;
  phase: number;
}

/**
 * Two canvases over the artwork. `shade` multiplies it: black hides a pixel, white leaves it as drawn.
 * `glow` adds to it: halos and the dust that floats through the light.
 */
export class Lights {
  readonly shade = html("canvas", { class: "shade", width: WIDTH * SCALE, height: HEIGHT * SCALE });
  readonly glow = html("canvas", { class: "glow", width: WIDTH * SCALE, height: HEIGHT * SCALE });
  private readonly shadeContext = this.shade.getContext("2d")!;
  private readonly glowContext = this.glow.getContext("2d")!;
  private readonly motes: Mote[] = Array.from({ length: 70 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * HEIGHT,
    size: 1 + Math.random() * 2,
    phase: Math.random() * 100,
  }));

  draw(time: number, ambient: Rgb, lights: Light[]) {
    const { shadeContext: shade, glowContext: glow } = this;

    shade.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    shade.globalCompositeOperation = "source-over";
    shade.fillStyle = `rgb(${ambient.join()})`;
    shade.fillRect(0, 0, WIDTH, HEIGHT);
    shade.globalCompositeOperation = "lighter";

    glow.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    glow.globalCompositeOperation = "source-over";
    glow.clearRect(0, 0, WIDTH, HEIGHT);
    glow.globalCompositeOperation = "lighter";

    for (const light of lights) {
      radial(shade, light, light.radius, 1);

      if (light.halo) {
        radial(glow, light, light.radius * 0.35, light.halo);
      }
    }

    this.drawDust(time, lights);
  }

  private drawDust(time: number, lights: Light[]) {
    const seconds = reducedMotion.matches ? 0 : time / 1000;

    for (const mote of this.motes) {
      const x = (mote.x + seconds * 6 + Math.sin(seconds * 0.4 + mote.phase) * 30 + WIDTH) % WIDTH;
      const y = (mote.y + seconds * 4 + Math.cos(seconds * 0.3 + mote.phase) * 24 + HEIGHT) % HEIGHT;
      const brightness = Math.max(0, ...lights.map((l) => 1 - Math.hypot(l.x - x, l.y - y) / (l.radius * 0.6)));

      if (brightness > 0) {
        this.glowContext.fillStyle = `rgba(255,236,200,${brightness * 0.5})`;
        this.glowContext.beginPath();
        this.glowContext.arc(x, y, mote.size, 0, 7);
        this.glowContext.fill();
      }
    }
  }
}

function radial(context: CanvasRenderingContext2D, { x, y, color }: Light, radius: number, alpha: number) {
  const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
  const rgb = color.map(Math.round).join();

  gradient.addColorStop(0, `rgba(${rgb},${alpha})`);
  gradient.addColorStop(0.35, `rgba(${rgb},${alpha * 0.72})`);
  gradient.addColorStop(0.7, `rgba(${rgb},${alpha * 0.2})`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  context.fillStyle = gradient;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** A tired bulb: steady most of the time, with short drops. */
export function flicker(time: number) {
  if (reducedMotion.matches) {
    return 1;
  }

  const t = time / 1000;
  const drop = Math.sin(t * 1.3) + Math.sin(t * 2.9) + Math.sin(t * 0.7) > 2.1;
  return 0.96 + 0.04 * Math.sin(t * 9) - (drop ? 0.35 + 0.25 * Math.sin(t * 47) : 0);
}

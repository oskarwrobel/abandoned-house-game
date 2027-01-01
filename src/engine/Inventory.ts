import { html } from "./dom";

interface Options {
  images: Record<string, string>;
  names: Record<string, string>;
  /** The player let go of an item over the page, at these client coordinates. */
  onDrop: (item: string, x: number, y: number) => void;
  /** Returns true when a click on the item works by itself and the item must not be picked up. */
  onClick: (item: string) => boolean;
}

/**
 * The items the player carries. An item can be dragged, or clicked first and its target clicked
 * second: the second way also serves the keyboard.
 */
export class Inventory {
  readonly element = html("div", { class: "inventory", role: "toolbar", "aria-label": "Inventory" });
  held?: string;
  private readonly options: Options;
  private readonly cursor = html("img", { class: "held", alt: "" });
  private readonly slots = new Map<string, HTMLButtonElement>();
  private press?: { item: string; x: number; y: number; dragged: boolean };

  constructor(options: Options) {
    this.options = options;
    document.body.append(this.cursor);
    this.release();

    window.addEventListener("pointermove", ({ clientX, clientY }) => {
      if (this.press && !this.press.dragged && Math.hypot(clientX - this.press.x, clientY - this.press.y) > 8) {
        this.press.dragged = true;
        this.hold(this.press.item);
      }

      this.cursor.style.translate = `${clientX}px ${clientY}px`;
    });

    window.addEventListener("pointerup", ({ clientX, clientY }) => {
      // The slot's click comes right after this event and still reads `press`.
      setTimeout(() => (this.press = undefined));

      if (this.press?.dragged && this.held) {
        const item = this.held;
        this.release();
        this.options.onDrop(item, clientX, clientY);
      }
    });

    window.addEventListener("pointercancel", () => {
      this.press = undefined;
      this.release();
    });
  }

  update(items: string[]) {
    for (const [item, slot] of this.slots) {
      if (!items.includes(item)) {
        slot.remove();
        this.slots.delete(item);
      }
    }

    for (const item of items) {
      if (!this.slots.has(item)) {
        this.slots.set(item, this.createSlot(item));
      }
    }

    if (this.held && !items.includes(this.held)) {
      this.release();
    }
  }

  mark(item: string, active: boolean) {
    this.slots.get(item)?.classList.toggle("active", active);
    this.slots.get(item)?.setAttribute("aria-pressed", String(active));
  }

  hold(item: string) {
    this.release();
    this.held = item;
    this.cursor.src = this.options.images[item];
    this.cursor.hidden = false;
    document.body.classList.add("holding");
    this.mark(item, true);
  }

  release() {
    if (this.held) {
      this.mark(this.held, false);
    }

    this.held = undefined;
    this.cursor.hidden = true;
    document.body.classList.remove("holding");
  }

  private createSlot(item: string) {
    const slot = html("button", { type: "button", "aria-label": this.options.names[item], "aria-pressed": "false" });

    slot.append(html("img", { src: this.options.images[item], alt: "", draggable: "false" }));
    slot.addEventListener("pointerdown", ({ clientX: x, clientY: y }) => {
      this.press = { item, x, y, dragged: false };
      this.cursor.style.translate = `${x}px ${y}px`;
    });
    slot.addEventListener("click", () => {
      const dragged = this.press?.dragged;

      if (dragged || this.options.onClick(item)) {
        return;
      }

      if (this.held === item) {
        this.release();
      } else {
        this.hold(item);
      }
    });
    this.element.append(slot);

    return slot;
  }
}

// The whole plot as data. It imports nothing, so the tests run it in Node without a browser.

export type SceneId =
  | "hall"
  | "portrait"
  | "basement"
  | "cabinetClosed"
  | "keypad"
  | "cabinet"
  | "bedroom"
  | "letter"
  | "box"
  | "cellar"
  | "study"
  | "outside";

export type ItemId = "hallKey" | "knife" | "crowbar" | "fuse" | "flashlight" | "studyKey" | "frontKey";

export type StepId =
  | "tiltPortrait"
  | "takeHallKey"
  | "unlockBedroom"
  | "readLetter"
  | "raiseBlind"
  | "takeKnife"
  | "cutBox"
  | "takeCrowbar"
  | "takeFuse"
  | "openCabinet"
  | "takeFlashlight"
  | "breakLowBoard"
  | "breakHighBoard"
  | "readScratches"
  | "fitFuse"
  | "takeStudyKey"
  | "unlockStudy"
  | "setClock"
  | "takeFrontKey"
  | "unlockFrontDoor"
  | "escape";

export interface Step {
  scene: SceneId;
  /** Steps the game itself requires first. */
  needs?: StepId[];
  /** Steps that only tell the player what to do: hints go through them, the rules don't. */
  clues?: StepId[];
  /** The item the player uses on the scene. */
  uses?: ItemId;
  gives?: ItemId[];
  takes?: ItemId[];
  hint: string;
}

export const steps: Record<StepId, Step> = {
  tiltPortrait: { scene: "portrait", hint: "The old man in the hall hangs on a single nail. Give the frame a push." },
  takeHallKey: {
    scene: "portrait",
    needs: ["tiltPortrait"],
    gives: ["hallKey"],
    hint: "There is a key on the wall behind the portrait.",
  },
  unlockBedroom: {
    scene: "hall",
    uses: "hallKey",
    takes: ["hallKey"],
    hint: "The dark key fits one of the doors on the right side of the hall: the nearer one.",
  },
  readLetter: { scene: "letter", hint: "Somebody left a letter on the small table in the bedroom." },
  raiseBlind: { scene: "bedroom", hint: "There is a cord under the blind in the bedroom." },
  takeKnife: {
    scene: "bedroom",
    gives: ["knife"],
    hint: "Something with a handle is sticking out from under the mattress.",
  },
  cutBox: {
    scene: "bedroom",
    uses: "knife",
    takes: ["knife"],
    hint: "The cardboard box in the bedroom is taped shut. A blade would help.",
  },
  takeCrowbar: { scene: "box", gives: ["crowbar"], hint: "Look inside the box in the bedroom: there is a crowbar." },
  takeFuse: { scene: "box", gives: ["fuse"], hint: "Look inside the box in the bedroom: there is a fuse." },
  openCabinet: {
    scene: "keypad",
    clues: ["readLetter"],
    hint: "The code is on the wall by the cabinet, but the cabinet hides its end. The letter counts the same things: years, rooms, people.",
  },
  takeFlashlight: {
    scene: "cabinet",
    needs: ["openCabinet"],
    gives: ["flashlight"],
    hint: "You will need light. There is a flashlight in the cabinet.",
  },
  breakLowBoard: {
    scene: "basement",
    uses: "crowbar",
    hint: "Boards block the dark doorway across the hall. Use the crowbar on them.",
  },
  breakHighBoard: {
    scene: "basement",
    uses: "crowbar",
    hint: "One more board blocks the dark doorway. Use the crowbar.",
  },
  readScratches: {
    scene: "cellar",
    hint: "Shine the flashlight along the left wall of the cellar. Somebody scratched something there.",
  },
  fitFuse: {
    scene: "cellar",
    uses: "fuse",
    takes: ["fuse"],
    hint: "The cage with the key has an electric lock. The fuse box has an empty slot, and you carry a fuse.",
  },
  takeStudyKey: {
    scene: "cellar",
    needs: ["fitFuse"],
    gives: ["studyKey"],
    hint: "The power opened the cage on the right wall of the cellar. Take the key.",
  },
  unlockStudy: {
    scene: "hall",
    uses: "studyKey",
    takes: ["studyKey"],
    hint: "The orange key opens the farther door on the right side of the hall.",
  },
  setClock: {
    scene: "study",
    needs: ["fitFuse"],
    clues: ["readScratches"],
    hint: "Set the study clock to the time scratched into the cellar wall: ten past four.",
  },
  takeFrontKey: {
    scene: "study",
    needs: ["setClock"],
    gives: ["frontKey"],
    hint: "The clock has opened. Look inside its case.",
  },
  unlockFrontDoor: {
    scene: "hall",
    uses: "frontKey",
    takes: ["frontKey"],
    hint: "The yellow key is for the door you came in by: the nearest on the left. Keep the flashlight on.",
  },
  escape: { scene: "hall", needs: ["unlockFrontDoor"], hint: "The front door is open. Go." },
};

/** What has to happen before the player can stand in a scene. */
export const access: Partial<Record<SceneId, StepId[]>> = {
  bedroom: ["unlockBedroom"],
  letter: ["unlockBedroom"],
  box: ["cutBox"],
  cabinet: ["openCabinet"],
  cellar: ["breakLowBoard", "breakHighBoard", "takeFlashlight"],
  study: ["unlockStudy"],
  outside: ["escape"],
};

export const stepIds = Object.keys(steps) as StepId[];

export const keypadCode = "782";
export const clockTime = { hour: 4, minute: 10 };

/** Progress is only the set of steps taken. Everything else, the inventory included, follows from it. */
export class Story {
  readonly done: Set<StepId>;

  constructor(done: Iterable<StepId> = []) {
    this.done = new Set(done);

    // A save made before a plot change can lack the step that gave an item it already used.
    for (const id of stepIds) {
      const { gives } = steps[id];

      if (gives && [...this.done].some((other) => gives.includes(steps[other].uses as ItemId))) {
        this.done.add(id);
      }
    }
  }

  has(id: StepId) {
    return this.done.has(id);
  }

  get items(): ItemId[] {
    const items = new Set<ItemId>();

    for (const id of this.done) {
      steps[id].gives?.forEach((item) => items.add(item));
    }

    for (const id of this.done) {
      steps[id].takes?.forEach((item) => items.delete(item));
    }

    // The crowbar serves twice, so no single step can take it.
    if (this.has("breakLowBoard") && this.has("breakHighBoard")) {
      items.delete("crowbar");
    }

    return [...items];
  }

  canEnter(scene: SceneId) {
    return (access[scene] ?? []).every((id) => this.has(id));
  }

  can(id: StepId) {
    const { scene, needs = [], uses } = steps[id];

    return (
      !this.has(id) &&
      this.canEnter(scene) &&
      needs.every((need) => this.has(need)) &&
      (!uses || this.items.includes(uses))
    );
  }

  take(id: StepId) {
    if (!this.can(id)) {
      return false;
    }

    this.done.add(id);
    return true;
  }

  /** The step to do next on the way to `goal`: walks back from it to the first thing that can be done now. */
  next(goal: StepId = "escape"): StepId | undefined {
    if (this.has(goal)) {
      return undefined;
    }

    const { scene, needs = [], clues = [], uses } = steps[goal];
    const source = uses && !this.items.includes(uses) && stepIds.find((id) => steps[id].gives?.includes(uses));
    const missing = [...(access[scene] ?? []), ...needs, ...clues, ...(source ? [source] : [])];
    const first = missing.find((id) => !this.has(id));

    return first ? this.next(first) : goal;
  }
}

import assert from "node:assert/strict";
import { test } from "node:test";

import { stepIds, steps, Story } from "../src/game/story.ts";

/** Every state of the game a player can reach, in any order of play. */
function reachableStates() {
  const key = (done) => [...done].sort().join();
  const seen = new Map([["", new Story()]]);

  for (const story of seen.values()) {
    for (const id of stepIds.filter((id) => story.can(id))) {
      const next = new Story([...story.done, id]);
      if (!seen.has(key(next.done))) seen.set(key(next.done), next);
    }
  }

  return [...seen.values()];
}

const states = reachableStates();

test("no reachable state is a dead end", () => {
  for (const story of states) {
    assert.ok(story.has("escape") || stepIds.some((id) => story.can(id)), `stuck after: ${[...story.done]}`);
  }
});

test("hints lead to the exit from every reachable state", () => {
  for (const { done } of states) {
    const story = new Story(done);

    while (!story.has("escape")) {
      const id = story.next();
      assert.ok(story.take(id), `hint "${id}" is impossible after: ${[...story.done]}`);
    }
  }
});

test("every step can happen", () => {
  for (const id of stepIds) {
    assert.ok(
      states.some((story) => story.has(id)),
      id,
    );
  }
});

test("the inventory is empty at the exit, except for the flashlight", () => {
  const story = new Story();
  while (!story.has("escape")) story.take(story.next());
  assert.deepEqual(story.items, ["flashlight"]);
});

test("the inventory does not depend on the order of play", () => {
  for (const story of states) {
    for (const item of story.items) {
      assert.ok(
        stepIds.some((id) => !story.has(id) && steps[id].uses === item) || item === "flashlight",
        `${item} is left over after: ${[...story.done]}`,
      );
    }
  }
});

test("a save that used an item before the step that gives it existed still loads", () => {
  const story = new Story(["fitFuse"]);
  assert.ok(story.has("takeFuse"));
  assert.ok(!story.items.includes("fuse"));
});

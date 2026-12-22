// Tests for screensaver-reach: the strip only stretches in the screensaver.
import { test } from "node:test";
import assert from "node:assert/strict";
import { reachMargin } from "../src/display/screensaver-reach.js";

const cfg = { screensaver: { reach_right: "100px" } };

test("awake: no change", () => {
  assert.equal(reachMargin(cfg, "awake"), "");
});

test("screensaver: negative margin of the reach", () => {
  assert.equal(reachMargin(cfg, "screensaver"), "calc(-1 * (100px))");
});

test("screensaver without reach_right: no change", () => {
  assert.equal(reachMargin({ screensaver: { only: "weather" } }, "screensaver"), "");
  assert.equal(reachMargin({}, "screensaver"), "");
});

test("a CSS variable is passed through", () => {
  const c = { screensaver: { reach_right: "var(--side-pad, 100px)" } };
  assert.equal(reachMargin(c, "screensaver"), "calc(-1 * (var(--side-pad, 100px)))");
});

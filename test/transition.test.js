// Tests for mode-transition, with small stand-ins for the DOM.
import { test } from "node:test";
import assert from "node:assert/strict";
import { leaveScreensaver, fadeInClock, FADE_MS } from "../src/display/mode-transition.js";

const el = (style = {}) => {
  const classes = new Set();
  return { style, classList: { add: (c) => classes.add(c), has: (c) => classes.has(c) } };
};
const rootWith = (map) => ({ querySelector: (sel) => sel.split(", ").map((s) => map[s]).find(Boolean) || null });

test("leaving fades the big clock first, then slides the strip back", async () => {
  const big = el({ opacity: "0.7" });
  const host = el({ marginRight: "calc(-1 * (100px))" });
  const done = leaveScreensaver(host, rootWith({ ".big-clock": big }));
  assert.equal(big.style.opacity, "0");
  assert.match(big.style.transition, /opacity/);
  assert.equal(host.style.marginRight, "calc(-1 * (100px))", "strip waits for the fade");
  await new Promise((r) => setTimeout(r, FADE_MS + 20));
  assert.equal(host.style.marginRight, "");
  assert.match(host.style.transition, /margin-right/);
  await done;
  assert.equal(host.style.transition, "");
});

test("leaving without a big clock still slides back", async () => {
  const host = el({ marginRight: "calc(-1 * (100px))" });
  await leaveScreensaver(host, rootWith({}));
  assert.equal(host.style.marginRight, "");
});

test("the clock now showing fades in", () => {
  const small = el();
  fadeInClock(rootWith({ ".clock": small }));
  assert.ok(small.classList.has("fade-in"));
  fadeInClock(rootWith({})); // no clock: nothing happens
});

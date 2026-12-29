// Tests for mode-transition and the one-strip layout, with small stand-ins for
// the DOM (no animate(), so each step finishes at once). No house data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { toScreensaver, toAwake } from "../src/display/mode-transition.js";
import { stripLayout } from "../src/card/strip-layout.js";
import { modeConfig } from "../src/display/mode-config.js";

globalThis.getComputedStyle = () => ({ opacity: "0.7", paddingLeft: "8px", paddingRight: "0px" });

const el = () => {
  const classes = new Set();
  return {
    style: {
      getPropertyValue: () => "0.7",
      // margin-right only, as apply-reach.js sets it; the priority is kept to check it.
      setProperty(name, value, priority) { if (name === "margin-right") { this.marginRight = value; this.marginPriority = priority; } },
      removeProperty(name) { if (name === "margin-right") { this.marginRight = ""; this.marginPriority = ""; } },
    },
    classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), has: (c) => classes.has(c) },
    getBoundingClientRect: () => ({ width: 120 }),
  };
};
const fakeRoot = () => {
  const strip = el();
  const sides = [el(), el()];
  const big = el();
  return {
    strip,
    sides,
    root: {
      querySelector: (s) => (s === ".strip" ? strip : s === ".big-clock" ? big : null),
      querySelectorAll: () => sides,
    },
  };
};

test("into the screensaver: strip gets the ss class and its reach", async () => {
  const { strip, root } = fakeRoot();
  const host = el();
  await toScreensaver(host, root, "100px");
  assert.ok(strip.classList.has("ss"));
  assert.equal(host.style.marginRight, "calc(-1 * (100px))");
  assert.equal(host.style.marginPriority, "important");
});

test("out of the screensaver: ss class and reach are cleared", async () => {
  const { strip, root } = fakeRoot();
  strip.classList.add("ss");
  const host = el();
  host.style.marginRight = "calc(-1 * (100px))";
  await toAwake(host, root, "100px", 300);
  assert.ok(!strip.classList.has("ss"));
  assert.equal(host.style.marginRight, "");
});

test("layout: one weather bar in both modes; only the ss class differs", () => {
  const hass = { states: { "sensor.w": { state: "Strong wind", attributes: {} } } };
  const cfg = { weather: { text: "sensor.w" }, right: [], left: [], clock: { show: true } };
  const awake = stripLayout(hass, modeConfig(cfg, "awake"), null, "8:05");
  const ss = stripLayout(hass, modeConfig(cfg, "screensaver"), null, "8:05");
  assert.equal((awake.match(/class="weather/g) || []).length, 1);
  assert.equal(ss.replace(' ss"', '"'), awake);
  assert.match(awake, /class="side clock-side inline" data-fold/);
  assert.match(awake, /class="big-clock"/);
});

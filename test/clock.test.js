// Tests for the clock and display-mode logic. No house data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { clockText } from "../src/logic/clock-format.js";
import { modeConfig } from "../src/display/mode-config.js";
import { clockPill } from "../src/pills/clock-pill.js";

const d = new Date(2026, 0, 2, 20, 5, 9);

test("clock: 12-hour drops am/pm by default", () => {
  assert.equal(clockText(d, { language: "en-AU", time_format: "12" }, {}), "8:05");
});

test("clock: am/pm and seconds on request", () => {
  const t = clockText(d, { language: "en-AU", time_format: "12" }, { ampm: true, seconds: true });
  assert.match(t, /^8:05:09\s?pm$/i);
});

test("clock: 24-hour setting", () => {
  assert.equal(clockText(d, { language: "en-AU", time_format: "24" }, {}), "20:05");
});

test("mode: by default the screensaver folds both sides (weather bar and big clock stay)", () => {
  const c = modeConfig({ clock: { show: true } }, "screensaver");
  assert.equal(c.screensaverMode, true);
  assert.deepEqual(c.fold, { left: true, right: true });
});

test("mode: 'left' keeps the left side, 'all' folds nothing; awake keeps the card's own trim", () => {
  assert.deepEqual(modeConfig({ screensaver: { only: "left" } }, "screensaver").fold, { left: false, right: true });
  assert.deepEqual(modeConfig({ screensaver: { only: "all" } }, "screensaver").fold, { left: false, right: false });
  const awake = modeConfig({ only: "left" }, "awake");
  assert.equal(awake.only, "left");
  assert.equal(awake.screensaverMode, false);
});

test("clock pill: off unless shown; big one carries size and opacity", () => {
  assert.equal(clockPill("8:05", undefined, false), "");
  assert.match(clockPill("8:05", { show: true }, false), /class="pill clock"/);
  const big = clockPill("8:05", { show: true, size: "200px", opacity: 0.5 }, true);
  assert.match(big, /font-size:200px;--big-clock-opacity:0.5/);
});

test("clock pill: beside puts the small clock outside the strip", () => {
  const p = clockPill("8:05", { show: true, beside: { width: "80px", gap: "10px" } }, false);
  assert.match(p, /class="pill clock beside" style="width:80px;left:calc\(100% \+ 10px\)"/);
});

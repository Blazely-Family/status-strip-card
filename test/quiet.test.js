// Tests for quiet-warnings: old warnings hide during a quiet period, new ones show.
// All entities here are made up.
import { test } from "node:test";
import assert from "node:assert/strict";
import { quietWarnings } from "../src/display/quiet-warnings.js";

const st = (state, last_changed) => ({ state, last_changed, attributes: {} });
const cfg = {
  weather: { show: { entity: "binary_sensor.warn", state: "on" }, text: "sensor.warn_text" },
  quiet_old_warnings: { entity: "sensor.panel_mode", state: "night" },
};

test("a warning from before night is hidden", () => {
  const hass = { states: { "sensor.panel_mode": st("night", "2026-01-01T22:00:00Z"), "sensor.warn_text": st("Wind", "2026-01-01T18:00:00Z") } };
  assert.equal(quietWarnings(hass, cfg).weather, undefined);
});

test("a warning issued during night shows", () => {
  const hass = { states: { "sensor.panel_mode": st("night", "2026-01-01T22:00:00Z"), "sensor.warn_text": st("Wind", "2026-01-02T01:00:00Z") } };
  assert.deepEqual(quietWarnings(hass, cfg).weather, cfg.weather);
});

test("outside the quiet period nothing changes", () => {
  const hass = { states: { "sensor.panel_mode": st("day", "2026-01-01T07:00:00Z"), "sensor.warn_text": st("Wind", "2026-01-01T06:00:00Z") } };
  assert.equal(quietWarnings(hass, cfg), cfg);
});

test("no quiet setting leaves the config alone", () => {
  const plain = { weather: cfg.weather };
  assert.equal(quietWarnings({ states: {} }, plain), plain);
});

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

// Warning lists, as a warnings integration might give them. Made-up values.
const NIGHT = "2026-01-01T12:00:00Z";
const item = (key, issued, phase, headline) => ({ key, issued, phase, headline });
const listHass = (warnings, changed = "2026-01-01T13:00:00Z") => ({
  states: {
    "sensor.panel_mode": st("night", NIGHT),
    "sensor.warn_text": { state: String(warnings.length), last_changed: changed, attributes: { warnings } },
  },
});

test("a warning list changing after night began doesn't count as new", () => {
  const hass = listHass([item("A:WIND:1", "2026-01-01T11:00:00Z", "REN", "Wind")]);
  assert.equal(quietWarnings(hass, cfg, {}).weather, undefined);
});

test("a renewal issued during night stays hidden", () => {
  const hass = listHass([item("A:WIND:1", "2026-01-01T17:00:00Z", "REN", "Wind")]);
  assert.equal(quietWarnings(hass, cfg, {}).weather, undefined);
});

test("a new warning issued during night shows, with only its headline", () => {
  const hass = listHass([
    item("A:WIND:1", "2026-01-01T11:00:00Z", "REN", "Wind"),
    item("B:FIRE:1", "2026-01-01T14:00:00Z", "NEW", "Fire"),
  ]);
  const out = quietWarnings(hass, cfg, {});
  assert.equal(out.weather.text_value, "Fire");
  assert.equal(out.weather.text, cfg.weather.text);
});

test("a warning that showed tonight keeps showing after an update", () => {
  const memo = {};
  quietWarnings(listHass([item("B:FIRE:1", "2026-01-01T14:00:00Z", "NEW", "Fire")]), cfg, memo);
  const later = quietWarnings(listHass([item("B:FIRE:1", "2026-01-01T16:00:00Z", "UPD", "Fire")]), cfg, memo);
  assert.equal(later.weather.text_value, "Fire");
});

test("the shown list resets when a new quiet period begins", () => {
  const memo = {};
  quietWarnings(listHass([item("B:FIRE:1", "2026-01-01T14:00:00Z", "NEW", "Fire")]), cfg, memo);
  quietWarnings({ states: { "sensor.panel_mode": st("day", "2026-01-01T20:00:00Z") } }, cfg, memo);
  const hass = listHass([item("B:FIRE:1", "2026-01-01T16:00:00Z", "UPD", "Fire")]);
  hass.states["sensor.panel_mode"] = st("night", "2026-01-01T21:00:00Z");
  assert.equal(quietWarnings(hass, cfg, memo).weather, undefined);
});

test("new_phases can widen what counts as new", () => {
  const hass = listHass([item("A:WIND:1", "2026-01-01T17:00:00Z", "UPD", "Wind")]);
  const wide = { ...cfg, quiet_old_warnings: { ...cfg.quiet_old_warnings, new_phases: ["NEW", "UPD"] } };
  assert.equal(quietWarnings(hass, wide, {}).weather.text_value, "Wind");
});

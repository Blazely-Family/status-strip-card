// Tests for the pure logic modules: show tests, chip values, durations, rooms.
// All entities here are made up.
import { test } from "node:test";
import assert from "node:assert/strict";
import { duration } from "../src/logic/duration.js";
import { passes } from "../src/logic/show-test.js";
import { chipValue } from "../src/logic/chip-value.js";
import { roomList } from "../src/config/room-list.js";
import { pillToForm, formToPill } from "../src/editor/pill-form-mapping.js";

const hass = (states) => ({ states: Object.fromEntries(Object.entries(states).map(([k, v]) => [k, { state: v.state ?? v, attributes: v.attributes || {} }])) });

test("duration formats minutes, hours and days", () => {
  assert.equal(duration(-5), "0m");
  assert.equal(duration(45.9), "45m");
  assert.equal(duration(125), "2h 5m");
  assert.equal(duration(1440 * 3 + 90), "3d 1h");
});

test("show test: plain entity needs a value that isn't off or 0", () => {
  const h = hass({ "sensor.a": "5", "sensor.b": "0", "binary_sensor.c": "off", "sensor.d": "unavailable" });
  assert.equal(passes(h, undefined), true);
  assert.equal(passes(h, { entity: "sensor.a" }), true);
  assert.equal(passes(h, { entity: "sensor.b" }), false);
  assert.equal(passes(h, { entity: "binary_sensor.c" }), false);
  assert.equal(passes(h, { entity: "sensor.d" }), false);
  assert.equal(passes(h, { entity: "sensor.missing" }), false);
});

test("show test: state, not, above, below, lists and any", () => {
  const h = hass({ "sensor.a": "5", "binary_sensor.c": "off" });
  assert.equal(passes(h, { entity: "binary_sensor.c", state: "off" }), true);
  assert.equal(passes(h, { entity: "binary_sensor.c", state: ["on", "unknown"] }), false);
  assert.equal(passes(h, { entity: "binary_sensor.c", not: "off" }), false);
  assert.equal(passes(h, { entity: "sensor.a", above: 4, below: 6 }), true);
  assert.equal(passes(h, [{ entity: "sensor.a", above: 4 }, { entity: "binary_sensor.c", state: "on" }]), false);
  assert.equal(passes(h, { any: [{ entity: "sensor.a", above: 9 }, { entity: "binary_sensor.c", state: "off" }] }), true);
});

test("chip value: state, units, rounding, text, durations", () => {
  const soon = new Date(Date.now() + 125 * 60000 + 30000).toISOString();
  const h = hass({
    "sensor.a": "12.345",
    "sensor.b": { state: "x", attributes: { flag: true, off: false } },
    "sensor.t": soon,
    "sensor.secs": "3600",
    "sensor.none": "unknown",
  });
  assert.equal(chipValue(h, { entity: "sensor.a" }), "12.345");
  assert.equal(chipValue(h, { entity: "sensor.a", round: 1, prefix: "PM ", unit: " µg" }), "PM 12.3 µg");
  assert.equal(chipValue(h, { entity: "sensor.b", attribute: "flag", text: "UPS" }), "UPS");
  assert.equal(chipValue(h, { entity: "sensor.b", attribute: "off", text: "UPS" }), null);
  assert.equal(chipValue(h, { entity: "sensor.t", value: "countdown" }), "2h 5m");
  assert.equal(chipValue(h, { entity: "sensor.secs", value: "duration", prefix: "for " }), "for 1h 0m");
  assert.equal(chipValue(h, { entity: "sensor.none" }), null);
  assert.equal(chipValue(h, { entity: "sensor.missing" }), null);
});

test("room list reads both the list shape and the older map shape", () => {
  const list = [{ key: "den", name: "Den" }, null, { name: "no key" }];
  assert.deepEqual(roomList({ rooms: list }), [{ key: "den", name: "Den" }]);
  const old = roomList({ rooms: { "Example Panel": "living_room" }, room_names: {} });
  assert.equal(old.length, 1);
  assert.equal(old[0].name, "Living Room");
  assert.deepEqual(old[0].users, ["Example Panel"]);
  assert.equal(old[0].temperature, "sensor.living_room_average_temperature");
});

test("pill form mapping round-trips a simple pill and keeps custom bits", () => {
  const pill = { show: { entity: "sensor.a", above: 0 }, icon: "mdi:x", label: "X", colour: "yellow", glow: true, tap: { action: "none" }, chips: [{ entity: "sensor.a" }, { entity: "sensor.b" }] };
  const form = pillToForm(pill);
  assert.equal(form.show_when, "above_0");
  assert.equal(form.tap, "custom");
  const back = formToPill(form, pill);
  assert.deepEqual(back, pill);
});

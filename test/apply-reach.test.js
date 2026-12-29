// Tests for apply-reach: the reach margin goes on as !important and comes off cleanly.
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyReach } from "../src/display/apply-reach.js";

function fakeHost() {
  const props = {};
  return {
    props,
    style: {
      setProperty(name, value, priority) { props[name] = { value, priority }; },
      removeProperty(name) { delete props[name]; },
    },
  };
}

test("sets the margin with !important", () => {
  const h = fakeHost();
  applyReach(h, "calc(-1 * (100px))");
  assert.deepEqual(h.props["margin-right"], { value: "calc(-1 * (100px))", priority: "important" });
});

test("an empty margin removes it", () => {
  const h = fakeHost();
  applyReach(h, "calc(-1 * (100px))");
  applyReach(h, "");
  assert.equal(h.props["margin-right"], undefined);
});

test("no host: does nothing", () => {
  assert.doesNotThrow(() => applyReach(null, "10px"));
});

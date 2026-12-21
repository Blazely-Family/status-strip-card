/*
 * show-test: decides whether a pill (or the weather bar) is shown.
 * In: hass, and a `show` test: { entity, state | not | above | below }, where
 *     all given keys must pass; a list means all of its tests; { any: [...] }
 *     means at least one. No test at all means "show".
 * Out: true or false. With only `entity`, the entity must have a value that
 *     isn't off or 0.
 */
import { EMPTY } from "../shared/empty-states.js";

export function passes(hass, test) {
  if (!test) return true;
  if (Array.isArray(test)) return test.every((t) => passes(hass, t));
  if (test.any) return test.any.some((t) => passes(hass, t));
  const st = hass.states[test.entity];
  if (!st) return false;
  const s = st.state;
  if (test.state !== undefined && ![].concat(test.state).map(String).includes(s)) return false;
  if (test.not !== undefined && [].concat(test.not).map(String).includes(s)) return false;
  if (test.above !== undefined && !(Number(s) > Number(test.above))) return false;
  if (test.below !== undefined && !(Number(s) < Number(test.below))) return false;
  if (test.state === undefined && test.not === undefined && test.above === undefined && test.below === undefined) {
    return !EMPTY.includes(s) && s !== "off" && s !== "0";
  }
  return true;
}

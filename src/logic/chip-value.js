/*
 * chip-value: works out the text a value chip shows.
 * In: hass, and a chip config { entity, attribute?, value?, text?, prefix?,
 *     unit?, round? }. `value` is state (default), countdown, elapsed or
 *     duration (seconds).
 * Out: the text to show, or null when there's nothing to show.
 */
import { EMPTY } from "../shared/empty-states.js";
import { duration } from "./duration.js";

export function chipValue(hass, chip) {
  const st = hass.states[chip.entity];
  if (!st) return null;
  const raw = chip.attribute ? st.attributes[chip.attribute] : st.state;
  // `text`: a fixed label shown only while the value is true (e.g. "UPS" while
  // a helper's ups_on_battery is true), so helpers send facts, not wording.
  if (chip.text !== undefined) {
    const on = raw === true || (typeof raw === "number" ? raw > 0 : ["on", "true", "yes"].includes(String(raw).toLowerCase()) || Number(raw) > 0);
    return on ? String(chip.text) : null;
  }
  if (raw === undefined || raw === null || EMPTY.includes(String(raw))) return null;
  const mode = chip.value || "state";
  if (mode === "countdown" || mode === "elapsed") {
    const t = new Date(raw).getTime();
    if (Number.isNaN(t)) return null;
    const mins = mode === "countdown" ? (t - Date.now()) / 60000 : (Date.now() - t) / 60000;
    return (chip.prefix ?? "") + duration(mins);
  }
  // `duration`: a length of time in seconds (e.g. a UPS's runtime left), shown
  // in the same format as the countdown chips.
  if (mode === "duration") {
    if (Number.isNaN(Number(raw))) return null;
    return (chip.prefix ?? "") + duration(Number(raw) / 60);
  }
  // `prefix` / `unit` wrap the value, e.g. "UPS " + 14 + " min".
  if (chip.round !== undefined && !Number.isNaN(Number(raw))) {
    return (chip.prefix ?? "") + Number(raw).toFixed(chip.round) + (chip.unit ?? "");
  }
  return (chip.prefix ?? "") + String(raw) + (chip.unit ?? "");
}

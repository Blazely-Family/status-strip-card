/*
 * weather-bar: the weather warning, a striped hazard bar with a scrolling
 * marquee that fills the middle of the strip.
 * In: hass, the weather config ({ show, text, attribute?, tap? }; text_value,
 *     if set by display/quiet-warnings.js, replaces the entity's text), and debug
 *     (true = always shown, with sample text if there's none).
 * Out: an HTML string, or "" when there's no warning.
 */
import { EMPTY } from "../shared/empty-states.js";
import { esc } from "../shared/escape-html.js";
import { passes } from "../logic/show-test.js";

export function weatherBar(hass, w, debug) {
  if (!w) return "";
  try {
    if (!debug && !passes(hass, w.show)) return "";
    const st = hass.states[w.text];
    let text = w.text_value || (st && (w.attribute ? st.attributes[w.attribute] : st.state));
    if (debug && (!text || EMPTY.includes(String(text)))) text = "DEBUG: sample weather warning";
    if (!text || EMPTY.includes(String(text))) return "";
    const reps = Math.max(2, Math.floor(220 / (String(text).length + 7)) + 1);
    const seg = `${esc(text)}&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;`.repeat(reps);
    const tap = w.tap ? ` data-tap="${esc(w.tap)}"` : "";
    return `<div class="weather${w.tap ? " tap" : ""}"${tap}><ha-icon icon="mdi:alert-circle"></ha-icon><div class="belt"><span>${seg}${seg}</span></div></div>`;
  } catch (e) {
    return "";
  }
}

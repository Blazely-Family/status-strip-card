/*
 * status-pill: one configured pill: a lead chip (icon or emoji, optional
 * label, colour) followed by value chips.
 * In: hass, the pill config ({ show, icon, emoji, label, colour, icon_colour,
 *     glow, chips, tap }), and debug (true = show it whatever its `show` test
 *     says, with sample values in empty chips).
 * Out: an HTML string, or "" when the pill is hidden or its config is broken.
 */
import { COLOURS } from "../shared/colours.js";
import { esc } from "../shared/escape-html.js";
import { passes } from "../logic/show-test.js";
import { chipValue } from "../logic/chip-value.js";

export function statusPill(hass, p, debug) {
  try {
    if (!debug && !passes(hass, p.show)) return "";
    const colour = COLOURS[p.colour] || COLOURS.quiet;
    const iconStyle = p.icon_colour ? ` style="color:${esc(p.icon_colour)}"` : "";
    const glow = p.glow ? " glow" : "";
    const glyph = p.emoji ? `<span class="emoji">${esc(p.emoji)}</span>` : p.icon ? `<ha-icon icon="${esc(p.icon)}"${iconStyle}></ha-icon>` : "";
    const lead = `<div class="chip lead${glow}" style="background:${colour.bg};color:${colour.fg}">${glyph}${p.label ? `<span>${esc(p.label)}</span>` : ""}</div>`;
    const chips = [];
    for (const c of p.chips || []) {
      let v = chipValue(hass, c);
      if (debug && (v === null || v === "0")) v = c.value === "countdown" || c.value === "elapsed" ? "1h 0m" : "1";
      if (v === null) continue;
      if (c.hide_zero && (v === "0" || Number(v) === 0)) continue;
      // `fill`: a solid chip in one of the lead-chip colours (e.g. red for an alarm);
      // `colour`: a tinted chip in any colour.
      const solid = c.fill && COLOURS[c.fill];
      const cc = solid ? `background:${solid.bg};color:${solid.fg}` : c.colour ? `--c:${esc(c.colour)}` : "";
      const cls = solid ? "chip" : c.colour ? "chip tinted" : "chip grey";
      const cg = c.emoji ? `<span class="emoji">${esc(c.emoji)}</span>` : c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : "";
      chips.push(`<div class="${cls}" style="${cc}">${cg}<span>${esc(v)}</span></div>`);
    }
    // `tap` may also be a standard HA action object (e.g. fire-dom-event to
    // open a list-popup or a Browser Mod pop-up).
    const tap =
      p.tap === false ? "" : typeof p.tap === "object" ? `json:${JSON.stringify(p.tap)}` : p.tap || (p.show && p.show.entity) || "";
    const tapAttr = tap ? ` data-tap="${esc(tap)}"` : "";
    // A tappable pill is a pop-up anchor: a list-popup it opens hangs from it.
    return `<div class="pill${tap ? " tap" : ""}"${tapAttr}${tap ? ` data-popup-anchor="${esc(tap)}"` : ""}>${lead}${chips.join("")}</div>`;
  } catch (e) {
    return "";
  }
}

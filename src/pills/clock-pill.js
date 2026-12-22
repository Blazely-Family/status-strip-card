/*
 * clock-pill: the time, at the right end of the strip, or large under the
 * strip's right end in the screensaver (drawn always, shown only in the
 * screensaver; see styles.js).
 * In: text (from clock-format.js), the clock config ({ show, size, opacity,
 *     tap? }) and big (true in the screensaver). `size` is the big clock's
 *     font size (CSS length, default 300px; the digits are ~0.74 of it); `opacity` its opacity (0.8).
 * Out: an HTML string, or "" when the clock is off. Every clock element has
 *     the class "clock-text" so the ticker can update it without a redraw.
 */
import { esc } from "../shared/escape-html.js";

export function clockPill(text, clock, big) {
  if (!clock || !clock.show) return "";
  const t = `<span class="clock-text">${esc(text)}</span>`;
  if (!big) {
    const b = clock.beside;
    if (!b) return `<div class="pill clock">${t}</div>`;
    const style = `width:${esc(b.width || "86px")};left:calc(100% + ${esc(b.gap || "0px")})`;
    return `<div class="pill clock beside" style="${style}">${t}</div>`;
  }
  const size = esc(clock.size || "300px");
  const opacity = Number.isFinite(+clock.opacity) ? +clock.opacity : 0.8;
  return `<div class="big-clock" style="font-size:${size};--big-clock-opacity:${opacity}">${t}</div>`;
}

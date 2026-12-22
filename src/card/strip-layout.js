/*
 * strip-layout: puts the strip together: room pill and informative pills on
 * the left, the weather bar (or a spacer) in the middle, alerts and the small
 * clock on the right, and the big screensaver clock under the right end.
 * Every mode draws the same elements; each side group sits in a `.side` box,
 * and the ones marked data-fold fold away in the screensaver (class "ss" on
 * the strip), so the weather bar is one element that only changes width.
 * In: hass, the config from mode-config.js, the room to show (or null) and
 *     the clock text. The card's own `only:` trims the strip in every mode:
 *     "weather" = just the weather bar; "left" = left pills and the weather
 *     bar, no alerts. A room with `pills: own` uses its own left/right lists.
 * Out: the strip's HTML string.
 */
import { roomPill } from "../pills/room-pill.js";
import { statusPill } from "../pills/status-pill.js";
import { weatherBar } from "../pills/weather-bar.js";
import { clockPill } from "../pills/clock-pill.js";

function side(name, items, fold) {
  if (!items.length) return "";
  return `<div class="side ${name}"${fold ? " data-fold" : ""}>${items.join("")}</div>`;
}

export function stripLayout(hass, cfg, room, clock) {
  const debug = !!cfg.debug;
  const onlyWeather = cfg.only === "weather";
  const leftOnly = cfg.only === "left";
  const fold = cfg.fold || {};
  const left = [];
  const right = [];
  if (!onlyWeather) {
    if (room) left.push(roomPill(hass, room));
    const own = room && room.pills === "own";
    for (const p of (own ? room.left : cfg.left) || []) left.push(statusPill(hass, p, debug));
    if (!leftOnly) for (const p of (own ? room.right : cfg.right) || []) right.push(statusPill(hass, p, debug));
  }
  const weather = weatherBar(hass, cfg.weather, debug);
  const middle = weather || '<div class="spacer"></div>';
  const small = clockPill(clock, cfg.clock, false);
  const big = clockPill(clock, cfg.clock, true);
  const beside = !!(cfg.clock && cfg.clock.beside);
  const clockSide = small ? side(beside ? "clock-side" : "clock-side inline", [small], true) : "";
  const ss = cfg.screensaverMode ? " ss" : "";
  return `<div class="strip${onlyWeather ? " only-weather" : ""}${ss}">${side("left", left, fold.left)}${middle}${side("right", right, fold.right)}${clockSide}${big}</div>`;
}

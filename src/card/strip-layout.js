/*
 * strip-layout: puts the strip together: room pill and informative pills on
 * the left, the weather bar (or a spacer) in the middle, alerts on the right.
 * In: hass, the merged config, and the room to show (or null). `only:` trims
 *     the strip: "weather" = just the weather bar; "left" = left pills and the
 *     weather bar, no alerts (e.g. a screensaver). A room with `pills: own`
 *     uses its own left/right lists instead of the shared ones.
 * Out: the strip's HTML string.
 */
import { roomPill } from "../pills/room-pill.js";
import { statusPill } from "../pills/status-pill.js";
import { weatherBar } from "../pills/weather-bar.js";

export function stripLayout(hass, cfg, room) {
  const debug = !!cfg.debug;
  const onlyWeather = cfg.only === "weather";
  const leftOnly = cfg.only === "left";
  const left = [];
  const right = [];
  if (!onlyWeather) {
    if (room) left.push(roomPill(hass, room));
    const own = room && room.pills === "own";
    for (const p of (own ? room.left : cfg.left) || []) left.push(statusPill(hass, p, debug));
    if (!leftOnly) for (const p of (own ? room.right : cfg.right) || []) right.push(statusPill(hass, p, debug));
  }
  const weather = weatherBar(hass, cfg.weather, debug);
  const middle = weather || (onlyWeather ? "" : '<div class="spacer"></div>');
  return `<div class="strip${onlyWeather ? " only-weather" : ""}">${left.join("")}${middle}${right.join("")}</div>`;
}

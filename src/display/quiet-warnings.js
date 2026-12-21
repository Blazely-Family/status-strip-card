/*
 * quiet-warnings: hides a weather warning that was already showing when a
 * quiet period (e.g. a panel's night mode) began, so the screen stays dark;
 * a warning issued during the quiet period still shows.
 * In: hass, and the merged config. The config can set
 *     `quiet_old_warnings: { entity, state | not | above | below }` (a show
 *     test, see logic/show-test.js). While it passes, the quiet period counts
 *     from that entity's last change.
 * Out: the config to draw with: unchanged, or without `weather` when the
 *     warning text last changed before the quiet period began.
 */
import { passes } from "../logic/show-test.js";

export function quietWarnings(hass, cfg) {
  const q = cfg && cfg.quiet_old_warnings;
  if (!q || !cfg.weather || !passes(hass, q)) return cfg;
  const since = hass.states[q.entity];
  const warning = hass.states[cfg.weather.text];
  if (!since || !warning) return cfg;
  const began = Date.parse(since.last_changed);
  const issued = Date.parse(warning.last_changed);
  if (issued > began) return cfg;
  return { ...cfg, weather: undefined };
}

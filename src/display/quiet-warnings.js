/*
 * quiet-warnings: during a quiet period (e.g. a panel's night mode), shows
 * the weather bar only for warnings that are new since the period began, so
 * a warning that was already up stays hidden and the screen stays dark.
 * In: hass, the merged config, and memo (an object kept by the card between
 *     draws). The config can set
 *     `quiet_old_warnings: { entity, state | not | above | below,
 *       warnings_attribute?, new_phases? }`. The show test (see
 *     logic/show-test.js) says when the quiet period is on; it began at that
 *     entity's last change.
 *     If the warning text entity has a list of warnings (attribute
 *     `warnings_attribute`, default "warnings"; items with `key`, `issued`,
 *     `phase`, `headline`), a warning counts as new when it was issued after
 *     the period began and its phase is one of `new_phases` (default ["NEW"];
 *     an item without a phase counts on its issue time alone). Renewals,
 *     updates and expiries of older warnings don't count. Once a warning has
 *     shown in this period it keeps showing until the period ends.
 *     Without such a list, it falls back to the text entity's last change.
 * Out: the config to draw with: unchanged, without `weather` (nothing new),
 *     or with `weather.text_value` set to the new warnings' headlines.
 */
import { passes } from "../logic/show-test.js";

export function quietWarnings(hass, cfg, memo = {}) {
  const q = cfg && cfg.quiet_old_warnings;
  if (!q || !cfg.weather || !passes(hass, q)) {
    memo.quiet = undefined;
    return cfg;
  }
  const since = hass.states[q.entity];
  const warning = hass.states[cfg.weather.text];
  if (!since || !warning) return cfg;
  const began = Date.parse(since.last_changed);
  const list = warning.attributes && warning.attributes[q.warnings_attribute || "warnings"];
  if (!Array.isArray(list)) {
    if (Date.parse(warning.last_changed) > began) return cfg;
    return { ...cfg, weather: undefined };
  }
  const fresh = newWarnings(list, began, q.new_phases || ["NEW"], periodMemo(memo, began));
  if (!fresh.length) return { ...cfg, weather: undefined };
  const text = fresh.map((w) => w.headline || w.title).filter(Boolean).join(" • ");
  return { ...cfg, weather: { ...cfg.weather, text_value: text || undefined } };
}

// The keys already shown in this quiet period; reset when a new period begins.
function periodMemo(memo, began) {
  if (!memo.quiet || memo.quiet.began !== began) memo.quiet = { began, shown: new Set() };
  return memo.quiet;
}

// The warnings to show: new since `began`, or already shown this period.
function newWarnings(list, began, phases, period) {
  return list.filter((w) => {
    if (!w) return false;
    const id = w.key || w.headline;
    if (id && period.shown.has(id)) return true;
    const issued = Date.parse(w.issued);
    const isNew = issued > began && (!w.phase || phases.includes(w.phase));
    if (isNew && id) period.shown.add(id);
    return isNew;
  });
}

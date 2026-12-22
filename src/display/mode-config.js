/*
 * mode-config: what the strip shows in each display mode.
 * The strip draws the same pills, weather bar and clocks in every mode; the
 * mode only decides which side groups fold away in the screensaver, so the
 * weather bar stays one element that just changes width.
 * In: the merged config and the mode from display-mode.js. The shared block
 *     can set `screensaver: { only: weather | left | all }` (default
 *     "weather": the weather bar and the big clock, no room or alert pills).
 * Out: the config to draw with, plus `screensaverMode` (true in the
 *      screensaver) and `fold: { left, right }` (true = that side folds away
 *      in the screensaver). The small clock always folds; the big clock shows
 *      only in the screensaver.
 */
export function modeConfig(cfg, mode) {
  const ss = cfg.screensaver || {};
  const only = ss.only || "weather";
  return {
    ...cfg,
    screensaverMode: mode === "screensaver",
    fold: { left: only === "weather", right: only !== "all" },
  };
}

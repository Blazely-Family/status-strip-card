/*
 * mode-config: what the strip shows in each display mode.
 * In: the merged config and the mode from display-mode.js. The shared block
 *     can set `screensaver: { only: weather | left | all }` (default
 *     "weather": the weather bar and the clock, no room or alert pills).
 * Out: the config to draw with: `only` set for the mode, and `bigClock`
 *     true when the clock should be drawn large under the strip.
 */
export function modeConfig(cfg, mode) {
  if (mode !== "screensaver") return { ...cfg, bigClock: false };
  const ss = cfg.screensaver || {};
  const only = ss.only === "all" ? undefined : ss.only || "weather";
  return { ...cfg, only, bigClock: true };
}

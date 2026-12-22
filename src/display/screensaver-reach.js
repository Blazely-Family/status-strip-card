/*
 * screensaver-reach: lets the strip stretch past its right edge in the
 * screensaver, e.g. over a side bar that the screensaver hides, while the
 * rest of the page keeps its layout (so nothing else moves going in or out).
 * In: the config from mode-config.js (`screensaver.reach_right`, any CSS
 *     length such as "100px" or "var(--some-padding, 100px)") and the mode.
 * Out: the CSS margin-right for the card's host: "" (no change) when awake
 *      or unset, else a negative margin of that length.
 */
export function reachMargin(cfg, mode) {
  const reach = cfg && cfg.screensaver && cfg.screensaver.reach_right;
  if (mode !== "screensaver" || !reach) return "";
  return `calc(-1 * (${String(reach)}))`;
}

/*
 * display-mode: says which look the strip should take right now, and tells
 * the card when that changes.
 *   "awake"       - the normal strip.
 *   "screensaver" - a WallPanel screensaver is showing (the fork's
 *                   `(wallpanel-screensaver)` media query matches, or its
 *                   --wallpanel-screensaver variable is above 0).
 * A card's `mode:` ("awake" / "screensaver") pins the look, e.g. on a night
 * view that should always show the big clock.
 * In: currentMode(element, cfg); watchMode(onChange) -> stop function.
 * Out: "awake" | "screensaver".
 */
const QUERY = "(wallpanel-screensaver)";

function screensaverOn(el) {
  try {
    if (window.matchMedia && window.matchMedia(QUERY).matches) return true;
  } catch (e) {
    /* the query is unknown without the WallPanel fork */
  }
  const v = parseFloat(getComputedStyle(el).getPropertyValue("--wallpanel-screensaver"));
  return v > 0;
}

export function currentMode(el, cfg) {
  if (cfg && (cfg.mode === "awake" || cfg.mode === "screensaver")) return cfg.mode;
  return screensaverOn(el) ? "screensaver" : "awake";
}

export function watchMode(onChange) {
  let mq;
  try {
    mq = window.matchMedia && window.matchMedia(QUERY);
  } catch (e) {
    mq = null;
  }
  if (!mq || !mq.addEventListener) return () => {};
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

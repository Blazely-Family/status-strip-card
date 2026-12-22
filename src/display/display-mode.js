/*
 * display-mode: says which look the strip should take right now, and tells
 * the card when that changes.
 *   "awake"       - the normal strip.
 *   "screensaver" - a WallPanel screensaver is showing.
 * With our WallPanel fork, its `(wallpanel-screensaver)` media query is the
 * answer: it flips when WallPanel swaps the dashboard sections. Without the
 * fork, the --wallpanel-screensaver variable (above 0) is used instead.
 * A card's `mode:` ("awake" / "screensaver") pins the look, e.g. on a night
 * view that should always show the big clock.
 * The fork also sends a window event "wallpanel-screensaver-stopping" the
 * moment the screensaver starts to close (detail.switchTime = seconds until
 * the sections swap back), so the strip can start its exit straight away.
 * In:  currentMode(element, cfg); watchMode(onChange) and
 *      watchStopping(onStop(seconds)) -> stop function.
 * Out: "awake" | "screensaver".
 */
const QUERY = "(wallpanel-screensaver)";
const STOPPING = "wallpanel-screensaver-stopping";

function forkQuery() {
  try {
    const mq = window.matchMedia && window.matchMedia(QUERY);
    return mq && mq.media === QUERY ? mq : null;
  } catch (e) {
    return null; // the query is unknown without the WallPanel fork
  }
}

function screensaverOn(el) {
  const mq = forkQuery();
  if (mq) return mq.matches;
  const v = parseFloat(getComputedStyle(el).getPropertyValue("--wallpanel-screensaver"));
  return v > 0;
}

export function currentMode(el, cfg) {
  if (cfg && (cfg.mode === "awake" || cfg.mode === "screensaver")) return cfg.mode;
  return screensaverOn(el) ? "screensaver" : "awake";
}

export function watchMode(onChange) {
  const mq = forkQuery();
  if (!mq || !mq.addEventListener) return () => {};
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

export function watchStopping(onStop) {
  const handler = (ev) => onStop(Number(ev && ev.detail && ev.detail.switchTime) || 0);
  window.addEventListener(STOPPING, handler);
  return () => window.removeEventListener(STOPPING, handler);
}

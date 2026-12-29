/*
 * apply-reach: puts the screensaver reach (from screensaver-reach.js) on the
 * card's host element, or takes it off.
 * The margin is set as !important. Some older Android WebViews ignored a
 * plain inline margin here and kept the strip short of the right edge,
 * while an !important one always applies.
 * In:  the host element and a margin-right value ("" means none).
 * Out: nothing; the host's inline margin-right is set or removed.
 */
export function applyReach(host, margin) {
  if (!host || !host.style) return;
  if (margin) host.style.setProperty("margin-right", margin, "important");
  else host.style.removeProperty("margin-right");
}

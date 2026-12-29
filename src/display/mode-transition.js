/*
 * mode-transition: animates the strip between awake and screensaver, on the
 * strip that's already drawn (nothing is redrawn, so the weather bar stays
 * one element that only changes width). Three steps each way:
 *   Into the screensaver:
 *     1. the folding groups (pills, small clock) fade out;
 *     2. they fold to nothing and the strip stretches to its reach, so the
 *        weather bar widens on both sides;
 *     3. the big clock fades in.
 *   Out of the screensaver, the same in reverse:
 *     1. the big clock fades out where it is (as long as the screensaver's
 *        own fade, `firstMs`);
 *     2. the groups unfold and the strip comes back from its reach, so the
 *        weather bar narrows on both sides;
 *     3. the groups fade in.
 * At the end the strip's "ss" class is set or cleared and the animations are
 * dropped, so the steady look comes from styles.js.
 * In:  toScreensaver(host, root, reach) and toAwake(host, root, reach,
 *      firstMs): the card element, its shadow root, the reach_right length
 *      (or none) and, leaving, how long step 1 takes.
 * Out: a Promise that resolves when all three steps are done.
 */
import { applyReach } from "./apply-reach.js";

export const STEP_MS = 250;
const EASE = "ease-in-out";

function play(el, frames, ms) {
  if (!el || !el.animate || ms <= 0) return Promise.resolve(null);
  const a = el.animate(frames, { duration: ms, easing: EASE, fill: "forwards" });
  return a.finished.then(() => a, () => a);
}

function reachFrames(reach, out) {
  const wide = `calc(-1 * (${reach}))`;
  return out ? [{ marginRight: "0px" }, { marginRight: wide }] : [{ marginRight: wide }, { marginRight: "0px" }];
}

function sizeOf(el) {
  const cs = getComputedStyle(el);
  return { width: `${el.getBoundingClientRect().width}px`, paddingLeft: cs.paddingLeft, paddingRight: cs.paddingRight };
}

const FOLDED = { width: "0px", paddingLeft: "0px", paddingRight: "0px" };

function settle(host, els, done) {
  done();
  els.forEach((el) => el && el.getAnimations && el.getAnimations().forEach((a) => a.cancel()));
  els.forEach((el) => el && el.style && (el.style.overflow = ""));
}

export async function toScreensaver(host, root, reach) {
  const strip = root.querySelector(".strip");
  if (!strip) return;
  const sides = [...root.querySelectorAll(".side[data-fold]")];
  const big = root.querySelector(".big-clock");
  await Promise.all(sides.map((s) => play(s, [{ opacity: 1 }, { opacity: 0 }], STEP_MS)));
  sides.forEach((s) => (s.style.overflow = "hidden"));
  const widen = sides.map((s) => play(s, [{ ...sizeOf(s), opacity: 0 }, { ...FOLDED, opacity: 0 }], STEP_MS));
  if (reach) widen.push(play(host, reachFrames(reach, true), STEP_MS));
  await Promise.all(widen);
  if (big) {
    const target = big.style.getPropertyValue("--big-clock-opacity") || "0.8";
    await play(big, [{ opacity: 0 }, { opacity: target }], STEP_MS);
  }
  settle(host, [...sides, big, host], () => {
    strip.classList.add("ss");
    if (reach) applyReach(host, `calc(-1 * (${reach}))`);
  });
}

export async function toAwake(host, root, reach, firstMs = STEP_MS) {
  const strip = root.querySelector(".strip");
  if (!strip) return;
  const sides = [...root.querySelectorAll(".side[data-fold]")];
  const big = root.querySelector(".big-clock");
  if (big) {
    const from = getComputedStyle(big).opacity;
    await play(big, [{ opacity: from }, { opacity: 0 }], firstMs);
  }
  // Read each group's awake size (same task, so nothing is painted unfolded),
  // then unfold from nothing.
  sides.forEach((s) => (s.style.overflow = "hidden"));
  strip.classList.remove("ss");
  const sizes = sides.map(sizeOf);
  const narrow = sides.map((s, i) => play(s, [{ ...FOLDED, opacity: 0 }, { ...sizes[i], opacity: 0 }], STEP_MS));
  if (reach) narrow.push(play(host, reachFrames(reach, false), STEP_MS));
  await Promise.all(narrow);
  await Promise.all(sides.map((s, i) => play(s, [{ ...sizes[i], opacity: 0 }, { ...sizes[i], opacity: 1 }], STEP_MS)));
  settle(host, [...sides, big, host], () => {
    applyReach(host, "");
  });
}

/*
 * mode-transition: the animations when the strip changes display mode.
 *   Leaving the screensaver, in two steps so the big clock never moves:
 *     1. the big clock fades out where it is (FADE_MS);
 *     2. then the strip slides back from its screensaver reach (SLIDE_MS,
 *        see screensaver-reach.js).
 *   The card draws the awake strip once both are done.
 *   After any mode change: the clock now showing (big or small) fades in.
 *   Redraws within one mode never fade, so the clock doesn't blink.
 * In:  leaveScreensaver(host, root): the card element and its shadow root.
 *      fadeInClock(root): the shadow root, after the new mode is drawn.
 * Out: leaveScreensaver returns a Promise that resolves when both steps are
 *      done; fadeInClock returns nothing.
 */
export const FADE_MS = 250;
export const SLIDE_MS = 300;

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

export async function leaveScreensaver(host, root) {
  const big = root.querySelector(".big-clock");
  if (big) {
    big.style.transition = `opacity ${FADE_MS}ms ease-in`;
    big.style.opacity = "0";
    await wait(FADE_MS);
  }
  host.style.transition = `margin-right ${SLIDE_MS}ms ease-in-out`;
  host.style.marginRight = "";
  await wait(SLIDE_MS);
  host.style.transition = "";
}

export function fadeInClock(root) {
  const clock = root.querySelector(".big-clock, .clock");
  if (clock) clock.classList.add("fade-in");
}

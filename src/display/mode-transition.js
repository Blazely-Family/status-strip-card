/*
 * mode-transition: the animations when the strip changes display mode.
 *   Leaving the screensaver: the big clock fades out while the strip slides
 *   back from its screensaver reach (see screensaver-reach.js). The card
 *   draws the awake strip once that has finished.
 *   After any mode change: the clock now showing (big or small) fades in.
 *   Redraws within one mode never fade, so the clock doesn't blink.
 * In:  leaveScreensaver(host, root): the card element and its shadow root.
 *      fadeInClock(root): the shadow root, after the new mode is drawn.
 * Out: leaveScreensaver returns a Promise that resolves when the slide and
 *      fade are done (LEAVE_MS); fadeInClock returns nothing.
 */
export const LEAVE_MS = 300;

export function leaveScreensaver(host, root) {
  const big = root.querySelector(".big-clock");
  if (big) {
    big.style.transition = `opacity ${LEAVE_MS}ms ease-in`;
    big.style.opacity = "0";
  }
  host.style.transition = `margin-right ${LEAVE_MS}ms ease-in-out`;
  host.style.marginRight = "";
  return new Promise((done) =>
    setTimeout(() => {
      host.style.transition = "";
      done();
    }, LEAVE_MS)
  );
}

export function fadeInClock(root) {
  const clock = root.querySelector(".big-clock, .clock");
  if (clock) clock.classList.add("fade-in");
}

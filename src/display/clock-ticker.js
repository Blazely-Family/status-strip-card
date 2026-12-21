/*
 * clock-ticker: keeps the clock text current. It wakes at the start of each
 * minute (or second, with seconds on) and rewrites only the clock's text, so
 * the rest of the strip (and the weather marquee) isn't redrawn.
 * In: startTicker(getRoot, getText, everySecond) where getRoot() returns the
 *     card's shadow root and getText() the current clock text.
 * Out: a stop function.
 */
export function startTicker(getRoot, getText, everySecond) {
  let timer = null;
  const step = everySecond ? 1000 : 60000;
  const tick = () => {
    const root = getRoot();
    if (root) {
      const text = getText();
      root.querySelectorAll(".clock-text").forEach((el) => {
        if (el.textContent !== text) el.textContent = text;
      });
    }
    timer = setTimeout(tick, step - (Date.now() % step) + 20);
  };
  timer = setTimeout(tick, step - (Date.now() % step) + 20);
  return () => clearTimeout(timer);
}

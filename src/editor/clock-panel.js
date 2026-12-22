/*
 * clock-panel: the editor's "Clock and screensaver" form, for the shared
 * block's `clock:` and `screensaver:` settings.
 * In: the editor (for _form and _sharedChanged), the shadow root to append
 *     to, and the shared config being edited.
 * Out: appends a heading and a form; edits land in shared.clock and
 *     shared.screensaver.
 */
const SCHEMA = [
  { name: "show", selector: { boolean: {} } },
  { name: "seconds", selector: { boolean: {} } },
  { name: "ampm", selector: { boolean: {} } },
  { name: "size", selector: { text: {} } },
  { name: "opacity", selector: { number: { min: 0, max: 1, step: 0.05, mode: "box" } } },
  {
    name: "ss_only",
    selector: {
      select: {
        mode: "dropdown",
        options: [
          { value: "weather", label: "Weather warning and clock" },
          { value: "left", label: "Left side, weather and clock" },
          { value: "all", label: "Everything" },
        ],
      },
    },
  },
];

const LABELS = {
  show: "Show the time",
  seconds: "Seconds",
  ampm: "am/pm",
  size: "Screensaver clock size (CSS, default 300px)",
  opacity: "Screensaver clock opacity (default 0.8)",
  ss_only: "In the screensaver, the strip shows",
};

export function clockPanel(editor, root, shared) {
  const h = document.createElement("h3");
  h.textContent = "Clock and screensaver";
  root.append(h);
  const clock = shared.clock || {};
  const data = { ...clock, ss_only: (shared.screensaver && shared.screensaver.only) || "weather" };
  root.append(
    editor._form(SCHEMA, data, LABELS, (v) => {
      // Start from the current settings so keys this form doesn't edit (e.g.
      // clock.beside, screensaver.reach_right) are kept.
      const next = { ...clock };
      ["show", "seconds", "ampm", "size", "opacity"].forEach((k) => delete next[k]);
      ["show", "seconds", "ampm"].forEach((k) => v[k] && (next[k] = true));
      if (v.size) next.size = v.size;
      if (v.opacity !== undefined && v.opacity !== "") next.opacity = v.opacity;
      shared.clock = next;
      shared.screensaver = { ...(shared.screensaver || {}), only: v.ss_only || "weather" };
      editor._sharedChanged(false);
    })
  );
}

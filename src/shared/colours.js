/*
 * colours: the named lead-chip colours a pill can use (`colour:` / `fill:`).
 * Out: COLOURS, a map of name -> { bg, fg } CSS colours.
 */
export const COLOURS = {
  yellow: { bg: "#ffb300", fg: "var(--blazely-active-icon-color, #1c1d21)" },   // sunflower, matching the theme's active colour
  green: { bg: "#43a047", fg: "#f1f8f1" },
  blue: { bg: "#3a7ca5", fg: "#f2f8fc" },
  grey: { bg: "rgba(158, 158, 158, 0.35)", fg: "#eaebee" },
  quiet: { bg: "rgba(158, 158, 158, 0.25)", fg: "#eaebee" },
  red: { bg: "#db4437", fg: "#ffffff" },
};

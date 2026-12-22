/*
 * styles: the strip's CSS (pills, chips, weather bar, clock). Theme variables are
 * used where they exist, so the strip follows the dashboard theme.
 * Out: STYLE, a CSS string.
 */
export const STYLE = `
/* Fill whatever height the layout gives the card (a sections row is 56px)
   and centre the 38px pills in it. */
:host { display: flex; align-items: center; height: 100%; min-height: 38px; overflow: visible; }
.strip { flex: 1 1 auto; min-width: 0;
  display: flex; align-items: center; gap: 0; min-height: 38px;
  font-family: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, inherit));
}
.spacer { flex: 1 1 0; min-width: 0; }
/* Side groups: spacing lives in their padding (not the strip's gap) so a
   folded group takes no room at all. In the screensaver (.ss) the groups
   marked data-fold fold to nothing; mode-transition.js animates the change. */
.side { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; min-width: 0; box-sizing: border-box; }
.side.left { padding-right: 8px; }
.side.right, .side.clock-side.inline { padding-left: 8px; }
.strip.ss .side[data-fold] { width: 0; padding: 0; opacity: 0; overflow: hidden; pointer-events: none; }
.pill {
  display: flex; align-items: center; gap: 6px; height: 38px; padding: 0 6px; box-sizing: border-box;
  border-radius: var(--status-strip-pill-radius, 12px);
  background: var(--status-strip-pill-background, var(--ha-card-background, var(--card-background-color)));
  border: 1px solid var(--status-strip-pill-border, var(--ha-card-border-color, var(--divider-color)));
  box-shadow: var(--status-strip-pill-shadow, var(--frosted-glass-badge-shadow, none));
  -webkit-backdrop-filter: var(--status-strip-pill-backdrop, var(--ha-card-backdrop-filter, none));
  backdrop-filter: var(--status-strip-pill-backdrop, var(--ha-card-backdrop-filter, none));
  color: var(--primary-text-color, #eaebee); font-size: 14px; font-weight: 500; white-space: nowrap;
}
.tap { cursor: pointer; }
.room .name { padding: 0 4px 0 6px; }
.chip {
  display: flex; align-items: center; justify-content: center; gap: 4px; height: 26px; min-width: 26px;
  padding: 0 7px; box-sizing: border-box; border-radius: 8px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
  --mdc-icon-size: 16px;
}
.chip.grey { background: rgba(158, 158, 158, 0.35); color: #eaebee; }
.chip.tinted { background: color-mix(in srgb, var(--c) 30%, transparent); color: color-mix(in srgb, var(--c) 88%, white); }
.chip.tinted span { color: color-mix(in srgb, var(--c) 30%, white); }
ha-icon { display: flex; line-height: 0; }
.emoji { font-size: 15px; line-height: 1; }
ha-icon.temp { color: #ff9a3c; }
ha-icon.hum { color: #4aa3ff; }
.glow ha-icon { color: #ffd54f; filter: drop-shadow(0 0 3px rgba(255, 200, 80, 0.95)) drop-shadow(0 0 6px rgba(255, 180, 60, 0.6)); }
.weather {
  flex: 1 1 0; min-width: 0; height: 36px; position: relative; overflow: hidden; display: flex; align-items: center;
  gap: 6px; padding: 0 10px; box-sizing: border-box; border-radius: 12px; background: #ffeb3b; color: var(--blazely-active-icon-color, #1c1d21);
  --mdc-icon-size: 20px;
}
.weather::before {
  content: ""; position: absolute; inset: 0; padding: 4px; border-radius: inherit; pointer-events: none;
  background: repeating-linear-gradient(45deg, rgba(0, 0, 0, 0) 0 9px, var(--blazely-active-icon-color, #1c1d21) 9px 18px);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
}
.weather ha-icon { color: var(--blazely-active-icon-color, #1c1d21); position: relative; z-index: 1; }
.weather .belt {
  flex: 1 1 0; min-width: 0; overflow: hidden;
  -webkit-mask-image: linear-gradient(to right, transparent, #000 6px, #000 calc(100% - 6px), transparent);
  mask-image: linear-gradient(to right, transparent, #000 6px, #000 calc(100% - 6px), transparent);
}
.weather .belt span {
  display: inline-block; white-space: nowrap; color: var(--blazely-active-icon-color, #1c1d21); font-weight: 700; font-size: 15px;
  animation: belt 45s linear infinite; transform: translate3d(0, 0, 0); -webkit-backface-visibility: hidden;
}
/* Clock: a plain time at the right end of the strip; in the screensaver a big
   time hangs under the strip's right end, top level with the first row below.
   The big clock's line height (0.773) puts the top of the digits on the top of
   its box, so the digits start level with the row below's top edge. For a
   Roboto-style face: digits rise ~0.73em above the baseline and the font's
   line box is 0.93em ascent + 0.24em descent, so the baseline lands
   0.773/2 + (0.93 - 0.24)/2 = 0.73em down. The digits are ~0.74em tall, so a
   clock as tall as a card below is size = card height / 0.74. */
.strip { position: relative; }
.clock { background: none; border: none; box-shadow: none; -webkit-backdrop-filter: none; backdrop-filter: none;
  padding: 0 2px 0 6px; font-size: var(--status-strip-clock-size, 27px); color: #fff; font-variant-numeric: tabular-nums;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.6), 0 1px 2px rgba(0, 0, 0, 0.9); }
.clock.beside { position: absolute; top: 0; bottom: 0; margin: auto 0; justify-content: center; padding: 0; }
.big-clock { position: absolute; right: 0; top: calc(100% + var(--status-strip-clock-gap, 12px));
  color: #fff; font-weight: 500; line-height: 0.773; white-space: nowrap; pointer-events: none;
  font-variant-numeric: tabular-nums; letter-spacing: -0.01em;
  text-shadow: 0 4px 16px rgba(0, 0, 0, 0.6), 0 2px 4px rgba(0, 0, 0, 0.9);
  opacity: 0; }
.strip.ss .big-clock { opacity: var(--big-clock-opacity, 0.8); }
@keyframes belt { from { transform: translate3d(0, 0, 0); } to { transform: translate3d(-50%, 0, 0); } }
`;

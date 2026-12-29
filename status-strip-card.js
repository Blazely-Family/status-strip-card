/* status-strip-card: built from src/ by 'npm run build'. Edit src/, not this file. */

// src/shared/version.js
var VERSION = "0.17.2";

// src/shared/lovelace.js
function getLovelace() {
  let root = document.querySelector("home-assistant");
  root = root && root.shadowRoot;
  root = root && root.querySelector("home-assistant-main");
  root = root && root.shadowRoot;
  root = root && root.querySelector("ha-drawer partial-panel-resolver, app-drawer-layout partial-panel-resolver");
  root = root && root.shadowRoot || root;
  root = root && root.querySelector("ha-panel-lovelace");
  root = root && root.shadowRoot;
  root = root && root.querySelector("hui-root");
  return root && root.lovelace || null;
}

// src/config/shared-config.js
function resolveConfig(ownConfig) {
  const key = ownConfig.strip || "status_strip";
  const ll = getLovelace();
  let shared = ll && ll.config && ll.config[key] || {};
  if (ownConfig._shared_draft) shared = { ...shared, ...ownConfig._shared_draft };
  const own = { ...ownConfig };
  delete own._shared_draft;
  return { ...shared, ...own, debug: !!(shared.debug || own.debug) };
}

// src/config/room-list.js
function roomList(cfg) {
  if (Array.isArray(cfg.rooms)) return cfg.rooms.filter((r) => r && r.key);
  const names = cfg.room_names || {};
  const map = cfg.rooms || {};
  const keys = [.../* @__PURE__ */ new Set([...Object.keys(names), ...Object.values(map)])];
  return keys.map((key) => ({
    key,
    name: names[key] || key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    users: Object.keys(map).filter((u) => map[u] === key),
    temperature: (cfg.room_temperature || "sensor.{room}_average_temperature").replace("{room}", key),
    humidity: (cfg.room_humidity || "sensor.{room}_average_humidity").replace("{room}", key),
    pills: "shared"
  }));
}

// src/config/room-picker.js
var STORAGE_KEY = "status-strip-card:room";
function pickRoom(hass, cfg, memo) {
  const rooms = roomList(cfg);
  const norm = (s) => String(s || "").trim().toLowerCase();
  const who = [hass.user && hass.user.name, hass.user && hass.user.id].map(norm).filter(Boolean);
  const byUser = rooms.find((x) => (x.users || []).some((u) => who.includes(norm(u))));
  const byCard = rooms.find((x) => x.key === cfg.room);
  if (byCard) {
    try {
      localStorage.setItem(STORAGE_KEY, byCard.key);
    } catch (e) {
    }
  }
  let remembered = null;
  try {
    remembered = rooms.find((x) => x.key === localStorage.getItem(STORAGE_KEY));
  } catch (e) {
  }
  if (!byUser && rooms.length && !memo.loggedUser) {
    memo.loggedUser = true;
    console.info(`status-strip-card: login "${hass.user && hass.user.name}" (${hass.user && hass.user.id}) isn't in any room's users`);
  }
  const r = byUser || byCard || remembered || (cfg.debug ? rooms[0] : null);
  return r || null;
}

// src/config/draft-promoter.js
async function promoteDraft(hass, ownConfig, state) {
  if (!ownConfig._shared_draft || state.promoting || !(hass.user && hass.user.is_admin)) return;
  const ll = getLovelace();
  if (!ll || ll.editMode) return;
  state.promoting = true;
  try {
    const urlPath = ll.urlPath || null;
    const config = await hass.callWS({ type: "lovelace/config", url_path: urlPath });
    const key = ownConfig.strip || "status_strip";
    let draft = null;
    const strip = (cards) => {
      for (const c of cards || []) {
        if (c && c.type === "custom:status-strip-card" && c._shared_draft) {
          draft = c._shared_draft;
          delete c._shared_draft;
        }
        if (c && c.cards) strip(c.cards);
      }
    };
    for (const v of config.views || []) {
      strip(v.cards);
      for (const s of v.sections || []) strip(s.cards);
    }
    if (!draft) return;
    config[key] = { ...config[key] || {}, ...draft };
    await hass.callWS({ type: "lovelace/config/save", url_path: urlPath, config });
  } catch (e) {
    console.warn("status-strip-card: could not save the shared pill list", e);
  } finally {
    state.promoting = false;
  }
}

// src/shared/empty-states.js
var EMPTY = ["unknown", "unavailable", "none", "None", ""];

// src/shared/escape-html.js
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

// src/pills/room-pill.js
function roomPill(hass, room) {
  const chips = [];
  const t = hass.states[room.temperature];
  const h = hass.states[room.humidity];
  if (t && !EMPTY.includes(t.state) && !Number.isNaN(Number(t.state))) {
    chips.push(`<div class="chip grey tap" data-tap="${esc(room.temperature)}"><ha-icon icon="mdi:thermometer" class="temp"></ha-icon><span>${Number(t.state).toFixed(1)}\xB0</span></div>`);
  }
  if (h && !EMPTY.includes(h.state) && !Number.isNaN(Number(h.state))) {
    chips.push(`<div class="chip grey tap" data-tap="${esc(room.humidity)}"><ha-icon icon="mdi:water-percent" class="hum"></ha-icon><span>${Math.round(Number(h.state))}%</span></div>`);
  }
  return `<div class="pill room"><span class="name">${esc(room.name)}</span>${chips.join("")}</div>`;
}

// src/shared/colours.js
var COLOURS = {
  yellow: { bg: "#ffb300", fg: "var(--blazely-active-icon-color, #1c1d21)" },
  // sunflower, matching the theme's active colour
  green: { bg: "#43a047", fg: "#f1f8f1" },
  blue: { bg: "#3a7ca5", fg: "#f2f8fc" },
  grey: { bg: "rgba(158, 158, 158, 0.35)", fg: "#eaebee" },
  quiet: { bg: "rgba(158, 158, 158, 0.25)", fg: "#eaebee" },
  red: { bg: "#db4437", fg: "#ffffff" }
};

// src/logic/show-test.js
function passes(hass, test) {
  if (!test) return true;
  if (Array.isArray(test)) return test.every((t) => passes(hass, t));
  if (test.any) return test.any.some((t) => passes(hass, t));
  const st = hass.states[test.entity];
  if (!st) return false;
  const s = st.state;
  if (test.state !== void 0 && ![].concat(test.state).map(String).includes(s)) return false;
  if (test.not !== void 0 && [].concat(test.not).map(String).includes(s)) return false;
  if (test.above !== void 0 && !(Number(s) > Number(test.above))) return false;
  if (test.below !== void 0 && !(Number(s) < Number(test.below))) return false;
  if (test.state === void 0 && test.not === void 0 && test.above === void 0 && test.below === void 0) {
    return !EMPTY.includes(s) && s !== "off" && s !== "0";
  }
  return true;
}

// src/logic/duration.js
function duration(minutes) {
  const m = Math.max(0, Math.floor(minutes));
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return `${Math.floor(m / 1440)}d ${Math.floor(m % 1440 / 60)}h`;
}

// src/logic/chip-value.js
function chipValue(hass, chip) {
  const st = hass.states[chip.entity];
  if (!st) return null;
  const raw = chip.attribute ? st.attributes[chip.attribute] : st.state;
  if (chip.text !== void 0) {
    const on = raw === true || (typeof raw === "number" ? raw > 0 : ["on", "true", "yes"].includes(String(raw).toLowerCase()) || Number(raw) > 0);
    return on ? String(chip.text) : null;
  }
  if (raw === void 0 || raw === null || EMPTY.includes(String(raw))) return null;
  const mode = chip.value || "state";
  if (mode === "countdown" || mode === "elapsed") {
    const t = new Date(raw).getTime();
    if (Number.isNaN(t)) return null;
    const mins = mode === "countdown" ? (t - Date.now()) / 6e4 : (Date.now() - t) / 6e4;
    return (chip.prefix ?? "") + duration(mins);
  }
  if (mode === "duration") {
    if (Number.isNaN(Number(raw))) return null;
    return (chip.prefix ?? "") + duration(Number(raw) / 60);
  }
  if (chip.round !== void 0 && !Number.isNaN(Number(raw))) {
    return (chip.prefix ?? "") + Number(raw).toFixed(chip.round) + (chip.unit ?? "");
  }
  return (chip.prefix ?? "") + String(raw) + (chip.unit ?? "");
}

// src/pills/status-pill.js
function statusPill(hass, p, debug) {
  try {
    if (!debug && !passes(hass, p.show)) return "";
    const colour = COLOURS[p.colour] || COLOURS.quiet;
    const iconStyle = p.icon_colour ? ` style="color:${esc(p.icon_colour)}"` : "";
    const glow = p.glow ? " glow" : "";
    const glyph = p.emoji ? `<span class="emoji">${esc(p.emoji)}</span>` : p.icon ? `<ha-icon icon="${esc(p.icon)}"${iconStyle}></ha-icon>` : "";
    const lead = `<div class="chip lead${glow}" style="background:${colour.bg};color:${colour.fg}">${glyph}${p.label ? `<span>${esc(p.label)}</span>` : ""}</div>`;
    const chips = [];
    for (const c of p.chips || []) {
      let v = chipValue(hass, c);
      if (debug && (v === null || v === "0")) v = c.value === "countdown" || c.value === "elapsed" ? "1h 0m" : "1";
      if (v === null) continue;
      if (c.hide_zero && (v === "0" || Number(v) === 0)) continue;
      const solid = c.fill && COLOURS[c.fill];
      const cc = solid ? `background:${solid.bg};color:${solid.fg}` : c.colour ? `--c:${esc(c.colour)}` : "";
      const cls = solid ? "chip" : c.colour ? "chip tinted" : "chip grey";
      const cg = c.emoji ? `<span class="emoji">${esc(c.emoji)}</span>` : c.icon ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : "";
      chips.push(`<div class="${cls}" style="${cc}">${cg}<span>${esc(v)}</span></div>`);
    }
    const tap = p.tap === false ? "" : typeof p.tap === "object" ? `json:${JSON.stringify(p.tap)}` : p.tap || p.show && p.show.entity || "";
    const tapAttr = tap ? ` data-tap="${esc(tap)}"` : "";
    return `<div class="pill${tap ? " tap" : ""}"${tapAttr}${tap ? ` data-popup-anchor="${esc(tap)}"` : ""}>${lead}${chips.join("")}</div>`;
  } catch (e) {
    return "";
  }
}

// src/pills/weather-bar.js
function weatherBar(hass, w, debug) {
  if (!w) return "";
  try {
    if (!debug && !passes(hass, w.show)) return "";
    const st = hass.states[w.text];
    let text = w.text_value || st && (w.attribute ? st.attributes[w.attribute] : st.state);
    if (debug && (!text || EMPTY.includes(String(text)))) text = "DEBUG: sample weather warning";
    if (!text || EMPTY.includes(String(text))) return "";
    const reps = Math.max(2, Math.floor(220 / (String(text).length + 7)) + 1);
    const seg = `${esc(text)}&nbsp;&nbsp;&nbsp;\u2022&nbsp;&nbsp;&nbsp;`.repeat(reps);
    const tap = w.tap ? ` data-tap="${esc(w.tap)}"` : "";
    return `<div class="weather${w.tap ? " tap" : ""}"${tap}><ha-icon icon="mdi:alert-circle"></ha-icon><div class="belt"><span>${seg}${seg}</span></div></div>`;
  } catch (e) {
    return "";
  }
}

// src/pills/clock-pill.js
function clockPill(text, clock, big) {
  if (!clock || !clock.show) return "";
  const t = `<span class="clock-text">${esc(text)}</span>`;
  if (!big) {
    const b = clock.beside;
    if (!b) return `<div class="pill clock">${t}</div>`;
    const style = `width:${esc(b.width || "86px")};left:calc(100% + ${esc(b.gap || "0px")})`;
    return `<div class="pill clock beside" style="${style}">${t}</div>`;
  }
  const size = esc(clock.size || "300px");
  const opacity = Number.isFinite(+clock.opacity) ? +clock.opacity : 0.8;
  return `<div class="big-clock" style="font-size:${size};--big-clock-opacity:${opacity}">${t}</div>`;
}

// src/card/strip-layout.js
function side(name, items, fold) {
  if (!items.length) return "";
  return `<div class="side ${name}"${fold ? " data-fold" : ""}>${items.join("")}</div>`;
}
function stripLayout(hass, cfg, room, clock) {
  const debug = !!cfg.debug;
  const onlyWeather = cfg.only === "weather";
  const leftOnly = cfg.only === "left";
  const fold = cfg.fold || {};
  const left = [];
  const right = [];
  if (!onlyWeather) {
    if (room) left.push(roomPill(hass, room));
    const own = room && room.pills === "own";
    for (const p of (own ? room.left : cfg.left) || []) left.push(statusPill(hass, p, debug));
    if (!leftOnly) for (const p of (own ? room.right : cfg.right) || []) right.push(statusPill(hass, p, debug));
  }
  const weather = weatherBar(hass, cfg.weather, debug);
  const middle = weather || '<div class="spacer"></div>';
  const small = clockPill(clock, cfg.clock, false);
  const big = clockPill(clock, cfg.clock, true);
  const beside = !!(cfg.clock && cfg.clock.beside);
  const clockSide = small ? side(beside ? "clock-side" : "clock-side inline", [small], true) : "";
  const ss = cfg.screensaverMode ? " ss" : "";
  return `<div class="strip${onlyWeather ? " only-weather" : ""}${ss}">${side("left", left, fold.left)}${middle}${side("right", right, fold.right)}${clockSide}${big}</div>`;
}

// src/card/tap-handler.js
function handleTap(card, target) {
  if (!target) return;
  if (target.startsWith("json:")) {
    const action = JSON.parse(target.slice(5));
    card.dispatchEvent(
      new CustomEvent("hass-action", { detail: { config: { tap_action: action }, action: "tap" }, bubbles: true, composed: true })
    );
    return;
  }
  if (target.startsWith("/")) {
    history.pushState(null, "", target);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    return;
  }
  card.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: target }, bubbles: true, composed: true }));
}

// src/card/styles.js
var STYLE = `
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

// src/display/display-mode.js
var QUERY = "(wallpanel-screensaver)";
var STOPPING = "wallpanel-screensaver-stopping";
function forkQuery() {
  try {
    const mq = window.matchMedia && window.matchMedia(QUERY);
    return mq && mq.media === QUERY ? mq : null;
  } catch (e) {
    return null;
  }
}
function screensaverOn(el) {
  const mq = forkQuery();
  if (mq) return mq.matches;
  const v = parseFloat(getComputedStyle(el).getPropertyValue("--wallpanel-screensaver"));
  return v > 0;
}
function currentMode(el, cfg) {
  if (cfg && (cfg.mode === "awake" || cfg.mode === "screensaver")) return cfg.mode;
  return screensaverOn(el) ? "screensaver" : "awake";
}
function watchMode(onChange) {
  const mq = forkQuery();
  if (!mq || !mq.addEventListener) return () => {
  };
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
function watchStopping(onStop) {
  const handler = (ev) => onStop(Number(ev && ev.detail && ev.detail.switchTime) || 0);
  window.addEventListener(STOPPING, handler);
  return () => window.removeEventListener(STOPPING, handler);
}

// src/display/mode-config.js
function modeConfig(cfg, mode) {
  const ss = cfg.screensaver || {};
  const only = ss.only || "weather";
  return {
    ...cfg,
    screensaverMode: mode === "screensaver",
    fold: { left: only === "weather", right: only !== "all" }
  };
}

// src/display/quiet-warnings.js
function quietWarnings(hass, cfg, memo = {}) {
  const q = cfg && cfg.quiet_old_warnings;
  if (!q || !cfg.weather || !passes(hass, q)) {
    memo.quiet = void 0;
    return cfg;
  }
  const since = hass.states[q.entity];
  const warning = hass.states[cfg.weather.text];
  if (!since || !warning) return cfg;
  const began = Date.parse(since.last_changed);
  const list = warning.attributes && warning.attributes[q.warnings_attribute || "warnings"];
  if (!Array.isArray(list)) {
    if (Date.parse(warning.last_changed) > began) return cfg;
    return { ...cfg, weather: void 0 };
  }
  const fresh = newWarnings(list, began, q.new_phases || ["NEW"], periodMemo(memo, began));
  if (!fresh.length) return { ...cfg, weather: void 0 };
  const text = fresh.map((w) => w.headline || w.title).filter(Boolean).join(" \u2022 ");
  return { ...cfg, weather: { ...cfg.weather, text_value: text || void 0 } };
}
function periodMemo(memo, began) {
  if (!memo.quiet || memo.quiet.began !== began) memo.quiet = { began, shown: /* @__PURE__ */ new Set() };
  return memo.quiet;
}
function newWarnings(list, began, phases, period) {
  return list.filter((w) => {
    if (!w) return false;
    const id = w.key || w.headline;
    if (id && period.shown.has(id)) return true;
    const issued = Date.parse(w.issued);
    const isNew = issued > began && (!w.phase || phases.includes(w.phase));
    if (isNew && id) period.shown.add(id);
    return isNew;
  });
}

// src/display/screensaver-reach.js
function reachMargin(cfg, mode) {
  const reach = cfg && cfg.screensaver && cfg.screensaver.reach_right;
  if (mode !== "screensaver" || !reach) return "";
  return `calc(-1 * (${String(reach)}))`;
}

// src/display/apply-reach.js
function applyReach(host, margin) {
  if (!host || !host.style) return;
  if (margin) host.style.setProperty("margin-right", margin, "important");
  else host.style.removeProperty("margin-right");
}

// src/display/mode-transition.js
var STEP_MS = 250;
var EASE = "ease-in-out";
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
var FOLDED = { width: "0px", paddingLeft: "0px", paddingRight: "0px" };
function settle(host, els, done) {
  done();
  els.forEach((el) => el && el.getAnimations && el.getAnimations().forEach((a) => a.cancel()));
  els.forEach((el) => el && el.style && (el.style.overflow = ""));
}
async function toScreensaver(host, root, reach) {
  const strip = root.querySelector(".strip");
  if (!strip) return;
  const sides = [...root.querySelectorAll(".side[data-fold]")];
  const big = root.querySelector(".big-clock");
  await Promise.all(sides.map((s) => play(s, [{ opacity: 1 }, { opacity: 0 }], STEP_MS)));
  sides.forEach((s) => s.style.overflow = "hidden");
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
async function toAwake(host, root, reach, firstMs = STEP_MS) {
  const strip = root.querySelector(".strip");
  if (!strip) return;
  const sides = [...root.querySelectorAll(".side[data-fold]")];
  const big = root.querySelector(".big-clock");
  if (big) {
    const from = getComputedStyle(big).opacity;
    await play(big, [{ opacity: from }, { opacity: 0 }], firstMs);
  }
  sides.forEach((s) => s.style.overflow = "hidden");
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

// src/display/clock-ticker.js
function startTicker(getRoot, getText, everySecond) {
  let timer = null;
  const step = everySecond ? 1e3 : 6e4;
  const tick = () => {
    const root = getRoot();
    if (root) {
      const text = getText();
      root.querySelectorAll(".clock-text").forEach((el) => {
        if (el.textContent !== text) el.textContent = text;
      });
    }
    timer = setTimeout(tick, step - Date.now() % step + 20);
  };
  timer = setTimeout(tick, step - Date.now() % step + 20);
  return () => clearTimeout(timer);
}

// src/logic/clock-format.js
function clockText(date, locale, clock) {
  const c = clock || {};
  const lang = locale && locale.language || void 0;
  const fmt = locale && locale.time_format;
  const opts = { hour: "numeric", minute: "2-digit" };
  if (c.seconds) opts.second = "2-digit";
  if (fmt === "12") opts.hour12 = true;
  if (fmt === "24") opts.hour12 = false;
  const parts = new Intl.DateTimeFormat(lang, opts).formatToParts(date);
  const keep = c.ampm ? parts : parts.filter((p) => p.type !== "dayPeriod");
  return keep.map((p) => p.value).join("").trim();
}

// src/card/strip-card.js
var REDRAW_EVERY_MS = 3e4;
var StatusStripCard = class extends HTMLElement {
  setConfig(config) {
    this._own = config || {};
    this._sig = null;
    this._memo = this._memo || {};
    this._draftState = this._draftState || {};
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    if (this._hass) this._render(true);
  }
  set hass(hass) {
    this._hass = hass;
    this._render();
    if (this._own && this._own._shared_draft && !this._isPreview()) promoteDraft(hass, this._own, this._draftState);
  }
  // True inside the card editor's preview, where the draft must stay put.
  _isPreview() {
    let n = this;
    while (n) {
      if (n.tagName && /^(HUI-DIALOG-EDIT-CARD|HUI-CARD-PREVIEW|HUI-CARD-ELEMENT-EDITOR)$/.test(n.tagName)) return true;
      n = n.parentNode || n.host;
    }
    return false;
  }
  connectedCallback() {
    this._timer = setInterval(() => this._render(true), REDRAW_EVERY_MS);
    this._stopMode = watchMode(() => {
      this._stopping = null;
      this._render(true);
    });
    this._stopStopping = watchStopping((seconds) => {
      if (this._mode !== "screensaver") return;
      this._stopping = Math.round(seconds * 1e3);
      this._render(true);
    });
    this._stopTicker = startTicker(
      () => this.shadowRoot,
      () => this._clockText(),
      !!(this._cfg && this._cfg.clock && this._cfg.clock.seconds)
    );
  }
  disconnectedCallback() {
    clearInterval(this._timer);
    if (this._stopMode) this._stopMode();
    if (this._stopStopping) this._stopStopping();
    if (this._stopTicker) this._stopTicker();
  }
  _clockText() {
    const clock = this._cfg && this._cfg.clock;
    if (!clock || !clock.show || !this._hass) return "";
    return clockText(/* @__PURE__ */ new Date(), this._hass.locale, clock);
  }
  getCardSize() {
    return 1;
  }
  getGridOptions() {
    return { columns: "full", rows: 1 };
  }
  static getConfigElement() {
    return document.createElement("status-strip-card-editor");
  }
  static getStubConfig() {
    return {};
  }
  // Animate the drawn strip into the new mode, then redraw in that mode.
  _animate(mode, cfg) {
    this._busy = true;
    const reach = cfg.screensaver && cfg.screensaver.reach_right;
    const root = this.shadowRoot;
    const run = mode === "screensaver" ? toScreensaver(this, root, reach) : toAwake(this, root, reach, this._stopping || void 0);
    run.catch(() => {
    }).then(() => {
      this._busy = false;
      this._mode = mode;
      this._render(true);
    });
  }
  _render(force) {
    const hass = this._hass;
    if (!hass || !this.shadowRoot) return;
    let cfg;
    try {
      cfg = resolveConfig(this._own);
    } catch (e) {
      cfg = this._own;
    }
    if (this._busy) return;
    const mode = this._stopping !== null && this._stopping !== void 0 ? "awake" : currentMode(this, cfg);
    const prev = this._mode;
    if (prev && prev !== mode && this.shadowRoot.querySelector(".strip")) {
      this._animate(mode, modeConfig(cfg, mode));
      return;
    }
    this._mode = mode;
    cfg = modeConfig(cfg, mode);
    applyReach(this, reachMargin(cfg, mode));
    cfg = quietWarnings(hass, cfg, this._memo);
    this._cfg = cfg;
    const room = cfg.only === "weather" ? null : pickRoom(hass, cfg, this._memo);
    const html = stripLayout(hass, cfg, room, this._clockText());
    if (!force && html === this._sig) return;
    this._sig = html;
    this.shadowRoot.innerHTML = `<style>${STYLE}</style>${html}`;
    this.shadowRoot.querySelectorAll("[data-tap]").forEach(
      (el) => el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        handleTap(this, el.dataset.tap);
      })
    );
  }
};

// src/editor/editor-styles.js
var EDITOR_STYLE = `
h3 { margin: 20px 0 4px; font-size: 16px; }
h4 { margin: 16px 0 6px; font-size: 14px; color: var(--secondary-text-color); }
.note { margin: 0 0 8px; font-size: 13px; color: var(--secondary-text-color); }
.pill { border: 1px solid var(--divider-color); border-radius: 10px; margin-bottom: 8px; overflow: hidden; }
.head { display: flex; align-items: center; gap: 8px; padding: 8px 10px; cursor: pointer; }
.head .title { flex: 1; }
.head button, .add {
  background: none; border: 1px solid var(--divider-color); border-radius: 6px; color: var(--primary-text-color);
  padding: 2px 8px; cursor: pointer; font: inherit;
}
.head button:disabled { opacity: 0.3; cursor: default; }
.add { margin-bottom: 8px; }
.pill ha-form { display: block; padding: 0 10px 10px; }
.head .sub { display: block; font-size: 12px; color: var(--secondary-text-color); }
.inner { padding: 0 10px 10px; }
.emoji { font-size: 16px; }
`;

// src/editor/pill-schema.js
var COLOUR_OPTIONS = [
  { value: "quiet", label: "Quiet (grey glass)" },
  { value: "grey", label: "Grey" },
  { value: "yellow", label: "Yellow (needs attention)" },
  { value: "green", label: "Green" },
  { value: "blue", label: "Blue" }
];
var PILL_SCHEMA = [
  { name: "entity", selector: { entity: {} } },
  {
    name: "show_when",
    selector: {
      select: {
        mode: "dropdown",
        options: [
          { value: "on", label: "Entity is on" },
          { value: "off", label: "Entity is off" },
          { value: "above_0", label: "Entity is above 0" },
          { value: "has_value", label: "Entity has any value" },
          { value: "always", label: "Always" }
        ]
      }
    }
  },
  { name: "label", selector: { text: {} } },
  {
    type: "grid",
    name: "",
    schema: [
      { name: "icon", selector: { icon: {} } },
      { name: "emoji", selector: { text: {} } }
    ]
  },
  { name: "colour", selector: { select: { mode: "dropdown", options: COLOUR_OPTIONS } } },
  {
    name: "value",
    selector: {
      select: {
        mode: "dropdown",
        options: [
          { value: "none", label: "No value" },
          { value: "state", label: "State" },
          { value: "countdown", label: "Time until (timestamp)" },
          { value: "elapsed", label: "Time since (timestamp)" }
        ]
      }
    }
  },
  {
    type: "grid",
    name: "",
    schema: [
      { name: "value_entity", selector: { entity: {} } },
      { name: "value_icon", selector: { icon: {} } }
    ]
  },
  {
    name: "tap",
    selector: {
      select: {
        mode: "dropdown",
        options: [
          { value: "more_info", label: "Open the entity" },
          { value: "entity", label: "Open another entity" },
          { value: "navigate", label: "Go to a page" },
          { value: "none", label: "Nothing" },
          { value: "custom", label: "Custom action (kept from YAML)" }
        ]
      }
    }
  },
  { name: "tap_target", selector: { text: {} } },
  { name: "extra_chips", selector: { object: {} } }
];
var PILL_LABELS = {
  entity: "Entity",
  show_when: "Show when",
  label: "Label (optional)",
  icon: "Icon",
  emoji: "or emoji",
  colour: "Colour",
  value: "Value shown",
  value_entity: "Value entity (default: the entity)",
  value_icon: "Value icon",
  tap: "On tap",
  tap_target: "Tap target (entity or /path)",
  extra_chips: "More value chips (advanced, YAML)"
};

// src/editor/pill-form-mapping.js
function pillToForm(p) {
  const s = p.show || {};
  let show_when = "has_value";
  if (!p.show) show_when = "always";
  else if (s.any || Array.isArray(s)) show_when = "advanced";
  else if (s.state === "on") show_when = "on";
  else if (s.state === "off") show_when = "off";
  else if (Number(s.above) === 0) show_when = "above_0";
  const [first, ...rest] = p.chips || [];
  let tap = "more_info";
  let tap_target = "";
  if (p.tap === false) tap = "none";
  else if (p.tap && typeof p.tap === "object") tap = "custom";
  else if (typeof p.tap === "string" && p.tap.startsWith("/")) [tap, tap_target] = ["navigate", p.tap];
  else if (typeof p.tap === "string" && p.tap !== s.entity) [tap, tap_target] = ["entity", p.tap];
  return {
    entity: s.entity || s.any && s.any[0] && s.any[0].entity || "",
    show_when,
    label: p.label || "",
    icon: p.icon || "",
    emoji: p.emoji || "",
    colour: p.colour || "quiet",
    value: first ? first.value || "state" : "none",
    value_entity: first && first.entity !== s.entity ? first.entity : "",
    value_icon: first && first.icon || "",
    tap,
    tap_target,
    extra_chips: rest.length ? rest : void 0
  };
}
function formToPill(f, old) {
  const p = {};
  const keep = (k) => old && old[k] !== void 0 && (p[k] = old[k]);
  if (f.show_when === "advanced") keep("show");
  else if (f.show_when !== "always" && f.entity) {
    p.show = { entity: f.entity };
    if (f.show_when === "on") p.show.state = "on";
    if (f.show_when === "off") p.show.state = "off";
    if (f.show_when === "above_0") p.show.above = 0;
  }
  if (f.icon) p.icon = f.icon;
  if (f.emoji) p.emoji = f.emoji;
  if (f.label) p.label = f.label;
  p.colour = f.colour || "quiet";
  ["icon_colour", "glow"].forEach(keep);
  if (f.tap === "none") p.tap = false;
  else if (f.tap === "custom" && old && typeof old.tap === "object") p.tap = old.tap;
  else if ((f.tap === "navigate" || f.tap === "entity") && f.tap_target) p.tap = f.tap_target;
  else if (f.show_when === "advanced" && old && old.tap !== void 0) p.tap = old.tap;
  const chips = [];
  if (f.value && f.value !== "none") {
    const firstOld = old && old.chips && old.chips[0] || {};
    const c = { ...firstOld, entity: f.value_entity || f.entity, value: f.value === "state" ? void 0 : f.value };
    if (f.value_icon) c.icon = f.value_icon;
    else delete c.icon;
    if (c.value === void 0) delete c.value;
    chips.push(c);
  }
  if (Array.isArray(f.extra_chips)) chips.push(...f.extra_chips);
  if (chips.length) p.chips = chips;
  return p;
}

// src/editor/pill-panel.js
function pillPanel(editor, prefix, list, p, i) {
  const key = `${prefix}${i}`;
  const box = document.createElement("div");
  box.className = "pill";
  const head = document.createElement("div");
  head.className = "head";
  const title = p.label || p.show && p.show.entity || p.emoji || p.icon || "New pill";
  head.innerHTML = `${p.emoji ? `<span class="emoji">${esc(p.emoji)}</span>` : p.icon ? `<ha-icon icon="${esc(p.icon)}"></ha-icon>` : ""}<span class="title">${esc(title)}</span>`;
  const btn = (label, fn, disabled) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.disabled = !!disabled;
    b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      fn();
    });
    head.append(b);
  };
  btn("\u2191", () => {
    [list[i - 1], list[i]] = [list[i], list[i - 1]];
    editor._sharedChanged();
  }, i === 0);
  btn("\u2193", () => {
    [list[i + 1], list[i]] = [list[i], list[i + 1]];
    editor._sharedChanged();
  }, i === list.length - 1);
  btn("\u2715", () => {
    list.splice(i, 1);
    editor._sharedChanged();
  });
  head.addEventListener("click", () => {
    editor._open[key] = !editor._open[key];
    editor._render();
  });
  box.append(head);
  if (editor._open[key]) {
    const data = pillToForm(p);
    const schema = data.show_when === "advanced" ? PILL_SCHEMA.map((s) => s.name === "show_when" ? { ...s, selector: { select: { mode: "dropdown", options: [{ value: "advanced", label: "Custom rule (kept from YAML)" }, ...s.selector.select.options] } } } : s) : PILL_SCHEMA;
    box.append(
      editor._form(schema, data, PILL_LABELS, (v) => {
        list[i] = formToPill(v, list[i]);
        const t = head.querySelector(".title");
        if (t) t.textContent = v.label || v.entity || v.emoji || v.icon || "New pill";
        editor._sharedChanged(false);
      })
    );
  }
  return box;
}

// src/editor/pill-lists.js
function pillLists(editor, root, owner, prefix) {
  for (const side2 of ["left", "right"]) {
    const h = document.createElement("h4");
    h.textContent = side2 === "left" ? "Left (informative)" : "Right (needs attention)";
    root.append(h);
    const list = owner[side2] = owner[side2] || [];
    list.forEach((p, i) => root.append(pillPanel(editor, `${prefix}-${side2}`, list, p, i)));
    const add = document.createElement("button");
    add.className = "add";
    add.textContent = "+ Add pill";
    add.addEventListener("click", () => {
      list.push({ colour: "quiet", icon: "mdi:information-outline" });
      editor._open[`${prefix}-${side2}${list.length - 1}`] = true;
      editor._sharedChanged();
    });
    root.append(add);
  }
}

// src/editor/room-panel.js
function roomPanel(editor, list, r, i) {
  const key = `room${i}`;
  const box = document.createElement("div");
  box.className = "pill";
  const head = document.createElement("div");
  head.className = "head";
  const sub = [(r.users || []).join(", "), r.pills === "own" ? "own pills" : "shared pills"].filter(Boolean).join(" \xB7 ");
  head.innerHTML = `<ha-icon icon="mdi:home-outline"></ha-icon><span class="title">${esc(r.name || r.key)}<span class="sub">${esc(sub)}</span></span>`;
  const del = document.createElement("button");
  del.textContent = "\u2715";
  del.addEventListener("click", (ev) => {
    ev.stopPropagation();
    list.splice(i, 1);
    editor._sharedChanged();
  });
  head.append(del);
  head.addEventListener("click", () => {
    editor._open[key] = !editor._open[key];
    editor._render();
  });
  box.append(head);
  if (editor._open[key]) {
    const people = Object.values(editor._hass.states).filter((s) => s.entity_id.startsWith("person.")).map((s) => s.attributes.friendly_name || s.entity_id);
    const schema = [
      { name: "name", selector: { text: {} } },
      { name: "users", selector: { select: { multiple: true, custom_value: true, options: [.../* @__PURE__ */ new Set([...people, ...r.users || []])] } } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "temperature", selector: { entity: { domain: "sensor" } } },
          { name: "humidity", selector: { entity: { domain: "sensor" } } }
        ]
      },
      {
        name: "pills",
        selector: { select: { mode: "dropdown", options: [{ value: "shared", label: "Shared pills" }, { value: "own", label: "Its own pills" }] } }
      }
    ];
    const labels = { name: "Name shown", users: "Panel logins in this room", temperature: "Temperature", humidity: "Humidity", pills: "Pills" };
    box.append(
      editor._form(schema, { name: r.name, users: r.users || [], temperature: r.temperature, humidity: r.humidity, pills: r.pills || "shared" }, labels, (v) => {
        const wasOwn = r.pills === "own";
        r.name = v.name;
        r.users = v.users || [];
        r.temperature = v.temperature;
        r.humidity = v.humidity;
        r.pills = v.pills || "shared";
        if (r.pills === "own" && !wasOwn && !r.left && !r.right) {
          r.left = JSON.parse(JSON.stringify(editor._shared.left || []));
          r.right = JSON.parse(JSON.stringify(editor._shared.right || []));
        }
        const t = head.querySelector(".title");
        if (t) t.firstChild.textContent = v.name || r.key;
        editor._sharedChanged(r.pills === "own" !== wasOwn);
      })
    );
    if (r.pills === "own") {
      const inner = document.createElement("div");
      inner.className = "inner";
      pillLists(editor, inner, r, `room${i}`);
      box.append(inner);
    }
  }
  return box;
}

// src/editor/clock-panel.js
var SCHEMA = [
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
          { value: "all", label: "Everything" }
        ]
      }
    }
  }
];
var LABELS = {
  show: "Show the time",
  seconds: "Seconds",
  ampm: "am/pm",
  size: "Screensaver clock size (CSS, default 300px)",
  opacity: "Screensaver clock opacity (default 0.8)",
  ss_only: "In the screensaver, the strip shows"
};
function clockPanel(editor, root, shared) {
  const h = document.createElement("h3");
  h.textContent = "Clock and screensaver";
  root.append(h);
  const clock = shared.clock || {};
  const data = { ...clock, ss_only: shared.screensaver && shared.screensaver.only || "weather" };
  root.append(
    editor._form(SCHEMA, data, LABELS, (v) => {
      const next = { ...clock };
      ["show", "seconds", "ampm", "size", "opacity"].forEach((k) => delete next[k]);
      ["show", "seconds", "ampm"].forEach((k) => v[k] && (next[k] = true));
      if (v.size) next.size = v.size;
      if (v.opacity !== void 0 && v.opacity !== "") next.opacity = v.opacity;
      shared.clock = next;
      shared.screensaver = { ...shared.screensaver || {}, only: v.ss_only || "weather" };
      editor._sharedChanged(false);
    })
  );
}

// src/editor/editor.js
var SHARED_KEYS = ["left", "right", "debug", "rooms", "clock", "screensaver"];
var StatusStripCardEditor = class extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = {};
  }
  setConfig(config) {
    const echo = this._lastFired && JSON.stringify(config) === this._lastFired;
    this._config = config || {};
    if (echo) return;
    if (!this._shared) {
      const ll = getLovelace();
      const key = this._config.strip || "status_strip";
      const base = ll && ll.config && ll.config[key] || {};
      this._shared = JSON.parse(JSON.stringify({ ...base, ...this._config._shared_draft || {} }));
      this._shared.rooms = roomList(this._shared);
    }
    this._render();
  }
  set hass(hass) {
    this._hass = hass;
    this.shadowRoot.querySelectorAll("ha-form").forEach((f) => f.hass = hass);
    if (!this._rendered) this._render();
  }
  _fire(config) {
    this._config = config;
    this._lastFired = JSON.stringify(config);
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }
  _sharedChanged(rerender = true) {
    const draft = {};
    SHARED_KEYS.forEach((k) => this._shared[k] !== void 0 && (draft[k] = JSON.parse(JSON.stringify(this._shared[k]))));
    this._fire({ ...this._config, _shared_draft: draft });
    if (rerender) this._render();
  }
  _form(schema, data, labels, onChange) {
    const f = document.createElement("ha-form");
    f.hass = this._hass;
    f.schema = schema;
    f.data = data;
    f.computeLabel = (s) => labels[s.name] || s.name;
    f.addEventListener("value-changed", (ev) => {
      ev.stopPropagation();
      f.data = ev.detail.value;
      onChange(ev.detail.value);
    });
    return f;
  }
  _render() {
    if (!this._hass || !this._config) return;
    this._rendered = true;
    const root = this.shadowRoot;
    root.innerHTML = `<style>${EDITOR_STYLE}</style>`;
    const rooms = (this._shared.rooms || []).map((r) => ({ value: r.key, label: r.name || r.key }));
    const cardSchema = [
      { name: "room", selector: rooms.length ? { select: { mode: "dropdown", options: rooms } } : { text: {} } },
      { name: "only", selector: { select: { mode: "dropdown", options: [{ value: "weather", label: "Weather warning only" }, { value: "left", label: "Left side and weather (no alerts)" }] } } },
      { name: "mode", selector: { select: { mode: "dropdown", options: [{ value: "awake", label: "Always awake look" }, { value: "screensaver", label: "Always screensaver look (big clock)" }] } } }
    ];
    const h1 = document.createElement("h3");
    h1.textContent = "This card";
    root.append(h1);
    root.append(
      this._form(
        cardSchema,
        { room: this._config.room, only: this._config.only, mode: this._config.mode },
        { room: "Room (for logins that aren't a panel)", only: "Show (empty = full strip)", mode: "Look (empty = follow the screensaver)" },
        (v) => {
          const c = { ...this._config };
          ["room", "only", "mode"].forEach((k) => v[k] ? c[k] = v[k] : delete c[k]);
          this._fire(c);
        }
      )
    );
    clockPanel(this, root, this._shared);
    const h2 = document.createElement("h3");
    h2.textContent = "Pills on every strip";
    root.append(h2);
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = "Changes here apply to all strips on this dashboard once you save this card.";
    root.append(note);
    root.append(
      this._form(
        [{ name: "debug", selector: { boolean: {} } }],
        { debug: !!this._shared.debug },
        { debug: "Debug: show every pill on every strip" },
        (v) => {
          this._shared.debug = !!v.debug;
          this._sharedChanged(false);
        }
      )
    );
    pillLists(this, root, this._shared, "shared");
    const h3 = document.createElement("h3");
    h3.textContent = "Rooms";
    root.append(h3);
    const rnote = document.createElement("p");
    rnote.className = "note";
    rnote.textContent = "Which panel logins belong to each room, what the room pill shows, and whether the room uses the pills above or its own.";
    root.append(rnote);
    const roomsList = this._shared.rooms;
    roomsList.forEach((r, i) => root.append(roomPanel(this, roomsList, r, i)));
    const addRoom = document.createElement("button");
    addRoom.className = "add";
    addRoom.textContent = "+ Add room";
    addRoom.addEventListener("click", () => {
      roomsList.push({ key: `room_${roomsList.length + 1}`, name: "New room", users: [], pills: "shared" });
      this._open[`room${roomsList.length - 1}`] = true;
      this._sharedChanged();
    });
    root.append(addRoom);
  }
};

// src/main.js
if (!customElements.get("status-strip-card-editor")) {
  customElements.define("status-strip-card-editor", StatusStripCardEditor);
}
if (!customElements.get("status-strip-card")) {
  customElements.define("status-strip-card", StatusStripCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "status-strip-card",
    name: "Status strip",
    description: "A row of status pills driven by entities, for wall panels."
  });
  console.info(`%c STATUS-STRIP-CARD %c ${VERSION} `, "background:#43a047;color:#fff", "");
}

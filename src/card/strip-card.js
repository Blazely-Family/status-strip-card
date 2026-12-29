/*
 * strip-card: the <status-strip-card> element. Wiring only: it resolves the
 * config, picks the room, asks strip-layout for the HTML, draws it, and hooks
 * up taps. It redraws when hass changes (only if the HTML changed), every
 * 30 s (so countdowns tick) and when the display mode changes (awake /
 * screensaver, see display/; the change itself is animated on the drawn
 * strip by display/mode-transition.js); a warning from before a quiet period stays
 * hidden (display/quiet-warnings.js). The clock text is kept current by the ticker.
 * In: setConfig(card config), hass. Out: the drawn strip in its shadow root.
 */
import { resolveConfig } from "../config/shared-config.js";
import { pickRoom } from "../config/room-picker.js";
import { promoteDraft } from "../config/draft-promoter.js";
import { stripLayout } from "./strip-layout.js";
import { handleTap } from "./tap-handler.js";
import { STYLE } from "./styles.js";
import { currentMode, watchMode, watchStopping } from "../display/display-mode.js";
import { modeConfig } from "../display/mode-config.js";
import { quietWarnings } from "../display/quiet-warnings.js";
import { reachMargin } from "../display/screensaver-reach.js";
import { applyReach } from "../display/apply-reach.js";
import { toScreensaver, toAwake } from "../display/mode-transition.js";
import { startTicker } from "../display/clock-ticker.js";
import { clockText } from "../logic/clock-format.js";

const REDRAW_EVERY_MS = 30000;

export class StatusStripCard extends HTMLElement {
  setConfig(config) {
    this._own = config || {};
    this._sig = null;
    this._memo = this._memo || {};
    this._draftState = this._draftState || {};
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    // Redraw straight away on a config change (e.g. the editor's preview).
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
    // The screensaver has started to close: begin the exit now, timed to its fade.
    this._stopStopping = watchStopping((seconds) => {
      if (this._mode !== "screensaver") return;
      this._stopping = Math.round(seconds * 1000);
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
    return clockText(new Date(), this._hass.locale, clock);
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
    const run = mode === "screensaver" ? toScreensaver(this, root, reach) : toAwake(this, root, reach, this._stopping || undefined);
    run.catch(() => {}).then(() => {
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
    if (this._busy) return; // a mode change is animating; redraw when it ends
    const mode = this._stopping !== null && this._stopping !== undefined ? "awake" : currentMode(this, cfg);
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
    this.shadowRoot.querySelectorAll("[data-tap]").forEach((el) =>
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        handleTap(this, el.dataset.tap);
      })
    );
  }
}

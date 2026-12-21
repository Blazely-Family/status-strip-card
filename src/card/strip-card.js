/*
 * strip-card: the <status-strip-card> element. Wiring only: it resolves the
 * config, picks the room, asks strip-layout for the HTML, draws it, and hooks
 * up taps. It redraws when hass changes (only if the HTML changed) and every
 * 30 s (so countdowns tick).
 * In: setConfig(card config), hass. Out: the drawn strip in its shadow root.
 */
import { resolveConfig } from "../config/shared-config.js";
import { pickRoom } from "../config/room-picker.js";
import { promoteDraft } from "../config/draft-promoter.js";
import { stripLayout } from "./strip-layout.js";
import { handleTap } from "./tap-handler.js";
import { STYLE } from "./styles.js";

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
  }

  disconnectedCallback() {
    clearInterval(this._timer);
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

  _render(force) {
    const hass = this._hass;
    if (!hass || !this.shadowRoot) return;
    let cfg;
    try {
      cfg = resolveConfig(this._own);
    } catch (e) {
      cfg = this._own;
    }
    const room = cfg.only === "weather" ? null : pickRoom(hass, cfg, this._memo);
    const html = stripLayout(hass, cfg, room);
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

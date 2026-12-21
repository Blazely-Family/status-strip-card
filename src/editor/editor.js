/*
 * editor: the card's visual editor (<status-strip-card-editor>). Wiring only:
 * it builds the "This card", "Pills on every strip" and "Rooms" sections from
 * the panel modules, and turns their edits into config changes. Edits to the
 * shared pills ride on this card as `_shared_draft` (see draft-promoter.js).
 * In: setConfig(card config), hass. Out: `config-changed` events to HA.
 */
import { getLovelace } from "../shared/lovelace.js";
import { roomList } from "../config/room-list.js";
import { EDITOR_STYLE } from "./editor-styles.js";
import { pillLists } from "./pill-lists.js";
import { roomPanel } from "./room-panel.js";
import { clockPanel } from "./clock-panel.js";

// The shared-block keys the editor can change.
const SHARED_KEYS = ["left", "right", "debug", "rooms", "clock", "screensaver"];

export class StatusStripCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._open = {};
  }

  setConfig(config) {
    // HA hands our own change straight back; re-rendering then would steal
    // focus from the field being typed in.
    const echo = this._lastFired && JSON.stringify(config) === this._lastFired;
    this._config = config || {};
    if (echo) return;
    if (!this._shared) {
      const ll = getLovelace();
      const key = this._config.strip || "status_strip";
      const base = (ll && ll.config && ll.config[key]) || {};
      this._shared = JSON.parse(JSON.stringify({ ...base, ...(this._config._shared_draft || {}) }));
      this._shared.rooms = roomList(this._shared);
    }
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this.shadowRoot.querySelectorAll("ha-form").forEach((f) => (f.hass = hass));
    if (!this._rendered) this._render();
  }

  _fire(config) {
    this._config = config;
    this._lastFired = JSON.stringify(config);
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
  }

  _sharedChanged(rerender = true) {
    const draft = {};
    SHARED_KEYS.forEach((k) => this._shared[k] !== undefined && (draft[k] = JSON.parse(JSON.stringify(this._shared[k]))));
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

    // This card.
    const rooms = (this._shared.rooms || []).map((r) => ({ value: r.key, label: r.name || r.key }));
    const cardSchema = [
      { name: "room", selector: rooms.length ? { select: { mode: "dropdown", options: rooms } } : { text: {} } },
      { name: "only", selector: { select: { mode: "dropdown", options: [{ value: "weather", label: "Weather warning only" }, { value: "left", label: "Left side and weather (no alerts)" }] } } },
      { name: "mode", selector: { select: { mode: "dropdown", options: [{ value: "awake", label: "Always awake look" }, { value: "screensaver", label: "Always screensaver look (big clock)" }] } } },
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
          ["room", "only", "mode"].forEach((k) => (v[k] ? (c[k] = v[k]) : delete c[k]));
          this._fire(c);
        }
      )
    );

    // Clock and screensaver (shared).
    clockPanel(this, root, this._shared);

    // Shared pills.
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

    // Rooms.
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
}

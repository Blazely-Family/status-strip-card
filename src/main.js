/*
 * status-strip-card: a row of status pills for Home Assistant wall panels.
 *
 * The card holds no house logic. Each pill shows or hides on one entity's
 * state and displays entity states, countdowns or elapsed times; the rules
 * behind those entities live in Home Assistant helpers. The pill list is
 * normally written once at the top level of the dashboard config (key
 * `status_strip`) and shared by every card; a card's own keys override it.
 * See README.md for the config reference and the code layout.
 *
 * This file is the entry point: it only registers the card and its editor.
 */
import { VERSION } from "./shared/version.js";
import { StatusStripCard } from "./card/strip-card.js";
import { StatusStripCardEditor } from "./editor/editor.js";

if (!customElements.get("status-strip-card-editor")) {
  customElements.define("status-strip-card-editor", StatusStripCardEditor);
}

if (!customElements.get("status-strip-card")) {
  customElements.define("status-strip-card", StatusStripCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "status-strip-card",
    name: "Status strip",
    description: "A row of status pills driven by entities, for wall panels.",
  });
  console.info(`%c STATUS-STRIP-CARD %c ${VERSION} `, "background:#43a047;color:#fff", "");
}

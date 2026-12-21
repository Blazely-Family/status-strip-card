/*
 * lovelace: finds the dashboard (Lovelace) object on the page, so the card can
 * read the shared `status_strip` block from the dashboard config.
 * In: nothing (reads the page). Out: the hui-root lovelace object, or null.
 */
export function getLovelace() {
  let root = document.querySelector("home-assistant");
  root = root && root.shadowRoot;
  root = root && root.querySelector("home-assistant-main");
  root = root && root.shadowRoot;
  root = root && root.querySelector("ha-drawer partial-panel-resolver, app-drawer-layout partial-panel-resolver");
  root = (root && root.shadowRoot) || root;
  root = root && root.querySelector("ha-panel-lovelace");
  root = root && root.shadowRoot;
  root = root && root.querySelector("hui-root");
  return (root && root.lovelace) || null;
}

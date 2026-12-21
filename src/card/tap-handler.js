/*
 * tap-handler: what happens when a pill or chip is tapped.
 * In: the card element (events are sent from it) and the tap target:
 *     "json:{...}" = a full HA action, handed to HA's own action handler;
 *     "/path" = go to that dashboard page; anything else = an entity id,
 *     whose more-info dialog opens.
 * Out: nothing (fires the matching HA event).
 */
export function handleTap(card, target) {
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

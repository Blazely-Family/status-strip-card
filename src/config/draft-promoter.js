/*
 * draft-promoter: moves a shared-pill edit from a card into the dashboard.
 * Why: HA's card dialog saves the whole dashboard from the copy it took when
 * it opened, so the editor can't write the shared block itself without being
 * overwritten. Instead it saves the edit on the card as `_shared_draft`; once
 * that card is live (not in edit mode, admin user), this moves the draft into
 * the shared block and saves the dashboard.
 * In: hass, the card's own config, and a `state` object ({ promoting }) kept
 *     per card so two saves never overlap.
 * Out: nothing (saves the dashboard config through HA's websocket API).
 */
import { getLovelace } from "../shared/lovelace.js";

export async function promoteDraft(hass, ownConfig, state) {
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
    config[key] = { ...(config[key] || {}), ...draft };
    await hass.callWS({ type: "lovelace/config/save", url_path: urlPath, config });
  } catch (e) {
    console.warn("status-strip-card: could not save the shared pill list", e);
  } finally {
    state.promoting = false;
  }
}

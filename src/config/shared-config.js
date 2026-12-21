/*
 * shared-config: builds the config a strip draws from.
 * In: the card's own config. Reads the dashboard's shared block (key
 *     `status_strip`, or the card's `strip:`), plus any `_shared_draft` the
 *     editor left on the card (see draft-promoter.js).
 * Out: shared block + card keys merged (the card wins); `debug` is on when
 *     either turns it on.
 */
import { getLovelace } from "../shared/lovelace.js";

export function resolveConfig(ownConfig) {
  const key = ownConfig.strip || "status_strip";
  const ll = getLovelace();
  let shared = (ll && ll.config && ll.config[key]) || {};
  // A shared-pill edit made in the card editor rides on the card as
  // `_shared_draft` until it is moved into the dashboard.
  if (ownConfig._shared_draft) shared = { ...shared, ...ownConfig._shared_draft };
  const own = { ...ownConfig };
  delete own._shared_draft;
  return { ...shared, ...own, debug: !!(shared.debug || own.debug) };
}

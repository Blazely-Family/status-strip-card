/*
 * room-picker: decides which room a strip shows.
 * In: hass, the merged config, and a `memo` object kept per card (so the
 *     "login isn't in any room" note is logged once).
 * Out: the room object, or null.
 * Order: 1. the logged-in user belongs to a room (by name or user id, any
 * case); 2. the card names a room (the room's own view), which is also
 * remembered for this browser, so 3. shared views (Calendar, Cameras) keep
 * showing the room this panel last displayed.
 */
import { roomList } from "./room-list.js";

const STORAGE_KEY = "status-strip-card:room";

export function pickRoom(hass, cfg, memo) {
  const rooms = roomList(cfg);
  const norm = (s) => String(s || "").trim().toLowerCase();
  const who = [hass.user && hass.user.name, hass.user && hass.user.id].map(norm).filter(Boolean);
  const byUser = rooms.find((x) => (x.users || []).some((u) => who.includes(norm(u))));
  const byCard = rooms.find((x) => x.key === cfg.room);
  if (byCard) {
    try {
      localStorage.setItem(STORAGE_KEY, byCard.key);
    } catch (e) {
      /* storage unavailable */
    }
  }
  let remembered = null;
  try {
    remembered = rooms.find((x) => x.key === localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    /* storage unavailable */
  }
  if (!byUser && rooms.length && !memo.loggedUser) {
    memo.loggedUser = true;
    console.info(`status-strip-card: login "${hass.user && hass.user.name}" (${hass.user && hass.user.id}) isn't in any room's users`);
  }
  const r = byUser || byCard || remembered || (cfg.debug ? rooms[0] : null);
  return r || null;
}

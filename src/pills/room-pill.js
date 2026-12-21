/*
 * room-pill: the room's pill: its name, then temperature and humidity chips.
 * In: hass, and a room { name, temperature, humidity } (entity ids).
 * Out: an HTML string. A chip is left out while its sensor has no number.
 */
import { EMPTY } from "../shared/empty-states.js";
import { esc } from "../shared/escape-html.js";

export function roomPill(hass, room) {
  const chips = [];
  const t = hass.states[room.temperature];
  const h = hass.states[room.humidity];
  if (t && !EMPTY.includes(t.state) && !Number.isNaN(Number(t.state))) {
    chips.push(`<div class="chip grey tap" data-tap="${esc(room.temperature)}"><ha-icon icon="mdi:thermometer" class="temp"></ha-icon><span>${Number(t.state).toFixed(1)}°</span></div>`);
  }
  if (h && !EMPTY.includes(h.state) && !Number.isNaN(Number(h.state))) {
    chips.push(`<div class="chip grey tap" data-tap="${esc(room.humidity)}"><ha-icon icon="mdi:water-percent" class="hum"></ha-icon><span>${Math.round(Number(h.state))}%</span></div>`);
  }
  return `<div class="pill room"><span class="name">${esc(room.name)}</span>${chips.join("")}</div>`;
}

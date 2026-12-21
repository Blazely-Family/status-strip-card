/*
 * room-list: reads the configured rooms into one list shape.
 * In: the merged strip config. Rooms are either a list
 *     ({ key, name, users, temperature, humidity, pills, left, right }) or the
 *     older shape (`rooms` as user -> key, plus `room_names`).
 * Out: a list of room objects in the list shape.
 */
export function roomList(cfg) {
  if (Array.isArray(cfg.rooms)) return cfg.rooms.filter((r) => r && r.key);
  const names = cfg.room_names || {};
  const map = cfg.rooms || {};
  const keys = [...new Set([...Object.keys(names), ...Object.values(map)])];
  return keys.map((key) => ({
    key,
    name: names[key] || key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    users: Object.keys(map).filter((u) => map[u] === key),
    temperature: (cfg.room_temperature || "sensor.{room}_average_temperature").replace("{room}", key),
    humidity: (cfg.room_humidity || "sensor.{room}_average_humidity").replace("{room}", key),
    pills: "shared",
  }));
}

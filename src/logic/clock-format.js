/*
 * clock-format: turns a moment into the clock's text, following the HA
 * user's language and 12/24-hour setting.
 * In: date (a Date), locale (hass.locale: { language, time_format }), and the
 *     clock config ({ seconds?: bool, ampm?: bool }). time_format "12"/"24"
 *     forces the hour cycle; "language"/"system"/missing follows the language.
 *     `ampm: false` (the default) drops the am/pm marker in 12-hour time.
 * Out: the time as a string, e.g. "8:05" or "20:05".
 */
export function clockText(date, locale, clock) {
  const c = clock || {};
  const lang = (locale && locale.language) || undefined;
  const fmt = locale && locale.time_format;
  const opts = { hour: "numeric", minute: "2-digit" };
  if (c.seconds) opts.second = "2-digit";
  if (fmt === "12") opts.hour12 = true;
  if (fmt === "24") opts.hour12 = false;
  const parts = new Intl.DateTimeFormat(lang, opts).formatToParts(date);
  const keep = c.ampm ? parts : parts.filter((p) => p.type !== "dayPeriod");
  return keep.map((p) => p.value).join("").trim();
}

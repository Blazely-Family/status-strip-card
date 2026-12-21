/*
 * duration: formats a number of minutes the way every chip shows time.
 * In: minutes (number, negatives count as 0). Out: "45m", "2h 5m" or "3d 4h".
 */
export function duration(minutes) {
  const m = Math.max(0, Math.floor(minutes));
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`;
  return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`;
}

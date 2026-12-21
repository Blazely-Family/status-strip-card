/*
 * escape-html: makes any value safe to put inside HTML text or an attribute.
 * In: any value. Out: a string with & < > " ' escaped.
 */
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

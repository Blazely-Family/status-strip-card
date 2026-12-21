/*
 * pill-form-mapping: converts a pill's config into the editor's flat form
 * data, and back. Anything the form can't express (an `any` show rule, extra
 * chips, a custom tap action) is kept as it was.
 * In/Out: pillToForm(pill) -> form data; formToPill(formData, oldPill) -> pill.
 */
export function pillToForm(p) {
  const s = p.show || {};
  let show_when = "has_value";
  if (!p.show) show_when = "always";
  else if (s.any || Array.isArray(s)) show_when = "advanced";
  else if (s.state === "on") show_when = "on";
  else if (s.state === "off") show_when = "off";
  else if (Number(s.above) === 0) show_when = "above_0";
  const [first, ...rest] = p.chips || [];
  let tap = "more_info";
  let tap_target = "";
  if (p.tap === false) tap = "none";
  else if (p.tap && typeof p.tap === "object") tap = "custom";
  else if (typeof p.tap === "string" && p.tap.startsWith("/")) [tap, tap_target] = ["navigate", p.tap];
  else if (typeof p.tap === "string" && p.tap !== s.entity) [tap, tap_target] = ["entity", p.tap];
  return {
    entity: s.entity || (s.any && s.any[0] && s.any[0].entity) || "",
    show_when,
    label: p.label || "",
    icon: p.icon || "",
    emoji: p.emoji || "",
    colour: p.colour || "quiet",
    value: first ? first.value || "state" : "none",
    value_entity: first && first.entity !== s.entity ? first.entity : "",
    value_icon: (first && first.icon) || "",
    tap,
    tap_target,
    extra_chips: rest.length ? rest : undefined,
  };
}

export function formToPill(f, old) {
  const p = {};
  const keep = (k) => old && old[k] !== undefined && (p[k] = old[k]);
  if (f.show_when === "advanced") keep("show");
  else if (f.show_when !== "always" && f.entity) {
    p.show = { entity: f.entity };
    if (f.show_when === "on") p.show.state = "on";
    if (f.show_when === "off") p.show.state = "off";
    if (f.show_when === "above_0") p.show.above = 0;
  }
  if (f.icon) p.icon = f.icon;
  if (f.emoji) p.emoji = f.emoji;
  if (f.label) p.label = f.label;
  p.colour = f.colour || "quiet";
  ["icon_colour", "glow"].forEach(keep);
  if (f.tap === "none") p.tap = false;
  else if (f.tap === "custom" && old && typeof old.tap === "object") p.tap = old.tap;
  else if ((f.tap === "navigate" || f.tap === "entity") && f.tap_target) p.tap = f.tap_target;
  else if (f.show_when === "advanced" && old && old.tap !== undefined) p.tap = old.tap;
  const chips = [];
  if (f.value && f.value !== "none") {
    const firstOld = (old && old.chips && old.chips[0]) || {};
    const c = { ...firstOld, entity: f.value_entity || f.entity, value: f.value === "state" ? undefined : f.value };
    if (f.value_icon) c.icon = f.value_icon;
    else delete c.icon;
    if (c.value === undefined) delete c.value;
    chips.push(c);
  }
  if (Array.isArray(f.extra_chips)) chips.push(...f.extra_chips);
  if (chips.length) p.chips = chips;
  return p;
}

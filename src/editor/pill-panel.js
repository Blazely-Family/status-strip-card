/*
 * pill-panel: one collapsible pill in the editor: a header (icon, title,
 * up / down / delete buttons) and, when open, the pill's form.
 * In: the editor (for its open/closed state, form builder and change hook),
 *     the panel's key prefix, the pill list, the pill and its index.
 * Out: the panel element. Edits write straight back into the list.
 */
import { esc } from "../shared/escape-html.js";
import { PILL_SCHEMA, PILL_LABELS } from "./pill-schema.js";
import { pillToForm, formToPill } from "./pill-form-mapping.js";

export function pillPanel(editor, prefix, list, p, i) {
  const key = `${prefix}${i}`;
  const box = document.createElement("div");
  box.className = "pill";
  const head = document.createElement("div");
  head.className = "head";
  const title = p.label || (p.show && p.show.entity) || p.emoji || p.icon || "New pill";
  head.innerHTML = `${p.emoji ? `<span class="emoji">${esc(p.emoji)}</span>` : p.icon ? `<ha-icon icon="${esc(p.icon)}"></ha-icon>` : ""}<span class="title">${esc(title)}</span>`;
  const btn = (label, fn, disabled) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.disabled = !!disabled;
    b.addEventListener("click", (ev) => {
      ev.stopPropagation();
      fn();
    });
    head.append(b);
  };
  btn("↑", () => {
    [list[i - 1], list[i]] = [list[i], list[i - 1]];
    editor._sharedChanged();
  }, i === 0);
  btn("↓", () => {
    [list[i + 1], list[i]] = [list[i], list[i + 1]];
    editor._sharedChanged();
  }, i === list.length - 1);
  btn("✕", () => {
    list.splice(i, 1);
    editor._sharedChanged();
  });
  head.addEventListener("click", () => {
    editor._open[key] = !editor._open[key];
    editor._render();
  });
  box.append(head);
  if (editor._open[key]) {
    const data = pillToForm(p);
    const schema = data.show_when === "advanced"
      ? PILL_SCHEMA.map((s) => s.name === "show_when"
          ? { ...s, selector: { select: { mode: "dropdown", options: [{ value: "advanced", label: "Custom rule (kept from YAML)" }, ...s.selector.select.options] } } }
          : s)
      : PILL_SCHEMA;
    box.append(
      editor._form(schema, data, PILL_LABELS, (v) => {
        list[i] = formToPill(v, list[i]);
        const t = head.querySelector(".title");
        if (t) t.textContent = v.label || v.entity || v.emoji || v.icon || "New pill";
        editor._sharedChanged(false);
      })
    );
  }
  return box;
}

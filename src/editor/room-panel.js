/*
 * room-panel: one collapsible room in the editor: a header (name, logins,
 * shared/own pills, delete) and, when open, the room's form plus its own pill
 * lists if it uses its own pills.
 * In: the editor, the room list, the room and its index.
 * Out: the panel element. Edits write straight back into the room.
 */
import { esc } from "../shared/escape-html.js";
import { pillLists } from "./pill-lists.js";

export function roomPanel(editor, list, r, i) {
  const key = `room${i}`;
  const box = document.createElement("div");
  box.className = "pill";
  const head = document.createElement("div");
  head.className = "head";
  const sub = [(r.users || []).join(", "), r.pills === "own" ? "own pills" : "shared pills"].filter(Boolean).join(" · ");
  head.innerHTML = `<ha-icon icon="mdi:home-outline"></ha-icon><span class="title">${esc(r.name || r.key)}<span class="sub">${esc(sub)}</span></span>`;
  const del = document.createElement("button");
  del.textContent = "✕";
  del.addEventListener("click", (ev) => {
    ev.stopPropagation();
    list.splice(i, 1);
    editor._sharedChanged();
  });
  head.append(del);
  head.addEventListener("click", () => {
    editor._open[key] = !editor._open[key];
    editor._render();
  });
  box.append(head);
  if (editor._open[key]) {
    const people = Object.values(editor._hass.states)
      .filter((s) => s.entity_id.startsWith("person."))
      .map((s) => s.attributes.friendly_name || s.entity_id);
    const schema = [
      { name: "name", selector: { text: {} } },
      { name: "users", selector: { select: { multiple: true, custom_value: true, options: [...new Set([...people, ...(r.users || [])])] } } },
      {
        type: "grid",
        name: "",
        schema: [
          { name: "temperature", selector: { entity: { domain: "sensor" } } },
          { name: "humidity", selector: { entity: { domain: "sensor" } } },
        ],
      },
      {
        name: "pills",
        selector: { select: { mode: "dropdown", options: [{ value: "shared", label: "Shared pills" }, { value: "own", label: "Its own pills" }] } },
      },
    ];
    const labels = { name: "Name shown", users: "Panel logins in this room", temperature: "Temperature", humidity: "Humidity", pills: "Pills" };
    box.append(
      editor._form(schema, { name: r.name, users: r.users || [], temperature: r.temperature, humidity: r.humidity, pills: r.pills || "shared" }, labels, (v) => {
        const wasOwn = r.pills === "own";
        r.name = v.name;
        r.users = v.users || [];
        r.temperature = v.temperature;
        r.humidity = v.humidity;
        r.pills = v.pills || "shared";
        // Going to own pills starts from a copy of the shared ones.
        if (r.pills === "own" && !wasOwn && !r.left && !r.right) {
          r.left = JSON.parse(JSON.stringify(editor._shared.left || []));
          r.right = JSON.parse(JSON.stringify(editor._shared.right || []));
        }
        const t = head.querySelector(".title");
        if (t) t.firstChild.textContent = v.name || r.key;
        editor._sharedChanged((r.pills === "own") !== wasOwn);
      })
    );
    if (r.pills === "own") {
      const inner = document.createElement("div");
      inner.className = "inner";
      pillLists(editor, inner, r, `room${i}`);
      box.append(inner);
    }
  }
  return box;
}

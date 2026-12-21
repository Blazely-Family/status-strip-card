/*
 * pill-lists: the editor's "Left" and "Right" pill lists for one owner (the
 * shared block or a room with its own pills), each with an "+ Add pill" button.
 * In: the editor, the element to append to, the owner object, a key prefix.
 * Out: nothing (appends to root; creates owner.left / owner.right if missing).
 */
import { pillPanel } from "./pill-panel.js";

export function pillLists(editor, root, owner, prefix) {
  for (const side of ["left", "right"]) {
    const h = document.createElement("h4");
    h.textContent = side === "left" ? "Left (informative)" : "Right (needs attention)";
    root.append(h);
    const list = (owner[side] = owner[side] || []);
    list.forEach((p, i) => root.append(pillPanel(editor, `${prefix}-${side}`, list, p, i)));
    const add = document.createElement("button");
    add.className = "add";
    add.textContent = "+ Add pill";
    add.addEventListener("click", () => {
      list.push({ colour: "quiet", icon: "mdi:information-outline" });
      editor._open[`${prefix}-${side}${list.length - 1}`] = true;
      editor._sharedChanged();
    });
    root.append(add);
  }
}

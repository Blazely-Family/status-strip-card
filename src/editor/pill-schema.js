/*
 * pill-schema: the form the editor shows for one pill: its fields, their
 * pickers, and their labels.
 * Out: COLOUR_OPTIONS, PILL_SCHEMA (ha-form schema), PILL_LABELS.
 */
export const COLOUR_OPTIONS = [
  { value: "quiet", label: "Quiet (grey glass)" },
  { value: "grey", label: "Grey" },
  { value: "yellow", label: "Yellow (needs attention)" },
  { value: "green", label: "Green" },
  { value: "blue", label: "Blue" },
];

export const PILL_SCHEMA = [
  { name: "entity", selector: { entity: {} } },
  {
    name: "show_when",
    selector: {
      select: {
        mode: "dropdown",
        options: [
          { value: "on", label: "Entity is on" },
          { value: "off", label: "Entity is off" },
          { value: "above_0", label: "Entity is above 0" },
          { value: "has_value", label: "Entity has any value" },
          { value: "always", label: "Always" },
        ],
      },
    },
  },
  { name: "label", selector: { text: {} } },
  {
    type: "grid",
    name: "",
    schema: [
      { name: "icon", selector: { icon: {} } },
      { name: "emoji", selector: { text: {} } },
    ],
  },
  { name: "colour", selector: { select: { mode: "dropdown", options: COLOUR_OPTIONS } } },
  {
    name: "value",
    selector: {
      select: {
        mode: "dropdown",
        options: [
          { value: "none", label: "No value" },
          { value: "state", label: "State" },
          { value: "countdown", label: "Time until (timestamp)" },
          { value: "elapsed", label: "Time since (timestamp)" },
        ],
      },
    },
  },
  {
    type: "grid",
    name: "",
    schema: [
      { name: "value_entity", selector: { entity: {} } },
      { name: "value_icon", selector: { icon: {} } },
    ],
  },
  {
    name: "tap",
    selector: {
      select: {
        mode: "dropdown",
        options: [
          { value: "more_info", label: "Open the entity" },
          { value: "entity", label: "Open another entity" },
          { value: "navigate", label: "Go to a page" },
          { value: "none", label: "Nothing" },
          { value: "custom", label: "Custom action (kept from YAML)" },
        ],
      },
    },
  },
  { name: "tap_target", selector: { text: {} } },
  { name: "extra_chips", selector: { object: {} } },
];

export const PILL_LABELS = {
  entity: "Entity",
  show_when: "Show when",
  label: "Label (optional)",
  icon: "Icon",
  emoji: "or emoji",
  colour: "Colour",
  value: "Value shown",
  value_entity: "Value entity (default: the entity)",
  value_icon: "Value icon",
  tap: "On tap",
  tap_target: "Tap target (entity or /path)",
  extra_chips: "More value chips (advanced, YAML)",
};

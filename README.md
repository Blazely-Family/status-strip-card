# Status Strip Card

A row of status pills for Home Assistant wall panels: informative pills on the
left, a weather warning bar filling the middle, actionable alerts on the right.

The card holds no house logic. Each pill shows or hides on one entity's state
and displays entity states, countdowns or elapsed times. The rules behind those
entities (tariff periods, what counts as "open", room averages) belong in Home
Assistant helpers, where they can be changed without touching code.

## Install

HACS (or the Marketplace) → custom repositories → add this repository's URL as a
**Dashboard** repository, then download it. HACS registers the dashboard
resource.

## Config

Write the pill list once at the top level of the dashboard (raw configuration
editor) under `status_strip`; every card on that dashboard reads it. Anything
set on a card overrides the shared block.

```yaml
status_strip:
  # Room pill: logged-in user -> room key. A card's own `room:` is the fallback.
  rooms:
    Example Panel: living_room
  room_names:
    living_room: Living Room
  room_temperature: sensor.{room}_average_temperature   # default
  room_humidity: sensor.{room}_average_humidity         # default
  # The time at the right end of the strip. In a WallPanel screensaver the
  # strip folds down to the weather bar and shows the time large under its right end.
  clock:
    show: true
    seconds: false       # default
    ampm: false          # default: no am/pm in 12-hour time
    size: 300px          # screensaver clock font size; the digits are ~0.74 of it and start at the top of the box
    opacity: 0.8         # screensaver clock opacity
    beside:              # optional: clock outside the strip's right end,
      width: 86px        #   e.g. over a side navbar the strip leaves room for
      gap: 14px
  screensaver:
    only: weather        # weather (default) | left | all
    reach_right: 100px   # optional: stretch this far past the right edge in the screensaver
                         #   (e.g. over a side navbar it hides); the rest of the page doesn't move
  weather:
    show: { entity: binary_sensor.example_warning_active, state: "on" }
    text: sensor.example_warning_text
  left:
    - show: { entity: binary_sensor.example_peak, state: "off" }
      icon: mdi:flash
      colour: green
      tap: false
      chips:
        - { entity: sensor.example_peak_next_change, value: countdown, icon: mdi:timer-sand }
  right:
    - show: { entity: sensor.example_offline_count, above: 0 }
      icon: mdi:access-point-network-off
      label: Offline
      colour: yellow
      tap: group.example_offline
      chips:
        - { entity: sensor.example_offline_count }
```

Each card:

```yaml
type: custom:status-strip-card
room: living_room      # optional
only: weather          # optional: just the weather bar ("left": left pills + weather, no alerts)
strip: status_strip    # optional: name of the shared block
mode: screensaver      # optional: pin the look (awake | screensaver), e.g. a night view
quiet_old_warnings:    # optional: while this show test passes (e.g. the panel is in night mode),
  entity: sensor.example_panel_mode   # a weather warning that was already up when it began stays
  state: night                        # hidden; one first issued after that still shows
  # warnings_attribute: warnings      # optional: list of warnings on the text entity
  # new_phases: [NEW]                 # optional: phases that count as a new warning
debug: true            # optional: show every pill with sample values
```

### Quiet warnings at night

With `quiet_old_warnings`, the weather bar stays hidden during the quiet period
unless a warning arrives that is new since it began. When the warning text
entity carries a list of warnings (each with `key`, `issued`, `phase` and
`headline`), a warning is new when it was issued after the period began and
its phase is in `new_phases` (default `NEW`). A renewal or update of an older
warning, or one of several warnings expiring, doesn't bring the bar back. The
bar shows only the new warnings' headlines, and a warning that has shown keeps
showing until the period ends. Without such a list, the card falls back to
the text entity's last change.

### Screensaver transition

The strip is one set of elements in both modes; only its width changes. The
pill groups that the screensaver hides fold to nothing instead of being
redrawn, so the weather bar stays the same bar.

- Into the screensaver: the hidden pills fade out, the bar widens (folding
  those groups away and reaching right), then the big clock fades in.
- Out of the screensaver: the big clock fades out, the bar narrows back, then
  the pills and small clock fade in.

With the WallPanel fork, the card trusts WallPanel's own screensaver media
query rather than the slower `--wallpanel-screensaver` fade, and starts the
exit as soon as WallPanel announces it with a `wallpanel-screensaver-stopping`
window event (`detail.switchTime`, seconds), so the big clock fades out with
the screensaver. Without that event the exit starts when the mode flips.

### Rooms

`rooms` can also be a list, which is what the visual editor writes:

```yaml
status_strip:
  rooms:
    - key: living_room
      name: Living Room
      users: [Example Panel]          # logins that belong to this room
      temperature: sensor.example_temperature
      humidity: sensor.example_humidity
      pills: shared                   # or `own`, with its own left/right lists
```

## Visual editor

Edit any strip card in the dashboard editor. The top of the form holds this
card's settings; below it you can add, remove, reorder and edit the shared
pills (entity, show rule, label, MDI icon or emoji, colour, value and tap),
and switch on **Debug** to show every pill on every strip with sample values.

HA's card dialog saves the dashboard from the copy it took when it opened, so
shared-pill edits are saved on the card as `_shared_draft`. The first time an
admin views the dashboard afterwards (out of edit mode), the card moves the
draft into the shared block.

### Pill keys

| Key | Meaning |
| --- | --- |
| `show` | `{ entity, state, not, above, below }`, or a list of them (all must pass), or `{ any: [...] }` (one must pass). With only `entity`, shows when the state is not off/0/unknown. |
| `icon`, `label` | Lead chip icon and optional text. |
| `colour` | Lead chip colour: `yellow`, `green`, `blue`, `red`, `grey`, `quiet` (default). |
| `icon_colour`, `glow` | Icon colour on a quiet chip; `glow: true` adds a soft glow. |
| `chips` | Value chips: `{ entity, attribute?, value: state | countdown | elapsed | duration,\| countdown \| elapsed, icon?, colour?, prefix?, unit?, round?, hide_zero?, text?, fill? }`. `countdown`/`elapsed` read a timestamp; `duration` reads seconds (e.g. a UPS runtime) and shows it the same way. `text` is a fixed label shown only while the value is true (on, true, or above 0). `colour` tints the chip; `fill` makes it solid in a lead-chip colour (`red`, `yellow`, `green`, `blue`, `grey`, `quiet`). |
| `tap` | Entity to open in more-info, a `/path` to navigate to, `false`, or a standard HA action object (e.g. `fire-dom-event` for a Browser Mod pop-up). Defaults to the `show` entity. |

### Opening a list pop-up

To show a list from a pill, install [list-popup](https://github.com/Blazely-Family/list-popup)
and give the pill a `fire-dom-event` tap:

```yaml
tap:
  action: fire-dom-event
  list_popup:
    entity: sensor.example_offline_devices
    attribute: devices
    title: Offline
    icon: mdi:access-point-network-off
    colour: yellow
    noun: device
```

Every tappable pill carries `data-popup-anchor`, so list-popup hangs the pop-up
from the pill that opened it (lined up with its left edge, kept inside the
strip) and leaves that pill lit through the dimmed backdrop.

Styling uses HA theme variables; override with `--status-strip-pill-background`,
`--status-strip-pill-border`, `--status-strip-pill-radius`,
`--status-strip-pill-shadow` and `--status-strip-pill-backdrop`.

## How the code is laid out

The code lives in `src/`, one small job per file, each with a header comment
saying what it takes in and gives back. `npm run build` bundles it into
`status-strip-card.js`, the single file HACS installs. Edit `src/`, never the
built file; CI checks the two match.

```
src/
  main.js                  entry point: registers the card and its editor
  shared/                  constants and helpers used everywhere
    version.js             the version number
    colours.js             named pill colours
    empty-states.js        states that mean "no value"
    escape-html.js         makes text safe for HTML
    lovelace.js            finds the dashboard config on the page
  logic/                   pure functions, covered by tests
    show-test.js           does a pill show? (state / not / above / below / any)
    chip-value.js          a chip's text: state, countdown, elapsed, duration
    duration.js            "2h 5m" formatting
    clock-format.js        the clock's text in the user's locale
  config/                  what the strip should show
    shared-config.js       merges the dashboard's shared block with the card
    room-list.js           reads rooms (list or older map shape)
    room-picker.js         which room this panel is
    draft-promoter.js      moves editor edits into the shared block
  display/                 which look the strip takes, and keeping time
    display-mode.js        awake or screensaver (WallPanel), and change events
    mode-config.js         what each mode shows (screensaver: weather + big clock)
    screensaver-reach.js   how far the strip stretches right in the screensaver
    apply-reach.js         puts that stretch on the card (as !important, for older WebViews)
    mode-transition.js     the change between modes, in three steps each way
    quiet-warnings.js      at night, shows only warnings new since night began
    clock-ticker.js        updates the clock text each minute without a redraw
  pills/                   one file per thing drawn in the strip
    room-pill.js           room name, temperature, humidity
    status-pill.js         a configured pill: lead chip + value chips
    weather-bar.js         the scrolling weather warning
    clock-pill.js          the time: small in the strip, big in the screensaver
  card/                    the card element and how it draws
    strip-card.js          the element: config -> room -> layout -> draw
    strip-layout.js        arranges pills left / middle / right
    tap-handler.js         more-info, navigate, or an HA action
    styles.js              CSS
  editor/                  the visual editor
    editor.js              the element: builds the sections, fires changes
    pill-lists.js          left / right lists with "+ Add pill"
    pill-panel.js          one collapsible pill and its form
    room-panel.js          one collapsible room and its form
    clock-panel.js         the clock and screensaver form
    pill-schema.js         the pill form's fields and labels
    pill-form-mapping.js   pill config <-> form data
    editor-styles.js       editor CSS
test/                      `npm test` (node's built-in test runner)
```

New behaviour goes in as a new file plugged into the wiring (`strip-layout.js`
for something drawn in the strip), not as another branch in an existing one.

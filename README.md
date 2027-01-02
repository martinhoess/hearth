# hearth

A dashboard for Home Assistant in a single card, one for the phone and one for the desktop. You tell it which rooms you have,
and it builds the rest from the areas, devices and labels Home Assistant already knows.

![Three phones: a room with temperature curve and devices, the home page, and the energy page](docs/hero.webp)

One card draws the whole page: calendar, the room you are in, cameras, all rooms, whatever is running right now, and a
bar at the bottom. Everything else opens in one sheet that slides up, and the sheet lives in the URL, so the back gesture
works.

- **Swipe a room tile to dim its light**, tap the icon to switch it, tap the rest to open the room.
- **Two taps for things you would regret.** The first tap arms the button, the second one within four seconds switches.
  You choose which devices need it. A plug you never configured always needs two taps to turn off, because there might be a fridge
  behind it.
- **What is running sits above the bar**, shortest time left first. A leak or fire alarm pushes everything else aside.
- **It stays idle when nothing you can see changes.** 2,000 state changes from other entities cause 0 renders, and one
  relevant change causes exactly one. The browser test checks both on every run.
- **English and German**, following your Home Assistant profile, including its number and time format.

Without a theme it is dark, a [theme](#colors-and-limits) can make it light. The two pages have no visual editor. `hearth-page` is made for a phone held upright, `hearth-desk` for a window at least 1,100 pixels wide.

## Screenshots

The house in these pictures is made up, and so are the drawn camera images.

| Cameras and clips | A device | The week |
|:---:|:---:|:---:|
| ![Live camera with today's clips below](docs/camera.webp) | ![Fan with speed, mode, oscillation and timer](docs/fan.webp) | ![Events of the next seven days](docs/week.webp) |
| **All devices, with search** | **Shopping list** | **Assistant** |
| ![More page with batteries, system and every device by room](docs/more.webp) | ![To-do list with completed items](docs/shop.webp) | ![Conversation with a Home Assistant agent](docs/talk.webp) |
| **An alarm takes over** | **Batteries** | **System** |
| ![Home page with a water leak alarm above the bar](docs/alarm.webp) | ![Weak batteries first](docs/batteries.webp) | ![Offline devices, updates and temperatures](docs/system.webp) |

## On the desktop

![Desktop page: rail on the left, a column with calendar, garden, office and energy, four cameras and all rooms](docs/desk.webp)

`custom:hearth-desk` takes the same configuration as the phone page. Everything is on one screen, and nothing changes its place when the
window gets narrower. On a large monitor the page grows by up to a quarter instead of getting wider. Pages open next to the rail,
and the rail stays usable while one is open.

| Cameras with a timeline | 3D printer |
|:---:|:---:|
| ![Live view with a timeline of the day, all cameras and the alerts below](docs/desk-camera.webp) | ![The part growing layer by layer, with controls, temperatures and filament](docs/desk-printer.webp) |

- **Drag the timeline to any moment of the day.** Near an alert it snaps to the alert, in a gap it jumps to the next recording.
  The live view stays in the corner.
- **The part on the printer page comes from the print file** that the Bambu Lab integration keeps, and grows with the current layer.
  Drag to turn it, scroll or pinch to zoom, double-click for the whole part, click the camera to swap both. The phone has the same page.

## Installation

1. Get the card, either way:
   - **Marketplace** (formerly HACS): Settings → Marketplace → add `https://github.com/martinhoess/hearth` as a custom repository
     of type *Dashboard*, then install **hearth**.
   - **By hand:** download all files of the [latest release](https://github.com/martinhoess/hearth/releases/latest), put them into
     `/config/www/hearth/` and add `/local/hearth/hearth.js` as a dashboard resource of type *JavaScript module*. Keep the font
     next to the script.
2. Install [kiosk-mode](https://github.com/NemesisRE/kiosk-mode). hearth fills the whole screen, and without it the header of
   Home Assistant covers the calendar at the top.
3. Create a new dashboard, open its raw configuration editor and paste this:

```yaml
kiosk_mode:
  hide_header: true
views:
  - type: panel
    cards:
      - type: custom:hearth-page
        rooms:
          - living_room        # the ID of an area
          - kitchen
          - office
```

4. Give the light, switch, fan, climate and sensor entities you want to see the label `dashboard`. The label goes on the entity, not on the
   device. They show up in the room of their area. Hidden entities stay hidden.

The temperature and humidity of a room are the ones you picked in the settings of its area.

With the header hidden, open *More* and tap *Home Assistant menu* at the end to reach the rest of Home Assistant. To edit the dashboard
again, add `?disable_km` to its address.

It runs on Home Assistant 2026.12, in the iPhone app and in Safari and Chrome. Power sensors have to report in W, energy sensors in kWh.

### Works with

All of these are optional. Without them the matching part simply does not appear.

| Integration | What it adds |
|---|---|
| [Run Timer](https://github.com/martinhoess/run_timer) | turn off in 30 minutes, turn on in 2 hours, for every device that has an entry |
| [Confirm Switch](https://github.com/martinhoess/confirm_switch) | shows when a switch with a run time turns itself off |
| [Frigate](https://github.com/blakeblackshear/frigate-hass-integration) | clips, filters by person, vehicle, doorbell or motion, and a dot on cameras with alerts you have not seen |
| [Bambu Lab](https://github.com/greghesp/ha-bambulab) | the printer page. The 3D view needs its print cache: on from 3.0.3, at least one file before that |
| [Battery Notes](https://github.com/andrew-codechimp/HA-Battery-Notes) | battery type, date of the last replacement, and a button to record a new one |

## Configuration

Only `rooms` is required.

### Rooms and devices

```yaml
language: en                  # "en" or "de" instead of the language in your profile
label: dashboard              # the label that puts an entity into its room
strip: [Plug]                 # prefixes to drop from names: "Plug Lamp" becomes "Lamp"
rooms:
  - living_room
  - area: office              # or name the light and devices yourself
    light: light.office
    devices: [switch.pc, fan.office]
  - { area: garden, icon: tree, outdoor: true }     # high humidity is normal out here
  - { area: attic, light: false }        # no light on the tile
options:                      # per device, and also the order inside a room
  switch.pc: { icon: desktop-tower-monitor, confirm: "off" }
  fan.office: { labels: { Natural Wind: Natural } }
  sensor.soil: { icon: flower, group: Plants, name: Ficus, low: 15 }
  switch.washer: { active: binary_sensor.washer_running, short: Washer, confirm: "off" }
  switch.time_clock:
    confirm: "always"
    verbs: [Clock in, Clock out]
    workday: [calendar.holidays]
    timer: { off: sensor.clock_next_stop, on: sensor.clock_next_start }
```

| Option | Meaning |
|---|---|
| `icon`, `color`, `name` | replace what Home Assistant says. Colors: `light`, `lamp`, `heat`, `cool`, `good`, `bad`, `warn`, `plum` |
| `short` | name on the narrow buttons of the room box |
| `group` | heading on the room page |
| `labels` | names for the modes of a fan or thermostat |
| `confirm` | `"off"`: two taps to turn off. `"always"`: two taps to turn on, turn off or set a timer. Clearing a timer, modes, sliders and the lamp on a room tile still take one. A plug listed here without `confirm` turns off with one tap |
| `active` | entity that says whether the appliance behind a plug is really running |
| `verbs` | what a tap does, first for turning on, then for turning off |
| `workday` | show the button Monday to Friday only, and not while one of these calendars is on |
| `low`, `high` | readings below `low` turn yellow. In the room box, readings from `high` up light up in their color |
| `months` | show it in the room box only from the first to the last month, `[10, 3]` is October to March |
| `power` | power sensor for the device page, needed when it belongs to another device or when the device has several |
| `timer` | Run Timer sensors, needed only when the switch has no device in Home Assistant |

### Home page

```yaml
running:                      # at most three, shortest time left first
  - { entity: binary_sensor.washer_running, name: Washer, icon: washing-machine, left: sensor.washer_left, progress: sensor.washer_progress, open: room/bathroom }
  - { entity: sensor.printer, states: [running], name: 3D print, icon: printer-3d, left: sensor.printer_left, phase: sensor.printer_stage, open: page/printer }     # opens its page
  - { entity: sensor.speaker_next_timer, until: sensor.speaker_next_timer, cancel: timer_list.speaker, name: Timer, icon: timer-outline }
  - { entity: binary_sensor.speaker_ringing, press: button.speaker_stop, name: Timer, icon: timer-alert, color: warn }
  - { entity: binary_sensor.leak, name: Water leak, icon: water-alert, alarm: true, open: room/bathroom }
calendars:                    # most important first
  - { entity: calendar.family, icon: calendar, color: plum }
  - { entity: calendar.chores, icon: calendar-refresh, home: false }     # only in the week view
  - { entity: calendar.vacation, icon: beach, off: true, today: false }     # all-day events make the day a day off
  - { entity: calendar.job, icon: briefcase-outline, work: true, timed: true }     # hidden on days off
calendar_days: 10             # how far the calendar page looks ahead, at least 2 days. 7 without it, 14 on the desktop
here:                         # the room you are in
  sensor: sensor.my_room      # its state is the ID of an area
  away: not_home
  keys: { office: [switch.pc, null, fan.office] }     # fixed places, null leaves one empty
cameras: [camera.door, camera.yard]
grid: sensor.grid_power       # positive: using grid power, negative: feeding in
```

The phone shows two events a day: first those with a time, then all-day events in the order of the calendars. Of the `work` calendars only the next event
comes first, further meetings follow after everything else. `today: false` keeps a calendar out of today's row on the phone, `timed: true` ignores its all-day events.
The desktop picks four events a day the same way and shows them by time. A number tells how many are missing. An event whose title starts with ✅ counts as done: it turns grey and makes room for the others first.

| Key of `running` | Meaning |
|---|---|
| `states` | states that count as running, `"*On Battery*"` matches every state that contains it. Without it, everything except `off`, `unknown` and `unavailable` does |
| `by_hand` | leaves the entry out when an automation that reacts to a state or an event turned the device on, for example a heater that also runs as frost protection. Home Assistant does not mark time and start triggers, and it forgets the origin on restart |
| `left`, `until` | time left, or the moment it ends. Without a value the entity's own `ends_at` counts |
| `count_up` | `true` shows how long it has been running while no end is known, for example a microwave behind a metering plug. It counts from the last change of state, so use an entity with a single running state, such as on and off |
| `progress` | percent. Without it the bar fills from start to end |
| `phase` | sensor that says what the device is doing, such as rinsing. It shows in the bar and in the row of the device whose `active` is the same entity |
| `labels` | your words for the phases, `{ Dry: Drying }`. An empty one hides the phase |
| `open` | what a tap opens: `room/<area>`, `device/<entity>` or `page/<name>` |
| `room` | area whose tile shows the phase too, in place of the humidity. Meant for a warning; without it the phase stays in the bar |
| `url` | a tap opens this address instead, for example another app |
| `press` | a tap presses this button instead. A link to `…#press/button.speaker_stop` does the same, for example from a notification |
| `cancel` | the second tap cancels the next timer of this `timer_list`. With several lists, `[timer_list.a, timer_list.b]`, it takes the next one of all, and one that is offline does not matter |
| `color` | as above, or any `#rrggbb` to match other displays. `warn` also moves the entry to the front |
| `alarm` | hides everything else while it is on |

Calendars take the same colors plus `soft`, and `trim` drops a suffix from their titles. A place in `keys` can also hold a sensor, a tap then shows its history. Rooms without `keys` show their first four devices.

### Desktop

These keys are for `custom:hearth-desk`. All of them are optional.

```yaml
column: [garden, office]      # rooms in the column on the left, all others go below the cameras in the order of "rooms"
rooms:
  - { area: office, keys: [switch.pc, null, fan.office], head: switch.time_clock }     # up to five buttons, and one next to the name
  - { area: hallway, keys: [] }     # no buttons makes a flat card
home: { name: Home, icon: home, keys: [switch.all_lights] }     # a card for the whole house
weather: { entity: weather.home, sensor: sensor.garden_temperature }     # forecast, and your own sensor for the current value
motion: { camera.door: binary_sensor.door_motion }     # this camera runs live while the sensor is on, and 30 seconds longer, on the phone too
printer:                      # the phone page takes this key too
  entity: sensor.printer_print_status     # any entity of the printer, hearth finds the others
  camera: camera.printer
  power: sensor.printer_power
  switch: switch.printer      # shown while nothing prints
  ams: 3                      # how many are connected, a missing one is reported
```

The page hides the sidebar of Home Assistant while it is open, the button at the top of the rail brings it in. For admins it carries the number Home Assistant shows at *Settings*: open repairs, including a pending restart, and available updates. <kbd>Ctrl</kbd>+<kbd>P</kbd> searches rooms, pages and all entities. A leading `>` or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> searches actions: pages and settings of Home Assistant, reload, restart. On the camera page the mouse wheel zooms, and a button shows the picture full screen.

Without `keys` a room shows its first five devices. In a narrow window a full row of buttons shows icons only, the name is the tooltip.

### Layout

What stands where is part of the configuration too. Without these keys everything has its usual place.

```yaml
layout:
  bar: [shop, agent, map, printer, batteries, system, more]     # bar at the bottom, rail on the desktop
  more: [parcels]             # tiles on the More page
  home: [calendar, here, cameras, rooms]     # phone, from top to bottom
  column: [calendar, room/garden, power, running]     # desktop, column on the left
  main: [cameras, house, rooms, sky]         # desktop, everything else
pages:
  printer: { short: 3D print }     # name in the bar
  map: { name: Family, icon: map-marker-account }
  parcels: { when: "{{ states('sensor.parcels_today') | int(0) > 0 }}" }
```

A list replaces the usual one of its place, so a page added by a later version does not show up there by itself. Leave the others out. Phone and desktop have
separate cards and each ignores the places of the other.

The pages are `energy`, `shop`, `agent`, `map`, `parcels`, `printer`, `weather`, `week`, `timers`, `batteries`, `system` and `more`. Every page can go to every place. On a home
page it becomes a row with its icon, name and number. Home pages, phone and desktop alike, also take these parts:

| Part | Shows | `size: tall` |
|---|---|---|
| `calendar` | today and tomorrow | the next days with something on |
| `here` | the room you are in | |
| `cameras` | all cameras, two in a row, as high as there is room | the same with 16:9 pictures |
| `rooms` | all rooms that do not stand somewhere else on the page | with buttons |
| `room/<area>` | one room | with buttons |
| `house` | the card for the whole house from `home` | |
| `power` | power now and the curve of the day | |
| `running` | what is running, its place stays reserved. On the phone it is fixed above the bar unless `home` names it | three below each other |
| `sky` | the forecast | |

Parts are flat on the phone and tall on the desktop. `{ page: calendar, size: tall }` chooses. An entry with `blocks` puts [blocks](#your-own-pages) right on the home page.
On the desktop, cards with buttons come before flat ones, and the forecast sits to the right of the flat ones.

| Key of a page | Meaning |
|---|---|
| `name`, `short`, `icon` | name, name in the bar, symbol |
| `when` | shown only while this is true: `true`, a number above 0, or `on`, `yes`, `true` as text |
| `count` | number next to the icon, 0 shows none |
| `alert` | the number turns red while this is true |
| `color` | color of the icon: a name from the palette, or `grid` for red and green with the grid sensor |
| `blocks` | what the page consists of, see below |

`when`, `count`, `alert` and `color` take [templates](https://www.home-assistant.io/docs/configuration/templating/). Home Assistant evaluates them and reports only new results. Try them
in its developer tools first. Instead of a template, the first three take a number hearth knows: `shopping`, `parcels`, `parcels_left` (without the delivered ones), `offline`, `weak_batteries`, `empty_batteries`, `problems`.

The same keys work for one place only: `bar: [{ page: batteries, count: empty_batteries }, more]`. Parts and rooms on a home page take `when` this way. The `blocks` of a page belong under `pages`.

What hearth does not know, a typo for example, is reported at the top of the home page. The rest keeps working.

### Your own pages

A page you name yourself consists of blocks. They stand below each other, and each one takes `when`.

```yaml
pages:
  mower:
    name: Mower
    icon: robot-mower
    when: "{{ not is_state('lawn_mower.garden', 'docked') }}"
    blocks:
      - map: [{ entity: device_tracker.mower }]
      - text: "{{ states('sensor.mower_battery') }} %"
        note: "{{ states('sensor.mower_area') }} m² today"
      - list: "{{ state_attr('sensor.mower_plan', 'jobs') | map(attribute='title') | list }}"
        empty: Nothing planned
      - devices: [switch.mower_charger]
      - card: { type: history-graph, entities: [sensor.mower_battery] }
layout:
  bar: [energy, shop, mower, more]
```

| Block | Meaning |
|---|---|
| `map` | devices on the map of Home Assistant, left out while none has a position. `filter: true` fills the page and adds a button per device. `hours` is the length of the trail |
| `text`, `note` | a large line, and something quieter next to it |
| `list` | a template that returns a list. An entry is a text, or has `name` (several names stand below each other), `note`, `items` (a list set off below, a leading `2×` becomes a tag), `icon`, `color`, `value` and `unit`. `empty` is shown when there is none |
| `devices` | rows with a switch, as on the More page |
| `card` | any card of Home Assistant |
| `part` | a part from the table above, with `size`, or `page/<name>` for the content of another page |
| `row` | a list of blocks next to each other, `row: [{ part: room/office }, { part: room/garden }]` |

The pages `map` and `parcels` are made of the same blocks. Give them `blocks` of your own to change what they show. With the key `parcels` set, `text: parcels`,
`note: parcels` and `list: parcels` give the stops, the distance and the parcels as hearth writes them.

### Colors and limits

Colors belong into a theme of Home Assistant, the values that switch them into the configuration of the card. Without either everything looks as in the screenshots.

```yaml
# themes/hearth.yaml, then run the action frontend.reload_themes
Hearth:
  hearth-ground: "#0e0c0a"    # behind everything, "bar" and "sheet" for the bar and the sheet
  hearth-bar: "#151310"
  hearth-sheet: "#131110"
  hearth-card: "#262320"
  hearth-raised: "#322e29"    # buttons, "high" while on, "hover" under the mouse
  hearth-high: "#403b34"
  hearth-hover: "#2a2723"
  hearth-ink: "#ece7dd"       # text, "soft" for what is less important
  hearth-soft: "#a89f92"
  hearth-line: "#37322c"
  hearth-light: "#e6c07a"     # the colors with a name in the configuration
  hearth-lamp: "#ffc04a"      # lamps that are on, without it hearth-light
  hearth-fill: 38%            # how strong the bars of the lamps and of what is running are, 20% on a light card
  hearth-heat: "#e59a62"
  hearth-cool: "#8fb0d6"
  hearth-good: "#9dbd90"
  hearth-bad: "#e2806f"
  hearth-warn: "#e6c07a"
  hearth-plum: "#b9a2d8"
  hearth-on-light: "#1a1815"  # text on one of them
  hearth-radius: 14px
  hearth-radius-button: 10px
```

Set `theme: Hearth` on the view, the rest of Home Assistant keeps its own. Leave out what should stay. A light theme also needs `hearth-scheme: light`, `hearth-bright: "0"` (keeps
colored text dark), `hearth-knob: "#fff"`, `hearth-grip` in the color of the text and `hearth-on-bad: "#fff"`. Single cards follow the theme of the view anyway, a `hearth-` color wins.

```yaml
limits:                       # all optional, these are the usual values
  cold: 16                    # °C, blue below, sensors in °F are converted
  warm: 24                    # orange above
  damp: 75                    # percent, yellow above, never outdoors
  grid: 20                    # watts, the bolt in the bar turns red when using more, green when feeding in more, in between it stays
  events: 2                   # events a day on the home page, 4 on the desktop
  consumers: 6                # on the energy page
  consumer_watts: 50          # and only from this power on
```

### Single cards

`custom:hearth-part` puts one part into any dashboard, next to other cards. It is in the card picker, has a form, and tells the grid of Home Assistant its size.

```yaml
type: custom:hearth-part
part: room                    # a part from the table above, or page/<name>
area: office                  # for part: room
size: tall
from: dashboard-home          # take rooms, devices and everything else from the hearth card there
```

A tap opens the same sheet as on the page, on top of the whole dashboard. The card follows the theme, light or dark, `look: hearth` keeps the [colors of the page](#colors-and-limits).
All other keys on this page work here too and win over `from`. Without `from`, a room needs nothing but its area, other parts need their own key, `calendars` for example. What is
missing is named in the card. After a change to the dashboard in `from`, reload the browser once. One view speaks one language: with different `language` keys the last card wins.

### Pages

Every curve covers the last 24 hours.

```yaml
energy:                       # top consumers come from the energy dashboard of Home Assistant
  now: [{ entity: sensor.house_power, name: Home, icon: home-lightning-bolt, color: bad }]     # "above: 10" shows a value only above 10
  chart: [sensor.house_power, sensor.solar_power]     # usage, then production
  sums: [{ name: Usage, icon: home-lightning-bolt, color: bad, day: sensor.use_day, month: sensor.use_month, year: sensor.use_year }]     # "tomorrow" takes a forecast
  solar: { name: Balcony, entity: sensor.balcony_power }     # a second system with its own curve, always 0 at night
parcels:                      # page with what arrives today, from a sensor that lists it
  list: sensor.parcels_today  # attribute `parcels`: carrier, contents (articles separated by "; "), barcodes, status, planned_from, planned_to, stops, stops_more (true for "more than" that many), and with status "delivered" delivered_at
  driver: device_tracker.parcel_driver  # optional, shown on a map, with `distance_km`
map:                          # the map card of Home Assistant with a 24 hour trail
  - { entity: device_tracker.phone, name: Phone, icon: cellphone, color: cool }
  - { entity: device_tracker.bike, name: Bike, icon: bike, color: good, off: true }     # hidden at first
system:                       # several entities in one row become "33 to 39 °C"
  - { title: Rack, rows: [{ name: Disks, icon: harddisk, entities: [sensor.disk_1, sensor.disk_2] }] }
  - { title: UPS, rows: [{ name: Rack, icon: power-plug-battery, entities: [sensor.ups_runtime], note: { name: Load, entity: sensor.ups_load } }] }
agent: conversation.home      # who answers on the assistant page
shopping: todo.shopping       # the list, its count is on the bar
timers: [timer_list.kitchen, timer_list.office]     # start and cancel timers on their own page. Several lists are for speakers that keep the same timers, the first one available is used
apps: [{ name: Printer, icon: printer-3d, url: "app://" }]     # tiles on the More page
links: { agent: { name: Sessions, icon: open-in-new, url: "https://example.org/" } }     # button at the top of a page or of "room/<area>"
battery_label: battery        # label on battery sensors
battery_levels: { empty: 20, weak: 40, listed: 50 }     # percent. Below "empty" red, below "weak" yellow and counted, below "listed" on the list right away
important_label: important    # label on devices that should be reported when they go offline
expose_label: expose          # label on entities that appear only on the More page
```

## Try it without Home Assistant

```bash
npm install && npm run build && npm run demo     # prints the path of a page you can open in any browser, with ?desk for the desktop
```

This is the house from the screenshots. You can tap, swipe and dim everything in it.

## Development

| Folder | Content |
|---|---|
| `src/base` | the list of all parts and pages (`parts.ts`), colors and sizes, access to Home Assistant, translations, the base class that decides when to render |
| `src/blocks` | row, button, slider, picker, chart, input, wrapper for other cards |
| `src/views` | the parts of the home page and the pages in the sheet |
| `demo` | the made-up house |
| `openspec` | specifications, in German like the comments in the code |

```bash
npm run check && npm test          # types and pure functions
python3 tools/browser.py           # about 800 checks of taps, swipes and rendering in headless Chrome, phone, desktop and single cards
python3 tools/browser.py demo      # renders the pictures in docs/ (needs Pillow)
```

Every card lists the entities it shows in `watched()` and renders only when one of them changes. A closed sheet is not in the
DOM, and history is loaded when a page opens. To add a language, start with `src/base/text.ts`.
A new part is one element and one entry in `src/base/parts.ts`. Both pages, blocks and `hearth-part` pick it up from there.

## Credits

The look follows [Origami](https://github.com/hazymorning/origami), and the idea of building pages from areas comes from
[Elstar](https://github.com/Mrtnvw/elstar-dashboard). The code is written from scratch with [Lit](https://lit.dev). The font is
[Rubik](https://github.com/googlefonts/rubik) (SIL Open Font License).

License: [WTFPL](LICENSE)

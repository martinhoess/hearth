/** Demo mit erfundenem Haus. `?desk` zeigt die Desktop-Seite, `?shot=<Name>` stellt eine Seite für ein Bildschirmfoto her, ohne Namen lässt sie sich einfach bedienen. */
import "../test/icons.ts";
import "../src/index.ts";
import { set_clock } from "../test/clock.ts";
import { TALK, demo_config, desk_config, make_desk_house, make_house } from "./house.ts";
import { scene } from "./scenes.ts";

const wanted = new URLSearchParams(location.search).get("shot"), desk = new URLSearchParams(location.search).has("desk");
if (wanted) set_clock(new Date(2026, 5, 18, 17, 42));
/** Ersatz für die Karten von Home Assistant: das Livebild als Zeichnung, die Karte als Hinweis. */
(window as any).loadCardHelpers = async () => ({ createCardElement: (first: any) => {
  const el: any = document.createElement("div"); el.style.cssText = "block-size:100%;display:grid;place-items:center;background:center/cover #262320;border-radius:14px";
  el.setConfig = (c: any) => { if (c.type === "map") el.textContent = "Map card of Home Assistant"; else el.style.backgroundImage = `url("${scene(c.entity.split(".")[1], new Date().toTimeString().slice(0, 8))}")`; };
  el.setConfig(first); return el; } });
const house = desk ? make_desk_house() : make_house(), page: any = document.createElement(desk ? "hearth-desk" : "hearth-page");
page.setConfig(desk ? desk_config : demo_config); page.hass = house; house.onchange = (h) => (page.hass = h); document.body.append(page);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const all = (sel: string, root: ParentNode = page.shadowRoot): HTMLElement[] => [...root.querySelectorAll<HTMLElement>("*")].flatMap((e) => [...(e.matches(sel) ? [e] : []), ...(e.shadowRoot ? all(sel, e.shadowRoot) : [])]);

for (const item of ["Oat milk", "Tomatoes", "Fresh basil", "Pasta", "Parmesan", "Coffee beans", "Dishwasher tabs"]) await house.callService("todo", "add_item", { item }, { entity_id: "todo.groceries" });
for (const uid of ["u4", "u6"]) await house.callService("todo", "update_item", { item: uid, status: "completed" }, { entity_id: "todo.groceries" });
await sleep(150);
const go = (path: string) => () => { location.hash = path; };
const shots: Record<string, () => unknown> = { home() {}, room: go("room/living_room"), fan: go("device/fan.living_room"), heat: go("device/climate.living_room"), energy: go("page/energy"), camera: go("camera/camera.door"), week: go("page/week"), printer: go("page/printer"), weather: go("page/weather"), async clip() { go("camera/camera.door")(); await sleep(400); all(".item")[0].click(); }, more: go("page/more"), shop: go("page/shop"), batteries: go("page/batteries"), battery: go("battery/sensor.remote_battery"), system: go("page/system"), alarm() { house.set("binary_sensor.leak", "on"); },
  async talk() { location.hash = "page/agent"; for (const [q] of TALK) { await sleep(400); (all("form input")[0] as HTMLInputElement).value = q; (all("form")[0] as HTMLFormElement).requestSubmit(); } } };
if (wanted) shots[wanted]?.();

/** Was die Suche am Desktop findet: Räume, eigene Seiten und Entitäten, hinter „>“ die Aktionen. */
import { type Config, type Hass, all_devices, area_of, domain, name_of } from "./ha.ts";
import { locale, t } from "./text.ts";

export type Deed = { open: string } | { info: string } | { path: string } | { service: string; done: string; careful?: boolean };
export interface Item { key: string; name: string; /** steht leiser daneben: Raum oder Art */ detail: string; icon?: string; deed: Deed; /** Entität, deren Zustand rechts steht */ entity?: string; /** woran man es noch findet */ more: string; /** Diagnose und Einstellungen: weiter hinten */ minor?: boolean }

const DEVICES = ["light", "switch", "fan", "climate"];
/** Seiten von hearth, so weit sie eingerichtet sind: Titel, Symbol und die Einstellung, an der sie hängen. */
const PAGES = (c: Config): [string, string, string, unknown][] => [["shop", t("Einkauf"), "cart-outline", c.shopping], ["agent", t("Agent"), "creation", c.agent], ["map", t("Karte"), "map-outline", c.map], ["printer", t("3D-Drucker"), "printer-3d", c.printer], ["weather", t("Wetter"), "weather-partly-cloudy", c.weather], ["week", t("Termine"), "calendar", c.calendars.length], ["energy", t("Energie"), "lightning-bolt", c.energy], ["batteries", t("Batterien"), "battery-60", true], ["system", t("System"), "server", true], ["more", t("Geräte"), "view-grid-outline", true]];

/** Alles, was ohne „>“ zu finden ist. Eigene Geräte stehen vorn, sie sind auch ohne Suchtext zu sehen. */
export function places_of(h: Hass, c: Config): { items: Item[]; first: Set<string> } {
  const own = new Set(all_devices(h, c).flatMap(([, ids]) => ids)), items: Item[] = [];
  for (const r of c.rooms) if (h.areas[r.area]) items.push({ key: "room/" + r.area, name: h.areas[r.area].name, detail: t("Raum"), icon: h.areas[r.area].icon ?? "door", deed: { open: "room/" + r.area }, more: "" });
  for (const [page, name, icon, there] of PAGES(c)) if (there) items.push({ key: "page/" + page, name, detail: t("Seite"), icon, deed: { open: "page/" + page }, more: page });
  for (const id of Object.keys(h.states)) {
    const e = h.entities[id]; if (e?.hidden) continue;
    const camera = c.cameras.includes(id), open = camera ? "camera/" + id : DEVICES.includes(domain(id)) ? "device/" + id : undefined;
    items.push({ key: id, name: name_of(h, id, c), detail: h.areas[area_of(h, id) ?? ""]?.name ?? "", icon: c.options[id]?.icon, deed: open ? { open } : { info: id }, entity: id, more: id, minor: !!e?.entity_category });
  }
  return { items, first: new Set([...own, ...c.rooms.map((r) => "room/" + r.area)]) };
}

const CONFIG = (): [string, string, string][] => [["integrations", t("Geräte und Dienste"), "devices"], ["entities", t("Entitäten"), "shape"], ["automation", t("Automationen"), "robot"], ["script", t("Skripte"), "script-text"], ["scene", t("Szenen"), "palette"], ["helpers", t("Helfer"), "tools"], ["areas", t("Räume"), "sofa"], ["lovelace", t("Dashboards"), "view-dashboard"], ["apps", t("Apps"), "puzzle"], ["updates", t("Updates"), "update"], ["repairs", t("Reparaturen"), "wrench"], ["logs", t("Protokolle"), "math-log"], ["backup", t("Sicherungen"), "backup-restore"], ["tools", t("Werkzeuge"), "hammer"]];
const PANELS = (): Record<string, string> => ({ energy: t("Energie"), history: t("Verlauf"), logbook: t("Aktivität"), calendar: t("Kalender"), todo: t("Listen"), media_browser: t("Medien"), config: t("Einstellungen") });
const KINDS = (): Record<string, string> => ({ automation: t("Automationen"), script: t("Skripte"), scene: t("Szenen"), group: t("Gruppen"), person: t("Personen"), zone: t("Zonen"), template: t("Vorlagen"), schedule: t("Zeitpläne") });
/** Aktionen: Seiten von Home Assistant, Konfiguration neu laden, Neustart. Was nur ein Admin darf, sieht auch nur er. */
export function deeds_of(h: Hass): Item[] {
  const admin = !!h.user?.is_admin, items: Item[] = [], names = PANELS(), kinds = KINDS();
  for (const p of Object.values(h.panels ?? {})) if (p.title && p.show_in_sidebar !== false && (admin || !p.require_admin)) items.push({ key: ">" + p.url_path, name: names[p.title] ?? (h.localize?.("panel." + p.title) || p.title), detail: t("Seite"), icon: p.icon ?? "page-next-outline", deed: { path: "/" + p.url_path }, more: p.url_path });
  if (!admin) return items;
  for (const [path, name, icon] of CONFIG()) items.push({ key: ">config/" + path, name, detail: t("Einstellungen"), icon, deed: { path: "/config/" + path }, more: path });
  const load = (service: string, what: string, more: string) => items.push({ key: ">" + service, name: t("{} neu laden", what), detail: t("Konfiguration"), icon: "reload", deed: { service, done: t("{} neu geladen", what) }, more });
  if (h.services?.homeassistant?.reload_all) load("homeassistant.reload_all", t("Alles"), "yaml all");
  for (const d of Object.keys(h.services ?? {}).sort()) if (h.services![d].reload) load(d + ".reload", kinds[d] ?? (d.length < 5 ? d.toUpperCase() : d[0].toUpperCase() + d.slice(1).replaceAll("_", " ")), "yaml " + d);
  if (h.services?.homeassistant?.restart) items.push({ key: ">restart", name: t("Home Assistant neu starten"), detail: t("unterbricht alles, was läuft"), icon: "restart", deed: { service: "homeassistant.restart", done: t("Home Assistant startet neu"), careful: true }, more: "restart reboot" });
  return items;
}

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ß", "ss");
const MOST = 50;
/** Jedes Wort muss vorkommen, im Namen, im Raum oder in der Kennung. Vorn steht, was mit dem Gesuchten beginnt. Ohne Suchtext: zuletzt Geöffnetes, dann `first`. */
export function search(items: Item[], query: string, recent: string[], first?: Set<string>): Item[] {
  const words = plain(query).split(/\s+/).filter(Boolean), used = (i: Item) => { const at = recent.indexOf(i.key); return at < 0 ? recent.length : at; };
  if (!words.length) { const order = [...first ?? []], place = (i: Item) => order.indexOf(i.key); return items.filter((i) => !first || first.has(i.key) || recent.includes(i.key)).sort((a, b) => used(a) - used(b) || place(a) - place(b)); }
  const rank = (i: Item) => {
    const name = plain(i.name), all = `${name} ${plain(i.detail)} ${plain(i.more)}`; if (!words.every((w) => all.includes(w))) return -1;
    const w = words[0], at = name.startsWith(w) ? 0 : name.split(/[\s–-]+/).some((x) => x.startsWith(w)) ? 1 : name.includes(w) ? 2 : 3;
    return at * 2 + (words.every((x) => name.includes(x)) ? 0 : 1) + (i.minor ? 8 : 0) + (first?.has(i.key) || recent.includes(i.key) || !i.entity ? 0 : 4);
  };
  return items.map((i) => ({ i, r: rank(i) })).filter((x) => x.r >= 0).sort((a, b) => a.r - b.r || a.i.name.length - b.i.name.length || a.i.name.localeCompare(b.i.name, locale())).slice(0, MOST).map((x) => x.i);
}

const KEY = "hearth-recent", KEPT = 8;
export function recent_keys(): string[] { try { const got = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(got) ? got : []; } catch { return []; } }
export function keep_recent(key: string) { try { localStorage.setItem(KEY, JSON.stringify([key, ...recent_keys().filter((k) => k !== key)].slice(0, KEPT))); } catch { /* dann eben ohne Gedächtnis */ } }

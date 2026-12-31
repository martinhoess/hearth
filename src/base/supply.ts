import type { ReactiveController } from "lit";
import type { HearthElement } from "./element.ts";
import { type Config, DEFAULTS, type Room, load_timers, timers_known, timers_ready } from "./ha.ts";
import { board_of } from "./layout.ts";
import { load_font } from "./style.ts";
import { Templates } from "./template.ts";
import { fix_language, use_language } from "./text.ts";

/** Ein leerer Schlüssel in YAML, etwa `running:` ohne Einträge, ist `null` und zählt wie keiner. */
const filled = <T extends object>(c: T) => Object.fromEntries(Object.entries(c).filter(([, v]) => v !== null)) as T;
/** Füllt die Einstellung auf. `desk` sagt, welche der beiden Seiten sie beschreibt. */
export const prepare = (c: Partial<Config>, desk: boolean): Config => ({ ...DEFAULTS, ...filled(c), desk, battery_levels: { ...DEFAULTS.battery_levels, ...filled(c.battery_levels ?? {}) }, timers: [c.timers ?? []].flat(), ...(c.energy ? { energy: { ...{ now: [], chart: [], sums: [] }, ...filled(c.energy) } } : {}), rooms: (c.rooms ?? []).map((r: Room | string) => (typeof r === "string" ? { area: r } : r)) });

/** Was jedes Teil voraussetzt und nur die äußerste Karte besorgt: Schrift, Sprache, die Timer von run_timer und die Templates der Anordnung. */
export class Supply implements ReactiveController {
  private known?: unknown; private again?: number; private seen = timers_known;
  private host: HearthElement; private config: () => Config | undefined;
  constructor(host: HearthElement, config: () => Config | undefined) { this.host = host; this.config = config; host.addController(this); new Templates(host, () => { const c = config(); return c ? board_of(c).templates : []; }, () => { host.hass = { ...host.hass }; }); }
  hostConnected() { load_font(); this.speak(); }
  hostDisconnected() { clearTimeout(this.again); this.known = undefined; }
  /** Die Sprache gilt für alle Karten. HA hebt Ansichten auf und hängt sie wieder ein, dann zählt wieder die eigene Einstellung. */
  speak() { fix_language(this.config()?.language); if (this.host.hass) use_language(this.host.hass); this.host.requestUpdate(); }
  /** Wem ein Timer gehört, weiß nur run_timer. Gefragt wird, wenn sich die Entitäten ändern, auch nach einem Neustart. Eine neue Antwort geht einmal an alle Teile. */
  hostUpdated() { const h = this.host.hass; if (!h || !this.host.isConnected || h.entities === this.known) return; this.known = h.entities; void this.ask(); }
  /** Beim Start von HA kommen die Einträge von run_timer nach und nach: fünf Minuten lang nachfragen, bis alle da sind. */
  private async ask(left = 10) {
    const host = this.host; clearTimeout(this.again); await load_timers(host.hass); if (left && host.isConnected && !timers_ready(host.hass)) { clearTimeout(this.again); this.again = window.setTimeout(() => void this.ask(left - 1), 30e3); }
    if (this.seen !== timers_known) { this.seen = timers_known; host.hass = { ...host.hass, entities: { ...host.hass.entities } }; }
  }
}

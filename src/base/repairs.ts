/** Offene Reparaturen von Home Assistant. Auch ein nötiger Neustart nach einem Update aus dem Marketplace steht dort. */
import type { ReactiveController, ReactiveControllerHost } from "lit";
import type { Hass } from "./ha.ts";

type Host = ReactiveControllerHost & { hass: Hass; isConnected: boolean };
/** Zählt sie, solange das Element im Dokument hängt. Wie in der Seitenleiste von HA nur für Admins und ohne Ignoriertes. */
export class Repairs implements ReactiveController {
  count = 0;
  private host: Host; private link?: Hass["connection"]; private stop?: Promise<() => void>; private timer = 0;
  constructor(host: Host) { this.host = host; host.addController(this); }
  hostConnected() { this.host.requestUpdate(); }
  hostDisconnected() { clearTimeout(this.timer); this.timer = 0; this.link?.removeEventListener?.("ready", this.load); this.stop?.then((stop) => stop()).catch(() => {}); this.link = this.stop = undefined; }
  hostUpdated() {
    const h = this.host.hass; if (this.link || !this.host.isConnected || !h?.user?.is_admin) return;
    this.link = h.connection; this.link.addEventListener?.("ready", this.load);  // nach einem Neustart lebt das Abo weiter, was vorher erledigt wurde, meldet aber niemand
    this.stop = this.link.subscribeMessage(this.soon, { type: "subscribe_events", event_type: "repairs_issue_registry_updated" }); this.stop.catch(() => {}); this.load();
  }
  /** Beim Start von HA kommen Dutzende Meldungen auf einmal. */
  private soon = () => { this.timer ||= window.setTimeout(() => { this.timer = 0; this.load(); }, 500); };
  private load = async () => {
    const got = await this.host.hass.callWS<{ issues?: { ignored: boolean }[] }>({ type: "repairs/list_issues" }).catch(() => undefined); if (!got?.issues || !this.link) return;
    const n = got.issues.filter((i) => !i.ignored).length; if (n !== this.count) { this.count = n; this.host.requestUpdate(); }
  };
}

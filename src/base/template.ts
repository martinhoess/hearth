/** Templates aus der Einstellung. Gerechnet werden sie von Home Assistant, es meldet sich nur bei einem neuen Ergebnis. */
import type { ReactiveController } from "lit";
import type { HearthElement } from "./element.ts";
import type { Hass } from "./ha.ts";

/** Antwort von Home Assistant. Ohne beides steht sie noch aus. */
export interface Answer { value?: unknown; error?: string }
interface Watch { answer: Answer; users: Set<() => void>; stop?: Promise<() => void> }
type Message = { result: unknown } | { error: string; level: string };
type Link = Hass["connection"];
/** Je Verbindung ein Abo pro Template, gleich wie viele Teile es brauchen. */
const links = new WeakMap<Link, Map<string, Watch>>();

export const is_template = (x: unknown): x is string => typeof x === "string" && /\{[{%]/.test(x);
export const answer_of = (h: Hass, template: string): Answer => links.get(h.connection)?.get(template)?.answer ?? {};

function start(link: Link, template: string, w: Watch) {
  const tell = (answer: Answer) => { if (JSON.stringify(answer) === JSON.stringify(w.answer)) return; w.answer = answer; for (const run of w.users) run(); };
  const stop = w.stop = link.subscribeMessage<Message>((m) => { if (w.stop !== stop) return; if ("result" in m) tell({ value: m.result }); else if (m.level === "ERROR") tell({ error: m.error }); }, { type: "render_template", template, report_errors: true });
  stop.catch((e: { message?: string }) => { if (w.stop === stop) { w.stop = undefined; tell({ error: e?.message ?? String(e) }); } });
}

/** Hält die Templates aus `wanted` am Leben, solange die Karte zu sehen ist, und ruft `changed` bei jeder neuen Antwort. */
export class Templates implements ReactiveController {
  private link?: Link; private held = new Set<string>();
  private host: HearthElement; private wanted: () => string[]; private changed: () => void;
  constructor(host: HearthElement, wanted: () => string[], changed: () => void) { this.host = host; this.wanted = wanted; this.changed = changed; host.addController(this); }
  hostConnected() { if (this.host.hasUpdated) this.sync(); }
  hostUpdated() { if (this.host.isConnected) this.sync(); }
  hostDisconnected() { for (const x of this.held) this.drop(x); this.link?.removeEventListener?.("ready", this.retry); this.link = undefined; }
  private sync() {
    const link = this.host.hass?.connection; if (!link) return;
    const want = new Set(this.wanted()); if (!want.size && !this.held.size) return;
    if (this.link !== link) { this.hostDisconnected(); this.link = link; link.addEventListener?.("ready", this.retry); }
    for (const x of this.held) if (!want.has(x)) this.drop(x);
    for (const x of want) if (!this.held.has(x)) {
      let all = links.get(link); if (!all) links.set(link, (all = new Map()));
      let w = all.get(x); if (!w) all.set(x, (w = { answer: {}, users: new Set() }));
      this.held.add(x); w.users.add(this.changed); if (!w.stop) start(link, x, w);
    }
  }
  private drop(x: string) {
    this.held.delete(x); const all = links.get(this.link!), w = all?.get(x); if (!w) return; w.users.delete(this.changed); if (w.users.size) return;
    all!.delete(x); w.stop?.then((stop) => stop()).catch(() => {}); w.stop = undefined;
  }
  /** Lebende Abos erneuert die Verbindung selbst. Ein abgelehntes, etwa weil sie gerade abriss, bekommt danach noch einen Versuch. */
  private retry = () => { for (const x of this.held) { const w = links.get(this.link!)?.get(x); if (w && !w.stop) start(this.link!, x, w); } };
}

import { css, html, nothing } from "lit";
import { HearthElement, Every } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { type Config, lost } from "../base/ha.ts";
import { load_alarms, source_of } from "../base/frigate.ts";

const EVERY = 10e3, SIZE = 640;
/** Standbilder, alle zehn Sekunden neu, solange man sie sieht. Das neue Bild wird erst fertig geladen und dann getauscht, so flackert nichts. */
export class HearthCams extends HearthElement {
  static override properties = { config: { attribute: false }, still: { type: Boolean }, fresh: { state: true } };
  declare config: Config; /** Pop-up offen: nichts laden */ declare still: boolean; /** Kameras mit ungesehenen Alarmen von heute */ declare fresh: string;
  private loading = new Set<string>(); private failed = new Set<string>();
  constructor() { super(); this.still = false; this.fresh = ""; new Every(this, 60e3, () => this.check(), () => this.still); new Every(this, EVERY, () => this.config.cameras.forEach((id) => this.load(id)), () => this.still); }
  /** Der Zustand wechselt bei jeder Aufnahme, zu sehen ist nur, ob die Kamera da ist. */
  protected override differs(old: typeof this.hass, next: typeof this.hass) { return this.config.cameras.some((id) => lost(old.states[id]) !== lost(next.states[id])); }
  private async check() {
    const h = this.hass, all = this.config.cameras.flatMap((id) => { const s = source_of(h, id); return s ? [{ id, ...s }] : []; }); if (!all.length) return;
    const lists = await Promise.all([...new Set(all.map((c) => c.instance))].map(async (instance) => {
      const mine = all.filter((c) => c.instance === instance), was = this.fresh.split(","), list = await load_alarms(h, instance, mine.map((c) => c.camera), new Date(), { reviewed: false }).catch(() => undefined);
      return mine.filter((c) => (list ? list.some((a) => a.camera === c.camera) : was.includes(c.id))).map((c) => c.id);  // keine Antwort: Punkt bleibt, wie er war
    }));
    this.fresh = lists.flat().join();
  }
  private async load(id: string) {
    const src = this.hass.states[id]?.attributes.entity_picture, cell = () => this.renderRoot.querySelector<HTMLElement>(`[data-camera="${id}"]`), pic = () => cell()?.querySelector(".pic");
    if (!src || lost(this.hass.states[id]) || this.loading.has(id)) return;
    this.loading.add(id);
    const next = new Image(); next.alt = ""; next.src = `${src}&width=${SIZE}&height=${SIZE}&t=${Date.now()}`;
    const ok = await Promise.race([next.decode().then(() => true, () => false), new Promise<boolean>((r) => setTimeout(r, EVERY - 1e3, false))]);
    this.loading.delete(id);
    if (ok) { this.failed.delete(id); cell()?.classList.remove("old"); pic()?.replaceChildren(next); return; }
    next.src = "";  // Nach einer Pause gilt der alte Zugang nicht mehr, HA schickt gleich einen neuen: also einmal nachfassen
    if (this.failed.has(id)) cell()?.classList.add("old"); else setTimeout(() => { if (this.isConnected && !this.still) this.load(id); }, 2000);
    this.failed.add(id);
  }
  /** Pop-up zu: Vielleicht ist inzwischen etwas angesehen. */
  protected override willUpdate(changed: Map<string, unknown>) { if (changed.get("still") === true && !this.still) this.check(); }
  protected override updated() {
    super.updated();
    for (const id of this.config.cameras) if (lost(this.hass.states[id])) this.renderRoot.querySelector(`[data-camera="${id}"]`)?.classList.add("old");
  }
  static override styles = [shared, css`
    :host { flex: 1 1 0; min-block-size: 128px; max-block-size: 220px; }
    div { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: 8px; block-size: 100%; }
    button { position: relative; border-radius: var(--h-r-card); overflow: hidden; background: #2b2f30; }
    img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; }
    .old img { opacity: .35; }
    .new { position: absolute; inset-inline-end: 9px; inset-block-start: 9px; inline-size: 10px; block-size: 10px; border-radius: 50%; background: var(--h-light); box-shadow: 0 0 0 2px rgb(0 0 0 / .35); }
    .old .pic:empty::after { content: attr(data-gone); color: var(--h-soft); font-size: var(--h-xs); }
  `];
  protected override render() {
    const h = this.hass, fresh = this.fresh.split(",");
    return html`<div>${this.config.cameras.map((id) => html`<button type="button" data-camera=${id} aria-label=${(h.states[id]?.attributes.friendly_name ?? id) + (lost(h.states[id]) ? t(", nicht erreichbar") : "") + (fresh.includes(id) ? t(", neue Aufnahme") : "")}
      @click=${() => this.open("camera/" + id)}><span class="pic" data-gone=${t("nicht erreichbar")}></span>${fresh.includes(id) ? html`<i class="new"></i>` : nothing}</button>`)}</div>`;
  }
}
customElements.define("hearth-cams", HearthCams);

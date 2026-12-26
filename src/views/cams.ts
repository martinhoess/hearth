import { css, html, nothing } from "lit";
import { HearthElement, Every } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { type Config, lost, name_of } from "../base/ha.ts";
import "../blocks/embed.ts";
import { load_alarms, source_of } from "../base/frigate.ts";

const EVERY = 10e3, SIZE = 640, LINGER = 30e3;
/** Standbilder, alle zehn Sekunden neu, solange man sie sieht. Das neue Bild wird erst fertig geladen und dann getauscht, so flackert nichts. */
export class HearthCams extends HearthElement {
  static override properties = { config: { attribute: false }, still: { type: Boolean }, fresh: { state: true }, wide: { type: Boolean }, current: {}, moving: { state: true } };
  declare config: Config; /** Pop-up offen: nichts laden */ declare still: boolean; /** Kameras mit ungesehenen Alarmen von heute */ declare fresh: string; /** Desktop: im Seitenverhältnis der Kameras */ declare wide: boolean; /** Auswahl statt Startseite: diese ist gewählt, ein Klick meldet `pick` */ declare current?: string; /** laufen gerade live */ declare moving: string[];
  private quiet = new Map<string, number>(); private cards = new Map<string, object>();
  private loading = new Set<string>(); private failed = new Set<string>();
  constructor() { super(); this.still = this.wide = false; this.fresh = ""; this.moving = []; new Every(this, 60e3, () => this.check(), () => this.still); new Every(this, EVERY, () => this.config.cameras.forEach((id) => this.load(id)), () => this.still); }
  /** Der Zustand wechselt bei jeder Aufnahme, zu sehen ist nur, ob die Kamera da ist. */
  protected override differs(old: typeof this.hass, next: typeof this.hass) { return this.config.cameras.some((id) => lost(old.states[id]) !== lost(next.states[id])) || Object.values(this.motion).some((m) => old.states[m]?.state !== next.states[m]?.state); }
  private get motion() { return this.current === undefined ? this.config.motion : {}; }
  /** Live, solange der Melder an ist, und eine halbe Minute danach. */
  private follow() {
    const h = this.hass, on = this.config.cameras.filter((id) => !this.still && !lost(h.states[id]) && h.states[this.motion[id] ?? ""]?.state === "on"), kept = this.moving.filter((id) => !this.still && !on.includes(id));
    for (const id of on) { clearTimeout(this.quiet.get(id)); this.quiet.delete(id); }
    for (const id of kept) if (!this.quiet.has(id)) this.quiet.set(id, window.setTimeout(() => { this.quiet.delete(id); this.moving = this.moving.filter((x) => x !== id); }, LINGER));
    const next = this.config.cameras.filter((id) => on.includes(id) || kept.includes(id)); if (next.join() !== this.moving.join()) this.moving = next;
  }
  override disconnectedCallback() { super.disconnectedCallback(); for (const t of this.quiet.values()) clearTimeout(t); this.quiet.clear(); this.moving = []; }
  private card(id: string) { let c = this.cards.get(id); if (!c) this.cards.set(id, (c = { type: "picture-entity", entity: id, camera_view: "live", show_name: false, show_state: false, fit_mode: "cover", tap_action: { action: "none" } })); return c; }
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
    const next = new Image(); next.alt = ""; next.src = `${src}&width=${this.wide ? 2 * SIZE : SIZE}&height=${this.wide ? 2 * SIZE : SIZE}&t=${Date.now()}`;
    const ok = await Promise.race([next.decode().then(() => true, () => false), new Promise<boolean>((r) => setTimeout(r, EVERY - 1e3, false))]);
    this.loading.delete(id);
    if (ok) { this.failed.delete(id); cell()?.classList.remove("old"); pic()?.replaceChildren(next); return; }
    next.src = "";  // Nach einer Pause gilt der alte Zugang nicht mehr, HA schickt gleich einen neuen: also einmal nachfassen
    if (this.failed.has(id)) cell()?.classList.add("old"); else setTimeout(() => { if (this.isConnected && !this.still) this.load(id); }, 2000);
    this.failed.add(id);
  }
  /** Pop-up zu: Vielleicht ist inzwischen etwas angesehen. */
  protected override willUpdate(changed: Map<string, unknown>) { if (changed.get("still") === true && !this.still) this.check(); this.follow(); }
  protected override updated() {
    super.updated();
    for (const id of this.config.cameras) if (lost(this.hass.states[id])) this.renderRoot.querySelector(`[data-camera="${id}"]`)?.classList.add("old");
  }
  static override styles = [shared, css`
    :host { flex: 1 1 0; min-block-size: 128px; max-block-size: 220px; }
    div { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: 8px; block-size: 100%; }
    :host([wide]) { flex: none; max-block-size: none; } :host([wide]) div { gap: var(--h-gap, 8px); block-size: auto; grid-auto-rows: auto; } :host([wide]) button { aspect-ratio: 16 / 9; }
    :host([current]) { min-block-size: 0; max-block-size: none; } :host([current]) div { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; block-size: auto; grid-auto-rows: auto; } :host([current]) button { aspect-ratio: 16 / 9; }
    @media (hover: hover) { button:hover::after { box-shadow: inset 0 0 0 2px var(--h-high); } } button::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; } button[aria-pressed="true"]::after { box-shadow: inset 0 0 0 2px var(--h-ink); }
    b { position: absolute; inset-inline: 0; inset-block-end: 0; padding: 20px 12px 8px; text-align: start; font-weight: 500; font-size: var(--h-s); background: linear-gradient(0deg, rgb(12 13 13 / .75), transparent); } hearth-embed[fill] { position: absolute; inset: 0; pointer-events: none; }
    button { position: relative; border-radius: var(--h-r-card); overflow: hidden; background: #2b2f30; }
    img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; }
    .old img { opacity: .35; }
    .new { position: absolute; inset-inline-end: 9px; inset-block-start: 9px; inline-size: 10px; block-size: 10px; border-radius: 50%; background: var(--h-light); box-shadow: 0 0 0 2px rgb(0 0 0 / .35); }
    .old .pic:empty::after { content: attr(data-gone); color: var(--h-soft); font-size: var(--h-xs); }
  `];
  protected override render() {
    const h = this.hass, fresh = this.fresh.split(","), choose = this.current !== undefined;
    return html`<div>${this.config.cameras.map((id) => html`<button type="button" data-camera=${id} aria-pressed=${choose ? id === this.current : nothing} aria-label=${(h.states[id]?.attributes.friendly_name ?? id) + (lost(h.states[id]) ? t(", nicht erreichbar") : "") + (fresh.includes(id) ? t(", neue Aufnahme") : "")}
      @click=${() => (choose ? this.dispatchEvent(new CustomEvent("pick", { detail: id })) : this.open("camera/" + id))}><span class="pic" data-gone=${t("nicht erreichbar")}></span>${this.moving.includes(id) ? html`<hearth-embed data-hass fill .config=${this.card(id)}></hearth-embed>` : nothing}${choose ? html`<b>${name_of(h, id, this.config)}</b>` : nothing}${fresh.includes(id) ? html`<i class="new"></i>` : nothing}</button>`)}</div>`;
  }
}
customElements.define("hearth-cams", HearthCams);

import { css, html, nothing } from "lit";
import { HearthElement, Arm, Every } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Config, type Running, cancel_next } from "../base/ha.ts";
import { done_percent, phase_text, rest_text, run_color, running_now, since_text } from "../base/home.ts";

/** Was gerade läuft. Steht fest über der Leiste. Der Platz bleibt auch leer stehen, damit darüber nichts springt. */
export class HearthStrip extends HearthElement {
  static override properties = { config: { attribute: false }, column: { type: Boolean } };
  declare config: Config; /** Desktop: untereinander, der Platz für drei bleibt frei */ declare column: boolean; private counting = false; private rising = false; private arm = new Arm(this);
  constructor() { super(); new Every(this, 60e3, () => this.requestUpdate(), () => !this.counting); new Every(this, 1000, () => this.requestUpdate(), () => !this.rising); }
  protected override watched() { return this.config.running.flatMap((r) => [r.entity, r.left, r.until, r.progress, r.phase].concat(r.cancel)).filter((x): x is string => !!x); }
  static override styles = [shared, css`
    :host { block-size: var(--h-row); flex: none; }
    div { display: flex; gap: 8px; }
    :host([column]) { block-size: calc(3 * 50px + 16px); --h-row: 50px; } :host([column]) div { flex-direction: column; } :host([column]) .run { flex: none; inline-size: 100%; } :host([column]) .tight span { display: block; }
    .run { position: relative; flex: 1 1 0; display: flex; align-items: center; gap: 9px; block-size: var(--h-row); padding-inline: 12px; border-radius: var(--h-r-card); background: var(--h-card); overflow: hidden; text-align: start; color: inherit; text-decoration: none; }
    .run > * { position: relative; }
    .run > i { position: absolute; inset-block: 0; inset-inline-start: 0; background: color-mix(in srgb, var(--c) var(--h-fill), transparent); }
    ha-icon { color: oklch(from var(--c) max(l, var(--h-bright, .65)) c h); }  /* ein dunkles Lila wäre auf der Karte kaum zu sehen */
    span { font-size: var(--h-s); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    small { display: block; overflow: hidden; text-overflow: ellipsis; font-size: var(--h-xs); line-height: 1.3; color: color-mix(in srgb, currentColor 90%, transparent); } span:has(small) { line-height: 1.3; }
    b { flex: none; margin-inline-start: auto; font-weight: 500; font-size: var(--h-m); font-variant-numeric: tabular-nums; }
    .tight span { display: none; }
    .up { text-align: end; white-space: nowrap; } .up small { display: inline; font-weight: 400; } :host(:not([column])) .tight .up { line-height: 1.2; } :host(:not([column])) .tight .up small { display: block; line-height: 1.2; }  /* zu dritt ist am Telefon kein Platz nebeneinander */
    .armed { box-shadow: inset 0 0 0 2px var(--h-bad); }
    .alarm i { background: var(--h-bad); }
    .alarm :is(ha-icon, span) { color: var(--h-on-bad, #1c0f0c); }
    .alarm span { font-weight: 500; font-size: 1rem; }
  `];
  /** Scharf ist dieser eine Timer. Rückt der nächste nach, gilt der erste Tipp nicht mehr. */
  private key(r: Running) { return r.entity + this.hass.states[r.entity]?.state; }
  private tap(r: Running) {
    if (r.press) void this.call(r.press, "button.press");
    else if (r.cancel) this.arm.press(this.key(r), true, () => void cancel_next(this.hass, r.cancel!).catch(() => {}));  // den Fehler zeigt der stehen bleibende Eintrag
    else this.open(r.open!);
  }
  protected override render() {
    const s = this.hass.states, list = running_now(this.hass, this.config.running); const since = list.map((r) => since_text(s, r)); this.rising = since.some((x) => x.endsWith(" s")); this.counting = list.some((r, i) => since[i] || r.until || s[r.entity]?.attributes.ends_at);  // Sekunden nur in der ersten Minute
    return html`<div class=${list.length > 2 ? "tight" : ""}>${list.map((r) => {
      const left = rest_text(s, r) || (r.press ? t("Stopp") : ""), up = left ? "" : since_text(s, r), armed = this.arm.is(this.key(r)), what = r.press || r.cancel ? t(", beenden") : "", done = done_percent(s, r), phase = phase_text(this.hass, r);
      const look = `run ${r.alarm ? "alarm" : armed ? "armed" : ""}`, color = `--c:${run_color(r)}`, title = r.name + (phase ? ", " + phase : ""), say = (left && !r.press ? t("{}, noch {}", title, left) : up ? t("{}, seit {}", title, up) : title) + what;
      const inside = html`<i style="inline-size:${done}%"></i>${icon(armed ? "lock-open-variant" : r.icon)}<span>${r.name}${phase ? html`<small>${phase}</small>` : nothing}</span>${left ? html`<b>${left}</b>` : up ? html`<b class="up"><small>${t("seit")} </small>${up}</b>` : nothing}`;
      return r.url && !r.press && !r.cancel ? html`<a class=${look} style=${color} aria-label=${say} href=${r.url} target="_blank" rel="noopener">${inside}</a>`  // ein echter Link: nur den reicht die App an andere Apps weiter
        : html`<button type="button" class=${look} style=${color} aria-label=${say} ?disabled=${!(r.open || r.press || r.cancel)} @click=${() => this.tap(r)}>${inside}</button>`; })}</div>`;
  }
}
customElements.define("hearth-strip", HearthStrip);

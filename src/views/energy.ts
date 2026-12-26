import { css, html, nothing } from "lit";
import { HearthElement, Every } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { percent_text, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { dark_zero } from "../base/chart.ts";
import { load_day } from "../base/history.ts";
import { level, line_css } from "../blocks/line.ts";
import { type Config, type Hass, value_of } from "../base/ha.ts";
import { kwh, watts } from "../base/home.ts";

interface Use { name: string; id: string }
let prefs: Promise<Use[]> | undefined;
/** Verbraucher aus dem Energie-Dashboard von HA. Einmal je Sitzung, sie ändern sich fast nie. */
function load_uses(h: Hass): Promise<Use[]> {
  prefs ??= h.callWS<{ device_consumption?: { name?: string; stat_rate?: string; stat_consumption: string }[] }>({ type: "energy/get_prefs" })
    .then((p) => (p.device_consumption ?? []).flatMap((d) => (d.stat_rate ? [{ name: d.name ?? h.states[d.stat_rate]?.attributes.friendly_name ?? d.stat_rate, id: d.stat_rate }] : [])));
  prefs.catch(() => { prefs = undefined; }); return prefs;
}
const MOST = 6, FROM = 50;  // höchstens sechs, ab 50 W
export const flow_css = css`
    .flow { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); text-align: center; }
    .flow div { display: grid; justify-items: center; gap: 2px; } .flow ha-icon { color: var(--c); }
    .flow b { font-weight: 500; font-size: var(--h-m); font-variant-numeric: tabular-nums; } .flow small { font-size: var(--h-xs); color: var(--h-soft); }
`;
/** Netz und eingestellte Werte in diesem Augenblick. */
function flow(h: Hass, c: Config) {
  const s = h.states, grid = value_of(s[c.grid ?? ""]), now = (symbol: string, name: string, text: string, color: string) => html`<div style="--c:var(--h-${color})">${icon(symbol)}<b>${text}</b><small>${name}</small></div>`;
  return html`<div class="flow">${c.grid ? now("transmission-tower", (grid ?? 0) < 0 ? t("Einspeisung") : t("Netz"), watts(grid === undefined ? undefined : Math.abs(grid)), (grid ?? 0) < 0 ? "good" : "bad") : nothing}
    ${c.energy!.now.map((n) => { const v = value_of(s[n.entity]); return n.above !== undefined && !((v ?? 0) > n.above) ? nothing : now(n.icon, n.name, s[n.entity]?.attributes.unit_of_measurement === "%" ? (v === undefined ? "–" : percent_text(Math.round(v))) : watts(v), n.color); })}</div>`;
}
/** Desktop: Kachel mit den Werten jetzt und dem Verlauf. */
export class HearthPower extends HearthElement {
  static override properties = { config: { attribute: false }, days: { state: true } };
  declare config: Config; declare days: Record<string, number[] | null>;
  constructor() { super(); this.days = {}; new Every(this, 5 * 60e3, () => { for (const id of this.config.energy!.chart) load_day(this.hass, id).then((v) => { this.days = { ...this.days, [id]: v.length ? v : null }; }, () => { this.days = { ...this.days, [id]: this.days[id] ?? null }; }); }); }
  protected override watched() { return [this.config.grid, ...this.config.energy!.now.map((n) => n.entity)].filter((x): x is string => !!x); }
  static override styles = [shared, flow_css, css`:host { display: flex; flex-direction: column; } button { flex: 1; display: flex; flex-direction: column; gap: 12px; inline-size: 100%; padding: 14px 16px; border-radius: var(--h-r-card); background: var(--h-card); } button:hover { background: var(--h-hover); } .flow { inline-size: 100%; } hearth-plot { flex: 1; inline-size: 100%; }`];
  protected override render() {
    const chart = this.config.energy!.chart;
    return html`<button type="button" aria-label=${t("Energie")} @click=${() => this.open("page/energy")}>${flow(this.hass, this.config)}${chart.length ? html`<hearth-plot .lines=${chart.map((id, i) => ({ color: i ? "good" : "bad", values: this.days[id] }))}></hearth-plot>` : nothing}</button>`;
  }
}
/** Energie: jetzt, größte Verbraucher, Summen, Verlauf der zweiten Anlage. Verbrauch ist rot, Erzeugung grün. */
export class HearthEnergy extends HearthElement {
  static override properties = { config: { attribute: false }, uses: { state: true }, days: { state: true } };
  declare config: Config; declare uses?: Use[] | null; declare days: Record<string, number[] | null>;
  constructor() { super(); this.days = {}; new Every(this, 5 * 60e3, () => this.load()); }
  private get e() { return this.config.energy; }
  protected override watched() { const e = this.e; return !e ? [] : [this.config.grid, ...e.now.map((n) => n.entity), ...e.sums.flatMap((s) => [s.day, s.month, s.year, s.tomorrow]), e.solar?.entity, "sun.sun", ...(this.uses ?? []).map((u) => u.id)].filter((x): x is string => !!x); }
  private load() {
    const e = this.e; if (!e) return;
    load_uses(this.hass).then((u) => { this.uses = u; }, () => { this.uses ??= null; });
    const sun = this.hass.states["sun.sun"]?.attributes, night = (id: string, v: number[]) => (id === e.solar?.entity ? dark_zero(v, Date.parse(sun?.next_rising), Date.parse(sun?.next_setting)) : v);
    for (const id of [...e.chart, e.solar?.entity]) if (id) load_day(this.hass, id).then((all) => { const v = night(id, all); this.days = { ...this.days, [id]: v.length ? v : null }; }, () => { this.days = { ...this.days, [id]: this.days[id] ?? null }; });
  }
  static override styles = [shared, line_css, flow_css, css`
    .panel { background: var(--h-card); border-radius: var(--h-r-card); padding: 14px; display: grid; gap: 12px; }
    .panel hearth-chart { padding: 0; }
    .use { --c: var(--h-bad); } .use div:not(.level) { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) 58px; gap: 10px; align-items: center; font-size: var(--h-s); }
    .use span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .use b { font-weight: 300; text-align: end; font-variant-numeric: tabular-nums; } .use .level { inline-size: 100%; }
    .sums ha-icon { color: var(--c); } .sums > div { display: grid; grid-template-columns: 22px minmax(0, 1fr) 44px 58px 44px 50px; gap: 5px; min-block-size: 24px; align-items: center; font-size: var(--h-s); line-height: 1.3; }
    .sums b { font-weight: 400; text-align: end; font-variant-numeric: tabular-nums; }
    .sums .guess { color: var(--h-soft); } .sums .head { color: var(--h-soft); font-size: var(--h-xs); } .sums .head span { grid-column: 1 / 3; }
    .corner { font-weight: 300; font-size: 2.25rem; line-height: 1; font-variant-numeric: tabular-nums; }
  `];
  protected override render() {
    const e = this.e; if (!e) return html`<p class="none">${t("Für die Energieseite fehlt „energy“ in der Einstellung der Karte.")}</p>`;
    const s = this.hass.states, night = s["sun.sun"]?.state === "below_horizon";
    const known = (this.uses ?? []).map((u) => ({ name: u.name, w: value_of(s[u.id]) })).filter((u): u is { name: string; w: number } => u.w !== undefined), top = known.filter((u) => u.w >= FROM).sort((a, b) => b.w - a.w).slice(0, MOST), solar = e.solar, [first, second] = e.chart;
    return html`<div class="stack"><h3>${t("Jetzt")}</h3><div class="panel">${flow(this.hass, this.config)}
        ${first ? html`<hearth-chart zero unit="W" style="--c:var(--h-bad)" .values=${this.days[first]} .also=${second ? this.days[second] : undefined}></hearth-chart>` : nothing}</div>
      <h3>${t("Größte Verbraucher")}</h3><div class="panel use">${top.length ? top.map((u) => html`<div><span>${u.name}</span>${level((u.w / top[0].w) * 100)}<b>${watts(u.w)}</b></div>`) : html`<small>${this.uses === undefined ? t("wird geladen …") : known.length ? t("Gerade braucht kein Gerät mehr als {} W.", FROM) : t("Die Verbraucher melden sich gerade nicht.")}</small>`}</div>
      ${!e.sums.length ? nothing : html`<h3>${t("Summen")}</h3><div class="panel sums"><div class="head"><span>kWh</span><b>${t("Heute")}</b><b>${t("Morgen")}</b><b>${t("Monat")}</b><b>${t("Jahr")}</b></div>
        ${e.sums.map((x) => html`<div style="--c:var(--h-${x.color})">${icon(x.icon)}<span>${x.name}</span><b>${kwh(value_of(s[x.day]))}</b><b class="guess">${x.tomorrow ? kwh(value_of(s[x.tomorrow])) : ""}</b><b>${kwh(value_of(s[x.month]))}</b><b>${kwh(value_of(s[x.year]))}</b></div>`)}</div>`}
      ${solar ? html`<h3>${solar.name}</h3><hearth-chart zero unit="W" style="--c:var(--h-good)" .corner=${48} .values=${this.days[solar.entity]}><div class="corner">${watts(night ? 0 : value_of(s[solar.entity]))}</div></hearth-chart>` : nothing}</div>`;
  }
}
customElements.define("hearth-energy", HearthEnergy); customElements.define("hearth-power", HearthPower);

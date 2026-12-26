import { css, html, nothing } from "lit";
import { HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { locale, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Config, type Hass, clock, degrees, lost, number } from "../base/ha.ts";
import { type Forecast, Forecasts, is_dark, next_days, next_hours, weather_icon } from "../base/weather.ts";

const weekday = (f: Forecast) => new Date(f.datetime).toLocaleDateString(locale(), { weekday: "short" }).replace(".", ""), round = (v: number) => number(Math.round(v) || 0, 0) + "°";  // sonst „-0°“
const row_css = css`
  .row { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); text-align: center; } .row > span { display: grid; justify-items: center; gap: 4px; line-height: 1.2; }
  .row small { font-size: var(--h-xs); color: var(--h-soft); white-space: nowrap; } .row b { font-weight: 400; font-size: var(--h-s); white-space: nowrap; } .row em { font-style: normal; font-size: var(--h-xs); color: var(--h-soft); } .row ha-icon { color: var(--h-cool); }
  .none { color: var(--h-soft); font-size: var(--h-s); }
`;
const hours = (h: Hass, list: Forecast[]) => html`<span class="row">${list.map((f) => html`<span><small>${clock(new Date(f.datetime))}</small>${icon(weather_icon(f.condition, is_dark(h, Date.parse(f.datetime))))}<b>${round(f.temperature)}</b></span>`)}</span>`;
abstract class Sky extends HearthElement {
  static override properties = { config: { attribute: false } };
  declare config: Config; protected sky = new Forecasts(this, () => this.config.weather!.entity);
  protected override differs(old: Hass, next: Hass) { const id = this.config.weather!.entity, back = lost(old.states[id]) && !lost(next.states[id]); if (back) this.sky.end(); return back || super.differs(old, next); }
  protected get missing() { return html`<span class="none">${this.sky.failed ? t("Die Vorhersage ist gerade nicht erreichbar.") : t("wird geladen …")}</span>`; }
}
/** Kachel: sechs Stunden, darunter sechs Tage. Die Ist-Temperatur steht nicht dabei, die kennt nur ein Fühler vor Ort. */
export class HearthSky extends Sky {
  static override styles = [shared, row_css, css`:host { container-type: inline-size; } button { display: grid; align-content: center; gap: 14px; inline-size: 100%; block-size: 100%; padding: 14px 12px; border-radius: var(--h-r-card); background: var(--h-card); } button:hover { background: var(--h-hover); }
    @container (max-width: 300px) { button { gap: 10px; padding-inline: 8px; } .row > :nth-child(6) { display: none; } .row em { display: block; } }`];
  protected override render() {
    const { hours: h, days: d } = this.sky;
    return html`<button type="button" aria-label=${t("Wetter")} @click=${() => this.open("page/weather")}>${h ? hours(this.hass, next_hours(h, 6)) : nothing}${d ? html`<span class="row">${next_days(d, 6, 1).map((f) => html`<span><small>${weekday(f)}</small>${icon(weather_icon(f.condition))}<b>${round(f.temperature)}${f.templow == null ? nothing : html` <em>${round(f.templow)}</em>`}</b></span>`)}</span>` : nothing}${h || d ? nothing : this.missing}</button>`;
  }
}
/** Seite: eigener Fühler, Stunden, eine Woche mit Regen. */
export class HearthWeather extends Sky {
  protected override watched() { return [this.config.weather!.sensor].filter((x): x is string => !!x); }
  static override styles = [shared, row_css, css`
    section { display: grid; gap: 20px; padding: 18px; border-radius: var(--h-r-card); background: var(--h-card); } header { font-weight: 300; font-size: 2.75rem; line-height: 1; } header small { font-weight: 400; font-size: var(--h-s); color: var(--h-soft); margin-inline-start: 10px; }
    .days { display: grid; gap: 12px; border-block-start: 1px solid var(--h-line); padding-block-start: 16px; } .days div { display: grid; grid-template-columns: minmax(0, 1fr) 22px 4.5rem 3rem 3rem; align-items: center; gap: 8px; } .days ha-icon { color: var(--h-cool); }
    .days small { color: var(--h-cool); font-size: var(--h-s); text-align: end; } .days b { font-weight: 400; text-align: end; } .days i { font-style: normal; color: var(--h-soft); text-align: end; }
  `];
  protected override render() {
    const { hours: h, days: d } = this.sky, own = this.hass.states[this.config.weather!.sensor ?? ""], rain = this.hass.states[this.config.weather!.entity]?.attributes.precipitation_unit ?? "mm", today = new Date().toDateString();
    return html`<section>${lost(own) ? nothing : html`<header>${degrees(own)}<small>${t("draußen")}</small></header>`}${h ? hours(this.hass, next_hours(h, 7)) : nothing}
      ${d ? html`<div class="days">${next_days(d, 7).map((f) => html`<div><span>${new Date(f.datetime).toDateString() === today ? t("Heute") : new Date(f.datetime).toLocaleDateString(locale(), { weekday: "long" })}</span>${icon(weather_icon(f.condition))}<small>${f.precipitation ? number(f.precipitation) + " " + rain : ""}</small><b>${round(f.temperature)}</b><i>${f.templow == null ? "" : round(f.templow)}</i></div>`)}</div>` : nothing}${h || d ? nothing : this.missing}</section>`;
  }
}
customElements.define("hearth-sky", HearthSky); customElements.define("hearth-weather", HearthWeather);

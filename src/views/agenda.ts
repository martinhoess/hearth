import { css, html, nothing } from "lit";
import { HearthElement, Every } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { short_day, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { line, line_css } from "../blocks/line.ts";
import { type Config, clock } from "../base/ha.ts";
import { type Entry, by_day, day_name, day_start, load_week, on_day } from "../base/calendar.ts";

const MOST = 2;
/** Lädt die Termine und hält sie frisch. `null` heißt: kein Kalender antwortet. */
abstract class Dates extends HearthElement {
  static override properties = { config: { attribute: false }, list: { state: true }, days: { type: Number } };
  declare config: Config; declare list?: Entry[] | null; /** so weit voraus */ declare days: number;
  constructor() { super(); this.days = 7; new Every(this, 5 * 60e3, () => { this.requestUpdate(); load_week(this.hass, this.config.calendars, new Date(), this.days).then((l) => { this.list = l; }, () => { this.list ??= null; }); }); }
}
/** Uhrzeit nur an dem Tag, an dem er beginnt. */
const label = (e: Entry, day: Date) => html`${e.all_day || e.start < day ? nothing : html`<time>${clock(e.start)}</time> `}${e.title}`;

/** Termine flach: links heute, rechts morgen, höchstens zwei je Tag. */
export class HearthAgenda extends Dates {
  static override styles = [shared, css`
    button { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; block-size: var(--h-row); inline-size: 100%; text-align: start; }
    .day { display: flex; flex-direction: column; justify-content: center; gap: 1px; block-size: 100%; padding-inline: 11px; border-radius: var(--h-r-card); background: var(--h-card); }
    small { font-size: var(--h-xs); line-height: 1.15; color: var(--h-soft); margin-block-end: 2px; }
    small:has(+ span:last-child) { margin-block-end: 5px; }  /* nur ein Termin: da ist Platz für mehr Luft */
    .day span { display: flex; align-items: center; gap: 6px; font-size: var(--h-s); line-height: 1.15; }
    ha-icon { --mdc-icon-size: 16px; color: var(--c); }
    b { font-weight: 400; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .none { color: var(--h-soft); }
  `];
  protected override render() {
    const now = new Date(), column = (plus: number) => {
      const day = day_start(now, plus), all = on_day((this.list ?? []).filter((e) => e.calendar.home !== false), day, now);
      return html`<span class="day"><small>${plus ? t("Morgen") : t("Heute")}${all.length > MOST ? " +" + (all.length - MOST) : ""}</small>${this.list === undefined ? nothing : this.list === null ? html`<span class="none">${t("nicht erreichbar")}</span>`
        : all.length ? all.slice(0, MOST).map((e) => html`<span style="--c:var(--h-${e.calendar.color ?? "plum"})">${icon(e.calendar.icon)}<b>${label(e, day)}</b></span>`) : html`<span class="none">${t("frei")}</span>`}</span>`; };
    return html`<button type="button" aria-label=${t("Termine der Woche")} @click=${() => this.open("page/week")}>${column(0)}${column(1)}</button>`;
  }
}
/** Eine Woche als Liste, auch Wiederkehrendes. */
export class HearthWeek extends Dates {
  static override styles = [shared, line_css];
  protected override render() {
    const now = new Date(), list = this.list?.filter((e) => +e.end > +now).sort((a, b) => Math.max(+a.start, +day_start(now)) - Math.max(+b.start, +day_start(now)));
    return html`<div class="stack">${this.list === undefined ? html`<p class="none">${t("Termine werden geladen …")}</p>` : !list ? html`<p class="none">${t("Kein Kalender antwortet.")}</p>` : !list.length ? html`<p class="none">${t("In den nächsten sieben Tagen steht nichts an.")}</p>`
      : list.map((e) => line({ icon: e.calendar.icon, color: e.calendar.color ?? "plum", name: label(e, day_start(now)), value: html`<i>${day_name(e.start, now)}</i>` }))}</div>`;
  }
}
/** Desktop: heute und die nächsten Tage mit Terminen untereinander. Als Kachel höchstens vier Tage ohne Wiederkehrendes, mit `full` alles. */
export class HearthDays extends Dates {
  static override properties = { ...Dates.properties, full: { type: Boolean } };
  declare full: boolean;
  static override styles = [shared, css`
    .days { display: grid; gap: 12px; inline-size: 100%; text-align: start; padding: 14px 16px; border-radius: var(--h-r-card); background: var(--h-card); } button.days:hover { background: var(--h-hover); }
    .day { display: grid; grid-template-columns: 4.75rem minmax(0, 1fr); font-size: var(--h-s); }
    .day > b { font-weight: 400; line-height: 1.75rem; color: var(--h-soft); } .today > b { font-weight: 500; color: var(--h-light); }
    .day > span > span { display: flex; align-items: center; gap: 10px; min-block-size: 1.75rem; line-height: 1.3; } i { font-style: normal; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } :host([full]) i { white-space: normal; }
    ha-icon { --mdc-icon-size: 18px; color: var(--c); } small { margin-inline-start: auto; padding-inline-start: 8px; color: var(--h-soft); font-size: var(--h-xs); white-space: nowrap; } .none { color: var(--h-soft); }
  `];
  protected override render() {
    const now = new Date(), list = this.list, days = list ? by_day(this.full ? list : list.filter((e) => e.calendar.home !== false), this.full ? 99 : 4, now) : [];
    const inside = list === undefined ? html`<span class="none">${t("Termine werden geladen …")}</span>` : list === null ? html`<span class="none">${t("Kein Kalender antwortet.")}</span>`
      : days.map(({ day, entries }, n) => html`<span class="day ${n ? "" : "today"}"><b>${day_name(day, now)}</b><span>${entries.length ? entries.slice(0, this.full ? 99 : 4).map(({ entry: e, until }) => html`<span style="--c:var(--h-${e.calendar.color ?? "plum"})">${icon(e.calendar.icon)}<i>${label(e, day)}</i>${until ? html`<small>${t("bis {}", short_day(until))}</small>` : nothing}</span>`) : html`<span class="none">${t("frei")}</span>`}</span></span>`);
    return this.full ? html`<div class="days">${inside}</div>` : html`<button type="button" class="days" aria-label=${t("Alle Termine")} @click=${() => this.open("page/week")}>${inside}</button>`;
  }
}
customElements.define("hearth-days", HearthDays); customElements.define("hearth-agenda", HearthAgenda); customElements.define("hearth-week", HearthWeek);

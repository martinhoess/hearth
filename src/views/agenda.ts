import { css, html, nothing } from "lit";
import { HearthElement, Every } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { short_day, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { line, line_css } from "../blocks/line.ts";
import { type Config, clock, limit } from "../base/ha.ts";
import { type Entry, by_day, day_name, day_start, load_week, ranked_day } from "../base/calendar.ts";

/** Lädt die Termine und hält sie frisch. `null` heißt: kein Kalender antwortet. */
abstract class Dates extends HearthElement {
  static override properties = { config: { attribute: false }, list: { state: true }, days: { type: Number } };
  declare config: Config; declare list?: Entry[] | null; /** so weit voraus */ declare days: number;
  constructor() { super(); this.days = 7; new Every(this, 5 * 60e3, () => { this.requestUpdate(); load_week(this.hass, this.config.calendars, new Date(), this.days).then((l) => { this.list = l; }, () => { this.list ??= null; }); }); }
}
/** Uhrzeit nur an dem Tag, an dem er beginnt. Abgehaktes ist grau. */
const label = (e: Entry, day: Date) => { const text = html`${e.all_day || e.start < day ? nothing : html`<time>${clock(e.start)}</time> `}${e.title}`; return e.done ? html`<span style="color:var(--h-soft)">${text}</span>` : text; };
const color = (e: Entry) => (e.done ? "soft" : e.calendar.color ?? "plum"), sign = (e: Entry) => (e.done ? "check-circle" : e.calendar.icon);

/** Termine flach: eine Zeile für heute, eine für morgen, ohne Angabe höchstens zwei je Tag. */
export class HearthAgenda extends Dates {
  static override styles = [shared, css`
    button { display: grid; grid-template-columns: max-content minmax(0, 1fr); align-content: center; gap: 2px 12px; block-size: var(--h-row); inline-size: 100%; padding-inline: 14px; border-radius: var(--h-r-card); background: var(--h-card); text-align: start; }
    .day { grid-column: 1 / -1; display: grid; grid-template-columns: subgrid; align-items: center; block-size: 24px; font-size: var(--h-s); } .day > span { display: flex; align-items: center; gap: 10px; }
    .day > b { font-weight: 400; color: var(--h-soft); } .day:first-child > b { font-weight: 500; color: var(--h-light); }
    .list { flex: 1; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, max-content); gap: 14px; }  /* wird es eng, kürzt das nur den längeren */
    .list > span { display: flex; align-items: center; gap: 7px; }
    ha-icon { --mdc-icon-size: 17px; color: var(--c); }
    i { font-style: normal; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    small { flex: none; font-size: var(--h-xs); } small, .none { color: var(--h-soft); }
  `];
  protected override render() {
    const now = new Date(), most = limit(this.config, "events", 2), row = (plus: number) => {
      const day = day_start(now, plus), all = ranked_day(this.list ?? [], day, now);
      return html`<span class="day"><b>${plus ? t("Morgen") : t("Heute")}</b><span><span class="list">${this.list === undefined ? nothing : this.list === null ? html`<span class="none">${t("nicht erreichbar")}</span>`
        : all.length ? all.slice(0, most).map((e) => html`<span style="--c:var(--h-${color(e)})">${icon(sign(e))}<i>${label(e, day)}</i></span>`) : html`<span class="none">${t("frei")}</span>`}</span>${all.length > most ? html`<small>+${all.length - most}</small>` : nothing}</span></span>`; };
    return html`<button type="button" aria-label=${t("Alle Termine")} @click=${() => this.open("page/week")}>${row(0)}${row(1)}</button>`;
  }
}
/** Die nächsten Tage als Liste, auch Wiederkehrendes. */
export class HearthWeek extends Dates {
  static override styles = [shared, line_css];
  protected override render() {
    const now = new Date(), list = this.list?.filter((e) => +e.end > +now).sort((a, b) => Math.max(+a.start, +day_start(now)) - Math.max(+b.start, +day_start(now)));
    return html`<div class="stack">${this.list === undefined ? html`<p class="none">${t("Termine werden geladen …")}</p>` : !list ? html`<p class="none">${t("Kein Kalender antwortet.")}</p>` : !list.length ? html`<p class="none">${t("In den nächsten {} Tagen steht nichts an.", this.days)}</p>`
      : list.map((e) => line({ icon: sign(e), color: color(e), name: label(e, day_start(now)), value: html`<i>${day_name(e.start, now)}</i>` }))}</div>`;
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
    ha-icon { --mdc-icon-size: 18px; color: var(--c); } small { margin-inline-start: -5px; color: var(--h-soft); font-size: inherit; white-space: nowrap; } .more { margin-inline-start: auto; font-size: var(--h-xs); } .none { color: var(--h-soft); }
  `];
  protected override render() {
    const now = new Date(), list = this.list, days = list ? by_day(this.full ? list : list.filter((e) => e.calendar.home !== false), this.full ? Infinity : 4, now, this.full ? Infinity : limit(this.config, "events", 4), list) : [];
    const inside = list === undefined ? html`<span class="none">${t("Termine werden geladen …")}</span>` : list === null ? html`<span class="none">${t("Kein Kalender antwortet.")}</span>`
      : days.map(({ day, entries, more }, n) => html`<span class="day ${n ? "" : "today"}"><b>${day_name(day, now)}</b><span>${entries.length ? entries.map(({ entry: e, until }, i) => html`<span style="--c:var(--h-${color(e)})">${icon(sign(e))}<i>${label(e, day)}</i>${until ? html`<small>(${t("bis {}", short_day(until))})</small>` : nothing}${more && i === entries.length - 1 ? html`<small class="more">+${more}</small>` : nothing}</span>`) : html`<span class="none">${t("frei")}</span>`}</span></span>`);
    return this.full ? html`<div class="days">${inside}</div>` : html`<button type="button" class="days" aria-label=${t("Alle Termine")} @click=${() => this.open("page/week")}>${inside}</button>`;
  }
}
customElements.define("hearth-days", HearthDays); customElements.define("hearth-agenda", HearthAgenda); customElements.define("hearth-week", HearthWeek);

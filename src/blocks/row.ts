import { css, html, nothing } from "lit";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { state_icon, icon } from "../base/icon.ts";
import { clock, color_of, is_active, lost } from "../base/ha.ts";
import { phase_text } from "../base/home.ts";
import { HearthSwitch, has_controls } from "./switch.ts";

/** Eine Gerätezeile: Symbol, Name, nächste Schaltung, Geräteseite, Schalter. */
export class HearthRow extends HearthSwitch {
  static override styles = [shared, css`
    .row { display: flex; align-items: center; gap: 12px; min-block-size: 52px; background: var(--h-card); border-radius: var(--h-r-card); padding-inline: 14px 8px; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
    .row > :is(ha-icon, ha-state-icon) { color: var(--h-soft); }
    .on > :is(ha-icon, ha-state-icon) { color: var(--c); }
    .name { flex: 1; font-size: var(--h-m); line-height: 1.25; }
    small { display: block; font-size: var(--h-xs); color: var(--h-soft); }
    button { inline-size: 44px; block-size: 44px; display: grid; place-items: center; flex: none; }
    .more { --mdc-icon-size: 20px; color: var(--h-soft); }
    .more ha-icon { --mdc-icon-size: 20px; }
    .more.planned { color: var(--h-light); }
    .switch { inline-size: 52px; }
    .switch::before { content: ""; grid-area: 1/1; inline-size: 46px; block-size: 28px; border-radius: 14px; background: var(--h-high); }
    .switch::after { content: ""; grid-area: 1/1; inline-size: 22px; block-size: 22px; border-radius: 50%; background: var(--h-knob, var(--h-ink)); translate: -9px 0; transition: translate var(--h-quick) ease-out; }
    .switch[aria-pressed="true"]::before { background: var(--c); }
    .switch[aria-pressed="true"]::after { translate: 9px 0; }
    .switch.armed::before { outline: 2px solid var(--h-bad); outline-offset: 2px; }
    .switch:disabled { opacity: .4; }
  `];
  /** Der Eintrag im Laufbalken zu diesem Gerät, wenn er eine Phase nennt. */
  private get run() { const a = this.option?.active; return a ? this.config.running.find((r) => r.phase && r.entity === a) : undefined; }
  protected override watched() { const p = this.run?.phase; return p ? [...super.watched(), p] : super.watched(); }
  protected override render() {
    const h = this.hass, id = this.entity, s = this.state, on = this.on, o = this.option, name = this.label, armed = this.armed, plan = this.plan, run = this.run;
    return html`<div class="row ${on ? "on" : ""}" style="--c:var(--h-${color_of(id, o)})" @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up} @pointercancel=${this.up} @contextmenu=${this.menu}>
      ${armed ? icon("lock-open-variant") : state_icon(h, s, o?.icon)}
      <span class="name">${name}${armed ? html`<small>${t("zum Bestätigen noch einmal tippen")}</small>` : lost(s) ? html`<small>${t("nicht erreichbar")}</small>` : plan ? html`<small>${plan.what === "off" ? t("aus um {}", clock(plan.at)) : t("an um {}", clock(plan.at))}</small>` : o?.active && is_active(h, id, o) ? html`<small>${(run && phase_text(h, run)) || t("läuft")}</small>` : nothing}</span>
      ${this.page ? html`<button type="button" class="more ${plan ? "planned" : ""}" aria-label=${t("{} einstellen", name)} @click=${this.details}>${icon(has_controls(id) ? "tune-variant" : "timer-outline")}</button>` : nothing}
      <button type="button" class="switch ${armed ? "armed" : ""}" aria-pressed=${on} aria-label=${name} ?disabled=${lost(s)} @click=${this.press}></button>
    </div>`;
  }
}
customElements.define("hearth-row", HearthRow);

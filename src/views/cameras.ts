import { css, html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { until } from "lit/directives/until.js";
import { HearthElement, Every } from "../base/element.ts";
import { live_card } from "../blocks/embed.ts";
import { shared } from "../base/style.ts";
import { locale, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Config, clock, lost } from "../base/ha.ts";
import { day_start } from "../base/calendar.ts";
import { type Alarm, type Kind, KINDS, alarm_name, kind_name, clip_path, plays_hls, load_alarms, mark_seen, picture, sign, source_of } from "../base/frigate.ts";

export const BACK = 6;
/** Livebild und Aufnahmen. Die Pfeile wechseln die Kamera, bei einer Aufnahme die Aufnahme. Die Liste gehört immer zur gezeigten Kamera. */
export class HearthCameras extends HearthElement {
  static override properties = { config: { attribute: false }, entity: {}, past: { state: true }, kind: { state: true }, playing: { state: true }, list: { state: true }, clip: { state: true }, broken: { state: true } };
  declare config: Config; declare entity: string; /** Gewählter Tag. Ohne Angabe heute, das wandert um Mitternacht mit. */ declare past?: Date; declare kind?: Kind; /** Offene Aufnahme. Sie bleibt offen, auch wenn sie nicht mehr in der Liste steht. */ declare playing?: Alarm; declare list?: Alarm[] | null; declare clip?: string; declare broken: boolean;
  /** Tipp aufs Livebild. Am Telefon öffnet er den Dialog von HA, dort gibt es das Vollbild. */ protected tap = "more-info";
  protected card?: { entity: string }; protected asked = "";
  constructor() { super(); this.broken = false; new Every(this, 60e3, () => this.load()); }
  protected override watched() { return []; }
  protected override differs(old: typeof this.hass, next: typeof this.hass) { return lost(old.states[this.entity]) !== lost(next.states[this.entity]); }
  protected get source() { return source_of(this.hass, this.entity); }
  protected get shown() { return (this.list ?? []).filter((a) => !this.kind || a.kind === this.kind); }
  protected get date() { return this.past ?? day_start(new Date()); }
  protected at(all: Alarm[]) { return all.findIndex((a) => a.id === this.playing?.id); }
  protected async load() {
    const s = this.source, day = this.date, what = this.entity + +day; this.asked = what; if (!s) { this.list = null; return; }
    const list = await load_alarms(this.hass, s.instance, [s.camera], day).catch(() => null);
    if (this.asked === what) this.list = list ?? this.list ?? null;  // inzwischen andere Kamera oder anderer Tag
  }
  protected go(entity: string, past: Date | undefined) { this.entity = entity; this.past = past; this.live(); this.list = undefined; this.load(); }
  protected shift(days: number) { const day = day_start(this.date, days); this.go(this.entity, +day < +day_start(new Date()) ? day : undefined); }
  /** Ohne leere Adresse behält der Browser den Player samt Bild im Speicher, auch wenn das Element längst weg ist. */
  private eject() { const v = this.renderRoot.querySelector("video"); if (v) { v.removeAttribute("src"); v.load(); } this.clip = undefined; }
  override disconnectedCallback() { super.disconnectedCallback(); this.live(); }  // HA hängt die Seite nach fünf Minuten im Hintergrund aus und später wieder ein, dann geht es live weiter
  protected live = () => { this.eject(); this.playing = undefined; this.broken = false; };
  protected async play(a: Alarm) {
    const s = this.source; if (!s) return;
    this.eject(); this.playing = a; this.broken = false;
    if (!a.seen) mark_seen(this.hass, s.instance, a.id).then(() => { this.list = this.list?.map((x) => (x.id === a.id ? { ...x, seen: true } : x)); }, () => {});
    const url = await sign(this.hass, clip_path(s.instance, a, plays_hls())).catch(() => undefined);
    if (this.playing === a) { this.clip = url; this.broken = !url; }
  }
  protected step(n: number) {
    const all = this.shown, at = this.at(all), cams = this.config.cameras;
    if (!this.playing) this.go(cams[(cams.indexOf(this.entity) + n + cams.length) % cams.length], this.past); else if (!all.length) this.live(); else this.play(all[at < 0 ? 0 : (at + n + all.length) % all.length]);
  }
  /** Dasselbe Objekt, solange die Kamera dieselbe ist, sonst finge das Livebild bei jedem Zeichnen neu an. */
  protected live_card() { if (this.card?.entity !== this.entity) this.card = live_card(this.entity, this.tap); return this.card; }
  static override styles = [shared, css`
    .stage { position: sticky; inset-block-start: -4px; z-index: 1; block-size: 232px; border-radius: var(--h-r-card); overflow: hidden; background: #2b2f30; box-shadow: 0 0 0 8px var(--h-sheet); }
    .stage hearth-embed { block-size: 100%; } video { inline-size: 100%; block-size: 100%; object-fit: contain; background: #000; display: block; }
    .stage p { position: absolute; inset: auto 60px 40px; text-align: center; font-size: var(--h-s); color: var(--h-soft); }
    .tag { position: absolute; inset-inline: 0; inset-block-start: 10px; display: flex; justify-content: center; gap: 6px; pointer-events: none; }
    .tag b { display: flex; align-items: center; gap: 6px; block-size: 28px; padding-inline: 11px; border-radius: 14px; background: rgb(0 0 0 / .6); font-weight: 500; font-size: var(--h-s); font-variant-numeric: tabular-nums; } .tag ha-icon { --mdc-icon-size: 16px; }
    .tag .on { background: var(--h-light); color: var(--h-on-light); }
    .arrow { position: absolute; inset-block: 0; margin-block: auto; inline-size: 44px; block-size: 44px; border-radius: 50%; background: rgb(0 0 0 / .55); display: grid; place-items: center; }
    .left { inset-inline-start: 10px; } .right { inset-inline-end: 10px; }
    .bar { display: grid; gap: 7px; } .days { grid-template-columns: 76px minmax(0, 1fr) 76px; } .kinds { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    .bar > * { min-block-size: 44px; border-radius: var(--h-r-btn); background: var(--h-card); color: var(--h-soft); font-size: var(--h-s); display: grid; place-items: center; }
    .bar > button[aria-pressed="true"] { background: var(--h-ink); color: var(--h-on-light); } .bar > .now[aria-pressed="true"] { background: var(--h-light); }
    .pick { grid-template-columns: 44px minmax(0, 1fr) 44px; color: var(--h-ink); text-align: center; } .pick button { inline-size: 100%; block-size: 44px; display: grid; place-items: center; } .pick button:disabled { opacity: .3; }
    .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
    .item { border-radius: var(--h-r-btn); background: var(--h-card); overflow: hidden; text-align: start; } .playing .item { opacity: .5; } .playing .item[aria-current="true"] { opacity: 1; background: var(--h-high); }
    .top { display: flex; align-items: center; gap: 6px; block-size: 30px; padding-inline: 9px; font-size: var(--h-s); font-weight: 500; font-variant-numeric: tabular-nums; } .top ha-icon { --mdc-icon-size: 16px; margin-inline-start: auto; color: var(--h-soft); }
    .new { inline-size: 8px; block-size: 8px; border-radius: 50%; background: var(--h-light); flex: none; }
    img { display: block; inline-size: 100%; block-size: 74px; object-fit: cover; background: #2b2f30; } img:not([src]) { visibility: hidden; }
    .none { grid-column: 1 / -1; color: var(--h-soft); font-size: var(--h-s); padding: 10px 6px; }
  `];
  protected override render() {
    const h = this.hass, s = this.source, all = this.shown, at = this.at(all), a = this.playing, off = lost(h.states[this.entity]);
    return html`<div class="stack"><div class="stage">
        ${a ? html`${this.clip ? html`<video playsinline autoplay muted controls .muted=${true} src=${this.clip} @error=${() => { this.broken = true; }}></video>` : nothing}${this.broken ? html`<p>${t("Diese Aufnahme lässt sich hier nicht abspielen.")}</p>` : nothing}`
          : off ? html`<p>${t("Die Kamera ist gerade nicht erreichbar.")}</p>` : html`<hearth-embed data-hass fill .config=${this.live_card()}></hearth-embed>`}
        <div class="tag">${a ? html`<b>${icon(KINDS[a.kind].icon)}${clock(new Date(a.start))}</b>${at < 0 ? nothing : html`<b>${at + 1}/${all.length}</b>`}` : html`<b class="on">Live</b>`}</div>
        <button type="button" class="arrow left" aria-label=${a ? t("Vorige Aufnahme") : t("Vorige Kamera")} @click=${() => this.step(-1)}>${icon("chevron-left")}</button><button type="button" class="arrow right" aria-label=${a ? t("Nächste Aufnahme") : t("Nächste Kamera")} @click=${() => this.step(1)}>${icon("chevron-right")}</button></div>
      ${!s ? nothing : html`<div class="bar days"><button type="button" aria-pressed=${!this.past} @click=${() => this.past && this.go(this.entity, undefined)}>${t("Heute")}</button>
        <div class="pick"><button type="button" aria-label=${t("Tag zurück")} ?disabled=${+this.date <= +day_start(new Date(), -BACK)} @click=${() => this.shift(-1)}>${icon("chevron-left")}</button><span>${this.date.toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "long" })}</span><button type="button" aria-label=${t("Tag vor")} ?disabled=${!this.past} @click=${() => this.shift(1)}>${icon("chevron-right")}</button></div>
        <button type="button" class="now" aria-pressed=${!a} @click=${this.live}>Live</button></div>
      <div class="bar kinds">${(Object.keys(KINDS) as Kind[]).map((k) => html`<button type="button" aria-pressed=${this.kind === k} aria-label=${t("Nur {}", kind_name(k))} @click=${() => { this.kind = this.kind === k ? undefined : k; if (this.at(this.shown) < 0) this.live(); }}>${icon(KINDS[k].icon)}</button>`)}</div>
      <div class="grid ${a ? "playing" : ""}">${repeat(all, (x) => x.id, (x) => html`<button type="button" class="item" aria-current=${x.id === a?.id} aria-label=${alarm_name(x) + (x.seen ? "" : t(", neu"))} @click=${() => this.play(x)}>
          <span class="top">${x.seen ? nothing : html`<i class="new"></i>`}${clock(new Date(x.start))}${icon(KINDS[x.kind].icon)}</span><img alt="" loading="lazy" src=${until(picture(h, s.instance, x) ?? nothing, nothing)}></button>`)}
        ${all.length ? nothing : html`<p class="none">${this.list === undefined ? t("wird geladen …") : this.list === null ? t("Frigate antwortet gerade nicht.") : t("Keine Aufnahmen.")}</p>`}</div>`}</div>`;
  }
}
customElements.define("hearth-cameras", HearthCameras);

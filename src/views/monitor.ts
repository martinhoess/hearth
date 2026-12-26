import { css, html, nothing, svg } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { until } from "lit/directives/until.js";
import { shared } from "../base/style.ts";
import { locale, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { clock, lost, name_of } from "../base/ha.ts";
import { day_start } from "../base/calendar.ts";
import { type Alarm, type Kind, type Segment, KINDS, alarm_text, kind_name, load_segments, minute_of, next_recorded, picture, time_at } from "../base/frigate.ts";
import { CLOSEST, type View, WHOLE, moved, transform, zoomed } from "../base/view.ts";
import { BACK, HearthCameras } from "./cameras.ts";
import { stage_css } from "../blocks/stage.ts";
import "./cams.ts";

const DAY = 1440, NEAR = 8, SPOT = "spot", LASTS = 5 * 60e3, AGAIN = 2 * 60e3;
const lasts = (a: Alarm) => { const s = Math.round((a.end - a.start) / 1000); return s < 60 ? s + " s" : Math.round(s / 60) + " min"; };
/** Kameraseite am Desktop: großes Bild mit der Zeitleiste des Tages, darunter alle Kameras und die Alarme der gezeigten. Laden und Abspielen kommen von der Seite am Telefon. */
export class HearthMonitor extends HearthCameras {
  static override properties = { ...HearthCameras.properties, segments: { state: true }, drag: { state: true }, paused: { state: true }, view: { state: true }, full: { state: true } };
  declare segments: Segment[]; /** Minute unter dem Zeiger, solange gezogen wird */ declare drag?: number; declare paused: boolean; /** Gezeigter Ausschnitt des großen Bildes */ declare view: View; /** Vollbild */ declare full: boolean;
  constructor() { super(); this.segments = []; this.paused = false; this.view = WHOLE; this.full = false; }
  override connectedCallback() { super.connectedCallback(); document.addEventListener("fullscreenchange", this.sized); if (this.hasUpdated) this.sized(); }  // im Vollbild ausgehängt: das Ende hat niemand gehört
  override disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener("fullscreenchange", this.sized); }
  protected override tap = "none";  // vergrößern und Vollbild gibt es hier selbst
  private loaded = { what: "", at: 0 };
  private get video() { return this.renderRoot.querySelector("video"); }
  protected override async load() {
    const s = this.source, what = this.entity + +this.date, both = super.load(); if (!s) { this.segments = []; return both; }
    if (this.loaded.what === what && (this.past || Date.now() - this.loaded.at < AGAIN)) return both;  // bei Daueraufnahme sind das gut 8000 Zeilen am Tag
    const got = await load_segments(this.hass, s.instance, s.camera, this.date, this.loaded.what === what ? this.segments : []).catch(() => undefined);
    if (this.asked === what && got) { this.segments = got; this.loaded = { what, at: Date.now() }; }
    return both;
  }
  protected override go(entity: string, past: Date | undefined) { if (entity !== this.entity) this.view = WHOLE; this.segments = []; this.loaded = { what: "", at: 0 }; super.go(entity, past); }
  protected override play(a: Alarm) { this.paused = false; return super.play(a); }
  /** Was an dieser Minute käme: ein naher Alarm, sonst die nächste aufgenommene Stelle, rechts von jetzt das Livebild. */
  private target(minute: number): Alarm | undefined {
    const at = time_at(this.date, minute); if (!this.past && at >= Date.now() - 3 * 60e3) return undefined;
    const near = this.shown.map((a) => ({ a, far: Math.abs(minute_of(a.start, this.date) - minute) })).sort((a, b) => a.far - b.far)[0]; if (near && near.far <= NEAR) return near.a;
    const start = next_recorded(this.segments, at), s = this.source; return start === undefined || !s ? undefined : { id: SPOT, camera: s.camera, start, end: Math.min(Date.now(), start + LASTS), kind: "motion", seen: true, picture: "" };
  }
  private drop(minute: number) { const a = this.target(minute); this.drag = undefined; if (a) this.play(a); else this.live(); }
  /** Am Ausgangspunkt losgelassen meldet der Browser kein `change`, die Vorschau bliebe stehen. */
  private settle = () => setTimeout(() => { this.drag = undefined; });
  /** Nach der Uhr, nicht nach der Liste: Auch von einer Stelle ohne Alarm aus geht es zum nächsten. */
  private hop(later: boolean) {
    const all = this.shown, from = this.playing?.start ?? Infinity, next = later ? all.findLast((a) => a.start > from) : all.find((a) => a.start < from);
    if (next) this.play(next); else if (later) this.live();
  }
  /** Mit den Pfeiltasten von Alarm zu Alarm: Minutenweise käme man aus dem Einrasten nicht heraus. */
  private key = (e: KeyboardEvent) => { const step = { ArrowLeft: false, ArrowDown: false, ArrowRight: true, ArrowUp: true }[e.key]; if (step === undefined) return; e.preventDefault(); if (this.playing || !step) this.hop(step); };
  private filter(k: Kind) { this.kind = this.kind === k ? undefined : k; if (this.playing && this.playing.id !== SPOT && this.at(this.shown) < 0) this.live(); }
  private pause = () => { const v = this.video; if (v) if (v.paused) v.play().catch(() => {}); else v.pause(); };
  private pick(a: Alarm) { this.play(a); this.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  private get stage() { return this.renderRoot.querySelector<HTMLElement>(".stage")!; }
  private sized = () => { this.full = !!(this.renderRoot as ShadowRoot).fullscreenElement; };
  private screen = () => { (this.full ? document.exitFullscreen() : this.stage.requestFullscreen()).catch(() => {}); };
  private passed = 0;
  /** Das Rad vergrößert an der Stelle des Zeigers. Beim ganzen Bild rollt es nach unten die Seite, und nach oben erst einmal bis zu deren Anfang. */
  private wheel = (e: WheelEvent) => {
    const pinch = e.ctrlKey, all = this.view.zoom === 1;
    if (all && !pinch && !this.full && (e.deltaY > 0 || (this.parentElement?.scrollTop ?? 0) > 0 || Date.now() - this.passed < 300)) { this.passed = Date.now(); return; }
    e.preventDefault(); const b = this.stage.getBoundingClientRect(), far = e.deltaY * (e.deltaMode ? 33 : 1);
    this.view = zoomed(this.view, Math.exp(-far * (pinch ? 0.01 : 0.002)), (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  };
  /** Zieht den Ausschnitt. Der Klick danach darf die Aufnahme nicht anhalten. */
  private grab = (e: PointerEvent) => {
    if (this.view.zoom === 1 || e.button || !(e.target as Element).closest("video, .shot:not(.small)")) return;
    const s = this.stage, b = s.getBoundingClientRect(), from = this.view, stop = new AbortController(), o = { signal: stop.signal }; let far = false;
    const end = (u?: PointerEvent) => { if (u && u.pointerId !== e.pointerId) return; stop.abort(); if (!far) return; const eat = (c: Event) => c.stopPropagation(); s.addEventListener("click", eat, { capture: true, once: true }); setTimeout(() => s.removeEventListener("click", eat, true)); };
    s.addEventListener("pointermove", (m) => {
      if (m.pointerId !== e.pointerId) return; if (!m.buttons) return end();  // außerhalb losgelassen
      const dx = m.clientX - e.clientX, dy = m.clientY - e.clientY; if (!far && Math.hypot(dx, dy) < 5) return;
      if (!far) { far = true; try { s.setPointerCapture(e.pointerId); } catch { /* Zeiger schon weg */ } } this.view = moved(from, dx / b.width, dy / b.height);
    }, o);
    for (const n of ["pointerup", "pointercancel"] as const) s.addEventListener(n, end, o);
  };
  static override styles = [shared, stage_css, css`
    .stack { gap: 12px; } .stage { aspect-ratio: 16 / 9; } .stage:fullscreen { aspect-ratio: auto; border-radius: 0; }
    video, .shot:not(.small) { transform: var(--view); transform-origin: 0 0; } .close-up { touch-action: none; cursor: grab; } .close-up:active { cursor: grabbing; } .close-up video { cursor: inherit; } .close-up .shot:not(.small) > hearth-embed { pointer-events: none; }
    .close-up:not(.scrub) .head { visibility: hidden; } .close-up .shade { background: linear-gradient(0deg, rgb(12 13 13 / .82), transparent 24%); }  /* wer nah herangeht, will das Bild sehen */
    .lens { position: absolute; z-index: 1; inset: auto 24px 92px auto; display: flex; gap: 6px; } .lens button { min-inline-size: 44px; block-size: 44px; border-radius: 22px; display: grid; place-items: center; background: rgb(12 13 13 / .6); font-size: var(--h-s); font-variant-numeric: tabular-nums; } .lens button:hover:not(:disabled) { background: rgb(12 13 13 / .85); } .lens button:disabled { color: rgb(255 255 255 / .35); } .lens .size { padding-inline: 12px; } video { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: contain; background: #000; cursor: pointer; }
    .on { display: flex; align-items: center; gap: 10px; } .on i { inline-size: 10px; block-size: 10px; margin-inline-start: 5px; border-radius: 50%; background: var(--h-good); box-shadow: 0 0 0 5px color-mix(in srgb, var(--h-good) 25%, transparent); }
    .stage > p { position: absolute; inset: auto 20% 45%; text-align: center; color: var(--h-soft); }
    .big { position: absolute; inset: 0; margin: auto; inline-size: 72px; block-size: 72px; border-radius: 50%; display: grid; place-items: center; background: rgb(12 13 13 / .55); pointer-events: none; } .big ha-icon { --mdc-icon-size: 36px; }
    .line { position: absolute; z-index: 1; inset: auto 30px 38px; block-size: 40px; border-radius: 8px; } .line svg { position: absolute; inset: 15px 0; inline-size: 100%; block-size: 10px; border-radius: 5px; background: rgb(255 255 255 / .08); }
    .line u { position: absolute; inset-block: 9px; inline-size: 6px; margin-inline-start: -3px; border-radius: 3px; background: var(--h-cool); } .line u.new { background: var(--h-light); }
    .line > b { position: absolute; inset-block: 3px; inline-size: 4px; margin-inline-start: -2px; border-radius: 2px; background: #fff; box-shadow: 0 0 0 3px rgb(12 13 13 / .6); }
    .line input { position: absolute; inset: 0 -2px; inline-size: calc(100% + 4px); block-size: 100%; margin: 0; opacity: 0; cursor: ew-resize; appearance: none; -webkit-appearance: none; } input::-webkit-slider-thumb { appearance: none; -webkit-appearance: none; inline-size: 4px; block-size: 40px; } .line:has(:focus-visible) { outline: 2px solid var(--h-light); outline-offset: 3px; }
    .hours { position: absolute; inset: auto 30px 16px; display: flex; justify-content: space-between; font-size: var(--h-xs); color: rgb(255 255 255 / .7); pointer-events: none; }
    .group span { min-inline-size: 8.5rem; text-align: center; font-size: var(--h-s); white-space: nowrap; }
    .story { display: flex; gap: 12px; padding: 14px 18px; border-radius: var(--h-r-card); background: var(--h-card); line-height: 1.5; } .story ha-icon { --mdc-icon-size: 20px; margin-block-start: 1px; color: var(--h-soft); } .story b { display: block; font-weight: 500; color: var(--h-warn); } .story p { max-inline-size: 100ch; text-wrap: pretty; }
    .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .item { position: relative; display: flex; flex-direction: column; border-radius: var(--h-r-card); overflow: hidden; background: var(--h-card); text-align: start; } .item::after { content: ""; position: absolute; inset: 0; border-radius: inherit; } .item:hover::after { box-shadow: inset 0 0 0 2px var(--h-high); } .item[aria-current="true"]::after { box-shadow: inset 0 0 0 2px var(--h-ink); }
    img { display: block; inline-size: 100%; aspect-ratio: 16 / 9; object-fit: cover; background: #2b2f30; } img:not([src]) { visibility: hidden; }
    .top { display: flex; align-items: center; gap: 8px; padding: 10px 12px 0; font-weight: 500; font-variant-numeric: tabular-nums; } .top ha-icon { --mdc-icon-size: 18px; margin-inline-start: auto; color: var(--h-soft); } .new-dot { inline-size: 8px; block-size: 8px; border-radius: 50%; background: var(--h-light); flex: none; }
    .what { padding: 2px 12px 12px; font-size: var(--h-xs); line-height: 1.4; color: var(--h-soft); } .none { grid-column: 1 / -1; color: var(--h-soft); font-size: var(--h-s); padding: 10px 6px; }
  `];
  private head(a: Alarm | undefined, live: boolean) {
    const name = name_of(this.hass, this.entity, this.config), last = !this.past && this.list?.[0];
    if (live) return html`<div class="head now"><b>${name}</b><span class="on"><i></i>Live</span>${last ? html`<small>${t("zuletzt {}", clock(new Date(last.start)))}, ${alarm_text(last)}</small>` : nothing}</div>`;
    if (!a) return html`<div class="head"><b>${clock(new Date(time_at(this.date, this.drag!)))}</b><span>${t("Keine Aufnahmen.")}</span></div>`;
    return html`<div class="head"><b>${clock(new Date(a.start))}</b><span>${a.id === SPOT ? t("Aufnahme") : alarm_text(a)}</span><small>${name}${a.id === SPOT ? nothing : ", " + lasts(a)}</small></div>`;
  }
  protected override render() {
    const h = this.hass, s = this.source, all = this.shown, a = this.playing, off = lost(h.states[this.entity]), now = minute_of(Date.now()), dragged = this.drag === undefined ? undefined : this.target(this.drag), future = this.drag !== undefined && !dragged && !this.past;
    const told = a && (this.list?.find((x) => x.id === a.id) ?? a);  // Frigate reicht die Beschreibung nach, die Liste ist neuer
    const shown = this.drag === undefined ? a : dragged, live = this.drag === undefined ? !a : future, at = this.drag ?? (a ? minute_of(a.start, this.date) : this.past ? undefined : now), left = (m: number) => `inset-inline-start:${((m / DAY) * 100).toFixed(3)}%`;
    return html`<div class="stack"><div class="stage ${this.view.zoom > 1 ? "close-up" : ""} ${this.drag === undefined ? "" : "scrub"}" style="--view:${transform(this.view)}" @wheel=${this.wheel} @pointerdown=${this.grab} @dragstart=${(e: Event) => e.preventDefault()}>
        ${a ? html`${this.clip ? html`<video playsinline autoplay .muted=${true} src=${this.clip} @click=${this.pause} @play=${() => { this.paused = false; }} @pause=${() => { this.paused = true; }} @error=${() => { this.broken = true; }}></video>` : nothing}` : nothing}
        ${off ? nothing : html`<div class="shot ${a ? "small" : ""}"><hearth-embed data-hass fill .config=${this.live_card()}></hearth-embed>${a ? html`<button type="button" aria-label=${t("Zurück zum Livebild")} @click=${this.live}><em>Live</em></button>` : nothing}</div>`}
        <div class="shade"></div>${a && this.broken ? html`<p>${t("Diese Aufnahme lässt sich hier nicht abspielen.")}</p>` : off && !a ? html`<p>${t("Die Kamera ist gerade nicht erreichbar.")}</p>` : a && this.paused ? html`<span class="big">${icon("play")}</span>` : nothing}
        ${this.head(shown, live)}
        <div class="lens">${this.view.zoom > 1 ? html`<button type="button" class="size" aria-label=${t("Ganzes Bild zeigen")} title=${t("Ganzes Bild zeigen")} @click=${() => { this.view = WHOLE; }}>${this.view.zoom.toLocaleString(locale(), { maximumFractionDigits: 1 })}×</button>` : nothing}
          <button type="button" aria-label=${t("Verkleinern")} title=${t("Verkleinern")} ?disabled=${this.view.zoom === 1} @click=${() => { this.view = zoomed(this.view, 1 / 1.5); }}>${icon("magnify-minus-outline")}</button><button type="button" aria-label=${t("Vergrößern")} title=${t("Vergrößern")} ?disabled=${this.view.zoom >= CLOSEST} @click=${() => { this.view = zoomed(this.view, 1.5); }}>${icon("magnify-plus-outline")}</button>
          ${document.fullscreenEnabled ? html`<button type="button" aria-label=${this.full ? t("Vollbild beenden") : t("Vollbild")} title=${this.full ? t("Vollbild beenden") : t("Vollbild")} @click=${this.screen}>${icon(this.full ? "fullscreen-exit" : "fullscreen")}</button>` : nothing}</div>
        ${s ? html`<div class="line"><svg viewBox="0 0 ${DAY} 1" preserveAspectRatio="none" aria-hidden="true">${svg`<rect width=${this.past ? DAY : now} height="1" fill="#fff" fill-opacity=".12"/><path fill="#fff" fill-opacity=".5" d=${this.segments.map((x) => { const from = minute_of(x.start); return `M${from.toFixed(1)} 0h${Math.max(1.5, (x.end - x.start) / 60e3).toFixed(1)}v1H${from.toFixed(1)}z`; }).join("")}/>`}</svg>
          ${all.map((x) => html`<u class=${x.seen ? "" : "new"} style=${left(minute_of(x.start, this.date))}></u>`)}${at === undefined ? nothing : html`<b style=${left(at)}></b>`}
          <input type="range" min="0" max=${DAY - 1} .value=${String(Math.round(at ?? 0))} aria-label=${t("Uhrzeit")} aria-valuetext=${live ? "Live" : at === undefined ? "–" : clock(new Date(time_at(this.date, at)))} @keydown=${this.key} @pointerup=${this.settle} @input=${(e: Event) => { this.drag = +(e.target as HTMLInputElement).value; }} @change=${(e: Event) => this.drop(+(e.target as HTMLInputElement).value)}></div>
        <div class="hours">${[0, 6, 12, 18, 24].map((x) => html`<span>${t("{} Uhr", x)}</span>`)}</div>` : nothing}</div>
      ${!s ? nothing : html`<div class="bar"><div class="group"><button type="button" aria-label=${t("Früherer Alarm")} ?disabled=${!all.some((x) => x.start < (a?.start ?? Infinity))} @click=${() => this.hop(false)}>${icon("skip-previous")}</button><button type="button" aria-label=${this.paused ? t("Abspielen") : t("Anhalten")} ?disabled=${!a} @click=${this.pause}>${icon(a && !this.paused ? "pause" : "play")}</button><button type="button" aria-label=${t("Späterer Alarm")} ?disabled=${!a} @click=${() => this.hop(true)}>${icon("skip-next")}</button></div>
        <div class="group"><button type="button" aria-label=${t("Tag zurück")} ?disabled=${+this.date <= +day_start(new Date(), -BACK)} @click=${() => this.shift(-1)}>${icon("chevron-left")}</button><span>${this.past ? this.date.toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "long" }) : t("Heute")}</span><button type="button" aria-label=${t("Tag vor")} ?disabled=${!this.past} @click=${() => this.shift(1)}>${icon("chevron-right")}</button></div>
        <div class="group choice">${(Object.keys(KINDS) as Kind[]).map((k) => html`<button type="button" aria-pressed=${this.kind === k} aria-label=${t("Nur {}", kind_name(k))} @click=${() => this.filter(k)}>${icon(KINDS[k].icon)}${kind_name(k)}</button>`)}</div></div>`}
      ${told?.story || told?.doubts ? html`<section class="story" aria-label=${t("Was zu sehen ist")}>${icon("creation")}<div>${told.doubts ? html`<b>${told.doubts}</b>` : nothing}${told.story ? html`<p>${told.story}</p>` : nothing}</div></section>` : nothing}
      <hearth-cams data-hass .config=${this.config} current=${this.entity} @pick=${(e: CustomEvent<string>) => this.go(e.detail, this.past)}></hearth-cams>
      ${!s ? nothing : html`<div class="grid">${repeat(all, (x) => x.id, (x) => html`<button type="button" class="item" aria-current=${x.id === a?.id} aria-label=${`${clock(new Date(x.start))} ${alarm_text(x)}${x.seen ? "" : t(", neu")}`} @click=${() => this.pick(x)}><img alt="" loading="lazy" src=${until(picture(h, s.instance, x) ?? nothing, nothing)}><span class="top">${x.seen ? nothing : html`<i class="new-dot"></i>`}${clock(new Date(x.start))}${icon(KINDS[x.kind].icon)}</span><span class="what">${alarm_text(x)}</span></button>`)}
        ${all.length ? nothing : html`<p class="none">${this.list === undefined ? t("wird geladen …") : this.list === null ? t("Frigate antwortet gerade nicht.") : t("Keine Alarme.")}</p>`}</div>`}</div>`;
  }
}
customElements.define("hearth-monitor", HearthMonitor);

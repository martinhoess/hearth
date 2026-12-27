import { css, html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import { HearthElement, Arm, Every } from "../base/element.ts";
import { type Hass, lost } from "../base/ha.ts";
import { type Countdown, LENGTHS, type Message, follow, left_clock, place_of, seconds_left, span_text, typed_minutes } from "../base/countdown.ts";
import { shared } from "../base/style.ts";
import { t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { line_css, line_parts } from "../blocks/line.ts";
import "../blocks/slider.ts";

const QUICK = [5, 10, 15, 30], PAUSE = 1500, AGAIN = 5000;
/** Timer stellen, sehen und abbrechen. Mehrere Listen gelten als dieselbe, etwa Lautsprecher, die ihre Timer abgleichen: Benutzt wird die erste, die erreichbar ist. */
export class HearthTimers extends HearthElement {
  static override properties = { lists: { attribute: false }, timers: { state: true }, length: { state: true } };
  declare lists: string[]; /** `null`: keine Antwort */ declare timers?: Countdown[] | null; /** gestellte Dauer in Minuten */ declare length: number;
  private arm = new Arm(this); private stop?: Promise<() => void>; private list?: string; private retry = 0; private line?: Hass["connection"]; /** Bis wann dieselbe Dauer nicht noch einmal startet */ private wait = new Map<number, number>();
  constructor() { super(); this.length = 10; new Every(this, 1000, () => this.requestUpdate(), () => !this.timers?.some((x) => x.status === "active")); }
  private pick(h: Hass) { return this.lists.find((id) => !lost(h.states[id])); }
  /** HA nimmt die Seite nach fünf Minuten im Hintergrund aus dem Dokument und hängt sie später wieder ein. */
  override connectedCallback() { super.connectedCallback(); this.requestUpdate(); }
  /** Mit der Verbindung ist auch das Abo weg. Seine Nummer gehört nach dem Verbinden vielleicht einem anderen, abmelden darf man es dann nicht mehr. */
  private cut = () => { clearTimeout(this.retry); if (this.stop) this.stop = Promise.resolve(() => {}); this.timers = undefined; };
  /** Neue Verbindung, etwa nach einem Neustart von HA: Die Liste kann noch fehlen, obwohl ihr alter Zustand noch dasteht. Deshalb abonniert die Seite selbst neu und versucht es, bis es klappt. */
  private again = () => { this.end(); this.requestUpdate(); };
  override disconnectedCallback() { super.disconnectedCallback(); this.line?.removeEventListener?.("ready", this.again); this.line?.removeEventListener?.("disconnected", this.cut); this.line = undefined; this.end(); }
  private end() { clearTimeout(this.retry); this.stop?.then((stop) => stop()).catch(() => {}); this.stop = undefined; this.timers = undefined; }
  /** Fällt die Liste aus, gilt die nächste. Kommt sie wieder, ist das alte Abo tot. */
  protected override differs(old: Hass, next: Hass) { const other = this.pick(old) !== this.pick(next); if (other) this.end(); return other; }
  protected override updated() {
    super.updated(); if (this.stop || !this.isConnected) return;
    if (!this.line) { this.line = this.hass.connection; this.line.addEventListener?.("ready", this.again); this.line.addEventListener?.("disconnected", this.cut); }
    const list = this.pick(this.hass); this.list = list; if (!list) { this.timers = null; return; }
    const stop = this.stop = this.hass.connection.subscribeMessage<Message>((m) => { if (this.stop === stop) this.timers = follow(this.timers ?? [], m); }, { type: "timer_list/item/subscribe", entity_id: list }, { resubscribe: false });
    stop.catch(() => { if (this.stop !== stop) return; this.timers = null; this.retry = window.setTimeout(() => { this.stop = undefined; this.requestUpdate(); }, AGAIN); });
  }
  /** Ein doppelter Tipp soll nicht zwei Timer stellen, zwei verschiedene Dauern nacheinander schon. */
  private async start(minutes: number) {
    if (!this.list || !minutes || Date.now() < (this.wait.get(minutes) ?? 0)) return; this.wait.set(minutes, Infinity);
    const ok = await this.call(this.list, "timer_list.create_timer", { duration: minutes * 60 }); this.wait.set(minutes, ok ? Date.now() + PAUSE : 0);
  }
  /** Alles markieren, damit Tippen die alte Zahl ersetzt. Auch beim Tipp: Safari setzt den Cursor erst nach `focus`. */
  private mark = (e: Event) => { const x = e.target as HTMLInputElement; x.setSelectionRange(0, x.value.length); };
  private slid = (e: CustomEvent<number>) => { this.length = LENGTHS[e.detail]; };
  static override styles = [shared, line_css, css`
    .set { display: grid; gap: 10px; padding: 14px; border-radius: var(--h-r-card); background: var(--h-card); }
    .set label { display: flex; align-items: baseline; justify-content: center; gap: 8px; color: var(--h-soft); white-space: nowrap; }
    .set input { box-sizing: content-box; block-size: 56px; padding-inline: 14px; border: 0; border-radius: var(--h-r-btn); background: var(--h-raised); color: var(--h-ink); font-size: 2.875rem; font-weight: 300; text-align: center; font-variant-numeric: tabular-nums; appearance: none; -webkit-appearance: none; }
    .go { display: flex; align-items: center; justify-content: center; gap: 8px; block-size: var(--h-row); border-radius: var(--h-r-card); background: var(--h-light); color: var(--h-on-light); font-weight: 500; } .go:disabled { background: var(--h-card); color: var(--h-soft); }
    .quick { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; } .quick button { block-size: var(--h-row); border-radius: var(--h-r-card); background: var(--h-card); font-weight: 500; } .quick button:disabled { color: var(--h-soft); }
    .line { --c: var(--h-light); min-block-size: var(--h-row); } .line > b { font-size: var(--h-l); }
    .line.armed { box-shadow: inset 0 0 0 2px var(--h-bad); }
  `];
  protected override render() {
    const now = Date.now(), all = [...(this.timers ?? [])].sort((a, b) => seconds_left(a, now) - seconds_left(b, now)), off = !this.timers, n = this.length;
    return html`<div class="stack">
      <div class="set"><label><input type="text" inputmode="numeric" enterkeyhint="go" autocomplete="off" maxlength="4" aria-label=${t("Dauer in Minuten")} style="inline-size:${Math.max(2, String(n || "").length)}ch" .value=${live(n ? String(n) : "")}
          @focus=${this.mark} @click=${this.mark} @input=${(e: InputEvent) => { this.length = typed_minutes((e.target as HTMLInputElement).value); this.requestUpdate(); }} @keydown=${(e: KeyboardEvent) => { if (e.key === "Enter") { (e.target as HTMLElement).blur(); void this.start(this.length); } }}><span>min${n > 60 ? " · " + span_text(n * 60) : ""}</span></label>
        <hearth-slider tall style="--c:var(--h-light)" .label=${t("Dauer")} .text=${span_text(n * 60)} .max=${LENGTHS.length - 1} .value=${place_of(n)} @slide=${this.slid} @commit=${this.slid}></hearth-slider></div>
      <button type="button" class="go" ?disabled=${off || !n} @click=${() => this.start(n)}>${icon("play")}${t("Start")}</button>
      <div class="quick">${QUICK.map((m) => html`<button type="button" ?disabled=${off} aria-label=${t("Timer für {} Minuten starten", m)} @click=${() => this.start(m)}>${m} min</button>`)}</div>
      ${off ? html`<p class="none">${this.timers === null ? t("Kein Gerät für Timer erreichbar.") : t("wird geladen …")}</p>` : all.length ? html`<h3>${t("Laufende Timer")}</h3>` : nothing}
      ${repeat(all, (x) => x.timer_id, (x) => { const armed = this.arm.is(x.timer_id), left = left_clock(seconds_left(x, now)), length = span_text(x.created_duration ?? 0), name = x.name || length || t("Timer");
        return html`<button type="button" class="line ${armed ? "armed" : ""}" aria-label=${armed ? t("{}, zum Bestätigen noch einmal tippen", t("Timer abbrechen")) : t("{}, noch {}", name, left) + t(", beenden")} @click=${() => this.arm.press(x.timer_id, true, () => void this.call(this.list!, "timer_list.cancel_timer", { timer_id: x.timer_id }))}>${line_parts({ icon: armed ? "lock-open-variant" : x.status === "paused" ? "timer-pause-outline" : "timer-outline", name: armed ? t("Wirklich abbrechen?") : name, note: armed ? undefined : [x.name ? length : "", x.status === "paused" ? t("angehalten") : ""].filter(Boolean).join(" · "), value: left })}</button>`; })}</div>`;
  }
}
customElements.define("hearth-timers", HearthTimers);

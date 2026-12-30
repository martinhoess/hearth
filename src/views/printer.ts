import { css, html, nothing } from "lit";
import { Arm, Every, HearthElement } from "../base/element.ts";
import { shared } from "../base/style.ts";
import { clock, t } from "../base/text.ts";
import { icon } from "../base/icon.ts";
import { type Config, type Hass, lost, number, value_of } from "../base/ha.ts";
import { left_text, watts } from "../base/home.ts";
import type { Shape } from "../base/gcode.ts";
import { type Ams, ams_of, load_shape, printer_parts, printer_watch } from "../base/printer.ts";
import { readings, readings_css } from "../blocks/readings.ts";
import { stage_css } from "../blocks/stage.ts";
import { live_card } from "../blocks/embed.ts";
import "../blocks/row.ts";
import "../blocks/slider.ts";
import { can_draw } from "../blocks/solid.ts";

const BUSY = ["running", "pause", "prepare", "slicing", "init"], AGAIN = 60e3, LOOK_FOR = 15e3;
const SPEEDS: Record<string, string> = { silent: "Leise", standard: "Standard", sport: "Sport", ludicrous: "Rasant" };
/** Stufe des Fühlers im AMS: Zustand und was zu tun ist. */
const DAMP: Record<number, [string, string?]> = { 1: ["sehr trocken"], 2: ["trocken"], 3: ["mäßig feucht", "Trockenmittel bald trocknen oder tauschen"], 4: ["feucht", "Trockenmittel trocknen oder tauschen"], 5: ["sehr feucht", "Trockenmittel sofort tauschen, Filament trocknen"] };
/** Druckseite: das wachsende Teil groß, die Kamera klein daneben, ein Klick tauscht beide. Darunter Bedienung, Werte und Filament. Ohne Druckdatei ist die Kamera groß. Dieselbe Seite am Telefon und am Desktop, in einem schmalen Pop-up stehen die AMS untereinander. */
export class HearthPrinter extends HearthElement {
  static override properties = { config: { attribute: false }, shape: { state: true }, swapped: { state: true }, look: { state: true } };
  declare config: Config; declare shape?: Shape; /** Kamera groß, Teil klein */ declare swapped: boolean; /** angesehene Schicht, danach gilt wieder die des Druckers */ declare look?: number;
  private arm = new Arm(this); private name = ""; private busy = false; private reading = false; private timer = 0; private ids?: { of: Hass["entities"]; list: string[] }; private card?: object;
  constructor() { super(); this.swapped = false; new Every(this, AGAIN, () => this.load()); }
  private get own() { return this.config.printer!; }
  protected override watched() { const h = this.hass, p = this.own; if (this.ids?.of !== h.entities) this.ids = { of: h.entities, list: [...printer_watch(h, p.entity), p.camera, p.power].filter((x): x is string => !!x) }; return this.ids.list; }
  /** Das Kamerabild ändert sich ohne die Karte, von der Kamera zählt nur, ob sie da ist. */
  protected override differs(old: Hass, next: Hass) { const cam = this.own.camera ?? ""; return this.watched().some((id) => (id === cam ? lost(old.states[id]) !== lost(next.states[id]) : old.states[id] !== next.states[id])); }
  override disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this.timer); }
  /** Die Datei holt HA erst nach dem Start des Drucks vom Drucker, bis dahin liegt dort vielleicht noch eine ältere mit demselben Namen. Deshalb fragt die Seite jede Minute nach, geladen wird nur eine neue. */
  private async load() {
    const name = this.name; if (!this.busy || !name || this.reading || !can_draw()) return; this.reading = true;
    const shape = await load_shape(this.hass, this.own.entity, name, () => this.isConnected && this.name === name).catch(() => undefined); this.reading = false;
    if (this.name !== name) void this.load(); else if (shape && this.busy) this.shape = shape;
  }
  protected override willUpdate() {
    const h = this.hass, e = printer_parts(h, this.own.entity), task = h.states[e.subtask_name ?? ""], name = lost(task) ? "" : task!.state, busy = BUSY.includes(h.states[e.print_status ?? ""]?.state ?? "");
    if (name === this.name && busy === this.busy) return; if (name !== this.name || !busy) this.shape = this.look = undefined;
    this.name = name; this.busy = busy; void this.load();
  }
  private view(layer: number) { this.look = layer; clearTimeout(this.timer); this.timer = window.setTimeout(() => { this.look = undefined; }, LOOK_FOR); }
  private leaf = (e: CustomEvent<number>) => this.view(e.detail);
  private live_card(id: string) { return (this.card ??= live_card(id)); }
  static override styles = [shared, stage_css, readings_css, css`
    :host { container-type: inline-size; }
    .stack { gap: 12px; } .stage { aspect-ratio: 16 / 10; max-block-size: 62cqb; } .head b { font-size: 5.5rem; } .head b i { font-style: normal; font-size: 2.25rem; margin-inline-start: 6px; color: var(--h-soft); letter-spacing: 0; }
    .layer { position: absolute; z-index: 1; inset: auto 30px 16px; display: grid; grid-template-columns: 1fr auto; font-size: var(--h-s); color: var(--h-soft); } .layer span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .layer hearth-slider { grid-column: 1 / -1; }
    .bar > button { display: flex; align-items: center; justify-content: center; gap: 9px; min-block-size: 52px; padding-inline: 20px; border-radius: 26px; background: var(--h-card); font-size: var(--h-s); } .bar > button:hover { background: var(--h-raised); } .bar > button.on { color: var(--h-light); } .bar > button.armed { background: color-mix(in srgb, var(--h-bad) 45%, var(--h-card)); } .bar ha-icon { --mdc-icon-size: 20px; }
    .readings { gap: 12px; } .readings div { gap: 14px; padding: 14px 18px; }
    .feed { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 12px; } .ams { background: var(--h-card); border-radius: 18px; padding: 14px 14px 12px; } .ams header { display: flex; align-items: center; justify-content: space-between; padding: 0 4px 12px; } .ams header b { font-weight: 500; font-size: var(--h-s); } .ams header small { display: flex; align-items: center; gap: 4px; font-size: var(--h-xs); color: var(--h-soft); } .ams header ha-icon { --mdc-icon-size: 16px; color: var(--h-cool); } .ams header .wet ha-icon { color: var(--h-warn); } .ams header .soaked ha-icon { color: var(--h-heat); }
    .ams > div { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; } .spool { display: grid; justify-items: center; gap: 6px; } .spool svg { inline-size: min(100%, 54px); } .rim { fill: #191714; stroke: var(--h-high); stroke-width: 1.5; } .fil { fill: none; stroke: var(--f); stroke-width: 11; } .hub { fill: #191714; stroke: rgb(255 255 255 / .14); }
    .spool small { font-size: .75rem; color: var(--h-soft); line-height: 1.2; min-block-size: 1.2em; } .spool.on .rim { stroke: var(--f); stroke-width: 2.5; } .spool.on small { color: var(--h-ink); font-weight: 500; } .off .rim { fill: none; stroke-dasharray: 4 4; } .ams.off header small { color: var(--h-warn); }
    @container (max-width: 560px) {
      .stack, .feed, .readings { gap: 8px; } .stage { aspect-ratio: 7 / 5; max-block-size: none; } .head { inset: 16px auto auto 18px; } .head b { font-size: 3.5rem; } .head.now b { font-size: 2.5rem; } .head b i { font-size: 1.5rem; margin-inline-start: 4px; } .head span { font-size: var(--h-m); margin-block-start: 6px; } .head small { font-size: var(--h-s); } .shot.small { inset: 12px 12px auto auto; inline-size: 36%; } .layer { inset: auto 18px 8px; }
      .bar { flex-wrap: wrap; gap: 8px; } .bar > button { flex: 1 0 auto; min-block-size: 48px; } .group { padding: 2px; } .bar > button[aria-pressed] { flex: 0 0 64px; } .choice { flex-basis: 100%; }
      .readings div { padding: 7px 12px; } .readings ha-icon { display: none; }
      .feed { grid-auto-flow: row; } .ams { display: grid; grid-template-columns: 108px minmax(0, 1fr); align-items: center; padding: 8px 12px; } .ams header { display: grid; padding: 0; } .spool { gap: 2px; } .spool svg { inline-size: 32px; }
    }
  `];
  private ams(a: Ams | undefined, n: number) {
    const spools = a?.spools.length ? a.spools : Array(4).fill({ type: "", active: false }) as Ams["spools"];
    const level = a?.damp ?? 0, d = DAMP[level];
    return html`<section class="ams ${a ? "" : "off"}"><header><b>AMS ${n}</b><small class=${level > 3 ? "soaked" : level > 2 ? "wet" : ""} title=${d?.[1] ? t(d[1]) : nothing}>${!a ? t("nicht erkannt") : d ? html`${icon("water-percent")}${t(d[0])}` : nothing}</small></header>
      <div>${spools.map((s) => html`<span class="spool ${s.active && this.busy ? "on" : ""}" style="--f:${s.color ?? "transparent"}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" class="rim"/><circle cx="24" cy="24" r="14.5" class="fil"/><circle cx="24" cy="24" r="6" class="hub"/></svg><small>${s.type}</small></span>`)}</div></section>`;
  }
  protected override render() {
    const h = this.hass, own = this.own, e = printer_parts(h, own.entity), s = (key: string) => h.states[e[key] ?? ""], num = (key: string) => value_of(s(key)), state = s("print_status")?.state ?? "unavailable", busy = this.busy;
    const feed = ams_of(h, own.entity, own.ams), color = feed.flatMap((a) => a?.spools ?? []).find((x) => x.active)?.color, shape = busy ? this.shape : undefined, layers = shape?.ends.length ?? num("total_layers") ?? 0, layer = this.look ?? num("current_layer") ?? 0;
    const end = s("end_time"), left = left_text(s("remaining_time")), usable = (key: string) => !!s(key) && s(key)!.state !== "unavailable", press = (key: string) => this.call(e[key]!, "button.press"), armed = this.arm.is("stop"), speed = s("printing_speed"), light = s("chamber_light"), cam = own.camera && !lost(h.states[own.camera]) ? own.camera : undefined, part = !!shape && !(this.swapped && cam);
    const temp = (key: string, symbol: string, name: string) => (num(key) === undefined ? [] : [{ icon: symbol, name, text: number(num(key)!, 0) + "°" }]), watt = own.power && !lost(h.states[own.power]) ? [{ icon: "lightning-bolt", name: t("Leistung"), text: watts(value_of(h.states[own.power])) }] : [], values = [...temp("nozzle_temp", "printer-3d-nozzle", t("Düse")), ...temp("bed_temp", "radiator", t("Bett")), ...temp("chamber_temp", "thermometer", t("Druckraum")), ...watt];
    const small = (label: string, note: string) => html`<button type="button" aria-label=${label} @click=${() => { this.swapped = !this.swapped; }}><em>${note}</em></button>`;
    return html`<div class="stack"><div class="stage" style="--c:${color ?? "#f98c36"}">
        ${cam ? html`<div class="shot ${part ? "small" : ""}"><hearth-embed data-hass fill .config=${this.live_card(cam)}></hearth-embed>${part ? small(t("Kamera groß zeigen"), "Live") : nothing}</div>` : nothing}
        ${shape ? html`<div class="shot ${part ? "" : "small"}"><hearth-solid .shape=${shape} .layer=${layer} .color=${color}></hearth-solid>${part ? nothing : small(t("Teil groß zeigen"), t("Teil"))}</div>` : nothing}
        <div class="shade"></div>
        ${busy ? html`<div class="head"><b>${number(num("print_progress") ?? 0, 0)}<i>%</i></b><span>${state === "pause" ? t("angehalten") : state !== "running" ? t("bereitet vor") : lost(end) ? "" : t("fertig um {}", clock(new Date(end!.state)))}</span><small>${state === "running" && left ? t("noch {}", left) : nothing}</small></div>`
          : html`<div class="head now"><b>${["unavailable", "unknown", "offline"].includes(state) ? t("Aus") : t("Bereit")}</b></div>`}
        ${busy ? html`<div class="layer"><span>${this.name.replace(/(\.gcode)?\.3mf$/i, "")}</span><span>${layers ? t("Schicht {} von {}", layer, layers) : nothing}</span>${shape ? html`<hearth-slider thin min="1" max=${layers} .value=${Math.max(1, layer)} label=${t("Schicht ansehen")} @slide=${this.leaf} @commit=${this.leaf}></hearth-slider>` : nothing}</div>` : nothing}</div>
      ${busy ? html`<div class="bar">${usable("chamber_light") ? html`<button type="button" class=${light!.state === "on" ? "on" : ""} aria-pressed=${light!.state === "on"} aria-label=${t("Licht im Drucker")} @click=${() => this.turn(e.chamber_light!, light!.state !== "on")}>${icon("lightbulb")}</button>` : nothing}
        ${state === "pause" && usable("resume") ? html`<button type="button" @click=${() => press("resume")}>${icon("play")}${t("Fortsetzen")}</button>` : usable("pause") ? html`<button type="button" @click=${() => press("pause")}>${icon("pause")}${t("Anhalten")}</button>` : nothing}
        ${usable("stop") ? html`<button type="button" class=${armed ? "armed" : ""} @click=${() => this.arm.press("stop", true, () => press("stop"))}>${icon(armed ? "lock-open-variant" : "stop")}${t("Abbrechen")}</button>` : nothing}
        ${speed && !lost(speed) ? html`<div class="group choice">${(speed.attributes.options as string[] ?? []).map((o) => html`<button type="button" aria-pressed=${o === speed.state} @click=${() => this.call(e.printing_speed!, "select.select_option", { option: o })}>${SPEEDS[o] ? t(SPEEDS[o]) : o}</button>`)}</div>` : nothing}</div>` : own.switch ? html`<hearth-row data-hass .entity=${own.switch} .config=${this.config}></hearth-row>` : nothing}
      ${busy && values.length ? readings(values) : nothing}${feed.length ? html`<div class="feed">${feed.map((a, i) => this.ams(a, a?.number ?? i + 1))}</div>` : nothing}</div>`;
  }
}
customElements.define("hearth-printer", HearthPrinter);

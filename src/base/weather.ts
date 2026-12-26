/** Vorhersage aus Home Assistant. Rein bis auf das Abo. */
import type { ReactiveController, ReactiveControllerHost } from "lit";
import type { Hass } from "./ha.ts";
import { minute_of } from "./frigate.ts";

export interface Forecast { datetime: string; condition?: string; temperature: number; templow?: number | null; precipitation?: number | null }
const ICONS: Record<string, string> = { "clear-night": "weather-night", cloudy: "weather-cloudy", fog: "weather-fog", hail: "weather-hail", lightning: "weather-lightning", "lightning-rainy": "weather-lightning-rainy", partlycloudy: "weather-partly-cloudy", pouring: "weather-pouring", rainy: "weather-rainy", snowy: "weather-snowy", "snowy-rainy": "weather-snowy-rainy", sunny: "weather-sunny", windy: "weather-windy", "windy-variant": "weather-windy-variant" };
const NIGHT: Record<string, string> = { sunny: "weather-night", partlycloudy: "weather-night-partly-cloudy" };
export const weather_icon = (condition?: string, dark = false) => (dark ? NIGHT[condition ?? ""] : undefined) ?? ICONS[condition ?? ""] ?? "cloud-question-outline";
/** Nacht nach dem Sonnenstand von HA. Manche Dienste nennen auch eine klare Nacht „sunny“. */
export function is_dark(h: Hass, at: number): boolean {
  const s = h.states["sun.sun"]?.attributes, [up, down] = [s?.next_rising, s?.next_setting].map((x) => (x ? minute_of(Date.parse(x)) : NaN)), m = minute_of(at); return m < up || m > down;
}
/** Jede zweite Stunde ab der nächsten. */
export const next_hours = (list: Forecast[], n: number, now = Date.now()) => list.filter((f) => Date.parse(f.datetime) > now).filter((_, i) => i % 2 === 0).slice(0, n);
/** Die Tage ab heute, mit `skip` 1 ab morgen. */
export const next_days = (list: Forecast[], n: number, skip = 0, now = new Date()) => { const from = +new Date(now.getFullYear(), now.getMonth(), now.getDate() + skip); return list.filter((f) => Date.parse(f.datetime) >= from).slice(0, n); };

/** Hält Stunden und Tage frisch, solange das Element im Dokument hängt. */
export class Forecasts implements ReactiveController {
  hours?: Forecast[]; days?: Forecast[]; failed = false;
  private stops: Promise<() => void>[] = []; private host: ReactiveControllerHost & { hass: Hass; isConnected: boolean }; private entity: () => string;
  constructor(host: ReactiveControllerHost & { hass: Hass; isConnected: boolean }, entity: () => string) { this.host = host; this.entity = entity; host.addController(this); }
  hostConnected() { this.host.requestUpdate(); }
  hostDisconnected() { this.end(); }
  /** Nach einem Neustart von HA ist das alte Abo tot. */
  end() { for (const s of this.stops) s.then((stop) => stop()).catch(() => {}); this.stops = []; }
  hostUpdated() {
    if (this.stops.length || !this.host.isConnected || !this.host.hass) return;
    this.stops = (["hourly", "daily"] as const).map((forecast_type) => this.host.hass.connection.subscribeMessage<{ forecast: Forecast[] | null }>((m) => { this[forecast_type === "hourly" ? "hours" : "days"] = m.forecast ?? []; this.failed = false; this.host.requestUpdate(); }, { type: "weather/subscribe_forecast", forecast_type, entity_id: this.entity() }));
    for (const s of this.stops) s.catch(() => { if (!this.failed) { this.failed = true; this.host.requestUpdate(); } });
  }
}

/** Texte und Zeilen für die Kurzform `parcels`. Wer es anders will, schreibt die Bausteine der Seite selbst. */
import { type Config, type Hass, type Parcel, lost, parcels_of } from "./ha.ts";
import type { Line } from "./layout.ts";
import { clock, digits_of, t } from "./text.ts";

/** „10:10–12:40“. Ein ganzer Tag sagt nichts, dann bleibt es leer. Kennt der Dienst nur einen Zeitpunkt, endet sein Fenster um 23:59. */
function time_window(p: Parcel) {
  const [from, to] = [p.planned_from, p.planned_to].map((x) => (x ? new Date(x) : undefined));
  if (!from || !to) return ""; if (to.getHours() === 23 && to.getMinutes() === 59 && from.toDateString() === to.toDateString()) return from.getHours() + from.getMinutes() ? t("ab {}", clock(from)) : "";
  return +to - +from > 12 * 36e5 ? "" : clock(from) + "–" + clock(to);
}
export function stops_text(h: Hass, c: Config): string {
  const next = parcels_of(h, c.parcels)[0], n = next?.stops; if (typeof n !== "number") return "";
  return next.stops_more ? t("noch über {} Stopps", n) : n === 0 ? t("Du bist der nächste Stopp") : n === 1 ? t("noch 1 Stopp") : t("noch {} Stopps", n);
}
export function distance_text(h: Hass, c: Config): string {
  const driver = h.states[c.parcels?.driver ?? ""], km = driver?.attributes.distance_km as number | undefined;
  return typeof parcels_of(h, c.parcels)[0]?.stops !== "number" || lost(driver) || driver!.attributes.latitude === undefined || km === undefined ? "" : t("{} km entfernt", digits_of(km, { maximumFractionDigits: 1 }));
}
/** „zugestellt 10:47“. Mitternacht heißt, der Dienst kennt nur den Tag. */
function delivered_text(p: Parcel) { const at = p.delivered_at ? new Date(p.delivered_at) : undefined; return at && at.getHours() + at.getMinutes() ? t("zugestellt {}", clock(at)) : t("zugestellt"); }
/** Eine Kachel je Lieferung: oben Dienst und Uhrzeit, darunter die Artikel. */
export const parcel_lines = (h: Hass, c: Config): Line[] => parcels_of(h, c.parcels).map((p, i) => {
  const n = p.barcodes?.length ?? 1, done = p.status === "delivered";
  return { icon: done ? "package-variant-closed-check" : p.status === "out_for_delivery" ? "truck-delivery-outline" : "package-variant-closed", color: done ? "good" : !i && typeof p.stops === "number" ? "light" : undefined,
    name: p.carrier || t("Paket"), note: n > 1 ? t("{} Pakete", n) : undefined, value: done ? delivered_text(p) : time_window(p) || undefined, items: p.contents?.split("; ") };
});
export const no_parcels = (h: Hass, c: Config) => (lost(h.states[c.parcels?.list ?? ""]) ? t("Gerade nicht erreichbar") : t("Heute kommt kein Paket."));

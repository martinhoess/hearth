/** Holt die Einstellung einer hearth-Karte aus einem Dashboard. Lesen darf das in Home Assistant jeder Benutzer. */
import type { Config, Hass } from "./ha.ts";

/** Je Verbindung und Dashboard einmal je Seitenaufruf. */
const known = new WeakMap<Hass["connection"], Map<string, Promise<Partial<Config> | undefined>>>();
/** „/dashboard-home/0“ oder „dashboard-home“ → „dashboard-home“. Das erste Dashboard von HA heißt „lovelace“ und hat keine eigene Adresse. */
export const dashboard_in = (from: string) => { const x = from.replace(/^\/+/, "").split(/[/?#]/)[0]; return !x || x === "lovelace" ? null : x; };
/** Erste Karte von hearth, gleich wie tief sie steckt. */
export function find_card(x: unknown): Partial<Config> | undefined {
  if (!x || typeof x !== "object") return undefined; const { type } = x as { type?: unknown };
  if (type === "custom:hearth-page" || type === "custom:hearth-desk") return x as Partial<Config>;
  for (const v of Object.values(x)) { const got = find_card(v); if (got) return got; } return undefined;
}
export function source_of(h: Hass, from: string): Promise<Partial<Config> | undefined> {
  const url_path = dashboard_in(from), key = url_path ?? "", all = known.get(h.connection) ?? new Map<string, Promise<Partial<Config> | undefined>>(); known.set(h.connection, all);
  let got = all.get(key); if (!got) { all.set(key, (got = h.callWS({ type: "lovelace/config", url_path }).then(find_card))); got.catch(() => all.delete(key)); }
  return got;
}

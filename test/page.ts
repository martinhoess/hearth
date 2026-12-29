/** Gemeinsames der beiden Testseiten. */
import { EN } from "../src/base/text.ts";

/** Liest Dateien auch von der Platte: `fetch` lehnt `file:` ab. Schreibt mit, was geladen wurde und ob am Zwischenspeicher vorbei. */
export const fetched: { url: string; cache?: string }[] = [];
const real = window.fetch.bind(window);
window.fetch = ((url: string, o?: RequestInit) => { fetched.push({ url, cache: o?.cache }); return location.protocol !== "file:" || /^(blob|data):/.test(url) ? real(url, o) : new Promise((yes, no) => {
  const x = new XMLHttpRequest(); x.open("GET", url); x.responseType = "blob"; x.onload = () => (x.response ? yes(new Response(x.response)) : no(new TypeError("leer"))); x.onerror = () => no(new TypeError("weg")); o?.signal?.addEventListener("abort", () => { x.abort(); no(o.signal!.reason); }); x.send();
}); }) as typeof fetch;

/** Sucht Schlüssel aus `EN`, die auf der englischen Seite noch auf Deutsch dastehen. `own` ist Deutsches aus dem erfundenen Haus. */
export function find_german(all: (sel: string) => HTMLElement[], own: string[]) {
  const seen = new Set<string>(), left = new Set<string>(), keys = new Set(Object.entries(EN).filter(([k, v]) => k !== v && !k.includes("{}") && !own.includes(k)).map(([k]) => k));
  const look = () => { for (const e of all("*")) for (const x of [e.getAttribute("aria-label"), e.getAttribute("placeholder"), e.getAttribute("title"), ...[...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent)]) { const y = x?.trim(); if (!y) continue; seen.add(y); if (keys.has(y)) left.add(y); } };
  return { look, seen, left };
}

/** Rechnet Templates wie Home Assistant: `say` setzt die Antwort, gemeldet wird sie jedem offenen Abo. Jinja selbst läuft hier nicht. */
export function answer_templates(hass: any, log: unknown[]) {
  const link = hass.connection, before = link.subscribeMessage.bind(link), known = new Map<string, object>(), open = new Map<string, Set<(m: object) => void>>(), say = { down: false };
  link.subscribeMessage = async (f: (m: object) => void, m: any, ...rest: unknown[]) => {
    if (m.type !== "render_template") return before(f, m, ...rest); log.push("template"); if (say.down) throw { code: 3, message: "Connection lost" }; if (m.template.includes("{% kaputt")) throw { code: "template_error", message: "unknown tag" };
    const all = open.get(m.template) ?? new Set(); open.set(m.template, all); all.add(f); const got = known.get(m.template); if (got) setTimeout(() => f(got)); return () => { all.delete(f); };
  };
  return { set down(x: boolean) { say.down = x; }, say(template: string, m: object) { known.set(template, m); for (const f of open.get(template) ?? []) f(m); }, get open() { return [...open.values()].reduce((n, s) => n + s.size, 0); } };
}

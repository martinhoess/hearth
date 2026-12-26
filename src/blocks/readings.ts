import { css, html } from "lit";
import { icon } from "../base/icon.ts";

export interface Reading { icon: string; name: string; text: string; tone?: string }
/** Messwerte als Karten nebeneinander. `readings_css` gehört in die Karte, die sie benutzt. */
export const readings_css = css`
  .readings { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; }
  .readings div { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: var(--h-r-card); background: var(--h-card); }
  .readings ha-icon { color: var(--h-soft); } .readings span { display: grid; line-height: 1.25; }
  .readings b { font-weight: 300; font-size: var(--h-l); white-space: nowrap; font-variant-numeric: tabular-nums; } .readings small { font-size: var(--h-xs); color: var(--h-soft); }
`;
export const readings = (list: Reading[]) => html`<div class="readings">${list.map((r) => html`<div>${icon(r.icon)}<span><b style=${r.tone ? `color:var(--h-${r.tone})` : ""}>${r.text}</b><small>${r.name}</small></span></div>`)}</div>`;

import { css } from "lit";

/** Farben, Maße und Schrift stehen nur hier. Jede Farbe nimmt zuerst `hearth-…` aus dem Theme von Home Assistant. */
export const tokens = css`
  :host {
    --h-ground: var(--hearth-ground, #0e0c0a); --h-bar: var(--hearth-bar, #151310); --h-sheet: var(--hearth-sheet, #131110); --h-card: var(--hearth-card, #262320); --h-raised: var(--hearth-raised, #322e29); --h-high: var(--hearth-high, #403b34); --h-hover: var(--hearth-hover, #2a2723);
    --h-ink: var(--hearth-ink, #ece7dd); --h-soft: var(--hearth-soft, #a89f92); --h-line: var(--hearth-line, #37322c); --h-on-light: var(--hearth-on-light, #1a1815);
    --h-light: var(--hearth-light, #e6c07a); --h-heat: var(--hearth-heat, #e59a62); --h-cool: var(--hearth-cool, #8fb0d6); --h-good: var(--hearth-good, #9dbd90); --h-bad: var(--hearth-bad, #e2806f); --h-warn: var(--hearth-warn, #e6c07a); --h-plum: var(--hearth-plum, #b9a2d8);
    --h-lamp: var(--hearth-lamp, var(--hearth-light, #ffc04a)); --h-fill: var(--hearth-fill, 38%);  /* Balken der Lampen und des Laufbalkens gleich kräftig */
    --h-r-card: var(--hearth-radius, 14px); --h-r-btn: var(--hearth-radius-button, 10px); --h-xs: .78125rem; --h-s: .90625rem; --h-m: 1rem; --h-l: 1.3125rem; --h-xl: 1.75rem;
    --h-row: 56px;  /* Laufbalken, Termine, Räume und alles auf der Geräteseite gleich hoch */
    --h-quick: .12s; --h-move: .26s;
    --h-bright: var(--hearth-bright); --h-knob: var(--hearth-knob); --h-grip: var(--hearth-grip); --h-on-bad: var(--hearth-on-bad); color-scheme: var(--hearth-scheme, dark); color: var(--h-ink); font: 400 1rem/1.5 "Hearth Rubik", Rubik, system-ui, sans-serif;
  }
  @media (min-height: 900px) { :host { --h-row: 60px; } }  /* große iPhones: der Platz geht in die Zeilen statt in eine Lücke unten */
  @media (prefers-reduced-motion: reduce) { :host { --h-quick: 0s; --h-move: 0s; } }
`;
/** Eine einzelne Karte trägt die Farben des Themas. Akzente bleiben, auf hellem Grund dunkler, sonst wären sie als Text nicht zu lesen. */
export const themed = css`
  :host([look="theme"]) {
    --h-card: var(--hearth-card, var(--ha-card-background, var(--card-background-color, #262320))); --h-ink: var(--hearth-ink, var(--primary-text-color, #ece7dd)); --h-soft: var(--hearth-soft, var(--secondary-text-color, #a89f92)); --h-line: var(--hearth-line, var(--divider-color, #37322c));
    --h-ground: var(--hearth-ground, var(--primary-background-color, #0e0c0a)); --h-sheet: var(--hearth-sheet, var(--primary-background-color, #131110)); --h-bar: var(--hearth-bar, var(--h-sheet));
    --h-hover: var(--hearth-hover, color-mix(in srgb, var(--h-ink) 4%, var(--h-card))); --h-raised: var(--hearth-raised, color-mix(in srgb, var(--h-ink) 8%, var(--h-card))); --h-high: var(--hearth-high, color-mix(in srgb, var(--h-ink) 16%, var(--h-card))); --h-r-card: var(--hearth-radius, var(--ha-card-border-radius, 12px));
  }
  :host([look="theme"][light]) {
    --h-light: var(--hearth-light, #8a5d00); --h-heat: var(--hearth-heat, #a8500f); --h-cool: var(--hearth-cool, #2f629c); --h-good: var(--hearth-good, #3d6f2d); --h-bad: var(--hearth-bad, #b3402c); --h-warn: var(--hearth-warn, #8a5d00); --h-plum: var(--hearth-plum, #6c4aa0); --h-lamp: var(--hearth-lamp, var(--h-light)); --h-fill: var(--hearth-fill, 20%); --h-on-light: var(--hearth-on-light, #fff); --h-on-bad: var(--hearth-on-bad, #fff); --h-knob: var(--hearth-knob, #fff); --h-grip: var(--hearth-grip, var(--h-ink)); --h-bright: var(--hearth-bright, 0); color-scheme: var(--hearth-scheme, light);
  }
`;
export const shared = css`
  *, *::before, *::after { box-sizing: border-box; min-inline-size: 0; }
  :host { display: block; }
  button, input { font: inherit; color: inherit; }
  button { border: 0; background: none; padding: 0; margin: 0; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  button:disabled { cursor: default; }
  h2, h3, p { margin: 0; font-weight: 400; }
  :focus-visible { outline: 2px solid var(--h-light); outline-offset: 2px; }
  ha-icon, ha-state-icon { --mdc-icon-size: 22px; --ha-icon-display: block; inline-size: var(--mdc-icon-size); block-size: var(--mdc-icon-size); display: block; flex: none; color: inherit; }
  h3 { font-size: var(--h-s); color: var(--h-soft); padding: 12px 6px 0; }
  .stack { display: grid; gap: 8px; }
  .field { inline-size: 100%; block-size: 46px; border: 0; border-radius: var(--h-r-btn); background: var(--h-raised); padding-inline: 14px; font-size: 1rem; appearance: none; -webkit-appearance: none; }
  .field::placeholder { color: var(--h-soft); opacity: 1; }
  .count { position: absolute; min-inline-size: 17px; block-size: 17px; padding-inline: 4px; border-radius: 9px; background: var(--h-light); color: var(--h-on-light); font-size: var(--h-xs); font-weight: 500; line-height: 17px; text-align: center; font-style: normal; } .count.bad { background: var(--h-bad); }
  hearth-embed[fill] { position: relative; } hearth-embed[fill] > * { position: absolute; inset: 0; }
  hearth-embed { display: block; zoom: calc(1 / var(--h-zoom, 1));  /* HA-Karten, vor allem die Landkarte, rechnen unter „zoom“ falsch */ --ha-card-background: transparent; --card-background-color: var(--h-sheet); --primary-background-color: var(--h-sheet); --secondary-background-color: var(--h-raised); --ha-card-border-width: 0; --ha-card-box-shadow: none; --ha-card-border-radius: var(--h-r-card);
    --primary-text-color: var(--h-ink); --secondary-text-color: var(--h-soft); --primary-color: var(--h-light); --accent-color: var(--h-light); --divider-color: var(--h-line); --ha-font-family-body: inherit;
    --ha-color-form-background: var(--h-raised); --ha-color-form-background-hover: var(--h-high); --ha-color-text-secondary: var(--h-soft); --ha-color-border-neutral-loud: var(--h-high); --ha-color-border-neutral-quiet: var(--h-line);
    --ha-marker-background: var(--h-raised); --ha-color-fill-neutral-quiet-resting: var(--h-high); --ha-marker-color: var(--h-light); }
`;

/** Schriften gelten nur im Dokument, nicht im Shadow DOM. */
export function load_font() {
  if (document.getElementById("hearth-font")) return;
  const s = document.createElement("style"); s.id = "hearth-font";
  s.textContent = `@font-face{font-family:"Hearth Rubik";font-weight:300 900;font-display:swap;src:url("${new URL("./rubik.woff2", import.meta.url).href}") format("woff2")}`;
  document.head.append(s);
}

import { html } from "lit";
import type { Hass, State } from "./ha.ts";

/** Eigenes Symbol, sonst das von HA zur Entität. */
export const icon = (name: string) => html`<ha-icon .icon=${name.includes(":") ? name : "mdi:" + name}></ha-icon>`;
export const state_icon = (hass: Hass, state: State | undefined, own?: string) => (own ? icon(own) : html`<ha-state-icon .hass=${hass} .stateObj=${state}></ha-state-icon>`);

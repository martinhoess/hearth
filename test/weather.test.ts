import test from "node:test";
import assert from "node:assert/strict";
import { is_dark, next_days, next_hours, weather_icon } from "../src/base/weather.ts";

const f = (d: Date, temperature = 0) => ({ datetime: d.toISOString(), temperature });
test("Stunden und Tage: ab der nächsten Stunde jede zweite, Tage ab heute oder morgen", () => {
  const now = new Date(2026, 0, 12, 14, 20), hours = Array.from({ length: 24 }, (_, i) => f(new Date(2026, 0, 12, 13 + i))), days = Array.from({ length: 9 }, (_, i) => f(new Date(2026, 0, 11 + i, 12), i));
  assert.deepEqual(next_hours(hours, 6, +now).map((x) => new Date(x.datetime).getHours()), [15, 17, 19, 21, 23, 1]); assert.deepEqual(next_hours([], 6), []);
  assert.deepEqual(next_days(days, 7, 0, now).map((x) => x.temperature), [1, 2, 3, 4, 5, 6, 7]); assert.deepEqual(next_days(days, 2, 1, now).map((x) => x.temperature), [2, 3]);
});
test("Klare Nacht bekommt den Mond, ohne Sonnenstand bleibt alles", () => {
  const sun = { states: { "sun.sun": { attributes: { next_rising: new Date(2026, 0, 13, 8).toISOString(), next_setting: new Date(2026, 0, 12, 16, 30).toISOString() } } } } as never, at = (h: number) => +new Date(2026, 0, 12, h);
  assert.deepEqual([3, 9, 16, 17, 23].map((h) => is_dark(sun, at(h))), [true, false, false, true, true]); assert.equal(is_dark({ states: {} } as never, at(3)), false); assert.equal(weather_icon("sunny", true), "weather-night"); assert.equal(weather_icon("rainy", true), "weather-rainy"); assert.equal(weather_icon("sunny"), "weather-sunny");
});
test("Unbekanntes Wetter bekommt ein eigenes Zeichen", () => { assert.equal(weather_icon("rainy"), "weather-rainy"); assert.equal(weather_icon("exceptional"), weather_icon(undefined)); });

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { EN, clock, digits_of, fix_language, percent_text, short_day, t, use_language } from "../src/base/text.ts";
import { make_hass } from "./fixture.ts";
import { degrees, group_of } from "../src/base/ha.ts";

const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".ts") && !f.endsWith("text.ts")), code = files.map((f) => readFileSync("src/" + f, "utf8")).join("\n");
const speak = (language: string, time_format?: string, number_format?: string) => use_language({ ...make_hass(), language, locale: { time_format, number_format } });

test("jeder deutsche Text hat ein Gegenstück, keiner ist übrig", () => {
  const used = [...code.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]); assert.ok(used.length > 90);
  assert.deepEqual(used.filter((k) => !(k in EN)), []); assert.deepEqual(Object.keys(EN).filter((k) => !code.includes(`"${k}"`)), []);
  const holes = (s: string) => s.split("{}").length; assert.deepEqual(Object.entries(EN).filter(([k, v]) => holes(k) !== holes(v)), []);
});
test("Sprache, Zahlen und Uhrzeit folgen dem Profil", () => {
  const late = new Date(2026, 5, 16, 21, 5), early = new Date(2026, 5, 16, 0, 5), plain = (s: string) => s.replace(/\s/g, " "), warm = { entity_id: "x", state: "21.5", attributes: {} };
  speak("en"); assert.equal(t("Einkauf"), "Shopping"); assert.equal(t("{} weitere ab {}", 3, "50%"), "3 more at 50% or above"); assert.equal(plain(clock(late)), "9:05 PM"); assert.equal(percent_text(42), "42%"); assert.equal(short_day(late), "Tue 16"); assert.equal(degrees(warm), "21.5°"); assert.equal(group_of("fan.x"), "Climate");
  speak("en", "24"); assert.equal(clock(late), "21:05"); assert.equal(clock(early), "00:05");
  speak("en", "24", "decimal_comma"); assert.equal(degrees(warm), "21,5°"); speak("de", undefined, "comma_decimal"); assert.equal(degrees(warm), "21.5°");
  speak("de", undefined, "none"); assert.equal(digits_of(1240.5), "1240.5"); speak("de"); assert.equal(digits_of(1240.5), "1.240,5");
  speak("en", "system"); assert.match(clock(late), new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hourCycle === "h12" ? /PM/ : /^21:05$/);
  fix_language("de"); speak("en", undefined, "comma_decimal"); assert.equal(t("Einkauf"), "Einkauf"); assert.equal(clock(late), "21:05"); assert.equal(degrees(warm), "21,5°"); fix_language(undefined);
  speak("fr"); assert.equal(t("Einkauf"), "Shopping"); assert.equal(degrees(warm), "21,5°");
  speak("de", "12"); assert.match(clock(late), /9:05/);
  speak("de"); assert.equal(t("Einkauf"), "Einkauf"); assert.equal(clock(late), "21:05"); assert.equal(plain(percent_text(42)), "42 %"); assert.equal(short_day(late), "Di 16.");
});

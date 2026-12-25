import test from "node:test";
import assert from "node:assert/strict";
import { aktivitaetBauen, artZuName, aktivitaetVorschlaege, schaetzungText } from "./aktivitaet.js";

test("Aktivität: Name bestimmt die Art, Dauer ist Pflicht", () => {
  assert.equal(artZuName("Volleyball"), "team_sport");
  assert.equal(artZuName("Laufen am See"), "cardio");
  assert.equal(artZuName("Fußball"), "team_sport");
  assert.equal(artZuName("Unbekannt"), null);
  const ok = aktivitaetBauen({ name: "Volleyball", minuten: "120", kcal: "650", at: "19:30" }, { id: "x" });
  assert.equal(ok.training.type, "team_sport");
  assert.equal(ok.training.minutes, 120);
  assert.equal(ok.training.kcal, 650);
  assert.equal(ok.training.at, "19:30");
  assert.equal(ok.training.source, "hand");
  assert.match(aktivitaetBauen({ name: "Volleyball", minuten: "" }, { id: "x" }).fehler, /Dauer/);
  assert.match(aktivitaetBauen({ minuten: "30" }, { id: "x" }).fehler, /Art/);
});

test("Aktivität: Komma, Grenzen, freiwillige Felder bleiben weg", () => {
  const t = aktivitaetBauen({ art: "cardio", minuten: "45", km: "7,5" }, { id: "x" }).training;
  assert.equal(t.distanceKm, 7.5);
  assert.equal("kcal" in t, false);
  assert.equal("steps" in t, false);
  assert.match(aktivitaetBauen({ art: "cardio", minuten: "45", kcal: "9000" }, { id: "x" }).fehler, /kcal|Kalorien/);
  assert.match(aktivitaetBauen({ art: "cardio", minuten: "2000" }, { id: "x" }).fehler, /24 Stunden/);
  assert.match(aktivitaetBauen({ art: "cardio", minuten: "30", schritte: "abc" }, { id: "x" }).fehler, /Schritte/);
});

test("Aktivität: Vorschläge nach Anfang", () => {
  assert.deepEqual(aktivitaetVorschlaege("vol"), ["Volleyball"]);
  assert.ok(aktivitaetVorschlaege("").length > 0);
});

test("Aktivität: geschätzte Kalorien sind als geschätzt markiert, eigene nicht", () => {
  const b = { name: "Volleyball", minuten: "120", kcal: "522" };
  assert.equal(aktivitaetBauen({ ...b, kcalGeschaetzt: true }, { id: "x" }).training.kcalGeschaetzt, true);
  assert.equal("kcalGeschaetzt" in aktivitaetBauen({ ...b, kcalGeschaetzt: false }, { id: "x" }).training, false);
  assert.match(schaetzungText({ name: "Volleyball", ausTempo: false }, { minuten: 120, gewichtKg: 87.5 }), /Volleyball aus 120 min, 87,5 kg/);
  assert.match(schaetzungText({ name: null }, { minuten: 30, gewichtKg: 80 }), /grober Wert/);
  assert.equal(schaetzungText(null, { minuten: 0, gewichtKg: 80 }), "");
});

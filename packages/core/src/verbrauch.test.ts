import test from "node:test";
import assert from "node:assert/strict";
import { AKTIVITAETSWERTE, aktivitaetFinden, verbrauchSchaetzen } from "./verbrauch.js";

test("120 Minuten Volleyball bei 87 kg, je Intensität", () => {
  const k = (intensitaet: "locker" | "normal" | "intensiv") => verbrauchSchaetzen({ name: "Volleyball", minuten: 120, gewichtKg: 87, intensitaet })!.kcal;
  assert.equal(k("locker"), 348);
  assert.equal(k("normal"), 522);
  assert.equal(k("intensiv"), 870);
});

test("Der längste Name gewinnt, Zusätze stören nicht", () => {
  const n = (t: string) => aktivitaetFinden(t)?.name ?? null;
  assert.equal(n("Beachvolleyball"), "Beachvolleyball");
  assert.equal(n("beach volleyball"), "Beachvolleyball");
  assert.equal(n("Volleyball Training"), "Volleyball");
  assert.equal(n("Hallenvolleyball"), "Volleyball");
  assert.equal(n("Tischtennis"), "Tischtennis");
  assert.equal(n("Fussball"), "Fußball");
  assert.equal(n("Joggen am See"), "Laufen");
  assert.equal(n("Gartenarbeit"), null);
  assert.equal(n(""), null);
});

test("Mit Distanz zählt das Tempo", () => {
  const r = verbrauchSchaetzen({ name: "Laufen", minuten: 60, gewichtKg: 80, km: 10 })!;
  assert.equal(r.ausTempo, true);
  assert.equal(r.met, 9.3);
  assert.equal(r.kcal, 664);
  assert.equal(verbrauchSchaetzen({ name: "Laufen", minuten: 60, gewichtKg: 80, km: 1 })!.ausTempo, false);
  assert.equal(verbrauchSchaetzen({ name: "Volleyball", minuten: 60, gewichtKg: 80, km: 5 })!.ausTempo, false);
});

test("Ohne bekannten Namen gilt die Art, ohne beides nichts", () => {
  const r = verbrauchSchaetzen({ name: "Kubb", art: "team_sport", minuten: 60, gewichtKg: 80 })!;
  assert.equal(r.name, null);
  assert.ok(r.kcal > 0);
  assert.equal(verbrauchSchaetzen({ name: "Kubb", minuten: 60, gewichtKg: 80 }), null);
  assert.equal(verbrauchSchaetzen({ name: "Laufen", minuten: 0, gewichtKg: 80 }), null);
  assert.equal(verbrauchSchaetzen({ name: "Laufen", minuten: 30, gewichtKg: NaN }), null);
});

test("Jeder Eintrag steigt mit der Intensität und nennt seine Codes", () => {
  for (const a of AKTIVITAETSWERTE) {
    assert.ok(a.met[0] <= a.met[1] && a.met[1] <= a.met[2], a.name);
    assert.ok(a.met[0] > 1 && a.met[2] <= 15, a.name);
    for (const c of a.codes) assert.match(c, /^\d{5}$/, a.name);
  }
});

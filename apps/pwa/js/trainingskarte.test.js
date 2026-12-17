import test from "node:test";
import assert from "node:assert/strict";
import { dauerText, kennzahlenAus, kopfZeile, paceText, trainingskarteHtml } from "./trainingskarte.js";

test("Dauer und Tempo: Sekunden als 30:36, Pace je Kilometer", () => {
  assert.equal(dauerText(1836), "30:36");
  assert.equal(dauerText(3912), "1:05:12");
  assert.equal(paceText(1836, 2.25), "13:36");
  assert.equal(paceText(1836, 0), null);
  assert.equal(paceText(0, 3), null);
});

test("Laufband wie auf der Uhr: Distanz in der Mitte, Puls und Pace daneben, Zeit und Kalorien darunter", () => {
  const k = kennzahlenAus({ name: "Laufbandtraining", tag: "2026-12-15", at: "18:54", minutes: 31, seconds: 1836, distanceKm: 2.25, puls: 108, pulsMax: 131, kcal: 184, type: "cardio" });
  assert.deepEqual(k.ringe.map((r) => r.id), ["distanz", "puls", "pace"]);
  assert.equal(k.ringe[0].wert, "2,25");
  assert.equal(k.ringe[2].wert, "13:36");
  assert.deepEqual(k.zahlen.map((z) => z.name), ["Gesamtzeit", "Gesamtkalorien", "Max. Puls"]);
  assert.equal(kopfZeile("2026-12-15", "18:54"), "Di. 15. Dez. um 18:54");
});

test("Nur was gemessen wurde: Volleyball ohne Strecke hat kein Tempo, Kraft ohne Puls nur Zeit", () => {
  const v = kennzahlenAus({ name: "Volleyball", minuten: 120, kcal: 650, puls: 125, pulsMax: 170 });
  assert.deepEqual(v.ringe.map((r) => r.id), ["dauer", "puls", "pulsmax"]);
  assert.equal(v.ringe[0].wert, "2:00:00");
  const kraft = kennzahlenAus({ type: "strength", minutes: 60 });
  assert.deepEqual(kraft.ringe.map((r) => r.id), ["dauer"]);
  assert.equal(kraft.zahlen.length, 0);
  // Strecke beim Radfahren ohne Tempo-Wort: Distanz ja, Pace nein.
  const rad = kennzahlenAus({ name: "Radfahren", minutes: 45, distanceKm: 18, puls: 130 });
  assert.equal(rad.ringe.some((r) => r.id === "pace"), false);
});

test("Karte im Chat: Ringe, Zahlen, Teilen, Text wird maskiert", () => {
  const html = trainingskarteHtml(kennzahlenAus({ name: "<b>Lauf</b>", minutes: 30, distanceKm: 4, puls: 150, kcal: 300 }));
  assert.match(html, /data-karte-teilen/);
  assert.doesNotMatch(html, /<b>Lauf<\/b>/);
  assert.match(html, /tk-ring gross/);
});

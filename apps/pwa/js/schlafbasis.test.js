import test from "node:test";
import assert from "node:assert/strict";
import { dauerVergleich, indexVergleich, nachtWert, schlafBasis } from "./schlafbasis.js";

const kurz = (m) => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, "0")} h`;

test("Schlafbasis: 30 Tage vor dem Tag, der Tag selbst zählt nicht", () => {
  const aufgerufen = [];
  const b = schlafBasis("2026-12-15", (tag) => { aufgerufen.push(tag); return tag === "2026-12-15" ? { min: 999 } : { min: 420, tief: 80, rem: 90, kern: 250, index: 70 }; });
  assert.equal(aufgerufen.length, 30);
  assert.equal(aufgerufen.includes("2026-12-15"), false);
  assert.equal(aufgerufen[0], "2026-12-14");
  assert.equal(b.min.schnitt, 420);
  assert.equal(b.index.tage, 30);
});

test("Schlafbasis: zu wenige Nächte geben keine Basis", () => {
  const b = schlafBasis("2026-12-15", (tag) => (tag > "2026-12-10" ? { min: 400 } : null));
  assert.equal(b.min, null);
  assert.equal(dauerVergleich(400, b.min, kurz), null);
});

test("Vergleichssätze: darüber, darunter, gleich", () => {
  const basis = { schnitt: 420, tage: 25 };
  assert.match(dauerVergleich(450, basis, kurz), /0:30 h länger als dein Schnitt/);
  assert.match(dauerVergleich(380, basis, kurz), /0:40 h kürzer/);
  assert.match(dauerVergleich(422, basis, kurz), /So lang wie/);
  assert.match(indexVergleich(80, { schnitt: 70, tage: 20 }), /10 Punkte über/);
});

test("nachtWert misst die Einschlafzeit an den Nächten davor, am Anfang am Plan", () => {
  const tage = {};
  const store = { getDay: (t) => tage[t] ?? {} };
  const lege = (tag, h, m) => {
    const [j, mo, t] = tag.split("-").map(Number);
    const beginn = new Date(j, mo - 1, h >= 12 ? t - 1 : t, h, m).getTime();
    tage[tag] = { gesundheit: { nacht: { beginn, ende: beginn + 430 * 60000, tiefMin: 70, remMin: 95, kernMin: 255, wachMin: 10 } } };
  };
  const profil = { sleepTime: "23:00", wakeTime: "06:00" };
  lege("2026-12-28", 1, 47);
  assert.equal(nachtWert(store, "2026-12-27", profil), null);
  const neu = nachtWert(store, "2026-12-28", profil);
  assert.equal(neu.gegen, "plan");
  assert.equal(neu.abweichungMin, 167);
  assert.equal(neu.teile.rhythmus, 0);
  for (let i = 21; i <= 27; i++) lege(`2026-12-${i}`, 1, 30);
  const w = nachtWert(store, "2026-12-28", profil);
  assert.equal(w.gegen, "naechte");
  assert.equal(w.abweichungMin, 17);
  assert.equal(w.teile.rhythmus, 20);
});

import test from "node:test";
import assert from "node:assert/strict";
import { dauerVergleich, indexVergleich, schlafBasis } from "./schlafbasis.js";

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
  assert.match(dauerVergleich(450, basis, kurz), /7:00 h.*0:30 h darüber/);
  assert.match(dauerVergleich(380, basis, kurz), /0:40 h darunter/);
  assert.match(dauerVergleich(422, basis, kurz), /genau dort/);
  assert.match(indexVergleich(80, { schnitt: 70, tage: 20 }), /70.*10 Punkte darüber/);
});

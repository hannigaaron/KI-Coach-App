import assert from "node:assert/strict";
import test from "node:test";
import { basislinie, gegenBasis } from "./basislinie.js";

test("Basislinie: ab sieben Tagen mit Wert, Lücken und Nullen zählen nicht", () => {
  assert.equal(basislinie([420, 430, null, 0, 410, 400, 440, undefined, 420]), null);
  const b = basislinie([420, 430, 410, 400, 440, 420, 430, null, 0]);
  assert.equal(b?.tage, 7);
  assert.equal(Math.round(b!.schnitt), 421);
});

test("gegenBasis: drei Prozent sind gleich, sonst mehr oder weniger", () => {
  const b = { schnitt: 420, tage: 20 };
  assert.equal(gegenBasis(425, b).richtung, "gleich");
  assert.equal(gegenBasis(450, b).richtung, "mehr");
  assert.equal(gegenBasis(380, b).richtung, "weniger");
  assert.equal(Math.round(gegenBasis(450, b).diff), 30);
});

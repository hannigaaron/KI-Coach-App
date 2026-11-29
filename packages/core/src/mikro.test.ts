import assert from "node:assert/strict";
import test from "node:test";
import { mengeSetzen } from "./portion.js";
import { mikroFuer, mikroSumme, MIKRO } from "./mikro.js";

test("Mikronährstoffe rechnen auf die Menge und kennen nicht jedes Lebensmittel", () => {
  assert.deepEqual(mikroFuer("haferflocken", 50), { faserG: 5, zuckerG: 0.5, salzG: 0 });
  assert.equal(mikroFuer("gibt_es_nicht", 50), null);
  assert.equal(mikroFuer("banane", 0), null);
});

test("die Summe zählt nur Posten mit Werten und sagt, wie viele es waren", () => {
  const e = (name: string, extra = {}) => ({ name, quantity: "100 g", kcal: 0, proteinG: 0, fatG: 0, carbsG: 0, ...extra });
  const s = mikroSumme([e("a", { faserG: 3, zuckerG: 10, salzG: 0.5 }), e("b"), e("c", { faserG: 2, zuckerG: 1, salzG: 1.2 })]);
  assert.deepEqual(s, { faserG: 5, zuckerG: 11, salzG: 1.7, mit: 2, von: 3 });
});

test("eine geänderte Menge skaliert die Werte mit", () => {
  const e = { name: "Haferflocken", quantity: "50 g", kcal: 185, proteinG: 7, fatG: 3.5, carbsG: 30, faserG: 5, zuckerG: 0.5, salzG: 0 };
  assert.equal(mengeSetzen(e, 100).faserG, 10);
});

test("jede Zeile der Tabelle hat drei Zahlen und Salz im möglichen Rahmen", () => {
  for (const [k, [f, z, s]] of Object.entries(MIKRO)) {
    assert.ok(f >= 0 && f <= 40 && z >= 0 && z <= 100 && s >= 0 && s <= 8, k);
  }
});

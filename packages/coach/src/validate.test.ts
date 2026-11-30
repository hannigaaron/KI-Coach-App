import { test } from "node:test";
import assert from "node:assert/strict";
import { validateEntries } from "./validate.js";

test("korrigiert falsch gerechnete Kalorien", () => {
  const result = validateEntries([
    { name: "Hähnchenbrust", quantity: "200 g", kcal: 500, proteinG: 46, fatG: 5.2, carbsG: 0 },
  ]);
  assert.equal(result.entries[0]!.kcal, 231);
  assert.equal(result.warnings.length, 1);
});

test("akzeptiert Werte innerhalb der Toleranz", () => {
  const result = validateEntries([
    { name: "Reis", quantity: "150 g", kcal: 195, proteinG: 4, fatG: 0.5, carbsG: 42 },
  ]);
  assert.equal(result.warnings.length, 0);
  assert.equal(result.entries[0]!.kcal, 195);
});

test("negative und fehlende Werte werden auf null gesetzt", () => {
  const result = validateEntries([{ name: "Test", quantity: "1", kcal: -5, proteinG: null, fatG: "x", carbsG: 10 }]);
  assert.equal(result.entries[0]!.proteinG, 0);
  assert.equal(result.entries[0]!.fatG, 0);
  assert.equal(result.entries[0]!.kcal, 40);
});

test("Einträge ohne Namen werden verworfen", () => {
  assert.equal(validateEntries([{ quantity: "200 g", kcal: 100 }]).entries.length, 0);
});

test("nicht Listen ergeben eine Warnung", () => {
  assert.equal(validateEntries({} as unknown).warnings.length, 1);
});

test("ein Posten mit null in allem ist eine Lücke und kommt nicht in den Tag", () => {
  const r = validateEntries([
    { name: "Yufka (Teigfladen)", quantity: "1 Stück", kcal: 160, proteinG: 5, fatG: 4, carbsG: 26 },
    { name: "Hähnchenfleisch", quantity: "<UNKNOWN>", kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 },
    { name: "Cocktailsauce", quantity: "<UNKNOWN>", kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 },
    { name: "Mineralwasser", quantity: "500 ml", kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 },
  ]);
  assert.deepEqual(r.entries.map((e) => e.name), ["Yufka (Teigfladen)", "Mineralwasser"]);
  assert.deepEqual(r.offen, ["Hähnchenfleisch", "Cocktailsauce"]);
});

test("ein Platzhalter als Menge steht nie im Tag", () => {
  const r = validateEntries([{ name: "Reis", quantity: "<UNKNOWN>", kcal: 200, proteinG: 4, fatG: 1, carbsG: 44 }]);
  assert.equal(r.entries[0]?.quantity, "geschätzt");
});

test("Ballaststoffe, Zucker und Salz kommen mit, wenn sie möglich sind", () => {
  const v = validateEntries([
    { name: "Haferflocken", quantity: "50 g", kcal: 185, proteinG: 7, fatG: 3.5, carbsG: 30, faserG: 5, zuckerG: 0.5, salzG: 0 },
  ]);
  assert.equal(v.entries[0]!.faserG, 5);
  assert.equal(v.entries[0]!.zuckerG, 0.5);
  assert.equal(v.entries[0]!.salzG, 0);
});

test("Fehlende oder unmögliche Werte bleiben unbekannt und werden nie 0", () => {
  const v = validateEntries([
    // Zucker über den Kohlenhydraten kann nicht stimmen, Salz 80 g auch nicht.
    { name: "Brot", quantity: "60 g", kcal: 150, proteinG: 5, fatG: 1, carbsG: 28, zuckerG: 40, salzG: 80 },
    { name: "Reis", quantity: "150 g", kcal: 195, proteinG: 4, fatG: 0.5, carbsG: 42 },
  ]);
  for (const e of v.entries) {
    assert.equal(e.zuckerG, undefined, e.name);
    assert.equal(e.salzG, undefined, e.name);
    assert.equal(e.faserG, undefined, e.name);
  }
});

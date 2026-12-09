import { test } from "node:test";
import assert from "node:assert/strict";
import { essensplanBauen } from "./essensplan.js";
import { mahlzeitFaktor, personFaktor, personenBereinigen, type Person } from "./haushalt.js";

const ZIEL = { kcal: 3000, proteinG: 175, fatG: 85, carbsG: 380 };
const START = "2026-11-02";
const kind: Person = { name: "Mia", stufe: "kind-klein" };
const frau: Person = { name: "Lena", stufe: "erw" };

test("der Faktor kommt aus dem Bedarf gegen dein Ziel, eigener Faktor schlägt die Stufe", () => {
  assert.equal(personFaktor(kind, 3000), 0.5);
  assert.equal(personFaktor(frau, 3000), 0.75);
  assert.equal(personFaktor({ ...frau, faktor: 1.2 }, 3000), 1.2);
  assert.equal(personFaktor({ name: "x", stufe: "kleinkind", faktor: 0.01 }, 3000), 0.2);
});

test("wer bei einer Mahlzeit nicht mitisst, zählt dort nicht", () => {
  const kita = { ...kind, arten: ["fruehstueck" as const, "abendessen" as const] };
  assert.equal(mahlzeitFaktor([kita, frau], "mittagessen", 3000), 1.75);
  assert.equal(mahlzeitFaktor([kita, frau], "abendessen", 3000), 2.25);
  assert.equal(mahlzeitFaktor([], "abendessen", 3000), 1);
});

test("Personen werden bereinigt: unbekannte Stufe, Länge, Obergrenze", () => {
  const p = personenBereinigen([{ name: "  Papa ", stufe: "gibtsnicht" }, 5, null, { name: "x".repeat(99), stufe: "kind", arten: ["abendessen"] }]);
  assert.equal(p.length, 2);
  assert.equal(p[0]!.stufe, "erw");
  assert.equal(p[0]!.name, "Papa");
  assert.equal(p[1]!.name.length, 30);
  assert.deepEqual(p[1]!.arten, ["abendessen"]);
  assert.equal(personenBereinigen(Array.from({ length: 20 }, () => ({ stufe: "kind" }))).length, 8);
  assert.deepEqual(personenBereinigen("kaputt"), []);
});

test("Mitesser ändern nur die Einkaufsmengen, nie deine Nährwerte", () => {
  const allein = essensplanBauen({ ziel: ZIEL, start: START });
  const familie = essensplanBauen({ ziel: ZIEL, start: START, personen: [kind, frau] });
  assert.deepEqual(familie.tage.map((t) => t.summe), allein.tage.map((t) => t.summe));
  const reis = (p: typeof allein) => p.einkauf.reduce((s, x) => s + x.gramm, 0);
  const verhaeltnis = reis(familie) / reis(allein);
  // Rund 1 + 0,5 + 0,75 auf den Rezepten, die Ergänzung bleibt deine allein.
  assert.ok(verhaeltnis > 2 && verhaeltnis < 2.25, String(verhaeltnis));
  assert.equal(familie.personen.length, 2);
});

test("Zeitgrenze und Mahlzeitenwahl wirken im Plan, Snacks bleiben von der Zeit unberührt", () => {
  const schnell = essensplanBauen({ ziel: ZIEL, start: START, maxMinuten: 20, arten: ["fruehstueck", "abendessen"] });
  for (const t of schnell.tage) {
    assert.deepEqual([...new Set(t.mahlzeiten.map((m) => m.art))].sort(), ["abendessen", "fruehstueck"]);
    for (const m of t.mahlzeiten) assert.ok(m.empfehlung.rezept.minuten <= 20, `${m.empfehlung.rezept.name} ${m.empfehlung.rezept.minuten}`);
  }
});

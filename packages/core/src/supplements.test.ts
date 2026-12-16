import assert from "node:assert/strict";
import { test } from "node:test";
import {
  schlafUrsachen, schlechteNacht, supplementSpeichern, supplementsAusText, supplementsBereinigen, supplementsNachZeit, vorschlagZeit,
  type UrsachenNacht,
} from "./supplements.js";

test("Supplements aus Text: Name, Dosis, Uhrzeit, ohne Zeit die Standardzeit, Unlesbares fällt weg", () => {
  const l = supplementsAusText("Magnesium 200 mg um 21:30, Kreatin 5 g um 8 Uhr\nVitamin D 20 µg\n 500 mg", { id: (i) => `x${i}` });
  assert.deepEqual(l.map((s) => [s.name, s.dosis, s.zeit]), [
    ["Magnesium", "200 mg", "21:30"],
    ["Kreatin", "5 g", "08:00"],
    ["Vitamin D", "20 µg", "21:30"],
  ]);
  assert.equal(supplementsAusText("Omega 3 2 Kapseln um 7:15", { id: () => "a" })[0]?.zeit, "07:15");
  assert.equal(supplementsAusText("", { id: () => "a" }).length, 0);
});

test("Supplements bereinigen, speichern und nach Zeit gruppieren", () => {
  assert.equal(supplementsBereinigen([{ name: "X", zeit: "25:00" }, { name: "", zeit: "10:00" }, { name: "Y", zeit: "9:05" }]).length, 1);
  let l = supplementsBereinigen([{ id: "1", name: "Magnesium", dosis: "200 mg", zeit: "21:30" }, { id: "2", name: "Glycin", dosis: "3 g", zeit: "21:30" }, { id: "3", name: "Kreatin", dosis: "5 g", zeit: "08:00" }]);
  l = supplementSpeichern(l, { id: "9", name: "magnesium", dosis: "250 mg", zeit: "21:30", erinnern: true });
  assert.equal(l.filter((s) => s.name.toLowerCase() === "magnesium").length, 1);
  assert.equal(l.find((s) => s.name.toLowerCase() === "magnesium")?.dosis, "250 mg");
  const g = supplementsNachZeit(l);
  assert.deepEqual(g.map((x) => x.zeit), ["08:00", "21:30"]);
  assert.equal(g[1]!.eintraege.length, 2);
});

test("schlechte Nacht: 45 Minuten oder 10 Prozent unter dem eigenen Schnitt", () => {
  assert.equal(schlechteNacht(400, 450), true);
  assert.equal(schlechteNacht(420, 450), false);
  assert.equal(schlechteNacht(null, 450), false);
  assert.equal(schlechteNacht(300, null), false);
});

const nacht = (i: number, schlecht: boolean, x: Partial<UrsachenNacht> = {}): UrsachenNacht => ({
  tag: `2026-12-${String(i + 1).padStart(2, "0")}`, schlecht, einschlafMin: 300, letztesEssenMin: 60, trainingEndeMin: null, stress: 4, ...x,
});

test("Schlafursachen: zwei schlechte Nächte in Folge, später Abendbrot an den schlechten, nie an den guten", () => {
  const n = [
    ...Array.from({ length: 10 }, (_, i) => nacht(i, false)),
    nacht(10, true, { letztesEssenMin: 270 }),
    nacht(11, true, { letztesEssenMin: 280 }),
  ];
  const r = schlafUrsachen(n)!;
  assert.equal(r.folge, 2);
  assert.deepEqual(r.ursachen.map((u) => u.id), ["spaetEssen"]);
  assert.deepEqual(r.ursachen[0]!.schlecht, { n: 2, von: 2 });
  assert.deepEqual(r.ursachen[0]!.sonst, { n: 0, von: 10 });
  assert.ok(r.routine.some((t) => /Abendessen/.test(t)));
  assert.ok(r.fragen.some((t) => /Kaffee/.test(t)));
  assert.ok(r.vorschlaege.some((v) => v.id === "magnesium"));
});

test("Schlafursachen: nur eine schlechte Nacht oder zu wenige Nächte geben keine Antwort, kein Zufall als Grund", () => {
  const gut = Array.from({ length: 12 }, (_, i) => nacht(i, false));
  assert.equal(schlafUrsachen([...gut, nacht(12, true)]), null);
  assert.equal(schlafUrsachen([nacht(0, true), nacht(1, true)]), null);
  // Zwei schlechte Nächte, aber der Befund steht an den guten genauso oft: keine Ursache.
  const gemischt = [
    ...Array.from({ length: 10 }, (_, i) => nacht(i, false, { stress: i % 2 ? 8 : 3 })),
    nacht(10, true, { stress: 8 }), nacht(11, true, { stress: 8 }),
  ];
  const r = schlafUrsachen(gemischt)!;
  assert.equal(r.ursachen.length, 0);
});

test("Uhrzeit eines Vorschlags: Minuten vor der Schlafenszeit, über Mitternacht", () => {
  const mg = { minutenVorSchlaf: 90 } as never;
  assert.equal(vorschlagZeit(mg, "23:00"), "21:30");
  assert.equal(vorschlagZeit(mg, "00:30"), "23:00");
  assert.equal(vorschlagZeit(mg, "kaputt"), "21:30");
});

test("Dosis mit Punkt ist keine Uhrzeit, Tausenderpunkt bleibt eine Zahl", () => {
  const [z] = supplementsAusText("Zink 0.25 g um 20 Uhr");
  assert.equal(z?.zeit, "20:00");
  assert.equal(z?.dosis, "0,25 g");
  const [v] = supplementsAusText("Vitamin C 1.000 mg um 8:00");
  assert.equal(v?.dosis, "1000 mg");
  assert.equal(v?.zeit, "08:00");
});

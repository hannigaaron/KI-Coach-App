import test from "node:test";
import assert from "node:assert/strict";
import { energieAnalyse, energieMuster, ursachenFinden, type EnergieLage } from "./energieanalyse.js";

const basis: EnergieLage = {
  jetztMin: 14 * 60, mahlzeiten: [], gesternLetzteMin: null,
  zielKcal: 2800, zielWasserMl: 3000, wasserMl: 1500,
  schlaf: { min: null, zielMin: 480, tiefProzent: null, qualitaet: null },
};

test("ohne Zahlen gibt es keine Ursache", () => {
  assert.deepEqual(ursachenFinden(basis), []);
});

test("Mittagessen mit vielen Kohlenhydraten und wenig Protein", () => {
  const u = ursachenFinden({ ...basis, mahlzeiten: [{ uhr: "12:30", kcal: 900, proteinG: 20, carbsG: 150 }] });
  assert.equal(u[0]?.id, "kohlenhydrate");
  assert.match(u[0]?.zahl, /67 Prozent/);
});

test("zu grosse Mahlzeit, spätes Essen gestern, wenig Schlaf", () => {
  const u = ursachenFinden({
    ...basis,
    mahlzeiten: [{ uhr: "12:00", kcal: 1400, proteinG: 80, carbsG: 120 }],
    gesternLetzteMin: 22 * 60 + 15,
    schlaf: { min: 330, zielMin: 480, tiefProzent: 9, qualitaet: 3 },
  }).map((x) => x.id);
  assert.deepEqual(u, ["schlafdauer", "tiefschlaf", "menge", "spaetEssen"]);
});

test("Schlafqualität zählt nur ohne Daten der Uhr", () => {
  const mit = ursachenFinden({ ...basis, schlaf: { min: 300, zielMin: 480, tiefProzent: null, qualitaet: 3 } }).map((x) => x.id);
  assert.ok(!mit.includes("schlafqualitaet"));
  const ohne = ursachenFinden({ ...basis, schlaf: { min: null, zielMin: 480, tiefProzent: null, qualitaet: 3 } }).map((x) => x.id);
  assert.deepEqual(ohne, ["schlafqualitaet"]);
});

test("Abstand zur letzten Mahlzeit", () => {
  const u = ursachenFinden({ ...basis, mahlzeiten: [{ uhr: "08:00", kcal: 500, proteinG: 40, carbsG: 40 }] });
  assert.equal(u[0]?.id, "abstand");
});

test("bei guter Energie keine Ursachen, höchstens drei sonst", () => {
  const lage: EnergieLage = {
    ...basis, wasserMl: 0, gesternLetzteMin: 23 * 60,
    mahlzeiten: [{ uhr: "08:00", kcal: 1300, proteinG: 20, carbsG: 200 }],
    schlaf: { min: 300, zielMin: 480, tiefProzent: 8, qualitaet: 3 },
  };
  assert.equal(energieAnalyse(8, lage).ursachen.length, 0);
  const a = energieAnalyse(3, lage);
  assert.equal(a.ursachen.length, 3);
  assert.ok(a.weitere > 0);
});

test("Muster braucht drei schwache und drei gute Tage", () => {
  assert.equal(energieMuster([{ energie: 3, ursachen: ["menge"] }]), null);
  const tage = [
    ...[1, 2, 3].map(() => ({ energie: 3, ursachen: ["kohlenhydrate" as const] })),
    ...[1, 2, 3, 4].map(() => ({ energie: 7, ursachen: [] })),
  ];
  const m = energieMuster(tage);
  assert.equal(m?.id, "kohlenhydrate");
  assert.match(m!.satz, /3 von 3 Tagen/);
  assert.match(m!.satz, /keine Ursache/);
});

test("eine Ursache, die auch an guten Tagen dasteht, ist kein Muster", () => {
  const tage = [
    ...[1, 2, 3].map(() => ({ energie: 3, ursachen: ["wasser" as const] })),
    ...[1, 2, 3].map(() => ({ energie: 7, ursachen: ["wasser" as const] })),
  ];
  assert.equal(energieMuster(tage), null);
});

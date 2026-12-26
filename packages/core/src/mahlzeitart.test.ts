import test from "node:test";
import assert from "node:assert/strict";
import { artAusSatz, artVermuten, artVon, mahlzeitenTeilen, zeitZurArt } from "./mahlzeitart.js";
import { makroHerkunft } from "./herkunft.js";

test("Die Mahlzeit steht im Satz", () => {
  assert.equal(artAusSatz("Zum Frühstück 500 g Skyr"), "fruehstueck");
  assert.equal(artAusSatz("heute Mittag 300 g Kartoffeln"), "mittagessen");
  assert.equal(artAusSatz("als Snack eine Banane"), "snack");
  assert.equal(artAusSatz("500 g Skyr"), null);
  assert.equal(artAusSatz("morgens Skyr und abends Reis"), null);
});

test("Mehrere Mahlzeiten in einem Satz, vor und nach dem Essen genannt", () => {
  assert.deepEqual(mahlzeitenTeilen("Zum Frühstück 500 g Skyr mit Whey, zum Mittagessen 300 g Kartoffeln und 400 g Hähnchen und als Snack ein Clear Whey"),
    ["Zum Frühstück 500 g Skyr mit Whey", "zum Mittagessen 300 g Kartoffeln und 400 g Hähnchen", "als Snack ein Clear Whey"]);
  assert.deepEqual(mahlzeitenTeilen("500 g Skyr zum Frühstück, 300 g Reis zum Mittagessen"), ["500 g Skyr zum Frühstück", "300 g Reis zum Mittagessen"]);
  assert.deepEqual(mahlzeitenTeilen("Heute morgens Müsli, abends Süßkartoffeln"), ["Heute morgens Müsli", "abends Süßkartoffeln"]);
  assert.deepEqual(mahlzeitenTeilen("200 g Reis mit Hähnchen"), ["200 g Reis mit Hähnchen"]);
  assert.deepEqual(mahlzeitenTeilen("Zum Mittagessen Reis, das war mein Mittagessen"), ["Zum Mittagessen Reis, das war mein Mittagessen"]);
});

test("Vermutung: Wort vor Uhrzeit, Kleines nach dem Abendessen ist ein Snack", () => {
  assert.equal(artVermuten({ satz: "zum Frühstück Skyr", at: "20:00", kcal: 300 }), "fruehstueck");
  assert.equal(artVermuten({ satz: "Clear Whey", at: "20:11", kcal: 86, vorhanden: [{ at: "19:51" }] }), "snack");
  assert.equal(artVermuten({ satz: "Clear Whey", at: "20:11", kcal: 86 }), "abendessen");
  assert.equal(artVermuten({ satz: "Reis", at: "20:11", kcal: 700, vorhanden: [{ at: "19:51" }] }), "abendessen");
});

test("Die Uhrzeit folgt der gewählten Mahlzeit, nie in die Zukunft", () => {
  assert.equal(zeitZurArt("fruehstueck", "20:11"), "08:00");
  assert.equal(zeitZurArt("abendessen", "20:11"), "20:11");
  assert.equal(zeitZurArt("snack", "20:11"), "20:11");
  assert.equal(zeitZurArt("abendessen", "12:00", "12:00"), "12:00");
});

test("Gewählte Art schlägt die Uhrzeit, auch in der Übersicht", () => {
  assert.equal(artVon({ art: "snack", at: "20:11" }), "snack");
  assert.equal(artVon({ art: "quatsch", at: "20:11" }), "abendessen");
  const e = [{ name: "Skyr", kcal: 300, proteinG: 55, fatG: 1, carbsG: 20 }];
  const h = makroHerkunft([{ at: "20:11", art: "snack", entries: e }, { at: "19:00", entries: e }], "proteinG");
  assert.deepEqual(h.mahlzeiten.map((m) => m.art), ["abendessen", "snack"]);
});

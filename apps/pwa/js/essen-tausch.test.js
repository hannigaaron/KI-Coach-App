import test from "node:test";
import assert from "node:assert/strict";
import { austauschAus, zutatTauschen } from "./essen-tausch.js";

test("Statt Reis nimm 300g Kartoffeln ist ein Austausch", () => {
  assert.deepEqual(austauschAus("Statt Reis nimm 300g Kartoffeln"), { alt: "Reis", neu: "300g Kartoffeln" });
  assert.deepEqual(austauschAus("Statt dem Reis lieber 300 g Kartoffeln."), { alt: "dem Reis", neu: "300 g Kartoffeln" });
});

test("ein normales Essen ist kein Austausch", () => {
  assert.equal(austauschAus("2 Scheiben Vollkornbrot mit Hüttenkäse"), null);
  assert.equal(austauschAus("Hähnchen mit Reis"), null);
});

test("die Zutat wird ersetzt, der Rest bleibt", () => {
  const z = ["200 g Hähnchenbrust", "150 g Reis (gekocht)", "200 g Brokkoli"];
  assert.deepEqual(zutatTauschen(z, "Reis", "300 g Kartoffeln"), ["200 g Hähnchenbrust", "300 g Kartoffeln", "200 g Brokkoli"]);
  assert.equal(zutatTauschen(z, "Nudeln", "300 g Kartoffeln"), null);
});

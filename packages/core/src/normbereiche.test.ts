import assert from "node:assert/strict";
import test from "node:test";
import { koerperfettEinordnung, ruhepulsEinordnung, vo2maxEinordnung } from "./normbereiche.js";

test("VO2max richtet sich nach Alter und Geschlecht", () => {
  assert.equal(vo2maxEinordnung(47, 25, "male")?.urteil, "gut");
  assert.equal(vo2maxEinordnung(47, 55, "male")?.urteil, "sehr gut");
  assert.equal(vo2maxEinordnung(47, 25, "female")?.urteil, "gut");
  assert.equal(vo2maxEinordnung(62, 25, "male")?.urteil, "hervorragend");
  assert.equal(vo2maxEinordnung(5, 25, "male"), null);
  assert.equal(vo2maxEinordnung(45, 16, "male"), null);
});

test("Körperfett nach Kategorien, Frauen mit anderen Grenzen", () => {
  assert.equal(koerperfettEinordnung(12, "male")?.urteil, "sportlich");
  assert.equal(koerperfettEinordnung(22, "male")?.urteil, "durchschnittlich");
  assert.equal(koerperfettEinordnung(22, "female")?.urteil, "fit");
  assert.equal(koerperfettEinordnung(30, "male")?.urteil, "erhöht");
  assert.equal(koerperfettEinordnung(1, "male"), null);
});

test("Ruhepuls: Trainierte liegen unter 60 und das ist normal", () => {
  assert.match(ruhepulsEinordnung(55)?.urteil ?? "", /Trainierte/);
  assert.equal(ruhepulsEinordnung(70)?.urteil, "normal");
  assert.equal(ruhepulsEinordnung(110)?.urteil, "erhöht");
  assert.equal(ruhepulsEinordnung(0), null);
});

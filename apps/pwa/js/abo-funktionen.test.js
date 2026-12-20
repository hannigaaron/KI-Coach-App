import { test } from "node:test";
import assert from "node:assert/strict";
import { ABO_FUNKTIONEN, funktionFrei, nurPro } from "./abo-funktionen.js";
import { ABO_STUFEN } from "./konto.js";
import { essensplanFrei, proFrei, rezeptGrenze } from "./bibliothek.js";

const KONFIG = { chatUrl: "https://worker.example" };
const stufe = (s) => ({ kontoStufe: s });

test("jede Funktion hat eine Kennung, einen Namen und eine Stufe, die sie hat", () => {
  const ids = ABO_FUNKTIONEN.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const f of ABO_FUNKTIONEN) {
    assert.ok(f.name && (f.plus || f.pro), f.id);
    // Was Plus hat, hat Pro auch.
    if (f.plus) assert.ok(f.pro, `${f.id}: Plus hat es, Pro nicht`);
  }
});

test("Pro und Testphase offen, Plus nur die eigenen, ohne Abo nichts, unbekannt ist zu", () => {
  for (const f of ABO_FUNKTIONEN) {
    assert.equal(funktionFrei(f.id, stufe("pro"), KONFIG), true, `pro ${f.id}`);
    assert.equal(funktionFrei(f.id, stufe("test"), KONFIG), true, `test ${f.id}`);
    assert.equal(funktionFrei(f.id, stufe("plus"), KONFIG), Boolean(f.plus), `plus ${f.id}`);
    assert.equal(funktionFrei(f.id, stufe("frei"), KONFIG), false, `frei ${f.id}`);
    assert.equal(funktionFrei(f.id, stufe("pro"), {}), true, `ohne Server ${f.id}`);
  }
  assert.equal(funktionFrei("gibtsnicht", stufe("pro"), KONFIG), false);
});

test("der ganze Ernährungsplan ist Pro: Woche, Monat, Einstellen, Familie, Bearbeiten, Stress, Druck", () => {
  for (const id of ["essensplan_woche", "essensplan_monat", "plan_einstellen", "haushalt", "plan_bearbeiten", "stress_tage", "plan_druck", "training_anpassen"]) {
    assert.equal(funktionFrei(id, stufe("plus"), KONFIG), false, id);
  }
  assert.equal(essensplanFrei(stufe("plus"), KONFIG), false);
  assert.equal(proFrei(stufe("plus"), KONFIG), false);
  assert.equal(essensplanFrei(stufe("pro"), KONFIG), true);
  assert.equal(rezeptGrenze(stufe("plus"), KONFIG), 5);
  assert.equal(rezeptGrenze(stufe("pro"), KONFIG), Infinity);
});

test("die eine Stufe nennt jede Funktion, die früher nur Pro hatte", () => {
  assert.equal(ABO_STUFEN.length, 1);
  const voll = ABO_STUFEN[0].punkte.join("\n");
  for (const f of ABO_FUNKTIONEN.filter((x) => x.pro && !x.plus)) assert.ok(f.werbung, `${f.id} braucht einen Werbetext`);
  for (const f of nurPro()) assert.ok(voll.includes(f.werbung), f.id);
  // Die Vollversion kann alles, was Pro kann.
  for (const f of ABO_FUNKTIONEN) assert.equal(funktionFrei(f.id, { kontoStufe: "voll" }, { chatUrl: "https://w" }), Boolean(f.pro), f.id);
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FRAGE_ARTEN, stressAntwort } from "./frage-blatt.js";
import { MITTEILUNG_ZIEL } from "./mitteilungen.js";

test("jede Frage mit Blatt ist ein Impuls aus der Mitteilung", () => {
  for (const art of Object.keys(FRAGE_ARTEN)) assert.ok(MITTEILUNG_ZIEL[art], art);
});

test("das Blatt steht im HTML mit allen Kennungen", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const id of ["frageBlatt", "frageInhalt", "frageTitel", "frageZu"]) assert.ok(html.includes(`id="${id}"`), id);
});

test("der Satz zum Stress nennt die Zahl und enthält keinen Gedankenstrich", () => {
  for (const z of [2, 6, 9]) {
    const t = stressAntwort(z);
    assert.ok(t.includes(String(z)));
    assert.ok(!/[–—]/.test(t));
  }
});

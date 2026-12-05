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

import { analyseText } from "./frage-blatt.js";
test("die Analyse als Chat Text nennt Zahl, Ursachen mit Schritt und fragt nach", () => {
  const t = analyseText({
    energie: 3, niedrig: true, weitere: 1,
    ursachen: [{ id: "menge", titel: "Zu viel auf einmal", zahl: "1100 kcal um 12:30.", tipp: "Teil die Mahlzeit." }],
    muster: { satz: "An 3 von 3 Tagen stand das da." },
  });
  assert.match(t, /^Energie 3 von 10\./);
  assert.match(t, /- Zu viel auf einmal: 1100 kcal um 12:30\. Teil die Mahlzeit\./);
  assert.match(t, /1 weitere/);
  assert.match(t, /Was war heute sonst los/);
  assert.ok(!/[–—]/.test(t));
});

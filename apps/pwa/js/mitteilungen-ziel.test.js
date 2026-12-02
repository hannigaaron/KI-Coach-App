import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MITTEILUNG_ZIEL } from "./mitteilungen.js";

// Ein Tipp auf eine Mitteilung führt in eine Ansicht. Gibt es sie nicht, zeigt
// showView nichts an, und der Nutzer steht vor einer leeren Seite.
const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const ansichten = new Set([...html.matchAll(/data-view="([a-z]+)"/g)].map((m) => m[1]));
// Diese öffnen ein Blatt oder eine Präsentation und keine Ansicht.
const BLATT = new Set(["abend"]);

test("jedes Ziel einer Mitteilung ist eine Ansicht oder ein Blatt", () => {
  for (const [art, ziel] of Object.entries(MITTEILUNG_ZIEL)) {
    assert.ok(ansichten.has(ziel.ansicht) || BLATT.has(ziel.ansicht), `${art} führt nach ${ziel.ansicht}`);
  }
});

test("eine Meldung zur Überschneidung führt in den Kalender", () => {
  assert.equal(MITTEILUNG_ZIEL.kalender.ansicht, "kalender");
});

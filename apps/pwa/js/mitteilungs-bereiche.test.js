import test from "node:test";
import assert from "node:assert/strict";
import { mitteilungErlaubt, bereicheWaehlen, BEREICH_ARTEN, MAX_BEREICHE } from "./mitteilungs-bereiche.js";
import { BEREICHE } from "./anamnese.js";

test("jeder Bereich aus dem Bogen hat Mitteilungsarten, bis zu fünf wählbar", () => {
  for (const b of BEREICHE) assert.ok(BEREICH_ARTEN[b.id]?.length, b.id);
  assert.equal(MAX_BEREICHE, 5);
  const ids = BEREICHE.slice(0, 7).map((b) => b.id);
  assert.equal(bereicheWaehlen({}, ids).mitteilungsBereiche.length, 5);
});

test("ohne Wahl kommt nur Selbstangestossenes, mit Wahl nur das Gewählte", () => {
  assert.equal(mitteilungErlaubt({}, "trinken"), false);
  assert.equal(mitteilungErlaubt({}, "protein"), false);
  assert.equal(mitteilungErlaubt({}, "eigene"), true);
  assert.equal(mitteilungErlaubt({}, "kalender"), true);
  const s = bereicheWaehlen({}, ["trinken", "schlaf"]);
  assert.equal(mitteilungErlaubt(s, "trinken"), true);
  assert.equal(mitteilungErlaubt(s, "runterfahren"), true);
  assert.equal(mitteilungErlaubt(s, "protein"), false);
  assert.equal(mitteilungErlaubt(s, "stress"), false);
});

test("eigene Erinnerungen und Nachfrage kommen immer, Alle hebt die Wahl auf", () => {
  const s = bereicheWaehlen({}, ["trinken"]);
  assert.equal(mitteilungErlaubt(s, "eigene"), true);
  assert.equal(mitteilungErlaubt(s, "nachfrage"), true);
  assert.equal(mitteilungErlaubt({ ...s, mitteilungenAlle: true }, "protein"), true);
});

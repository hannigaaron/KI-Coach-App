import test from "node:test";
import assert from "node:assert/strict";
import { artErlaubt, bereicheBereinigen, MAX_BEREICHE } from "./mitteilungsbereiche.js";

test("ohne Wahl kommt alles, mit Wahl nur das Zugeordnete", () => {
  assert.equal(artErlaubt(undefined, "protein"), true);
  assert.equal(artErlaubt([], "protein"), true);
  assert.equal(artErlaubt(["trinken"], "trinken"), true);
  assert.equal(artErlaubt(["trinken"], "protein"), false);
});

test("eigene Erinnerungen und Nachfrage hängen nie an der Wahl", () => {
  assert.equal(artErlaubt(["trinken"], "eigene"), true);
  assert.equal(artErlaubt(["trinken"], "nachfrage"), true);
});

test("fremde Werte fallen weg, höchstens fünf", () => {
  const roh = ["trinken", "trinken", "quatsch", 3, "schlaf", "stress", "kraft", "ausdauer", "routine"];
  const sauber = bereicheBereinigen(roh);
  assert.equal(sauber.length, MAX_BEREICHE);
  assert.ok(!sauber.includes("quatsch"));
  assert.deepEqual(bereicheBereinigen("trinken"), []);
});

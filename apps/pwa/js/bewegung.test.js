import test from "node:test";
import assert from "node:assert/strict";
import { menueOffenNach } from "./bewegung.js";

test("das Menü bleibt offen, wenn genug davon zu sehen ist", () => {
  assert.equal(menueOffenNach(0.6, 0), true);
  assert.equal(menueOffenNach(0.2, 0), false);
});

test("ein schneller Schwung entscheidet vor dem Weg", () => {
  assert.equal(menueOffenNach(0.15, 0.9), true);
  assert.equal(menueOffenNach(0.9, -0.9), false);
});

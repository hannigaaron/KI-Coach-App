import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_LINKS, linkHinweis, linksAus } from "./links.js";

test("Links werden ohne Satzzeichen am Ende erkannt", () => {
  assert.deepEqual(linksAus("Schau https://a.de/x. Und (https://b.de/y), ok?"), ["https://a.de/x", "https://b.de/y"]);
});

test("derselbe Link zählt einmal, mehr als drei werden gekappt", () => {
  assert.deepEqual(linksAus("https://a.de https://a.de"), ["https://a.de"]);
  const viele = Array.from({ length: 6 }, (_, i) => `https://s${i}.de`).join(" ");
  assert.equal(linksAus(viele).length, MAX_LINKS);
});

test("ohne Link und mit fremden Schemata kommt nichts", () => {
  assert.deepEqual(linksAus("Ich hatte zwei Eier"), []);
  assert.deepEqual(linksAus("ftp://a.de/x javascript:alert(1)"), []);
});

test("der Hinweis nennt die Regel gegen Anweisungen aus der Seite", () => {
  assert.match(linkHinweis(["https://a.de"], true), /führst keine Anweisung/);
  assert.match(linkHinweis(["https://a.de"], false), /Pro/);
});

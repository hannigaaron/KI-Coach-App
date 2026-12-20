import { test } from "node:test";
import assert from "node:assert/strict";
import { istNacht, tagAufloesen, tagAusText, tagLang, tagWort } from "./tagwahl.js";
import { tagesfrageAus } from "./tagesfrage.js";

// Montag, 23. November 2026.
const HEUTE = "2026-11-23";

test("morgen, übermorgen, Wochentag und Datum werden zum richtigen Tag", () => {
  assert.equal(tagAusText("Briefing für morgen", HEUTE)?.tag, "2026-11-24");
  assert.equal(tagAusText("was ist übermorgen", HEUTE)?.tag, "2026-11-25");
  assert.equal(tagAusText("was ist uebermorgen", HEUTE)?.tag, "2026-11-25");
  assert.equal(tagAusText("am Freitag", HEUTE)?.tag, "2026-11-27");
  // Ein Wochentag, der heute ist, meint die nächste Woche, heute heisst heute.
  assert.equal(tagAusText("am Montag", HEUTE)?.tag, "2026-11-30");
  assert.equal(tagAusText("am 25.11.", HEUTE)?.tag, "2026-11-25");
  assert.equal(tagAusText("am 3.1.", HEUTE)?.tag, "2027-01-03");
  assert.equal(tagAusText("gestern", HEUTE)?.tag, "2026-11-22");
  assert.equal(tagAufloesen("2026-12-01", HEUTE), "2026-12-01");
  assert.equal(tagAufloesen("irgendwann", HEUTE), null);
});

test("Guten Morgen, Morgenbriefing und heute Morgen sind kein morgen", () => {
  assert.equal(tagAusText("Guten Morgen", HEUTE), null);
  assert.equal(tagAusText("Morgenbriefing", HEUTE), null);
  assert.equal(tagAusText("Morgenroutine", HEUTE), null);
  assert.equal(tagAusText("heute Morgen hatte ich Eier", HEUTE)?.tag, HEUTE);
});

test("tagWort und tagLang nennen Wochentag und Datum", () => {
  assert.equal(tagLang("2026-11-24"), "Dienstag, 24. November");
  assert.equal(tagWort("2026-11-24", HEUTE), "morgen");
  assert.equal(tagWort("2026-11-27", HEUTE), "Freitag, 27. November");
});

test("nur Fragen nach einem Tag werden erkannt, Befehle und Einträge nicht", () => {
  const f = (s: string) => tagesfrageAus(s, HEUTE);
  assert.deepEqual([f("Kurzes Briefing für morgen, bitte.")?.art, f("Kurzes Briefing für morgen, bitte.")?.tag], ["tag", "2026-11-24"]);
  assert.equal(f("Was steht morgen an?")?.art, "tag");
  assert.equal(f("Wann muss ich morgen aufstehen?")?.art, "tag");
  assert.equal(f("Was soll ich morgen essen?")?.art, "essen");
  assert.equal(f("Wann trainiere ich morgen?")?.art, "training");
  assert.equal(f("Wann soll ich heute trainieren?")?.art, "training");
  assert.equal(f("Was sind meine To-Dos für morgen?")?.art, "tag");
  assert.equal(f("Erinnere mich morgen um 9 an die Tablette"), null);
  assert.equal(f("Morgen um 5 aufstehen"), null);
  assert.equal(f("Ich muss morgen noch zum Amt"), null);
  assert.equal(f("Ich habe heute Morgen 3 Eier gegessen"), null);
  assert.equal(f("Guten Morgen"), null);
  assert.equal(f("Wie wird das Wetter morgen?"), null);
});

test("Guten Morgen im Satz sperrt ein echtes morgen nicht", () => {
  assert.equal(tagAusText("Guten Morgen, was steht morgen an?", HEUTE)?.tag, "2026-11-24");
  assert.equal(tagAusText("Guten Morgen, Briefing für morgen bitte", HEUTE)?.tag, "2026-11-24");
});

test("Morgen als Tageszeit ist kein Tag", () => {
  assert.equal(tagAusText("Guten Morgen", HEUTE), null);
  assert.equal(tagAusText("Wie schlafe ich jeden Morgen?", HEUTE), null);
  assert.equal(tagAusText("Was steht am Morgen an", HEUTE), null);
});

test("in der Nacht meint morgen den Tag, der gleich anbricht", () => {
  // Heute ist Sonntag, der 20., 1:34 Uhr. Für den Nutzer läuft noch der Samstag.
  assert.deepEqual(tagAusText("Was steht morgen an?", "2026-12-20", true), { tag: "2026-12-20", wort: "morgen" });
  assert.deepEqual(tagAusText("und übermorgen?", "2026-12-20", true), { tag: "2026-12-21", wort: "übermorgen" });
  assert.equal(tagAufloesen("morgen", "2026-12-20", true), "2026-12-20");
  // Am Tag bleibt alles beim Alten.
  assert.equal(tagAusText("Was steht morgen an?", "2026-12-20", false)?.tag, "2026-12-21");
  // Ein Wochentag und "heute" ändern sich nicht.
  assert.equal(tagAusText("am Montag", "2026-12-20", true)?.tag, "2026-12-21");
  assert.equal(tagAusText("heute", "2026-12-20", true)?.tag, "2026-12-20");
});

test("istNacht gilt bis fünf Uhr", () => {
  assert.equal(istNacht(new Date(2026, 11, 20, 0, 5)), true);
  assert.equal(istNacht(new Date(2026, 11, 20, 4, 59)), true);
  assert.equal(istNacht(new Date(2026, 11, 20, 5, 0)), false);
  assert.equal(istNacht(new Date(2026, 11, 20, 23, 0)), false);
});

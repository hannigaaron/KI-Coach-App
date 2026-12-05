import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMealOffline } from "./parse-offline.js";
import { FOODS, findFood, normalize } from "./foods.js";

test("erkennt Grammangaben", () => {
  const { entries } = parseMealOffline("200g Hähnchenbrust und 150g Reis");
  assert.equal(entries.length, 2);
  const chicken = entries[0]!;
  assert.equal(chicken.name, "Hähnchenbrust");
  assert.equal(chicken.kcal, 240);
  assert.equal(chicken.proteinG, 46);
});

test("rechnet Stückangaben über das Stückgewicht", () => {
  const { entries } = parseMealOffline("3 Eier");
  assert.equal(entries.length, 1);
  assert.equal(entries[0]!.quantity, "174 g");
  assert.equal(entries[0]!.kcal, 249);
});

test("versteht Umlaute und Kommazahlen", () => {
  const { entries } = parseMealOffline("1,5 EL Olivenöl");
  assert.equal(entries.length, 1);
  assert.equal(entries[0]!.kcal, 199);
});

test("meldet unbekannte Angaben zurück statt zu raten", () => {
  const { entries, unresolved } = parseMealOffline("200g Hähnchenbrust und ein Stück Omas Zimtkringel");
  assert.equal(entries.length, 1);
  assert.equal(unresolved.length, 1);
});

test("leerer Text ergibt keine Einträge", () => {
  const result = parseMealOffline("");
  assert.equal(result.entries.length, 0);
  assert.equal(result.unresolved.length, 0);
});

// Der Satz aus dem Betrieb, diktiert und wörtlich übernommen. Vorher kamen
// davon 30 g Pulver doppelt und 1 g Erdnussbutter an, der Rest fiel still weg.
const DIKTAT = "Ich habe 80 Gramm Instant Rice Pudding, 30 Gramm ESN Flexpresso und 1 gehäuften Teelöffel Erdnussbutter "
  + "und einen Shake mit 600 Milliliter Hafermilch und 30 Gramm Proteinpulver auf Whey-Protein-Basis gegessen";

test("Diktat: Löffel, Milliliter und ein Shake ohne doppeltes Pulver", () => {
  const { entries, unresolved } = parseMealOffline(DIKTAT);
  const namen = entries.map((e) => `${e.quantity} ${e.name}`);
  assert.deepEqual(namen, ["10 g Erdnussbutter", "600 ml Hafermilch", "30 g Proteinpulver"]);
  assert.equal(unresolved.length, 2);
  assert.match(unresolved.join(" | "), /Rice Pudding/);
  assert.match(unresolved.join(" | "), /Flexpresso/);
});

test("ein Shake allein bleibt ein Messlöffel Pulver", () => {
  const { entries } = parseMealOffline("nach dem Training einen Shake");
  assert.equal(entries.length, 1);
  assert.equal(entries[0]!.quantity, "30 g");
});

test("Esslöffel gestrichen und gehäuft", () => {
  assert.equal(parseMealOffline("2 Esslöffel Olivenöl").entries[0]!.quantity, "30 g");
  assert.equal(parseMealOffline("ein gehäufter EL Erdnussbutter").entries[0]!.quantity, "30 g");
  assert.equal(parseMealOffline("0,5 Liter Milch").entries[0]!.quantity, "500 ml");
});

test("Gerichte aus dem BLS ohne KI: Portion als Annahme, Gramm schlagen sie", () => {
  const eine = (s: string) => parseMealOffline(s).entries;
  assert.deepEqual(eine("Ein Döner").map((e) => [e.name, e.quantity, e.kcal]), [["Döner", "350 g", 620]]);
  assert.deepEqual(eine("Döner mit Hähnchen").map((e) => e.name), ["Döner mit Hähnchen"]);
  assert.deepEqual(eine("Pommes mit Mayo").map((e) => e.name), ["Pommes", "Mayonnaise"]);
  assert.deepEqual(eine("2 Käsebrötchen").map((e) => e.quantity), ["170 g"]);
  assert.deepEqual(eine("300 g Pizza").map((e) => [e.quantity, e.kcal]), [["300 g", 714]]);
  assert.deepEqual(eine("Brötchen mit Butter und Käse").map((e) => e.name), ["Brötchen", "Butter", "Gouda"]);
  assert.equal(parseMealOffline("Gerade nen Proteinriegel").entries.length, 0);
});

test("Jeder Eintrag der Tabelle geht in der Makrorechnung auf", () => {
  for (const f of FOODS) {
    const { kcal, proteinG, fatG, carbsG } = f.per100;
    const gerechnet = proteinG * 4 + fatG * 9 + carbsG * 4 + (f.alkoholG ?? 0) * 7;
    // Der BLS zählt Ballaststoffe und organische Säuren mit, deshalb liegt
    // seine Energie leicht über der einfachen Formel. Zehn Prozent oder
    // 25 kcal decken das, ein Tippfehler in einer Zeile fällt trotzdem auf.
    assert.ok(Math.abs(kcal - gerechnet) <= Math.max(25, kcal * 0.1), `${f.key}: ${kcal} gegen ${Math.round(gerechnet)}`);
  }
});

test("ein diktierter Satz mit Bitte am Ende: Pute erkannt, die Bitte ist kein Posten", () => {
  const { entries, unresolved } = parseMealOffline(
    "Hab grad 400g putengeschnetzeltes (ohne Soße), 300g Bio TK Sommergemüsemix von gutbio und 500g Kartoffeln gegessen. Makros und Nährwerte bitte",
  );
  assert.deepEqual(entries.map((e) => e.name), ["Putenbrust", "Kartoffeln"]);
  assert.equal(entries[0]!.quantity, "400 g");
  // Ohne "Hab grad" vorn und ohne die Bitte als offenen Posten.
  assert.deepEqual(unresolved, ["300g Bio TK Sommergemüsemix von gutbio"]);
});

test("eine Handvoll: Beeren 80 g, Nüsse 30 g", () => {
  const b = parseMealOffline("eine Handvoll Blaubeeren");
  assert.equal(b.entries.length, 1);
  assert.equal(b.entries[0]?.quantity, "80 g");
  const n = parseMealOffline("2 Handvoll Mandeln");
  assert.equal(n.entries[0]?.quantity, "60 g");
});

test("Haushaltsmasse im Satz: Glas, Teller und Waffel", () => {
  const { entries } = parseMealOffline("ein Glas Orangensaft und ein Teller Spätzle");
  assert.deepEqual(entries.map((e) => e.name), ["Orangensaft", "Spätzle"]);
  assert.equal(entries[0]!.quantity, "250 ml");
  assert.equal(entries[1]!.quantity, "350 g");
  const waffel = parseMealOffline("2 Waffeln");
  assert.equal(waffel.entries[0]?.name, "Waffel");
  assert.equal(waffel.entries[0]?.quantity, "120 g");
});

test("Alltagssätze: mindestens 95 Prozent gehen ohne KI ganz durch", async () => {
  const { readFileSync } = await import("node:fs");
  const zeilen = readFileSync(new URL("../../../tools/messung/essen-saetze.txt", import.meta.url), "utf8")
    .split("\n").map((z) => z.trim()).filter((z) => z && !z.startsWith("#"));
  const offen = zeilen.filter((z) => {
    const r = parseMealOffline(z);
    return r.entries.length === 0 || r.unresolved.length > 0;
  });
  // Marken laufen über Open Food Facts und nicht über die Tabelle.
  const ohneMarken = offen.filter((z) => !/proteinriegel|flexpresso|instant rice/i.test(z));
  assert.ok(ohneMarken.length / zeilen.length <= 0.05, `offen: ${ohneMarken.join(" | ")}`);
});

test("die Tabelle trägt über 500 verschiedene Lebensmittel, jedes über den eigenen Namen auffindbar", () => {
  const namen = new Set(FOODS.map((f) => normalize(f.label)));
  assert.ok(namen.size >= 500, `nur ${namen.size}`);
  const verloren = FOODS.filter((f) => !findFood(f.label)).map((f) => f.label);
  assert.deepEqual(verloren, []);
});

test("eine halbe Packung Skyr kommt mit der üblichen Packung ohne KI", () => {
  const r = parseMealOffline("halbe Packung Skyr");
  assert.equal(r.entries.length, 1);
  assert.equal(r.entries[0]?.quantity, "225 g");
  assert.equal(parseMealOffline("eine Packung Magerquark").entries[0]?.quantity, "500 g");
  assert.equal(parseMealOffline("drei Viertel Packung Skyr").entries[0]?.quantity, "338 g");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { eigeneEinheitAnlegen, eigeneEinheitEntfernen, einheitGrammSetzen, packungAusAngabe, eintragAus100g, einheitenFuer, grammVonMenge, je100gAus, mengeInEinheitLesen, mengeInEinheitSetzen, mengeLesen, mengeSchreiben, mengeSetzen, skalierbar, stueckGramm } from "./portion.js";
import type { FoodEntry } from "./types.js";

function e(name: string, quantity: string, kcal: number, p: number, f: number, k: number): FoodEntry {
  return { name, quantity, kcal, proteinG: p, fatG: f, carbsG: k };
}

test("die Menge wird mit Einheit gelesen, auch ohne Leerzeichen", () => {
  assert.deepEqual(mengeLesen("150 g"), { zahl: 150, einheit: "g" });
  assert.deepEqual(mengeLesen("150g"), { zahl: 150, einheit: "g" });
  assert.deepEqual(mengeLesen("0,33 l"), { zahl: 0.33, einheit: "l" });
  // Ohne Einheit lässt sich trotzdem verdoppeln, das Verhältnis zählt.
  assert.deepEqual(mengeLesen("2 Eier"), { zahl: 2, einheit: "eier" });
});

test("ohne Zahl gibt es nichts zu skalieren", () => {
  assert.equal(mengeLesen("eine Handvoll"), null);
  assert.equal(mengeLesen(""), null);
  assert.equal(skalierbar(e("Nüsse", "eine Handvoll", 200, 5, 18, 4)), false);
  assert.equal(skalierbar(e("Reis", "150 g", 200, 4, 1, 45)), true);
});

test("die Nährwerte folgen der Menge im Verhältnis", () => {
  // 300 g Reis haben genau das Anderthalbfache von 200 g.
  const alt = e("Reis gekocht", "200 g", 260, 5.4, 0.6, 56);
  const neu = mengeSetzen(alt, 300);
  assert.equal(neu.quantity, "300 g");
  assert.equal(neu.kcal, 390);
  assert.equal(neu.proteinG, 8.1);
  assert.equal(neu.fatG, 0.9);
  assert.equal(neu.carbsG, 84);
});

test("kleiner geht genauso", () => {
  const neu = mengeSetzen(e("Hähnchen", "180 g", 300, 56, 7, 0), 150);
  assert.equal(neu.quantity, "150 g");
  assert.equal(neu.kcal, 250);
  assert.equal(neu.proteinG, 46.7);
});

test("die Einheit bleibt erhalten, die Nachkommastelle verschwindet", () => {
  assert.equal(mengeSetzen(e("Milch", "0,5 l", 250, 17, 8, 24), 1).quantity, "1 l");
  assert.equal(mengeSchreiben(150, "g"), "150 g");
  assert.equal(mengeSchreiben(150.0, "g"), "150 g");
  assert.equal(mengeSchreiben(2, ""), "2");
});

test("eine unsinnige Menge ändert nichts", () => {
  const alt = e("Reis", "150 g", 200, 4, 1, 45);
  assert.deepEqual(mengeSetzen(alt, 0), alt);
  assert.deepEqual(mengeSetzen(alt, -50), alt);
  assert.deepEqual(mengeSetzen(alt, Number.NaN), alt);
  // Ohne lesbare Menge bleibt der Posten ebenfalls stehen.
  const ohne = e("Nüsse", "eine Handvoll", 200, 5, 18, 4);
  assert.deepEqual(mengeSetzen(ohne, 100), ohne);
});

test("aus Werten je 100 Gramm wird ein Posten", () => {
  const eintrag = eintragAus100g("Magerquark", 250, { kcal: 67, proteinG: 12, fatG: 0.3, carbsG: 4.1 });
  assert.equal(eintrag.quantity, "250 g");
  assert.equal(eintrag.kcal, 168);
  assert.equal(eintrag.proteinG, 30);
  assert.equal(eintrag.carbsG, 10.3);
});

test("ein Posten ohne Namen bekommt einen, statt leer zu bleiben", () => {
  assert.equal(eintragAus100g("  ", 100, { kcal: 10, proteinG: 1, fatG: 0, carbsG: 1 }).name, "Unbenannt");
});

test("aus einem Posten kommen die Werte je 100 Gramm zurück", () => {
  const werte = je100gAus(e("Magerquark", "250 g", 168, 30, 0.8, 10.3));
  assert.deepEqual(werte, { kcal: 67, proteinG: 12, fatG: 0.3, carbsG: 4.1 });
});

test("ohne Gewichtsangabe gibt es keine Basis je 100 Gramm", () => {
  // "2 Eier" hat keine 100 Gramm Basis, und eine geratene wäre schlimmer als
  // keine: die App würde danach mit einer erfundenen Zahl weiterrechnen.
  assert.equal(je100gAus(e("Eier", "2 Stück", 160, 14, 11, 1)), null);
});

test("hin und zurück ergibt wieder dasselbe", () => {
  const alt = e("Reis gekocht", "200 g", 260, 5.4, 0.6, 56);
  const zurueck = mengeSetzen(mengeSetzen(alt, 350), 200);
  assert.equal(zurueck.quantity, alt.quantity);
  assert.equal(zurueck.kcal, alt.kcal);
});

test("Haushaltsmasse: 0,5 EL Erdnussbutter aus 100 g", () => {
  const eintrag = { name: "Erdnussbutter", quantity: "100 g", kcal: 600, proteinG: 25, fatG: 50, carbsG: 12 };
  const halb = mengeInEinheitSetzen(eintrag, 0.5, "el");
  assert.equal(halb.quantity, "0,5 EL (8 g)");
  assert.equal(halb.kcal, 45);
  assert.equal(halb.proteinG, 1.9);
  // Zurück auf Gramm rechnet von der Grundlage, nicht vom gerundeten Stand.
  const zurueck = mengeInEinheitSetzen(halb, 100, "g");
  assert.equal(zurueck.kcal, 600);
  assert.equal(zurueck.quantity, "100 g");
});

test("Haushaltsmasse: Glas, Teller und kleine Schüssel werden gelesen", () => {
  const milch = { name: "Milch", quantity: "200 ml", kcal: 94, proteinG: 6.8, fatG: 3, carbsG: 9.8 };
  const glas = mengeInEinheitSetzen(milch, 2, "glas");
  assert.equal(glas.quantity, "2 Glas (500 g)");
  assert.equal(glas.kcal, 235);
  const gelesen = mengeInEinheitLesen(glas);
  assert.equal(gelesen?.einheit.id, "glas");
  assert.equal(gelesen?.anzahl, 2);
  assert.equal(mengeInEinheitLesen(milch)?.einheit.id, "ml");
  const schuessel = mengeInEinheitSetzen(milch, 1, "schuessel_klein");
  assert.equal(mengeInEinheitLesen(schuessel)?.einheit.id, "schuessel_klein");
  assert.equal(grammVonMenge("1 Teller"), 350);
});

test("Haushaltsmasse: Stück aus der Angabe der Packung", () => {
  const reis = { name: "Reiswaffeln", quantity: "4 Stück (ca. 36 g)", kcal: 140, proteinG: 3, fatG: 1, carbsG: 29 };
  assert.equal(stueckGramm(reis), 9);
  assert.ok(einheitenFuer(reis)?.some((e) => e.id === "stueck"));
  const zwei = mengeInEinheitSetzen(reis, 2, "stueck");
  assert.equal(zwei.kcal, 70);
  assert.equal(mengeInEinheitLesen(zwei)?.einheit.id, "stueck");
  // Ohne Gramm geht keine Einheit, dann bleibt die Zahl allein.
  assert.equal(einheitenFuer({ name: "Ei", quantity: "2 Eier", kcal: 160, proteinG: 13, fatG: 11, carbsG: 1 }), null);
});

test("Menge löschen und neu tippen rechnet immer von der ersten Menge, nie von 1 g aus", () => {
  const e = { name: "Skyr", quantity: "250 g", kcal: 160, proteinG: 27.5, fatG: 0.5, carbsG: 10, faserG: 0, zuckerG: 10 };
  // Die Schritte beim Tippen von 125: 1, 12, 125.
  let x = mengeSetzen(e, 1);
  assert.equal(x.proteinG, 0.1);
  x = mengeSetzen(x, 12);
  x = mengeSetzen(x, 125);
  assert.equal(x.quantity, "125 g");
  assert.equal(x.kcal, 80);
  assert.equal(x.proteinG, 13.8);
  assert.equal(x.carbsG, 5);
  // Auch ein Schritt über 0 g Protein bei 1 g Menge bleibt nicht hängen.
  const n = mengeSetzen(mengeSetzen({ ...e, proteinG: 4 }, 1), 250);
  assert.equal(n.proteinG, 4);
  assert.equal(n.kcal, 160);
});

test("eine Grundlage, die nicht mehr zum Posten passt, wird verworfen", () => {
  const e0 = { name: "Reis", quantity: "200 g", kcal: 260, proteinG: 5, fatG: 1, carbsG: 56 };
  const a = mengeSetzen(e0, 100);
  // Von aussen auf 300 g gesetzt, mit eigenen Werten.
  const b = { ...a, quantity: "300 g", kcal: 390, proteinG: 7.5, fatG: 1.5, carbsG: 84 };
  const c = mengeSetzen(b, 150);
  assert.equal(c.kcal, 195);
});

test("Liter ist eine Einheit und rechnet 1000 Gramm je L", () => {
  const eintrag = { ...e("Milch", "250 ml", 120, 8, 4.5, 12) };
  const l = einheitenFuer(eintrag)!.find((x) => x.id === "l")!;
  assert.equal(l.gramm, 1000);
  const halb = mengeInEinheitSetzen(eintrag, 0.5, "l");
  assert.equal(halb.quantity, "0,5 L");
  assert.equal(halb.kcal, 240);
  assert.equal(mengeInEinheitLesen(halb)?.einheit.id, "l");
});

test("Packung und Bruchteile gibt es nur mit bekannter Größe", () => {
  const ohne = e("Skyr", "150 g", 99, 16, 0.3, 6);
  assert.equal(einheitenFuer(ohne)!.some((x) => x.id.startsWith("packung")), false);
  const mit = { ...ohne, packungG: 450 };
  const liste = einheitenFuer(mit)!;
  assert.deepEqual(liste.filter((x) => x.id.startsWith("packung")).map((x) => [x.name, x.gramm]),
    [["Packung", 450], ["halbe Packung", 225], ["Drittel Packung", 150], ["Viertel Packung", 112.5]]);
  const drittel = mengeInEinheitSetzen(mit, 1, "packung_3");
  assert.equal(drittel.quantity, "1 Drittel Packung (150 g)");
  assert.equal(drittel.kcal, 99);
  assert.equal(mengeInEinheitLesen(drittel)?.einheit.id, "packung_3");
});

test("Packungsgröße aus der Angabe von Open Food Facts", () => {
  assert.deepEqual(packungAusAngabe("500 g"), { packungG: 500 });
  assert.deepEqual(packungAusAngabe("1,5 l"), { packungG: 1500 });
  assert.deepEqual(packungAusAngabe("6 x 125 g"), { packungG: 750, stueckG: 125 });
  assert.equal(packungAusAngabe("Beutel"), null);
  assert.equal(packungAusAngabe(""), null);
});

test("Gramm einer Einheit ändern: 1 Ei = 55 g, die Anzahl bleibt", () => {
  const ei = { ...e("Ei", "2 Stück (116 g)", 166, 14.6, 11, 0.8), stueckG: 58 };
  const neu = einheitGrammSetzen(ei, "stueck", 55, 2);
  assert.equal(neu.stueckG, 55);
  assert.equal(neu.quantity, "2 Stück (110 g)");
  assert.equal(neu.kcal, Math.round((166 / 116) * 110));
  // Zurück auf die ursprüngliche Größe ergibt wieder die alten Werte.
  assert.equal(einheitGrammSetzen(neu, "stueck", 58, 2).kcal, 166);
});

test("Packungsgröße ändern meint die ganze Packung, auch bei einer halben", () => {
  const skyr = { ...e("Skyr", "1 Packung (450 g)", 297, 48, 1, 18), packungG: 450 };
  const neu = einheitGrammSetzen(skyr, "packung_2", 500, 1);
  assert.equal(neu.packungG, 500);
  assert.equal(neu.quantity, "1 halbe Packung (250 g)");
});

test("eigene Einheit anlegen, wählen und entfernen", () => {
  const riegel = e("Proteinriegel", "60 g", 220, 20, 8, 18);
  const a = eigeneEinheitAnlegen(riegel, "Riegel", 45)!;
  const gesetzt = mengeInEinheitSetzen(a.posten, 2, a.einheitId);
  assert.equal(gesetzt.quantity, "2 Riegel (90 g)");
  assert.equal(gesetzt.kcal, 330);
  assert.equal(mengeInEinheitLesen(gesetzt)?.einheit.name, "Riegel");
  assert.equal(einheitGrammSetzen(gesetzt, a.einheitId, 50, 2).quantity, "2 Riegel (100 g)");
  const weg = eigeneEinheitEntfernen(gesetzt, a.einheitId);
  assert.equal(einheitenFuer(weg)!.some((x) => x.id === a.einheitId), false);
  // Namen, die es schon gibt, und Unsinn werden abgelehnt.
  assert.equal(eigeneEinheitAnlegen(riegel, "EL", 10), null);
  assert.equal(eigeneEinheitAnlegen(riegel, "", 10), null);
  assert.equal(eigeneEinheitAnlegen(riegel, "Dose", 0), null);
  // "Stück" und "Packung" setzen deren Gramm, statt eine zweite Einheit zu bilden.
  assert.equal(eigeneEinheitAnlegen(riegel, "Stück", 30)!.posten.stueckG, 30);
  assert.equal(eigeneEinheitAnlegen(riegel, "Packung", 300)!.posten.packungG, 300);
});

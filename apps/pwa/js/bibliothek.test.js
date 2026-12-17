import test from "node:test";
import assert from "node:assert/strict";
import {
  anteilAmZiel,
  hauptMakro,
  rezeptGrenze,
  rezeptLoeschen,
  rezeptSpeichern,
  tabellenSuche,
  zuletztGegessen,
} from "./bibliothek.js";

const posten = (name, kcal = 100) => ({ name, quantity: "100 g", kcal, proteinG: 10, fatG: 2, carbsG: 5 });

test("zuletzt gegessen: jüngstes zuerst, jedes nur einmal, ohne Health", () => {
  const tage = [
    { date: "2026-10-24", meals: [{ at: "12:00", entries: [posten("Tofu"), posten("Paprika")] }] },
    { date: "2026-10-25", meals: [
      { at: "08:00", entries: [posten("Skyr")] },
      { at: "19:00", entries: [posten("Ketchup light"), posten("tofu", 150)] },
      { at: "20:00", source: "health", entries: [posten("Aus YAZIO")] },
    ] },
  ];
  const namen = zuletztGegessen(tage).map((e) => e.name);
  assert.deepEqual(namen, ["tofu", "Ketchup light", "Skyr", "Paprika"]);
  // Die zuletzt gegessene Menge kommt mit.
  assert.equal(zuletztGegessen(tage)[0].kcal, 150);
  assert.equal(zuletztGegessen(tage, { anzahl: 2 }).length, 2);
});

test("die Tabellensuche findet Wortanfänge vor Teilwörtern und rechnet die Portion", () => {
  const treffer = tabellenSuche("döner");
  assert.ok(treffer.length > 0);
  assert.match(treffer[0].name, /Döner/);
  assert.equal(treffer[0].quantity, "350 g");
  assert.deepEqual(tabellenSuche("d"), []);
  const banane = tabellenSuche("banane")[0];
  assert.ok(banane && banane.kcal > 0);
});

test("ein kurzer Begriff trifft nicht mitten im Wort", () => {
  // Im Betrieb: wer Ei suchte, bekam Reis und Leberkäse.
  const ei = tabellenSuche("ei").map((p) => p.name);
  assert.equal(ei[0], "Ei");
  assert.ok(!ei.includes("Reis"), ei.join(", "));
  assert.ok(!ei.includes("Leberkäse"), ei.join(", "));
  // Am Wortende zählt auch ein kurzer Begriff: Olivenöl ist ein Öl.
  assert.ok(tabellenSuche("öl").some((p) => p.name === "Olivenöl"));
  // Ab vier Zeichen zählt auch die Mitte.
  assert.ok(tabellenSuche("milch", { anzahl: 40 }).some((p) => p.name === "Hafermilch"));
});

test("Rezepte: Plus fünf, Pro ohne Grenze, ohne Abo keines, ohne Server frei", () => {
  const server = { chatUrl: "https://w.dev" };
  assert.equal(rezeptGrenze({ kontoStufe: "plus" }, server), 5);
  assert.equal(rezeptGrenze({ kontoStufe: "test" }, server), 5);
  assert.equal(rezeptGrenze({ kontoStufe: "pro" }, server), Infinity);
  assert.equal(rezeptGrenze({ kontoStufe: "frei" }, server), 0);
  assert.equal(rezeptGrenze({}, {}), Infinity);
});

test("Rezept speichern, ersetzen, Grenze und löschen", () => {
  let n = 0;
  const id = () => `r${++n}`;
  let s = {};
  for (let i = 1; i <= 5; i++) {
    const r = rezeptSpeichern(s, `Rezept ${i}`, [posten("Hafer")], { grenze: 5, id });
    assert.ok(r.settings, r.fehler);
    s = r.settings;
  }
  assert.equal(rezeptSpeichern(s, "Rezept 6", [posten("Hafer")], { grenze: 5, id }).fehler, "grenze");
  // Gleicher Name ersetzt und zählt nicht gegen die Grenze.
  const ersetzt = rezeptSpeichern(s, "rezept 3", [posten("Quark", 200)], { grenze: 5, id });
  assert.equal(ersetzt.ersetzt, true);
  assert.equal(ersetzt.settings.eigeneRezepte.length, 5);
  assert.equal(ersetzt.settings.eigeneRezepte.find((r) => r.id === "r3").posten[0].kcal, 200);
  assert.equal(rezeptSpeichern(s, "  ", [posten("x")]).fehler, "Gib dem Rezept einen Namen.");
  assert.match(rezeptSpeichern(s, "Leer", []).fehler, /mindestens/);
  assert.equal(rezeptLoeschen(s, "r1").eigeneRezepte.length, 4);
});

test("Anteil am Ziel und Hauptmakro", () => {
  assert.equal(anteilAmZiel(300, 3000), 10);
  assert.equal(anteilAmZiel(300, 0), null);
  assert.equal(hauptMakro({ proteinG: 30, fatG: 2, carbsG: 3 }), "protein");
  assert.equal(hauptMakro({ proteinG: 1, fatG: 20, carbsG: 3 }), "fett");
  assert.equal(hauptMakro({ proteinG: 1, fatG: 1, carbsG: 30 }), "kohlenhydrate");
  assert.equal(hauptMakro({}), "keiner");
});

test("Lebensmittelfotos: jede Kennung hat Datei und Nachweis, Zuordnung auf ganzen Wörtern am Anfang", async () => {
  const { existsSync, readFileSync } = await import("node:fs");
  const { LEBENSMITTEL_BILDER, tabellenBild } = await import("./bibliothek.js");
  const ordner = new URL("../img/lebensmittel/", import.meta.url);
  const nachweis = JSON.parse(readFileSync(new URL("NACHWEIS.json", ordner), "utf8"));
  for (const key of LEBENSMITTEL_BILDER) {
    assert.ok(existsSync(new URL(`${key}.jpg`, ordner)), key);
    const n = nachweis.find((x) => x.datei === `${key}.jpg`);
    assert.ok(n && /^(CC0|PDM|BY)/.test(n.lizenz) && n.quelle.startsWith("https://"), key);
  }
  assert.equal(tabellenBild("Avocado"), "img/lebensmittel/avocado.jpg");
  assert.equal(tabellenBild("Avocado, halbe"), "img/lebensmittel/avocado.jpg");
  assert.equal(tabellenBild("Apfel 150 g"), "img/lebensmittel/apfel.jpg");
  // Ein Wortanfang ist kein Wort: Apfelmus ist kein Apfel.
  assert.notEqual(tabellenBild("Apfelmusschale"), "img/lebensmittel/apfel.jpg");
  assert.equal(tabellenBild("Ein Teller mit Avocado"), undefined);
  assert.equal(tabellenSuche("avocado")[0].bild, "img/lebensmittel/avocado.jpg");
});

test("eigene Lebensmittel: speichern, ersetzen, prüfen und finden", async () => {
  const { lebensmittelSpeichern, lebensmittelLoeschen, eigeneSuche, eigenesIn, eigenerPosten } = await import("./bibliothek.js");
  let n = 0;
  const id = () => `l${++n}`;
  let r = lebensmittelSpeichern({}, { name: "Omas Kuchen", kcal: "350", proteinG: "5", fatG: "18", carbsG: "40,5", portionG: 120 }, { id });
  assert.equal(r.fehler, undefined);
  assert.deepEqual(r.lebensmittel.per100, { kcal: 350, proteinG: 5, fatG: 18, carbsG: 40.5 });
  assert.equal(r.hinweis, "");
  let s = r.settings;
  r = lebensmittelSpeichern(s, { name: "omas kuchen", kcal: 360, proteinG: 5, fatG: 19, carbsG: 40 }, { id });
  assert.equal(r.ersetzt, true);
  s = r.settings;
  assert.equal(s.eigeneLebensmittel.length, 1);
  assert.match(lebensmittelSpeichern(s, { name: "Kaputt", kcal: 300, proteinG: 80, fatG: 20, carbsG: 30 }).fehler, /mehr als 100 g/);
  assert.match(lebensmittelSpeichern(s, { name: "Riegel", kcal: 500, proteinG: 30, fatG: 5, carbsG: 30 }).hinweis, /Aus den Makros ergeben sich etwa 285 kcal/);
  assert.match(lebensmittelSpeichern(s, { name: "Ohne", kcal: "" }).fehler, /Kalorien/);
  assert.equal(eigeneSuche("kuchen", s)[0].name, "omas kuchen");
  assert.equal(eigenesIn("200 g Omas Kuchen mit Sahne", s)?.name, "omas kuchen");
  assert.equal(eigenesIn("Kuchenteig", s), null);
  assert.deepEqual(eigenerPosten(s.eigeneLebensmittel[0], 200), { name: "omas kuchen", quantity: "200 g", kcal: 720, proteinG: 10, fatG: 38, carbsG: 80, eigen: true });
  assert.equal(lebensmittelLoeschen(s, s.eigeneLebensmittel[0].id).eigeneLebensmittel.length, 0);
});

test("Sofortsuche: ab dem ersten Buchstaben, Gegessenes vor der Tabelle", async () => {
  const { vorschlaege, passung, produktGemerkt } = await import("./bibliothek.js");
  const tage = [
    { date: "2026-11-08", meals: [{ entries: [{ name: "ESN Rice Pudding", quantity: "60 g", kcal: 230, proteinG: 20, fatG: 3, carbsG: 30 }] }] },
    { date: "2026-11-05", meals: [{ entries: [{ name: "ESN Rice Pudding", quantity: "60 g", kcal: 230, proteinG: 20, fatG: 3, carbsG: 30 }] }] },
    { date: "2026-11-04", meals: [{ source: "health", entries: [{ name: "Riegel aus YAZIO", quantity: "1", kcal: 200, proteinG: 1, fatG: 1, carbsG: 40 }] }] },
  ];
  const namen = (q, o = {}) => vorschlaege(q, { tage, heute: "2026-11-09", ...o }).map((v) => v.e?.name ?? v.r?.name);
  assert.equal(namen("r")[0], "ESN Rice Pudding");
  assert.equal(namen("ri")[0], "ESN Rice Pudding");
  assert.equal(namen("ri pu")[0], "ESN Rice Pudding");
  assert.ok(!namen("ri").includes("Riegel aus YAZIO"), "Health zählt nicht");
  assert.equal(vorschlaege("ri", { tage, heute: "2026-11-09" })[0].anzahl, 2);
  // Die Tabelle erst ab zwei Buchstaben, mitten im Wort erst ab drei.
  assert.ok(namen("haf").some((n) => /Hafer/.test(n)));
  assert.equal(passung("Reis", "ei"), 0);
  // Ein gemerktes Produkt steht danach ohne Netz zur Wahl.
  const settings = produktGemerkt({}, { barcode: "4260107220015", name: "Protein Pudding", marke: "More", menge: "200 g", per100: { kcal: 80, proteinG: 10, fatG: 1, carbsG: 7 }, quelle: "openfoodfacts" }, "more pud");
  const v = vorschlaege("mo pu", { settings });
  assert.equal(v[0].e.name, "More Protein Pudding");
  assert.equal(v[0].e.kcal, 160, "die ganze Packung als Portion");
  assert.equal(vorschlaege("", { tage }).length, 0);
});

test("Pro Funktionen sind bei Plus und ohne Abo gesperrt, in Testphase und Pro offen", async () => {
  const { proFrei } = await import("./bibliothek.js");
  const k = { chatUrl: "https://worker.example" };
  assert.equal(proFrei({ kontoStufe: "pro" }, k), true);
  assert.equal(proFrei({ kontoStufe: "test" }, k), true);
  assert.equal(proFrei({ kontoStufe: "plus" }, k), false);
  assert.equal(proFrei({ kontoStufe: "frei" }, k), false);
  // Ohne eigenen Server gibt es keine Stufen, die Entwicklerfassung bleibt offen.
  assert.equal(proFrei({ kontoStufe: "plus" }, {}), true);
});

test("geänderte Einheiten eines Lebensmittels gelten beim nächsten Mal wieder", async () => {
  const { einheitenMerken, einheitenAnwenden } = await import("./bibliothek.js");
  const ei = { name: "Ei", quantity: "2 Stück (110 g)", kcal: 150, proteinG: 13, fatG: 10, carbsG: 1, stueckG: 55 };
  const s = einheitenMerken({}, ei);
  const neu = einheitenAnwenden(s, { name: "ei", quantity: "58 g", kcal: 83, proteinG: 7, fatG: 5, carbsG: 0.4, stueckG: 58 });
  assert.equal(neu.stueckG, 55);
  // Ohne Merkzettel bleibt ein Posten, wie er ist.
  const unbekannt = { ...ei, name: "Omas Kuchen" };
  assert.deepEqual(einheitenAnwenden({}, unbekannt), unbekannt);
  // Ein Lebensmittel der Tabelle bekommt Stück und Packung, wenn sie fehlen.
  const tabelle = einheitenAnwenden({}, { name: "Skyr", quantity: "150 g", kcal: 99, proteinG: 16, fatG: 0.3, carbsG: 6 });
  assert.equal(tabelle.packungG, 450);
  // Die Liste ist begrenzt.
  let viele = {};
  for (let i = 0; i < 230; i++) viele = einheitenMerken(viele, { ...ei, name: `Ding ${i}` });
  assert.equal(Object.keys(viele.einheitenMerk).length, 200);
});

import { favoriten, favoritUmschalten, istFavorit, makroZeile } from "./bibliothek.js";

test("Favoriten: Herz an und aus, gleicher Name ersetzt nicht doppelt, Menge bleibt", () => {
  const p = { name: "Skyr Natur", quantity: "250 g", kcal: 160, proteinG: 27, fatG: 0.5, carbsG: 10, bild: "x.jpg" };
  const an = favoritUmschalten({}, p);
  assert.equal(an.aktiv, true);
  assert.equal(istFavorit(an.settings, "skyr natur"), true);
  assert.equal(favoriten(an.settings)[0].quantity, "250 g");
  const aus = favoritUmschalten(an.settings, p);
  assert.equal(aus.aktiv, false);
  assert.equal(favoriten(aus.settings).length, 0);
  assert.equal(favoritUmschalten({}, { name: " " }).aktiv, false);
});

test("Makrozeile steht in fester Reihenfolge K E F kcal", () => {
  assert.equal(makroZeile({ carbsG: 2.6, proteinG: 13.2, fatG: 11, kcal: 153 }), "3 K / 13 E / 11 F");
});

import { detailZeilen } from "./bibliothek.js";

test("Detail: Ballaststoffe, Zucker und Salz nur, wenn das Etikett sie nennt", () => {
  const ohne = detailZeilen({ kcal: 100, proteinG: 5, fatG: 2, carbsG: 10 }, { kcal: 100, proteinG: 5, fatG: 2, carbsG: 10 }, 100);
  assert.deepEqual(ohne.map((z) => z.name), ["Kalorien", "Eiweiß", "Fett", "Kohlenhydrate"]);
  const mit = detailZeilen({ kcal: 200, proteinG: 10, fatG: 4, carbsG: 20, faserG: 3, zuckerG: 0, salzG: 0.5 }, null, 200);
  assert.deepEqual(mit.map((z) => z.name).slice(4), ["Ballaststoffe", "Zucker", "Salz"]);
  // Zucker 0 ist eine Angabe und bleibt stehen.
  assert.equal(mit[5].menge, "0 g");
  assert.equal(mit[6].je100, "0,3 g");
});

import { rezeptIn, rezeptPosten } from "./bibliothek.js";

const OATS = {
  eigeneRezepte: [
    { id: "1", name: "Overnight Oats Classic", posten: [
      { name: "Haferflocken", quantity: "50 g", kcal: 186, proteinG: 6.8, fatG: 3.3, carbsG: 30 },
      { name: "Milch", quantity: "150 ml", kcal: 71, proteinG: 5, fatG: 2.5, carbsG: 7 },
    ] },
    { id: "2", name: "Overnight Oats Beeren", posten: [{ name: "Beeren", quantity: "100 g", kcal: 40, proteinG: 1, fatG: 0, carbsG: 8 }] },
    { id: "3", name: "Pasta", posten: [{ name: "Nudeln", quantity: "100 g", kcal: 350, proteinG: 12, fatG: 1.5, carbsG: 70 }] },
  ],
};

test("Ein gespeichertes Rezept wird am Namen erkannt, auch mitten im Satz", () => {
  const f = rezeptIn("Ich habe heute Morgen meine Overnight Oats Classic gegessen", OATS);
  assert.equal(f.rezept.name, "Overnight Oats Classic");
  assert.equal(f.faktor, 1);
  assert.ok(!f.rest.includes("overnight"));
});

test("Fehlt ein Wort am Ende des Namens, gilt das Rezept nur, wenn es eindeutig ist", () => {
  // Zwei Rezepte beginnen mit Overnight Oats: unklar, also keins.
  assert.equal(rezeptIn("Overnight Oats gegessen", OATS), null);
  const eins = { eigeneRezepte: [OATS.eigeneRezepte[0], OATS.eigeneRezepte[2]] };
  assert.equal(rezeptIn("Overnight Oats gegessen", eins).rezept.name, "Overnight Oats Classic");
});

test("Rezept: ein Teil des Namens in einem anderen Wort trifft nicht", () => {
  assert.equal(rezeptIn("Pastasalat gegessen", OATS), null);
  assert.equal(rezeptIn("Ich esse Reis", OATS), null);
});

test("Rezept: Portion aus dem Satz und Skalierung der Posten", () => {
  assert.equal(rezeptIn("halbe Pasta", OATS).faktor, 0.5);
  assert.equal(rezeptIn("doppelte Pasta", OATS).faktor, 2);
  assert.equal(rezeptIn("2 Portionen Pasta", OATS).faktor, 2);
  const p = rezeptPosten(OATS.eigeneRezepte[0], 2);
  assert.equal(p[0].quantity, "100 g");
  assert.equal(p[0].kcal, 372);
  assert.equal(p[1].quantity, "300 ml");
  const gleich = rezeptPosten(OATS.eigeneRezepte[0], 1);
  assert.equal(gleich[0].kcal, 186);
  assert.equal(gleich[0].quantity, "50 g");
});

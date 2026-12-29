import test from "node:test";
import assert from "node:assert/strict";
import { besteFassung, erkennungWoerter, gelerntSetzen, hoerfehlerLernen, selbstkorrektur, diktatKorrektur, diktatWoerter } from "./diktat.js";

test("Korrekturen aus echten Ausgaben der Erkennung", () => {
  assert.equal(diktatKorrektur("zwei Sitze breite Umzüge"), "zwei Sätze breite Klimmzüge");
  assert.equal(diktatKorrektur("3 Sitze Engel Klimmzüge"), "3 Sätze enge Klimmzüge");
  assert.equal(diktatKorrektur("dann Sigal Ro und seit eben"), "dann Seal Row und Seitheben");
  assert.equal(diktatKorrektur("Kabel rudern mit 2 R I R"), "Kabelrudern mit 2 RIR");
});

test("Korrekturen greifen nur im Zusammenhang", () => {
  // Ohne Zahl davor sind Sitze Sitze, und seit gestern bleibt seit gestern.
  assert.equal(diktatKorrektur("die Sitze im Auto"), "die Sitze im Auto");
  assert.equal(diktatKorrektur("seit gestern Umzüge geplant"), "seit gestern Umzüge geplant");
  assert.equal(diktatKorrektur(""), "");
});

test("Wortliste: feste Wörter vorn, Übungen ohne Klammern, höchstens 100, keine doppelten", () => {
  const w = diktatWoerter();
  assert.ok(w.length <= 100);
  assert.equal(w[0], "Sätze");
  assert.ok(w.includes("Seal Row"));
  assert.ok(!w.some((x) => x.includes("(")));
  assert.equal(new Set(w.map((x) => x.toLowerCase())).size, w.length);
  assert.deepEqual(diktatWoerter([{ name: "Kniebeuge (Langhantel)" }, { name: "Kniebeuge (Frontal)" }]).slice(-1), ["Kniebeuge"]);
});

test("Lufka wird Yufka, sonst findet die Suche nichts", () => {
  assert.equal(diktatKorrektur("eine Lufka mit Hähnchen"), "eine Yufka mit Hähnchen");
  assert.equal(diktatKorrektur("Durum mit Cocktailsauce"), "Dürüm mit Cocktailsauce");
});

test("Punkte bei Denkpausen werden Kommas, der am Ende fällt weg", () => {
  const roh = "Heute Morgen habe ich 500 Gramm Skier mit 30 g Wei Proteinpulver, 20 g Flavor Powder. Sowie. 50 g Dinkelmehl. Und 50 g Blaubeeren gegessen.";
  const t = diktatKorrektur(roh);
  assert.ok(!/\.\s/.test(t) && !/\.$/.test(t), t);
  assert.match(t, /500 Gramm Skyr/);
  assert.match(t, /Whey Proteinpulver/);
  assert.match(t, /sowie, 50 g Dinkelmehl, und 50 g Blaubeeren gegessen$/i);
});

test("Abkürzungen und Zahlen behalten ihren Punkt", () => {
  assert.equal(diktatKorrektur("ca. 50 g Reis"), "ca. 50 g Reis");
  assert.equal(diktatKorrektur("1.500 ml Wasser"), "1.500 ml Wasser");
  assert.equal(diktatKorrektur("Was ist das? Ja"), "Was ist das? Ja");
});

test("Selbstkorrektur: die letzte Fassung gilt", () => {
  assert.equal(selbstkorrektur("Ich habe 30 Gramm, ah nee, 40 Gramm Magerquark gegessen"), "Ich habe 40 Gramm Magerquark gegessen");
  // Nur die Menge verbessert: das Lebensmittel bleibt.
  assert.equal(selbstkorrektur("Ich habe 30 Gramm Skyr gegessen, nee 40 Gramm"), "Ich habe 40 Gramm Skyr gegessen");
  assert.equal(selbstkorrektur("200 g Reis und 30 g Skyr, ah nee 40 g"), "200 g Reis und 40 g Skyr");
  assert.equal(selbstkorrektur("Ich habe eine Banane gegessen, nein 3 Bananen"), "Ich habe 3 Bananen");
});

test("Selbstkorrektur greift nicht ohne Menge davor oder Zahl danach", () => {
  assert.equal(selbstkorrektur("Ich habe doch Eier gegessen"), "Ich habe doch Eier gegessen");
  assert.equal(selbstkorrektur("Nein, 3 Eier"), "Nein, 3 Eier");
  assert.equal(selbstkorrektur("Ich habe 30 g Skyr gegessen, nee ich war satt"), "Ich habe 30 g Skyr gegessen, nee ich war satt");
});

test("Selbstkorrektur schneidet nie mitten in ein Wort", () => {
  assert.equal(selbstkorrektur("200 Gramm Schweinefilet, nein 250 Gramm"), "250 Gramm Schweinefilet");
  assert.equal(selbstkorrektur("Kein Brot, nein, 2 Knäckebrote"), "Kein Brot, nein, 2 Knäckebrote");
  assert.equal(selbstkorrektur("Ein Glas Wein, ah nee, zwei Gläser"), "zwei Gläser");
});

test("doch und und nein sind keine Korrektur", () => {
  for (const t of ["Ich hatte 200 g Reis und dann doch 2 Kugeln Eis", "8 Stunden geschlafen und bin doch 3 mal aufgewacht", "Ich hatte ein Brot und nein 2 Eier"]) assert.equal(selbstkorrektur(t), t);
});

test("die Verbesserung trifft das genannte Lebensmittel", () => {
  assert.equal(selbstkorrektur("100 g Reis, 200 g Hähnchen, ah nee, 150 g Reis"), "150 g Reis, 200 g Hähnchen");
});

test("Alltagssätze bleiben, wie sie sind", () => {
  for (const t of ["Seit eben habe ich Bauchschmerzen", "Im Auto sind fünf Sitze", "zwei Sitze im Kino", "2 Skier gekauft", "am 3. Januar 2 Stunden Training", "Dr. Müller sagt 2 Wochen Pause", "Ich hatte heute ein Gespräch mit meinem Chef. Es war ziemlich schwer für mich."]) assert.equal(diktatKorrektur(t), t);
  assert.equal(diktatKorrektur("Ein Apfel. Ein Kaffee."), "Ein Apfel, Ein Kaffee");
});

test("der Satz vom 28. Dezember 2026: Fokus Brust, Schulter, Bizeps", () => {
  const t = diktatKorrektur("Erstell mir bitte kurz ein Trainingsplan für heute Fokusrust, Schulter, Beatarch, Für 45 bis 50 Minuten");
  assert.match(t, /heute Fokus Brust, Schulter, Bizeps, Für 45 bis 50 Minuten$/);
  assert.equal(diktatKorrektur("Training mit Fokusrücken"), "Training mit Fokus Rücken");
  // Fokus als eigenes Wort und in anderen Wörtern bleibt.
  assert.equal(diktatKorrektur("Training, dann Fokuszeit und Frust"), "Training, dann Fokuszeit und Frust");
});

test("Muskeln stehen in der Wortliste der Erkennung, eigene Wörter auch", () => {
  assert.ok(["Bizeps", "Trizeps", "Fokus Brust"].every((w) => diktatWoerter().includes(w)));
  erkennungWoerter(["Skyr Bowl nach Aarons Art mit viel", "Zirkel YAN", "Zirkel YAN", ""]);
  assert.ok(diktatWoerter().includes("Zirkel YAN") && !diktatWoerter().some((w) => w.startsWith("Skyr Bowl")));
  assert.ok(diktatWoerter().length <= 100);
  erkennungWoerter([]);
});

test("was der Nutzer verbessert, gilt beim nächsten Mal", () => {
  const paare = hoerfehlerLernen("heute Brust und Trizoma, 3 Sätze", "heute Brust und Trizeps, 3 Sätze");
  assert.deepEqual(paare, { trizoma: "Trizeps" });
  gelerntSetzen(paare);
  assert.equal(diktatKorrektur("Morgen Trizoma und Schulter"), "Morgen Trizeps und Schulter");
  gelerntSetzen({});
  // Umformuliert, andere Menge, echtes Wort: nichts davon ist ein Hörfehler.
  assert.deepEqual(hoerfehlerLernen("100 g Reis gegessen", "150 g Nudeln gegessen"), {});
  assert.deepEqual(hoerfehlerLernen("mach mir einen Plan", "mach mir bitte einen kurzen Plan für morgen"), {});
  assert.deepEqual(hoerfehlerLernen("Training mit Blorf", "Training mit Schulter"), {});
});

test("von mehreren Fassungen gewinnt die mit echten Wörtern", () => {
  assert.equal(besteFassung(["Schulter Beatarch", "Schulter Bizeps"]), "Schulter Bizeps");
  assert.equal(besteFassung(["Schulter Bizeps", "Schulter Trizeps"]), "Schulter Bizeps");
  assert.equal(besteFassung([]), "");
});

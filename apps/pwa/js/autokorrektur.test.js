import test from "node:test";
import assert from "node:assert/strict";
import { autokorrektur, eigeneWoerter } from "./autokorrektur.js";
import { diktatKorrektur } from "./diktat.js";

test("der Satz aus dem Betrieb vom 25. Dezember 2026", () => {
  assert.equal(
    diktatKorrektur("40 g gefrorene Himbeeren, und einen Esslöffel Bisopf Lotuscreme gegessen, so zwei Riffchen 70 % Kakaounkle Schokolade von Lind"),
    "40 g gefrorene Himbeeren, und einen Esslöffel Biscoff Lotuscreme gegessen, so zwei Rippchen 70 % Kakao dunkle Schokolade von Lindt",
  );
});

test("was gleich klingt, wird zum bekannten Lebensmittel", () => {
  const paare = { Milca: "Milka", Nutela: "Nutella", Biskoff: "Biscoff", Haferflokken: "Haferflocken", Himbern: "Himbeeren", Hüttenkese: "Hüttenkäse",
    Henchenbrust: "Hähnchenbrust", Brokoly: "Brokkoli", Mozarella: "Mozzarella", Kichererpsen: "Kichererbsen", Bärebells: "Barebells", Puttenbrust: "Putenbrust", Annanas: "Ananas" };
  for (const [falsch, richtig] of Object.entries(paare)) assert.equal(autokorrektur(`100 g ${falsch}`), `100 g ${richtig}`);
});

test("richtige Sätze bleiben, wie sie sind", () => {
  for (const satz of [
    "Ich habe heute 200 g Reis gegessen und danach mit Lena telefoniert",
    "300 ml Orangensaft und zwei hartgekochte Eier beim Training",
    "Eine Portion Maultaschen in der Brühe mit geschmälzten Zwiebeln",
    "Gestern bei Oma gegessen, es gab Braten und Klöße, dazu ein Glas Wein",
    "Eine Portion Kaiserschmarrn, Bratapfel, Labskaus, Halloumi und Burrata gegessen",
  ]) assert.equal(autokorrektur(satz), satz);
});

test("ohne Essen im Satz fasst sie nichts an", () => {
  assert.equal(diktatKorrektur("Ich treffe Herrn Lind um 8 im Büro"), "Ich treffe Herrn Lind um 8 im Büro");
  assert.equal(diktatKorrektur("Ruf Milca an"), "Ruf Milca an");
});

test("eigene Lebensmittel sind bekannt und werden selbst zum Ziel", () => {
  eigeneWoerter(["Omas Zupfkuchen"]);
  assert.equal(autokorrektur("100 g Zupfkuchen"), "100 g Zupfkuchen");
  assert.equal(autokorrektur("100 g Zubfkuchen"), "100 g Zupfkuchen");
  eigeneWoerter([]);
});

test("Übungen im Training, auch auseinandergerissen", () => {
  const paare = { Banktrücken: "Bankdrücken", "Bank drücken": "Bankdrücken", Kreuzhebn: "Kreuzheben", Klimmzüke: "Klimmzüge", Latsug: "Latzug", Beinbresse: "Beinpresse", Trizebs: "Trizeps", Kettelbell: "Kettlebell" };
  for (const [falsch, richtig] of Object.entries(paare)) assert.equal(autokorrektur(`3 Sätze ${falsch}`), `3 Sätze ${richtig}`);
});

test("Aufgaben und Termine", () => {
  const paare = { Zahnarzd: "Zahnarzt", "Steuer Erklärung": "Steuererklärung", Fisiotherapie: "Physiotherapie", Krankenkase: "Krankenkasse", Geburtstaksgeschenk: "Geburtstagsgeschenk", Reifenweksel: "Reifenwechsel", Mülldonne: "Mülltonne" };
  for (const [falsch, richtig] of Object.entries(paare)) assert.equal(autokorrektur(`Ich muss noch ${falsch}`), `Ich muss noch ${richtig}`);
});

test("Namen, Orte und Marken bleiben", () => {
  for (const satz of [
    "Termin mit Frau Sahnart um 14 Uhr", "Termin bei Doktor Wäscher", "Ruf Familie Kundel an",
    "Treffen mit Moritz, Aylin, Emre, Jannik und Svenja in Bietigheim",
    "Morgen 9 Uhr Kunde Schmidtke in Asperg, danach Kundin Özlem in Markgröningen",
    "Netlify hochladen, Brevo einrichten, TestFlight Build machen und in Xcode prüfen",
    "Erinner mich an Omega 3 und Ashwagandha um 21 Uhr",
  ]) assert.equal(diktatKorrektur(satz), satz);
});

test("ein Name aus dem Kalender gilt, ein alter Hörfehler nicht", () => {
  eigeneWoerter(["Coaching Schmidtke", "Zahnarzd"], ["Krankenkase anrufen"]);
  assert.equal(autokorrektur("Termin mit Schmittke verschieben"), "Termin mit Schmidtke verschieben");
  assert.equal(autokorrektur("Zahnarzd und Krankenkase anrufen"), "Zahnarzt und Krankenkasse anrufen");
  eigeneWoerter([]);
});

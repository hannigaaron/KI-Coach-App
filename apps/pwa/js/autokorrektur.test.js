import test from "node:test";
import assert from "node:assert/strict";
import { essenKorrigieren, eigeneWoerter } from "./autokorrektur.js";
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
  for (const [falsch, richtig] of Object.entries(paare)) assert.equal(essenKorrigieren(`100 g ${falsch}`), `100 g ${richtig}`);
});

test("richtige Sätze bleiben, wie sie sind", () => {
  for (const satz of [
    "Ich habe heute 200 g Reis gegessen und danach mit Lena telefoniert",
    "300 ml Orangensaft und zwei hartgekochte Eier beim Training",
    "Eine Portion Maultaschen in der Brühe mit geschmälzten Zwiebeln",
    "Gestern bei Oma gegessen, es gab Braten und Klöße, dazu ein Glas Wein",
    "Eine Portion Kaiserschmarrn, Bratapfel, Labskaus, Halloumi und Burrata gegessen",
  ]) assert.equal(essenKorrigieren(satz), satz);
});

test("ohne Essen im Satz fasst sie nichts an", () => {
  assert.equal(diktatKorrektur("Ich treffe Herrn Lind um 8 im Büro"), "Ich treffe Herrn Lind um 8 im Büro");
  assert.equal(diktatKorrektur("Ruf Milca an"), "Ruf Milca an");
});

test("eigene Lebensmittel sind bekannt und werden selbst zum Ziel", () => {
  eigeneWoerter(["Omas Zupfkuchen"]);
  assert.equal(essenKorrigieren("100 g Zupfkuchen"), "100 g Zupfkuchen");
  assert.equal(essenKorrigieren("100 g Zubfkuchen"), "100 g Zupfkuchen");
  eigeneWoerter([]);
});

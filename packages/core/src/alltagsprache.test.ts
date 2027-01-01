import { test } from "node:test";
import assert from "node:assert/strict";
import { alltagAusSatz } from "./alltagsprache.js";
import { aufgabeAusSatz, gangTitel } from "./aufgabensprache.js";

const HEUTE = "2027-01-05";
const kurz = (s: string) => {
  const a = alltagAusSatz(s, HEUTE);
  return a && [...a.termine.map((t) => `${t.tag} ${t.uhrzeit} ${t.titel}`), ...a.aufgaben.map((p) => `${p.faellig} ${p.text}`)];
};
const SOLL = [`${HEUTE} 11:00 Teams Call`, `${HEUTE} 15:00 Zahnarzt mit Mia`, `${HEUTE} Steuerberater antworten`, `${HEUTE} Einkaufen`];

test("der stressige Alltag in einem Satz: Termine in den Kalender, der Rest auf die Liste", () => {
  for (const s of [
    "Um 11 Uhr Teams Call, um 15 Uhr mit Mia zum Zahnarzt, dem Steuerberater antworten und einkaufen",
    "Heute 11 Uhr Teams Call, 15 Uhr mit Mia zum Zahnarzt, ich muss noch dem Steuerberater antworten und einkaufen",
    "Trag heute um 11 Uhr Teams Call ein, um 15 Uhr Zahnarzt mit Mia und ich muss noch dem Steuerberater antworten und einkaufen",
  ]) assert.deepEqual(kurz(s), SOLL, s);
});

test("der genannte Tag gilt für alles danach", () => {
  assert.deepEqual(kurz("Morgen um 10 Uhr Friseur und danach einkaufen"), ["2027-01-06 10:00 Friseur", "2027-01-06 Einkaufen"]);
});

test("was nicht sicher Termin oder Aufgabe ist, bleibt bei den anderen Wegen", () => {
  for (const s of [
    "Trag morgen 15 Uhr Zahnarzt ein", "Trag heute 14 Uhr Meeting mit Tom und Anna ein", "Um 13 Uhr 200 g Reis und Hähnchen gegessen und einkaufen",
    "Um 18 Uhr Training, danach einkaufen", "Erinner mich um 21 Uhr an Magnesium und einkaufen", "Bin ich um 15 Uhr frei, und was soll ich essen?",
    "Ich war um 10 Uhr beim Arzt und hab eingekauft", "Um 12 Uhr Reis, Hähnchen und Brokkoli", "Jeden Montag 18 Uhr Yoga und einkaufen", "Ich muss einkaufen und aufräumen", "Bin um 1 ins Bett und um 7 aufgestanden", "Um 7 aufstehen und dann einkaufen",
  ]) assert.equal(alltagAusSatz(s, HEUTE), null, s);
});

test("ein Gang ohne Uhrzeit ist eine Aufgabe, zum Training nicht", () => {
  const a = aufgabeAusSatz("Ich muss heute noch einkaufen, dem Steuerberater antworten und mit Mia zum Zahnarzt", HEUTE);
  assert.deepEqual(a?.aktion === "anlegen" && a.punkte.map((p) => p.text), ["Einkaufen", "Steuerberater antworten", "Zahnarzt mit Mia"]);
  assert.equal(gangTitel("zum Friseur"), "Friseur");
});

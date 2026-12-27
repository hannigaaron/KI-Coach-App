import { test } from "node:test";
import assert from "node:assert/strict";
import { ohneKleineZusaetze, taeglichAus, taeglichBereinigen, taeglichFaellig, taeglichFinden, taeglichOffen, taeglichWann, tagErfasst } from "./taeglich.js";

const oel = { name: "Omega-3-Öl", quantity: "10 ml", kcal: 90, proteinG: 0, fatG: 10, carbsG: 0 };
const eintrag = (x = {}) => taeglichBereinigen([{ id: "a", entries: [oel], uhrzeit: "21:30", wochentage: [], aktiv: true, seit: "2026-10-14", ...x }]);

test("Fällig erst ab der Uhrzeit, nie vor dem ersten Tag, nie zweimal", () => {
  const l = eintrag();
  const tag = "2026-10-14";
  assert.equal(taeglichFaellig(l, { tag, jetzt: "21:29", erledigt: [] }).length, 0);
  assert.equal(taeglichFaellig(l, { tag, jetzt: "21:30", erledigt: [] }).length, 1);
  assert.equal(taeglichFaellig(l, { tag, jetzt: "22:00", erledigt: ["a"] }).length, 0);
  assert.equal(taeglichFaellig(l, { tag: "2026-10-13", jetzt: null, erledigt: [] }).length, 0);
  assert.equal(taeglichFaellig(eintrag({ aktiv: false }), { tag, jetzt: "22:00", erledigt: [] }).length, 0);
});

test("Wochentage gelten", () => {
  // Der 14. Oktober 2026 ist ein Mittwoch.
  assert.equal(taeglichFaellig(eintrag({ wochentage: [3] }), { tag: "2026-10-14", jetzt: null, erledigt: [] }).length, 1);
  assert.equal(taeglichFaellig(eintrag({ wochentage: [4] }), { tag: "2026-10-14", jetzt: null, erledigt: [] }).length, 0);
  assert.equal(taeglichWann({ wochentage: [1, 2, 3, 4, 5], uhrzeit: "08:00" }), "Mo bis Fr um 08:00");
});

test("Kaputte Einträge fallen weg", () => {
  assert.equal(taeglichBereinigen("x").length, 0);
  assert.equal(eintrag({ uhrzeit: "25:00" }).length, 0);
  assert.equal(eintrag({ entries: [] }).length, 0);
});

test("Ein Tag nur mit dem Öl ist nicht erfasst, eine eigene Mahlzeit macht ihn dazu", () => {
  const auto = { entries: [oel], taeglich: "a" };
  assert.equal(tagErfasst([]), false);
  assert.equal(tagErfasst([auto]), false);
  assert.equal(tagErfasst([auto, { entries: [oel] }]), true);
  assert.equal(tagErfasst([{ entries: [{ ...oel, kcal: 1200 }], taeglich: "a" }]), true);
  assert.equal(ohneKleineZusaetze([auto]).length, 0);
});

test("Schon selbst Eingetragenes kommt nicht noch einmal", () => {
  assert.equal(taeglichOffen(eintrag()[0]!, [{ entries: [oel] }]).length, 0);
  assert.equal(taeglichOffen(eintrag()[0]!, []).length, 1);
});

test("Finden über den Namen", () => {
  assert.equal(taeglichFinden(eintrag(), "omega 3 öl").length, 1);
  assert.equal(taeglichFinden(eintrag(), "Haferflocken").length, 0);
});

test("Der Auftrag aus dem Satz", () => {
  const a = (s: string) => { const r = taeglichAus(s); return r ? `${r.aktion}|${r.beschreibung}|${r.wochentage.join("")}` : null; };
  assert.equal(a("Trag jeden Tag 10 ml Omega-3-Öl ein"), "anlegen|10 ml omega 3-oel|");
  assert.equal(a("Kannst du das Omega-3-Öl jeden Tag automatisch eintragen, ich nehme immer 10 ml"), "anlegen|10 ml omega 3-oel|");
  assert.equal(a("Trag mir jeden Morgen um 8 80 g Haferflocken und 250 ml Milch ein"), "anlegen|80 g haferflocken und 250 ml milch|");
  assert.equal(a("trag montags und mittwochs 30 g Whey ein"), "anlegen|30 g whey|13");
  assert.equal(a("Kannst du mir das jeden Tag automatisch eintragen?"), "anlegen||");
  assert.equal(a("Trag das Omega-3-Öl nicht mehr automatisch ein"), "loeschen|omega 3-oel|");
  assert.equal(a("was trägst du jeden Tag automatisch ein?"), "anzeigen||");
  for (const s of ["ich esse jeden Morgen Haferflocken", "Trag jeden Tag um 18 Uhr Training ein", "muss ich jeden Tag alles eintragen?",
    "Erinnere mich jeden Tag, das Essen einzutragen", "trag 10 ml Omega-3-Öl ein", "trag am Dienstag um 9 den Steuerberater ein", "trag nächsten Freitag Pizza ein", "ich hatte heute 80 g Haferflocken, trag das ein"]) assert.equal(a(s), null, s);
});

import test, { mock } from "node:test";
import assert from "node:assert/strict";

/**
 * Der eigene Wochenplan bestimmt den Tag, überall gleich: Briefing, Kalender,
 * Chat und Einkauf. Dienstag, 29. Dezember 2026, 6 Uhr.
 */
mock.timers.enable({ apis: ["Date"], now: new Date(2026, 11, 29, 6, 0, 0) });
class SpeicherAttrappe {
  constructor() { this.inhalt = new Map(); }
  get length() { return this.inhalt.size; }
  key(i) { return [...this.inhalt.keys()][i] ?? null; }
  getItem(k) { return this.inhalt.has(k) ? this.inhalt.get(k) : null; }
  setItem(k, v) { this.inhalt.set(String(k), String(v)); }
  removeItem(k) { this.inhalt.delete(k); }
  clear() { this.inhalt.clear(); }
}
globalThis.localStorage = new SpeicherAttrappe();
const { store, todayIso } = await import("./storage.js");
const A = await import("./assistant.js");
const { meinPlanAn, meinPlanFuerTag, meinPlanLesen, meinPlanSetzen } = await import("./mein-wochenplan.js");
const HEUTE = todayIso();
const ALLE = [0, 1, 2, 3, 4, 5, 6];
const P = (name, quantity, kcal, proteinG) => ({ name, quantity, kcal, proteinG, fatG: 5, carbsG: 10 });

function frisch() {
  localStorage.clear();
  store.setProfile({ name: "A", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:45", sessions: [] });
  meinPlanSetzen(store, [
    { id: "f", art: "fruehstueck", tage: ALLE, posten: [P("Haferflocken", "60 g", 223, 8), P("Skyr", "300 g", 189, 33)] },
    { id: "m", art: "mittagessen", tage: [2, 4], posten: [P("Hähnchenbrust", "200 g", 330, 60), P("Reis, gekocht", "200 g", 260, 5)] },
    { id: "a", art: "abendessen", tage: ALLE, posten: [P("Vollkornbrot", "90 g", 189, 6), P("Thunfisch", "150 g", 174, 39)] },
  ]);
}
const gerichte = (tag) => A.tagesessenFuer(tag).mahlzeiten.map((m) => `${m.art}: ${m.gewaehlt?.name ?? m.rezept?.name}`);

test("der eigene Plan steht im Tag, und was er auslässt, wird nicht vorgeschlagen", () => {
  frisch();
  const t = A.tagesessenFuer(HEUTE);
  assert.deepEqual(t.mahlzeiten.map((m) => m.art), ["fruehstueck", "mittagessen", "abendessen"]);
  assert.ok(t.mahlzeiten.every((m) => m.gewaehlt?.ausPlan && m.grund === "dein Wochenplan"));
  assert.deepEqual(t.hinweise, []);
  // Mittwoch gibt es kein Mittagessen im Plan.
  assert.deepEqual(A.tagesessenFuer("2026-12-30").mahlzeiten.map((m) => m.art), ["fruehstueck", "abendessen"]);
});

test("eine Wahl für genau diesen Tag geht vor, ein gestrichenes Frühstück bleibt weg", () => {
  frisch();
  A.essenWahlSetzen(HEUTE, "abendessen", { name: "Pizza", posten: [P("Pizza", "350 g", 900, 35)] });
  A.essenWahlSetzen("2026-12-30", "mittagessen", { name: "Döner", posten: [P("Döner", "350 g", 750, 38)] });
  assert.ok(gerichte(HEUTE).includes("abendessen: Pizza"));
  assert.equal(gerichte(HEUTE).filter((x) => x.startsWith("abendessen")).length, 1);
  assert.ok(gerichte("2026-12-30").includes("mittagessen: Döner"));
});

test("umschalten auf den Vorschlag von daevo und zurück, ohne den Plan zu verlieren", () => {
  frisch();
  meinPlanAn(store, false);
  assert.equal(meinPlanFuerTag(store, HEUTE), null);
  assert.ok(A.tagesessenFuer(HEUTE).mahlzeiten.every((m) => m.rezept));
  assert.equal(meinPlanLesen(store).mahlzeiten.length, 3);
  meinPlanAn(store, true);
  assert.ok(gerichte(HEUTE).some((x) => /Haferflocken/.test(x)));
  meinPlanSetzen(store, []);
  assert.equal(meinPlanLesen(store), null);
});

test("der Chat liest den eigenen Plan, ändert ihn und bietet das Interview an", async () => {
  frisch();
  const tag = await A.buildActions({}).essensplanAbrufen({ inTagen: 0 });
  assert.match(tag, /Mittagessen: Hähnchenbrust, Reis \(dein Wochenplan\), 590 kcal, 65 g Protein/);
  const geaendert = await A.ask("Im Wochenplan soll es freitags abends 250 g Lachs mit 300 g Kartoffeln geben");
  assert.match(geaendert.text, /Wochenplan geändert\. Abendessen, Fr: 250 g Lachs, 300 g Kartoffeln/);
  assert.ok(A.tagesessenFuer("2027-01-01").mahlzeiten.some((m) => m.art === "abendessen" && /Lachs/.test(m.gewaehlt.name)));
  assert.ok(gerichte(HEUTE).includes("abendessen: Vollkornbrot, Thunfisch"));
  const weg = await A.ask("Streich im Essensplan das Mittagessen am Dienstag");
  assert.match(weg.text, /Mittagessen, Di: gestrichen/);
  assert.equal(A.tagesessenFuer(HEUTE).mahlzeiten.some((m) => m.art === "mittagessen"), false);
  const interview = await A.ask("Mach mir einen Essensplan aus dem was ich normalerweise esse");
  assert.ok(interview.ausgeführt.includes("Interview bereit"));
});

test("wie geplant gegessen trägt die Mengen des eigenen Plans ein", () => {
  frisch();
  const r = A.geplanteMahlzeitEintragen("fruehstueck", new Date(2026, 11, 29, 8, 0).getTime());
  assert.equal(r.kcal, 412);
  assert.equal(store.getDay(HEUTE).meals[0].entries.length, 2);
});

test("der Einkauf zählt die Woche und ersetzt den alten Plan, eigene Einträge bleiben", () => {
  frisch();
  store.setShoppingList({ tage: 7, items: [{ key: "x", name: "Klopapier", menge: "1", kategorie: "sonstiges", stand: "offen" }], hinweis: "", gemieden: [] });
  A.meinPlanEinkauf();
  A.meinPlanEinkauf();
  const items = store.getShoppingList().items;
  assert.equal(items.filter((i) => i.name === "Skyr").length, 1);
  assert.equal(items.find((i) => i.name === "Skyr").menge, "2,1 kg");
  assert.ok(items.some((i) => i.name === "Klopapier"));
});

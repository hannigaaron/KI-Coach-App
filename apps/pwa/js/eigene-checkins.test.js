import test from "node:test";
import assert from "node:assert/strict";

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
const { store } = await import("./storage.js");
const E = await import("./eigene-checkins.js");
const { mitteilungsPlan, MITTEILUNG_ZIEL } = await import("./mitteilungen.js");
const { bogenVon } = await import("@daevo/core");

const SO = "2026-12-27";
const bogen = (mehr = {}) => ({ id: "eigen-a", titel: "Mein Bogen", wochentag: 0, uhrzeit: "10:15", erinnern: true, fragen: [{ id: "q1", text: "Energie", typ: "zahl", min: 1, max: 10 }], ...mehr });
function frisch() {
  localStorage.clear();
  store.setProfile({ name: "A", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:00", sessions: [] });
}

test("anlegen, ändern, löschen, und das Tagebuch behält die alten Fragen", () => {
  frisch();
  E.eigenenBogenSpeichern(store, bogen());
  store.addCheckinBogen(E.bogenEintrag(E.bogenNach(store, "eigen-a"), SO, { q1: 7 }));
  E.eigenenBogenSpeichern(store, bogen({ titel: "Neu", fragen: [{ id: "q1", text: "Schlaf", typ: "text" }] }));
  assert.equal(E.eigeneBoegen(store).length, 1);
  assert.equal(E.bogenNach(store, "eigen-a").titel, "Neu");
  E.eigenenBogenLoeschen(store, "eigen-a");
  assert.equal(E.bogenNach(store, "eigen-a"), null);
  const alt = bogenVon(store.getCheckinBoegen()[0]);
  assert.deepEqual([alt.titel, alt.fragen[0].text], ["Mein Bogen", "Energie"]);
});

test("ein leerer Bogen und der elfte werden nicht gespeichert", () => {
  frisch();
  assert.equal(E.eigenenBogenSpeichern(store, bogen({ fragen: [{ text: " " }] })), null);
  for (let i = 0; i < 10; i++) assert.ok(E.eigenenBogenSpeichern(store, bogen({ id: `eigen-${i}` })));
  assert.equal(E.eigenenBogenSpeichern(store, bogen({ id: "eigen-elf" })), null);
});

test("beim Öffnen steht der Bogen da, der heute dran und noch offen ist", () => {
  frisch();
  assert.equal(E.faelligerBogen(store, SO, "20:00").id, "woche");
  E.eigenenBogenSpeichern(store, bogen());
  assert.equal(E.faelligerBogen(store, SO, "10:20").id, "eigen-a");
  assert.equal(E.faelligerBogen(store, SO, "20:00").id, "woche");
  store.addCheckinBogen({ bogen: "woche", tag: SO, werte: {} });
  assert.equal(E.faelligerBogen(store, SO, "20:00").id, "eigen-a");
  assert.equal(E.faelligerBogen(store, "2026-12-28", "20:00").id, "mitte", "ohne Bogen für den Tag wie bisher");
});

test("die Erinnerung kommt am gewählten Tag zur gewählten Zeit, bis er ausgefüllt ist", () => {
  frisch();
  store.setSettings({ ...store.getSettings(), mitteilungsBereiche: ["trinken"] });
  E.eigenenBogenSpeichern(store, bogen());
  const plan = () => mitteilungsPlan({ store, jetzt: { tag: SO, uhrzeit: "08:00" } }).filter((m) => m.art === "eigencheck");
  assert.deepEqual(plan().map((m) => [m.tag, m.uhrzeit, m.titel, m.text]), [[SO, "10:15", "Mein Bogen", "Dein Check-in ist dran: 1 Frage."]]);
  assert.equal(MITTEILUNG_ZIEL.eigencheck.ansicht, "wochencheck");
  store.addCheckinBogen(E.bogenEintrag(E.bogenNach(store, "eigen-a"), SO, { q1: 5 }));
  assert.equal(plan().length, 0);
  E.eigenenBogenSpeichern(store, bogen({ id: "eigen-b", erinnern: false }));
  assert.equal(plan().length, 0);
});

import test from "node:test";
import assert from "node:assert/strict";

/**
 * "Training" im Kalender: daevo fragt einmal, was es ist, merkt es und
 * rechnet danach damit. Im Betrieb war es Volleyball und zählte als
 * Krafttraining.
 */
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
const K = await import("./kalender-training.js");
const { trainingHeute } = await import("./morgen.js");
const { buildActions } = await import("./assistant.js");

// Freitag, 18. Dezember 2026.
const TAG = "2026-12-18";
const ms = (uhr) => new Date(`${TAG}T${uhr}:00`).getTime();

function frisch(termine, sessions = [{ type: "strength", minutes: 75, weekday: 5, startsAt: "20:00" }]) {
  localStorage.clear();
  store.setProfile({ name: "A", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:00", sessions });
  store.setKalender({ quellen: [], stand: null, termine });
}

const TRAINING = { id: "t1", titel: "Training", von: ms("20:00"), bis: ms("22:20") };

test("Nur ein allgemeiner Titel gilt als unklar", () => {
  assert.equal(K.istAllgemein("Training"), true);
  assert.equal(K.istAllgemein("Sport 18:00"), true);
  assert.equal(K.istAllgemein("Workout"), true);
  assert.equal(K.istAllgemein("Volleyball Training"), false);
  assert.equal(K.istAllgemein("Beintraining"), false);
  assert.equal(K.istAllgemein("Denise Call"), false);
});

test("Die Antwort wird einer Art zugeordnet, Unbekanntes wird nicht geraten", () => {
  assert.equal(K.artAusAntwort("Volleyball"), "team_sport");
  assert.equal(K.artAusAntwort("Krafttraining"), "strength");
  assert.equal(K.artAusAntwort("Laufen"), "cardio");
  assert.equal(K.artAusAntwort("Yoga"), "mobility");
  assert.equal(K.artAusAntwort("Mannschaftssport"), "team_sport");
  assert.equal(K.artAusAntwort("keine Ahnung"), null);
  assert.ok(K.kalenderTrainingMerken({}, "Training", "blabla").fehler);
});

test("Gefragt wird einmal je Titel, nicht für daevos eigene Einträge und nicht nach der Antwort", () => {
  frisch([TRAINING, { id: "t2", titel: "Training: Pull", von: ms("10:00"), bis: ms("11:00"), daevo: true }, { id: "t3", titel: "Denise Call", von: ms("14:30"), bis: ms("15:00") }]);
  const offen = K.kalenderTrainingOffen(store, ms("08:00"));
  assert.deepEqual(offen.map((o) => o.titel), ["Training"]);
  K.kalenderTrainingGefragtMerken(store, offen[0].schluessel);
  assert.equal(K.kalenderTrainingOffen(store, ms("08:00")).length, 0);
  // Mit Antwort gespeichert, auch ein späterer Termin gleichen Titels bleibt still.
  frisch([TRAINING]);
  const r = K.kalenderTrainingMerken(store.getSettings(), "Training", "Volleyball");
  store.setSettings(r.settings);
  assert.equal(K.kalenderTrainingOffen(store, ms("08:00")).length, 0);
  assert.equal(K.kalenderTrainingArt(store.getSettings(), "Training 19:00")?.name, "Volleyball");
});

test("Das Frage hat den Titel in Anführungszeichen und Antworten zum Antippen", () => {
  const f = K.kalenderTrainingFrage("Training");
  assert.match(f.text, /Im Kalender steht „Training“\. Was für ein Training ist das\?/);
  assert.ok(f.optionen.some((o) => o.text === "Volleyball"));
});

test("Ohne Antwort zählt der Termin wie bisher als freies Training neben dem Plan", () => {
  frisch([TRAINING]);
  const [g] = trainingHeute(store, TAG);
  assert.equal(g.art, "strength");
  assert.equal(g.uhrzeit, "20:00");
  assert.equal(g.minuten, 140);
});

test("Mit der Antwort Volleyball ist das Krafttraining nicht mehr der Kalendertermin, und es kollidiert", () => {
  frisch([TRAINING]);
  store.setSettings(K.kalenderTrainingMerken(store.getSettings(), "Training", "Volleyball").settings);
  const [g] = trainingHeute(store, TAG);
  assert.equal(g.art, "strength");
  assert.notEqual(g.minuten, 140, "nicht die 140 Minuten des Volleyballs");
  assert.equal(g.konflikt, "Volleyball");
});

test("Mit der Antwort Krafttraining bleibt es der Kalendertermin des Plans", () => {
  frisch([TRAINING]);
  store.setSettings(K.kalenderTrainingMerken(store.getSettings(), "Training", "Krafttraining").settings);
  const [g] = trainingHeute(store, TAG);
  assert.equal(g.minuten, 140);
  assert.equal(g.konflikt, undefined);
});

test("Die Aktion speichert, merkt es im Gedächtnis und sagt, was sie getan hat", async () => {
  frisch([TRAINING]);
  const text = await buildActions({}).kalenderTrainingMerken({ titel: "Training", antwort: "Volleyball" });
  assert.match(text, /Gemerkt: „Training“ im Kalender ist Volleyball, also Mannschaftssport/);
  assert.equal(store.getSettings().kalenderTraining.training.art, "team_sport");
  assert.ok(store.getMemories().some((m) => /Training.*Volleyball/.test(m.text)));
  const nein = await buildActions({}).kalenderTrainingMerken({ titel: "Training", antwort: "irgendwas" });
  assert.match(nein, /Noch nicht gespeichert/);
});

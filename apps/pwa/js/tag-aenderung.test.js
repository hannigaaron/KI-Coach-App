import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

const speicher = new Map();
globalThis.localStorage = {
  getItem: (k) => (speicher.has(k) ? speicher.get(k) : null),
  setItem: (k, v) => speicher.set(k, String(v)),
  removeItem: (k) => speicher.delete(k), clear: () => speicher.clear(),
  key: (i) => [...speicher.keys()][i] ?? null, get length() { return speicher.size; },
};
const { store, todayIso } = await import("./storage.js");
const A = await import("./assistant.js");
const T = await import("./tag-aenderung.js");

const morgen = () => { const d = new Date(`${todayIso()}T12:00:00`); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const profil = (tag) => ({
  name: "Test", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 10000,
  wakeTime: "07:00", sleepTime: "23:00",
  sessions: [{ type: "strength", minutes: 60, weekday: new Date(`${tag}T12:00:00`).getDay(), startsAt: "18:00" }],
});
const uhr = (ms) => new Date(ms).toTimeString().slice(0, 5);

beforeEach(() => { speicher.clear(); store.setProfile(profil(morgen())); });

test("Ein gelöschter Snack fehlt nur an diesem Tag, der Rest wird grösser, und er kommt zurück", () => {
  const tag = morgen();
  const vorher = A.tagesessenFuer(tag).mahlzeiten;
  assert.ok(vorher.some((m) => m.art === "snack"));
  const zurueck = T.essenWeglassen(tag, "snack");
  const danach = A.tagesessenFuer(tag).mahlzeiten;
  assert.ok(!danach.some((m) => m.art === "snack"));
  assert.equal(danach.length, vorher.length - 1);
  assert.ok(!A.tagesbriefingFuer("abend", Date.now(), tag).punkte.some((p) => p.mahlzeit === "snack"));
  const haupt = (l) => l.filter((m) => m.art !== "snack").reduce((s, m) => s + m.kcal, 0);
  assert.ok(haupt(danach) > haupt(vorher), "die Kalorien wandern zu den anderen Mahlzeiten");
  zurueck();
  assert.deepEqual(A.tagesessenFuer(tag).mahlzeiten.map((m) => m.art), vorher.map((m) => m.art));
});

test("Alle Mahlzeiten gelöscht: leer statt Absturz", () => {
  const tag = morgen();
  for (const art of ["fruehstueck", "mittagessen", "snack", "abendessen"]) T.essenWeglassen(tag, art);
  assert.deepEqual(A.tagesessenFuer(tag).mahlzeiten, []);
  T.wegZurueckholen(tag);
  assert.ok(A.tagesessenFuer(tag).mahlzeiten.length >= 3);
});

test("Eine verschobene Mahlzeit steht zu ihrer Zeit und zieht die anderen nicht mit", () => {
  const tag = morgen();
  const abend = A.tagesessenFuer(tag).mahlzeiten.find((m) => m.art === "abendessen").um;
  T.essenVerschieben(tag, "snack", "21:30");
  const danach = A.tagesessenFuer(tag).mahlzeiten;
  assert.equal(uhr(danach.find((m) => m.art === "snack").um), "21:30");
  assert.ok(danach.find((m) => m.art === "abendessen").um <= abend);
  assert.equal(T.essenVerschieben(tag, "snack", "quatsch"), null);
});

test("Verschieben gilt auch für eine selbst gewählte Mahlzeit", () => {
  const tag = morgen();
  A.essenWahlSetzen(tag, "snack", { name: "Banane", posten: [{ name: "Banane", quantity: "1", kcal: 105, proteinG: 1, fatG: 0, carbsG: 27 }] });
  T.essenVerschieben(tag, "snack", "15:45");
  const s = A.tagesessenFuer(tag).mahlzeiten.find((m) => m.art === "snack");
  assert.equal(s.gewaehlt.name, "Banane");
  assert.equal(uhr(s.um), "15:45");
  T.essenWeglassen(tag, "snack");
  assert.ok(!A.tagesessenFuer(tag).mahlzeiten.some((m) => m.art === "snack"));
});

test("Training verschieben und löschen gilt für einen Tag, der Wochenplan bleibt", () => {
  const tag = morgen();
  const training = () => A.tagesbriefingFuer("abend", Date.now(), tag).punkte.find((p) => p.art === "training");
  assert.equal(uhr(training().um), "18:00");
  T.trainingVerschieben(tag, "10:30");
  assert.equal(uhr(training().um), "10:30");
  const zurueck = T.trainingWeglassen(tag);
  assert.equal(training(), undefined);
  assert.equal(store.getProfile().sessions[0].startsAt, "18:00");
  zurueck();
  assert.equal(uhr(training().um), "10:30");
});

test("Leere Tage bleiben nicht im Speicher liegen", () => {
  const zurueck = T.essenWeglassen(morgen(), "snack");
  zurueck();
  assert.deepEqual(store.getSettings().tagAenderung, {});
});

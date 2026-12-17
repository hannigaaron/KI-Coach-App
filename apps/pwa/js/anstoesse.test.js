import test from "node:test";
import assert from "node:assert/strict";

/**
 * Anstöße: daevo meldet sich von selbst, selten. Erinnerung ans Eintragen an
 * drei Abenden der Woche, ein Anstoß zum Ziel nach drei Tagen ohne Training.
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
const { mitteilungsPlan, zielFuerPlan } = await import("./mitteilungen.js");

// Dienstag, 22. Dezember 2026.
const HEUTE = "2026-12-22";
const tagPlus = (t, n) => new Date(Date.parse(`${t}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

function frisch(settings = {}) {
  localStorage.clear();
  store.setProfile({ name: "A", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:00", sessions: [] });
  store.setSettings({ ...store.getSettings(), mitteilungenAlle: true, ...settings });
}

function training(tag) {
  const d = store.getDay(tag);
  d.trainings = [{ id: `t${tag}`, name: "Push", at: "17:00", minutes: 60 }];
  store.setDay(tag, d);
}

test("Erinnerung ans Eintragen kommt an drei Abenden der Woche, mit Knöpfen zum Essen", () => {
  frisch();
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "12:00" } });
  const tage = plan.filter((m) => m.art === "erfassen").map((m) => m.tag);
  // Di 22., Do 24., Sa 26.
  assert.deepEqual(tage, ["2026-12-22", "2026-12-24", "2026-12-26"]);
  const m = plan.find((x) => x.art === "erfassen");
  assert.equal(m.uhrzeit, "20:00");
  assert.equal(m.kategorie, "essen");
  assert.doesNotMatch(m.text, /vergessen|nicht eingetragen|fehlt/i);
});

test("Erinnerung ans Eintragen entfällt heute, wenn schon drei Mahlzeiten dastehen, und mit Impulse aus", () => {
  frisch();
  const d = store.getDay(HEUTE);
  d.meals = ["08:00", "12:30", "15:00"].map((at, i) => ({ id: `m${i}`, text: "x", at, source: "hand", entries: [{ name: "Reis", quantity: "100 g", kcal: 130, proteinG: 3, fatG: 0, carbsG: 28 }], feeling: null }));
  store.setDay(HEUTE, d);
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "12:00" } });
  assert.ok(!plan.some((m) => m.art === "erfassen" && m.tag === HEUTE));
  frisch({ mitteilungenAus: { impulse: true } });
  assert.ok(!mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "12:00" } }).some((m) => m.art === "erfassen"));
});

test("Ziel: nach drei Tagen ohne Training, mit dem eigenen Warum, nie die Zahl der Tage", () => {
  frisch();
  training(tagPlus(HEUTE, -8));
  store.setMemories([{ id: "w", text: "Das Ziel ist wichtig, weil: Ich will meiner Familie helfen können und fit bleiben.", kind: "ziel", weight: 5, tags: ["motivation"], at: new Date().toISOString() }]);
  const z = zielFuerPlan(store, HEUTE, "12:00");
  assert.equal(z.tag, HEUTE);
  assert.match(z.text, /Ich will meiner Familie helfen/);
  assert.doesNotMatch(z.text, /\b3\b|drei Tage/);
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "12:00" }, ziel: z });
  const m = plan.find((x) => x.art === "ziel");
  assert.equal(m.uhrzeit, "18:45");
});

test("Ziel: ohne eigenes Warum der allgemeine Satz, nach 18:45 erst morgen", () => {
  frisch();
  training(tagPlus(HEUTE, -8));
  const z = zielFuerPlan(store, HEUTE, "19:30");
  assert.equal(z.tag, tagPlus(HEUTE, 1));
  assert.match(z.text, /Vergiss nicht, warum du angefangen hast/);
});

test("Ziel: höchstens einmal in sieben Tagen, und nicht, wenn trainiert wurde", () => {
  frisch();
  training(tagPlus(HEUTE, -8));
  assert.ok(zielFuerPlan(store, HEUTE, "12:00"));
  // Zugestellt, am nächsten Tag und drei Tage später kommt nichts Neues.
  assert.equal(zielFuerPlan(store, tagPlus(HEUTE, 1), "07:00"), null);
  assert.equal(zielFuerPlan(store, tagPlus(HEUTE, 4), "07:00"), null);
  // Nach sieben Tagen ohne Training wieder.
  assert.ok(zielFuerPlan(store, tagPlus(HEUTE, 8), "07:00"));
  // Wer trainiert hat, bekommt nichts.
  frisch();
  training(tagPlus(HEUTE, -8));
  training(tagPlus(HEUTE, -2));
  assert.equal(zielFuerPlan(store, HEUTE, "12:00"), null);
});

test("Ziel: ohne ein Training in den letzten 60 Tagen kommt nichts, geplantes entfällt nach dem Training", () => {
  frisch();
  assert.equal(zielFuerPlan(store, HEUTE, "12:00"), null);
  training(tagPlus(HEUTE, -8));
  assert.ok(zielFuerPlan(store, HEUTE, "12:00"));
  training(HEUTE);
  assert.equal(zielFuerPlan(store, HEUTE, "13:00"), null);
  assert.equal(store.getSettings().zielGeplant, null);
});

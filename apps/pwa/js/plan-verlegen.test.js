/** Eine Einheit des Plans auf einen anderen Tag legen, und wer davon weiss. */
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
const T = await import("./tag-aenderung.js");
const { geplantAm } = await import("./vorhaben.js");
const A = await import("./assistant.js");

// Montag, 4. Januar 2027. Krafttage Montag, Mittwoch, Freitag.
const MO = "2027-01-04", DI = "2027-01-05", MI = "2027-01-06", DO = "2027-01-07", FR = "2027-01-08", SA = "2027-01-09", MO2 = "2027-01-11";
const kraft = (weekday, startsAt = "18:00") => ({ type: "strength", minutes: 60, weekday, startsAt });
const einheit = (titel, tage) => ({ titel, fokus: titel, dauerMin: 48, positionen: [], ...(tage ? { tage } : {}) });
const PROFIL = { name: "Test", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 10000, wakeTime: "07:00", sleepTime: "23:00" };

const frisch = (einheiten, sessions = [kraft(1), kraft(3, "17:00"), kraft(5)]) => {
  speicher.clear();
  store.setProfile({ ...PROFIL, sessions });
  store.setSettings({ ...store.getSettings(), plan: { einheiten }, trainingslog: [] });
};
const dran = (tag, heute = MO) => geplantAm(store.getSettings(), store.getProfile(), tag, heute)?.titel ?? null;
const reihe = (heute = MO) => [MO, DI, MI, DO, FR, SA, MO2].map((t) => dran(t, heute) ?? "-").join(" ");

beforeEach(() => frisch([einheit("A"), einheit("B"), einheit("C")]));

test("Ohne Wochentage: verschoben liegt fest, die Reihe überspringt es einmal", () => {
  assert.equal(reihe(), "A - B - C - A");
  const zurueck = T.planEinheitLegen({ titel: "B", von: MI, nach: SA, heute: MO });
  assert.equal(reihe(), "A - - - C B A");
  assert.equal(T.planEinheitHin(MI), SA);
  zurueck();
  assert.equal(reihe(), "A - B - C - A");
});

test("Verpasst und auf später gelegt: die Tage dazwischen gehen weiter", () => {
  T.planEinheitLegen({ titel: "A", von: MO, nach: DO, heute: DI });
  assert.equal(dran(MO, DI), null);
  assert.equal(dran(MI, DI), "B");
  assert.equal(dran(DO, DI), "A");
  assert.equal(dran(FR, DI), "C");
});

test("Auf einen belegten Tag: die zwei tauschen, zurückgetauscht ist alles wie vorher", () => {
  T.planEinheitLegen({ titel: "A", von: MO, nach: MI, dort: "B", heute: MO });
  assert.equal(reihe(), "B - A - C - A");
  T.planEinheitLegen({ titel: "A", von: MI, nach: MO, dort: "B", heute: MO });
  assert.equal(reihe(), "A - B - C - A");
  assert.deepEqual(store.getSettings().tagAenderung, {});
});

test("Duplizieren lässt den alten Tag stehen, Entfernen nimmt nur die Kopie", () => {
  T.planEinheitLegen({ titel: "A", von: MO, nach: DI, kopie: true, heute: MO });
  assert.equal(reihe(), "A A B - C - A");
  T.planEinheitWeg(DI);
  assert.equal(reihe(), "A - B - C - A");
  T.planEinheitWeg(MI);
  assert.equal(dran(MI), null);
  T.planEinheitZurueck(MI);
  assert.equal(dran(MI), "B");
});

test("Mit festen Wochentagen, weitergeschoben und zurückgeholt", () => {
  frisch([einheit("A", [1]), einheit("B", [3]), einheit("C", [5])]);
  T.planEinheitLegen({ titel: "B", von: MI, nach: DO, heute: MO });
  T.planEinheitLegen({ titel: "B", von: DO, nach: SA, heute: MO });
  assert.equal(reihe(), "A - - - C B A");
  T.planEinheitZurueck(MI);
  assert.equal(reihe(), "A - B - C - A");
});

test("Volleyball am selben Tag bleibt, die Uhrzeit kommt vom alten Tag", () => {
  frisch([einheit("A"), einheit("B")], [kraft(1), kraft(3, "17:00"), { type: "team_sport", minutes: 120, weekday: 4, startsAt: "20:00" }]);
  T.planEinheitLegen({ titel: "B", von: MI, nach: DO, minuten: 48, heute: MO });
  const s = store.getProfile().sessions;
  assert.deepEqual(T.sessionsAm(s, MI), []);
  assert.deepEqual(T.sessionsAm(s, DO).map((x) => [x.type, x.startsAt, x.minutes]), [["team_sport", "20:00", 120], ["strength", "17:00", 48]]);
  // Volleyball gestrichen nimmt das Krafttraining an anderen Tagen nicht mit.
  T.trainingWeglassen(DO);
  assert.equal(dran(DO), null);
});

test("Ohne bekannte Uhrzeit wird keine erfunden", () => {
  frisch([einheit("A", [1])], []);
  T.planEinheitLegen({ titel: "A", von: MO, nach: DI, heute: MO });
  assert.equal(dran(DI), "A");
  assert.deepEqual(T.sessionsAm([], DI), []);
});

test("Briefing und Coach nennen das Training am neuen Tag", async () => {
  const plus = (n) => { const d = new Date(`${todayIso()}T12:00:00`); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const wt = (t) => new Date(`${t}T12:00:00`).getDay();
  frisch([einheit("A", [wt(plus(1))])], [kraft(wt(plus(1)))]);
  const am = (t) => A.tagesbriefingFuer("abend", Date.now(), t).punkte.some((p) => /training/i.test(p.titel || ""));
  assert.deepEqual([am(plus(1)), am(plus(2))], [true, false]);
  T.planEinheitLegen({ titel: "A", von: plus(1), nach: plus(2), heute: todayIso() });
  assert.deepEqual([am(plus(1)), am(plus(2))], [false, true]);
  assert.ok(A.dayNumbers(plus(2)).trainingMinutes > 0);
  assert.equal(A.dayNumbers(plus(1)).trainingMinutes, 0);
});

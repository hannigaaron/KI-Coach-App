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
// Diese Tests prüfen den Plan selbst. Ohne Wahl kommen nur selbst angestossene
// Mitteilungen, deshalb gilt hier "Alle Erinnerungen", wo ein Test nichts anderes setzt.
{
  const leeren = localStorage.clear.bind(localStorage);
  localStorage.clear = () => { leeren(); store.setSettings({ ...store.getSettings(), mitteilungenAlle: true }); };
  store.setSettings({ ...store.getSettings(), mitteilungenAlle: true });
}
const { mitteilungsPlan } = await import("./mitteilungen.js");

const HEUTE = "2026-11-23";
const profil = (wakeTime, sleepTime) => ({ name: "A", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime, sleepTime, sessions: [] });

test("Impulse kommen nur in der Wachzeit des Tages", () => {
  localStorage.clear();
  // Wer um 11 aufsteht, braucht um 9 keinen Eiweiss Impuls.
  store.setProfile(profil("11:00", "23:59"));
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "05:00" } });
  const frueh = plan.filter((m) => m.art !== "eigene" && m.uhrzeit < "11:00");
  assert.deepEqual(frueh.map((m) => m.uhrzeit), []);
  assert.ok(plan.some((m) => m.uhrzeit >= "11:00"));
});

test("nach der Schlafenszeit kommt nichts, eine eigene Erinnerung aber schon", () => {
  localStorage.clear();
  store.setProfile(profil("06:30", "20:30"));
  store.setSettings({ ...store.getSettings(), eigeneErinnerungen: [{ id: "t1", text: "Tablette", uhrzeit: "22:00", tage: [] }] });
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "05:00" } });
  const spaet = plan.filter((m) => m.tag === HEUTE && m.uhrzeit > "20:30");
  assert.deepEqual(spaet.map((m) => m.art), ["eigene"]);
});

test("Abendblick nennt Termine nur, wenn er bald kommt", () => {
  localStorage.clear();
  store.setProfile(profil("06:30", "23:00"));
  const v = [{ tag: HEUTE, uhrzeit: "20:00", titel: "Morgen: 3 Termine", text: "Der erste um 14:00." }];
  const bald = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "18:00" }, vorausblicke: v }).find((m) => m.art === "vorausblick");
  assert.equal(bald.text, "Der erste um 14:00.");
  const fern = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "09:00" }, vorausblicke: v }).find((m) => m.art === "vorausblick");
  assert.ok(!/14:00/.test(fern.text));
  assert.equal(fern.titel, "Dein Blick auf morgen");
});

test("höchstens sechs am Tag, mit Abstand, eigene Erinnerungen und Nachfrage bleiben", () => {
  localStorage.clear();
  store.setProfile({ ...profil("06:30", "23:00"), sessions: [{ type: "strength", minutes: 60, weekday: 1, startsAt: "17:00" }] });
  // Alles ist freigeschaltet: so viele Mitteilungen wie nur möglich.
  store.setSettings({ ...store.getSettings(), mitteilungenAlle: true,
    eigeneErinnerungen: [{ id: "t1", text: "Tablette", uhrzeit: "18:05", tage: [] }] });
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "05:00" } });
  for (let i = 0; i < 7; i++) {
    const d = new Date(`${HEUTE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + i);
    const tag = d.toISOString().slice(0, 10);
    const tagPlan = plan.filter((m) => m.tag === tag);
    const gezaehlt = tagPlan.filter((m) => m.art !== "eigene" && m.art !== "nachfrage");
    assert.ok(gezaehlt.length <= 6, `${tag}: ${gezaehlt.length} Mitteilungen`);
    const zeiten = tagPlan.map((m) => Number(m.uhrzeit.slice(0, 2)) * 60 + Number(m.uhrzeit.slice(3))).sort((a, b) => a - b);
    for (let k = 1; k < zeiten.length; k++) assert.ok(zeiten[k] - zeiten[k - 1] >= 25, `${tag}: ${tagPlan.map((m) => `${m.uhrzeit} ${m.art}`).join(", ")}`);
  }
  assert.ok(plan.some((m) => m.art === "eigene"));
});

test("Trainingslücke: einmal geplant, nicht an Folgetagen wiederholt, nicht bei Krankheit", async () => {
  const { lueckeFuerPlan } = await import("./mitteilungen.js");
  const tag = (n) => { const d = new Date(`${HEUTE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  localStorage.clear();
  store.setProfile({ ...profil("06:30", "23:00"), sessions: [{ type: "strength", minutes: 60, weekday: 1, startsAt: "17:00" }, { type: "strength", minutes: 60, weekday: 3, startsAt: "17:00" }] });
  store.setDay(tag(-5), { ...store.getDay(tag(-5)), trainings: [{ type: "strength", minutes: 60, name: "Kraft" }] });
  // Morgens geplant: heute um 18 Uhr.
  const a = lueckeFuerPlan(store, HEUTE, "08:00");
  assert.equal(a?.tag, HEUTE);
  // Nach 18 Uhr geöffnet: zugestellt, nicht noch einmal für morgen.
  assert.equal(lueckeFuerPlan(store, HEUTE, "18:30"), null);
  assert.equal(lueckeFuerPlan(store, tag(1), "09:00"), null);
  assert.equal(lueckeFuerPlan(store, tag(2), "09:00"), null);

  // Krank: nichts, auch nicht mit frischem Speicher.
  localStorage.clear();
  store.setProfile({ ...profil("06:30", "23:00"), sessions: [{ type: "strength", minutes: 60, weekday: 1, startsAt: "17:00" }] });
  store.setDay(tag(-5), { ...store.getDay(tag(-5)), trainings: [{ type: "strength", minutes: 60, name: "Kraft" }] });
  store.setDay(HEUTE, { ...store.getDay(HEUTE), checkins: [{ kind: "morning", morgen: {}, trainingGestrichen: true }] });
  assert.equal(lueckeFuerPlan(store, HEUTE, "08:00"), null);
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "05:00" } });
  const heute = plan.filter((m) => m.tag === HEUTE).map((m) => m.art);
  for (const art of ["luecke", "shake", "energie", "stress", "pause"]) assert.ok(!heute.includes(art), `${art} an einem Ruhetag`);
});

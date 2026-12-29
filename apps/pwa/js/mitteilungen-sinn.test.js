import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

/**
 * Keine Mitteilung fragt nach etwas, das in daevo schon steht oder gleich
 * ansteht. Anlass: Krafttraining in daevo und auf der Uhr geführt, beides
 * gespeichert, danach "Willst du deine Übungen und Gewichte eintragen?".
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
const { erledigtHeute, lueckeFuerPlan, mitteilungsPlan, mitteilungenPlanen, zielFuerPlan } = await import("./mitteilungen.js");
const { trainingStand, uebungenSchonDa } = await import("./training-stand.js");
const { nachfrageFaellig } = await import("./morgen.js");

const DI = "2026-12-22", MI = "2026-12-23";
const plus = (t, n) => new Date(Date.parse(`${t}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const ms = (tag, uhr) => new Date(`${tag}T${uhr}:00`).getTime();

function frisch(settings = {}, profil = {}) {
  localStorage.clear();
  store.setProfile({ name: "A", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:00", sessions: [], ...profil });
  store.setSettings({ ...store.getSettings(), mitteilungenAlle: true, ...settings });
}
const tagSetzen = (tag, teil) => store.setDay(tag, { ...store.getDay(tag), ...teil });
const plan = (tag, uhrzeit, mehr = {}) => mitteilungsPlan({ store, jetzt: { tag, uhrzeit }, ...mehr });
const amTag = (p, tag, art) => p.filter((m) => m.tag === tag && m.art === art);
const essen = (at, kcal, proteinG) => ({ id: at, text: "x", at, source: "hand", entries: [{ name: "x", quantity: "1", kcal, proteinG, fatG: 0, carbsG: 0 }], feeling: null });

test("der native Teil erfährt das laufende und das gespeicherte Training", () => {
  frisch({ trainingEntwurf: { datum: DI, start: new Date(ms(DI, "17:00")).toISOString(), uebungen: [] } });
  let s = trainingStand(store, DI);
  assert.equal(s.laeuftSeit, ms(DI, "17:00"));
  assert.equal(s.saetze, true);
  store.setSettings({ ...store.getSettings(), trainingEntwurf: null, trainingslog: [{ datum: DI, uebung: "a", einheit: "Push", saetze: [] }] });
  tagSetzen(DI, { trainings: [{ id: "t", type: "strength", at: "17:00", minutes: 62 }, { id: "o", type: "cardio", at: "", minutes: 20 }] });
  s = trainingStand(store, DI);
  assert.equal(s.laeuftSeit, 0);
  assert.deepEqual(s.fenster, [{ von: ms(DI, "17:00"), bis: ms(DI, "18:02") }]);
  assert.equal(s.saetze, true);
  assert.equal(trainingStand(store, MI).saetze, false);
});

test("ein Rückblick auf ein altes Training gilt nicht als laufendes", () => {
  frisch({ trainingEntwurf: { rueckblick: true, datum: DI, start: null, uebungen: [] } });
  assert.equal(trainingStand(store, DI).laeuftSeit, 0);
  assert.equal(uebungenSchonDa(store, DI), false);
});

test("der Stand geht vor dem Plan raus, und eine ältere iPhone App plant trotzdem", async () => {
  frisch({ mitteilungenGefragt: true });
  const rufe = [];
  await mitteilungenPlanen({ aufruf: async (_p, m) => { rufe.push(m); if (m === "stand") throw new Error("kennt es nicht"); }, store, jetzt: { tag: DI, uhrzeit: "12:00" } });
  assert.deepEqual(rufe, ["stand", "planen"]);
});

test("Swift und Web benutzen dieselben Namen im Stand", () => {
  const swift = readFileSync(new URL("../../ios/ios/App/App/MitteilungenPlugin.swift", import.meta.url), "utf8");
  frisch();
  for (const k of Object.keys(trainingStand(store, DI))) assert.ok(swift.includes(`"${k}"`), k);
});

test("abgehakte Supplements fehlen in der Erinnerung von heute, morgen kommen sie wieder", () => {
  frisch({ supplements: [{ id: "m", name: "Magnesium", dosis: "200 mg", zeit: "21:30", erinnern: true }, { id: "g", name: "Glycin", dosis: "3 g", zeit: "21:30", erinnern: true }], supplementsGenommen: { [DI]: ["m"] } });
  let p = plan(DI, "12:00");
  assert.equal(amTag(p, DI, "supplements")[0].text, "Glycin 3 g");
  assert.match(amTag(p, MI, "supplements")[0].text, /Magnesium/);
  store.setSettings({ ...store.getSettings(), supplementsGenommen: { [DI]: ["m", "g"] } });
  p = plan(DI, "12:00");
  assert.equal(amTag(p, DI, "supplements").length, 0);
});

test("wer sein Protein fast hat, wird nicht nach einem Shake gefragt", () => {
  frisch();
  tagSetzen(DI, { meals: [essen("09:30", 900, 30)] });
  assert.equal(amTag(plan(DI, "12:00"), DI, "shake").length, 1);
  tagSetzen(DI, { meals: [essen("09:30", 1200, 130)] });
  assert.equal(amTag(plan(DI, "12:00"), DI, "shake").length, 0);
});

test("wer sein Kalorienziel fast hat, wird abends nicht gefragt, ob alles eingetragen ist", () => {
  frisch();
  tagSetzen(DI, { meals: [essen("09:30", 1500, 80), essen("14:00", 2200, 90)] });
  assert.equal(amTag(plan(DI, "15:00"), DI, "erfassen").length, 0);
});

test("mittwochs fragt nur der Zwischencheck nach dem Stress, auch über den Worker", () => {
  frisch();
  const p = plan(MI, "12:00");
  assert.equal(amTag(p, MI, "wochencheck").length, 1);
  assert.equal(amTag(p, MI, "stress").length, 0);
  assert.ok(erledigtHeute(store, MI).arten.includes("stress"));
  frisch({ mitteilungenAus: { wochencheck: true, rueckblick: true, morgen: true } });
  assert.equal(amTag(plan(MI, "12:00"), MI, "stress").length, 1);
});

test("während eines Trainings in daevo wartet die Frage bis danach", () => {
  frisch({ mitteilungenAus: { morgen: true, runterfahren: true }, trainingEntwurf: { datum: DI, start: new Date(ms(DI, "17:30")).toISOString(), uebungen: [] } });
  const [m] = amTag(plan(DI, "17:40"), DI, "stress");
  assert.ok(m.uhrzeit >= "19:10", m.uhrzeit);
});

test("keine Frage nach der Lücke und kein Anstoß, wenn abends noch Training ansteht", () => {
  const alt = () => tagSetzen(plus(DI, -8), { trainings: [{ id: "a", type: "strength", at: "17:00", minutes: 60 }] });
  const anderer = { sessions: [{ weekday: 4, startsAt: "20:00", minutes: 120, type: "team_sport" }] };
  frisch({}, anderer); alt();
  assert.ok(lueckeFuerPlan(store, DI, "12:00"));
  frisch({}, anderer); alt();
  assert.ok(zielFuerPlan(store, DI, "12:00"));
  frisch({}, { sessions: [{ weekday: 2, startsAt: "20:00", minutes: 120, type: "team_sport" }] }); alt();
  assert.equal(lueckeFuerPlan(store, DI, "12:00"), null);
  assert.equal(store.getSettings().lueckeGefragt ?? null, null);
  assert.equal(zielFuerPlan(store, DI, "12:00"), null);
  assert.equal(store.getSettings().zielAm ?? null, null);
});

test("die Nachfrage am Mittag entfällt nach dem Training und verspricht keins, das nicht geplant ist", () => {
  frisch();
  tagSetzen(DI, { checkins: [{ kind: "morning", at: "07:30", morgen: { schlaf: 2, erholt: 2, stress: 3, gesund: 1 } }] });
  const [m] = amTag(plan(DI, "09:00"), DI, "nachfrage");
  assert.doesNotMatch(m.text, /Training/);
  assert.equal(nachfrageFaellig(store, { tag: DI, uhrzeit: "14:00" }), true);
  tagSetzen(DI, { trainings: [{ id: "t", type: "strength", at: "10:00", minutes: 60 }] });
  assert.equal(amTag(plan(DI, "11:30"), DI, "nachfrage").length, 0);
  assert.equal(nachfrageFaellig(store, { tag: DI, uhrzeit: "14:00" }), false);
});

test("wer schon im Bett liegt, bekommt den Abend nicht mehr", () => {
  frisch({ abend: { [DI]: { erledigt: [], zuBett: "20:50" } } });
  assert.equal(amTag(plan(DI, "20:55"), DI, "runterfahren").length, 0);
});

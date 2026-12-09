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
// Mitteilungen, deshalb gilt hier "Alle Erinnerungen": der Test ruft setProfile
// auf, bevor er den Plan liest. Tests, die auf leeren Speicher prüfen, rufen es nicht.
{
  const profilSetzen = store.setProfile.bind(store);
  store.setProfile = (p) => { profilSetzen(p); store.setSettings({ ...store.getSettings(), mitteilungenAlle: true }); };
}
const { healthEinfangen, healthkitAbgleichen, healthkitSchreiben, workoutsSchreiben } = await import("./healthkit.js");
const { brauchtWiederherstellung, schnappschuss } = await import("./nativ.js");

const HEUTE = "2026-10-19";

function frisch() {
  localStorage.clear();
  store.setProfile({ name: "A", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:00", sessions: [] });
}

test("Tageswerte aus HealthKit landen in den Tagen, nach denselben Regeln wie der Export", () => {
  frisch();
  const b = healthkitSchreiben({ tage: [{ tag: "2026-10-18", schritte: 11840, schlafMinuten: 465, ruhepuls: 54, hrv: 62, aktivKcal: 640 }] }, { store, heute: HEUTE });
  assert.equal(b.schritte, 1);
  const d = store.getDay("2026-10-18");
  assert.equal(d.steps, 11840);
  assert.equal(d.gesundheit.schlafMinuten, 465);
  assert.ok(store.getSettings().healthNativ);
});

test("ein Workout aus Apple Fitness wird ein Training, beim zweiten Lesen nicht noch einmal", () => {
  frisch();
  const w = [{ id: "A1", tag: "2026-10-18", uhrzeit: "17:30", minuten: 52, art: "strength" }];
  assert.equal(workoutsSchreiben(w, { store, heute: HEUTE }), 1);
  assert.equal(workoutsSchreiben(w, { store, heute: HEUTE }), 0);
  const t = store.getDay("2026-10-18").trainings;
  assert.equal(t.length, 1);
  assert.equal(t[0].minutes, 52);
});

test("was der Nutzer selbst eingetragen hat, wird nicht durch die Uhr verdoppelt", () => {
  frisch();
  store.addTraining("2026-10-18", { id: "x", type: "strength", minutes: 60, at: "17:45", note: "" });
  const w = [
    { id: "A1", tag: "2026-10-18", uhrzeit: "17:30", minuten: 52, art: "strength" },
    { id: "A2", tag: "2026-10-18", uhrzeit: "20:00", minuten: 120, art: "team_sport" },
  ];
  assert.equal(workoutsSchreiben(w, { store, heute: HEUTE }), 1);
  assert.equal(store.getDay("2026-10-18").trainings.length, 2);
});

test("Kurze Aufzeichnungen und Tage in der Zukunft fallen weg", () => {
  frisch();
  const w = [
    { id: "B1", tag: "2026-10-18", uhrzeit: "08:00", minuten: 3, art: "cardio" },
    { id: "B2", tag: "2026-10-20", uhrzeit: "08:00", minuten: 40, art: "cardio" },
  ];
  assert.equal(workoutsSchreiben(w, { store, heute: HEUTE }), 0);
});

test("der erste Abgleich fragt nach der Erlaubnis und liest zwei Jahre, danach zwei Wochen", async () => {
  frisch();
  const aufrufe = [];
  const aufruf = async (plugin, methode, daten) => { aufrufe.push([methode, daten?.tage]); return { tage: [{ tag: "2026-10-18", schritte: 9000 }], workouts: [] }; };
  await healthkitAbgleichen({ aufruf, store, heute: HEUTE });
  await healthkitAbgleichen({ aufruf, store, heute: HEUTE });
  assert.deepEqual(aufrufe, [["berechtigen", undefined], ["lesen", 730], ["lesen", 14]]);
});

test("die Kopie kommt nur zurück, wenn der Speicher der Web Ansicht wirklich leer ist", () => {
  localStorage.clear();
  localStorage.setItem("daevo.v1.migrated", "1");
  const kopie = { "daevo.v1.profile": "{}", "daevo.v1.migrated": "1" };
  assert.equal(brauchtWiederherstellung(localStorage, kopie), true);
  localStorage.setItem("daevo.v1.profile", "{}");
  assert.equal(brauchtWiederherstellung(localStorage, kopie), false);
  assert.equal(brauchtWiederherstellung(localStorage, null), false);
  localStorage.setItem("fremd", "x");
  assert.deepEqual(Object.keys(schnappschuss(localStorage)).sort(), ["daevo.v1.migrated", "daevo.v1.profile"]);
});

test("der Plan der Mitteilungen: Impulse, Runterfahren zur eigenen Schlafenszeit, nichts aus der Vergangenheit", async () => {
  frisch();
  const { mitteilungsPlan, MAX_GEPLANT } = await import("./mitteilungen.js");
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "12:00" } });
  assert.ok(plan.length <= MAX_GEPLANT);
  const heute = plan.filter((m) => m.tag === HEUTE);
  assert.ok(heute.every((m) => m.uhrzeit > "12:00"), "nichts vor jetzt");
  const runter = plan.find((m) => m.art === "runterfahren" && m.tag === HEUTE);
  assert.equal(runter.uhrzeit, "21:30", "90 Minuten vor 23:00");
  assert.match(runter.text, /Handy weg/);
  assert.ok(plan.some((m) => m.tag > HEUTE && m.art === "protein"));
});

test("die Lücke steht mit Antwortknöpfen im Plan und geht vor, wenn gekürzt wird", async () => {
  frisch();
  const { mitteilungsPlan } = await import("./mitteilungen.js");
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "19:00" }, luecke: { titel: "5 Tage ohne Training", text: "Was ist dazwischen gekommen?" } });
  const l = plan.find((m) => m.art === "luecke");
  assert.equal(l.tag, "2026-10-20", "nach 18 Uhr erst morgen");
  assert.equal(l.kategorie, "luecke");
});

test("wer selbst ausgeschaltet hat, bekommt nichts geplant", async () => {
  frisch();
  store.setSettings({ ...store.getSettings(), mitteilungenAus: { impulse: true, runterfahren: true, morgen: true, rueckblick: true, wochencheck: true } });
  const { mitteilungsPlan } = await import("./mitteilungen.js");
  assert.equal(mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "06:00" } }).length, 0);
});

test("eigene Erinnerungen: feste Uhrzeit, vor dem Schlafen, und sie gehen beim Kürzen vor", async () => {
  frisch();
  const { mitteilungsPlan, MAX_GEPLANT } = await import("./mitteilungen.js");
  store.setSettings({ ...store.getSettings(), eigeneErinnerungen: [
    { id: "tab", text: "Schilddrüsentablette", uhrzeit: "07:30", tage: [1, 2, 3, 4, 5] },
    { id: "sup", text: "Abendliche Supplemente", bezug: "schlafen", versatz: -60, tage: [] },
  ] });
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "06:00" } });
  const sup = plan.filter((m) => m.id.startsWith("eigene-sup-"));
  assert.equal(sup.length, 7);
  assert.ok(sup.every((m) => m.uhrzeit === "22:00" && m.text === "Abendliche Supplemente"), "eine Stunde vor 23:00");
  const tab = plan.filter((m) => m.id.startsWith("eigene-tab-"));
  assert.equal(tab.length, 5, "nur werktags");

  // Sechs tägliche Erinnerungen ergeben 42, dazu die Impulse: dann wird
  // gekürzt, und keine eigene darf dabei verloren gehen.
  store.setSettings({ ...store.getSettings(), eigeneErinnerungen: Array.from({ length: 6 }, (_, i) =>
    ({ id: `e${i}`, text: `Punkt ${i}`, uhrzeit: `0${i + 1}:15`, tage: [] })) });
  const voll = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "00:00" } });
  assert.equal(voll.length, MAX_GEPLANT);
  assert.equal(voll.filter((m) => m.art === "eigene").length, 42);
});

test("vor dem Schlafen folgt der Schlafenszeit des Tages, auch aus einem SLEEP Eintrag im Kalender", async () => {
  frisch();
  const { mitteilungsPlan } = await import("./mitteilungen.js");
  const ms = (tag, hhmm) => new Date(`${tag}T${hhmm}:00`).getTime();
  store.setSettings({ ...store.getSettings(), eigeneErinnerungen: [{ id: "sup", text: "Schlaf Supplements", bezug: "schlafen", versatz: -60, tage: [] }] });
  store.setKalender({ termine: [
    { uid: "s1", titel: "SLEEP", ort: "", von: ms(HEUTE, "23:45"), bis: ms("2026-10-20", "07:00"), ganztags: false },
    // Nach Mitternacht gehört die Nacht noch zum Abend davor.
    { uid: "s2", titel: "Sleep", ort: "", von: ms("2026-10-21", "00:30"), bis: ms("2026-10-21", "08:00"), ganztags: false },
    { uid: "k1", titel: "Kunde Müller", ort: "", von: ms("2026-10-21", "20:00"), bis: ms("2026-10-21", "21:00"), ganztags: false },
  ] });
  // Eine Ausnahme, die für genau diesen Tag gesagt wurde, schlägt den Kalender.
  store.setProfile({ ...store.getProfile(), tagesausnahmen: { "2026-10-22": { sleepTime: "21:30" } } });
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "06:00" } });
  const zeit = (tag) => plan.find((m) => m.id === `eigene-sup-${tag}`)?.uhrzeit;
  assert.equal(zeit(HEUTE), "22:45", "SLEEP um 23:45");
  assert.equal(zeit("2026-10-20"), "23:30", "SLEEP um 00:30 in der Nacht danach");
  assert.equal(zeit("2026-10-21"), "22:00", "ohne Eintrag die Schlafenszeit aus dem Profil");
  assert.equal(zeit("2026-10-22"), "20:30", "die Ausnahme des Tages");
  assert.equal(plan.find((m) => m.id === `runterfahren-${HEUTE}`).uhrzeit, "22:15", "Abendroutine 90 Minuten vor 23:45");
});

test("die Schlafenszeit je Wochentag aus daevo geht dem Kalender vor", async () => {
  frisch();
  const { mitteilungsPlan } = await import("./mitteilungen.js");
  const ms = (tag, hhmm) => new Date(`${tag}T${hhmm}:00`).getTime();
  store.setSettings({ ...store.getSettings(), eigeneErinnerungen: [{ id: "sup", text: "Schlaf Supplements", bezug: "schlafen", versatz: -60, tage: [] }] });
  store.setKalender({ termine: [{ uid: "s1", titel: "SLEEP", ort: "", von: ms(HEUTE, "23:45"), bis: ms("2026-10-20", "07:00"), ganztags: false }] });
  // 2026-10-19 ist ein Montag.
  store.setProfile({ ...store.getProfile(), randModus: "wochentag", wochenraender: { "1": { sleepTime: "22:30" }, "2": { sleepTime: "00:15" } } });
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "06:00" } });
  const zeit = (tag) => plan.find((m) => m.id === `eigene-sup-${tag}`)?.uhrzeit;
  assert.equal(zeit(HEUTE), "21:30", "Montag laut daevo 22:30, der Kalender zählt nicht");
  assert.equal(zeit("2026-10-20"), "23:15", "Dienstag laut daevo 00:15");
  assert.equal(zeit("2026-10-21"), "22:00", "Mittwoch ohne Eintrag: Schnitt 23:00");
});

/* ---------- Ernährung aus Apple Health ---------- */

const { ernaehrungSchreiben, nahrungZusammenlegen, NAHRUNG_GLEICH_MINUTEN } = await import("./healthkit.js");
const wert = (feld, w, extra = {}) => ({ id: `${feld}${Math.random()}`, feld, wert: w, tag: "2026-10-18", uhrzeit: "12:30", quelle: "YAZIO", ...extra });

test("Einzelne Nährwerte werden zu einer Mahlzeit, je App und Minute", () => {
  const m = nahrungZusammenlegen([
    wert("kcal", 640), wert("proteinG", 42), wert("fatG", 18), wert("carbsG", 72),
    wert("kcal", 120, { uhrzeit: "16:00" }),
    wert("kcal", 300, { quelle: "MyFitnessPal" }),
  ]);
  assert.equal(m.length, 3);
  const mittag = m.find((x) => x.quelle === "YAZIO" && x.uhrzeit === "12:30");
  assert.deepEqual([mittag.kcal, mittag.proteinG, mittag.fatG, mittag.carbsG], [640, 42, 18, 72]);
});

test("Eine Mahlzeit als Korrelation gehört zusammen und trägt ihren Namen", () => {
  const m = nahrungZusammenlegen([
    wert("kcal", 400, { mahlzeit: "A", name: "Haferflocken", uhrzeit: "08:00" }),
    wert("proteinG", 20, { mahlzeit: "A", uhrzeit: "08:01" }),
  ]);
  assert.equal(m.length, 1);
  assert.equal(m[0].name, "Haferflocken");
});

test("Ohne Kalorien wird aus den Makros gerechnet", () => {
  const [m] = nahrungZusammenlegen([wert("proteinG", 10), wert("fatG", 10), wert("carbsG", 10)]);
  assert.equal(m.kcal, 170);
});

test("Mahlzeiten aus Health landen im Tag, neben einer eigenen in der Nähe zählen sie nicht", () => {
  frisch();
  store.addMeal("2026-10-18", { id: "eigen", text: "Reis", at: "12:50", source: "llm", entries: [{ name: "Reis", quantity: "200 g", kcal: 260, proteinG: 5, fatG: 1, carbsG: 56 }], feeling: null });
  const r = ernaehrungSchreiben([wert("kcal", 640), wert("kcal", 300, { uhrzeit: "19:00" })], { store, heute: HEUTE, von: "2026-10-10" });
  assert.equal(r.mahlzeiten, 1);
  assert.equal(r.uebersprungen, 1);
  const d = store.getDay("2026-10-18");
  assert.equal(d.meals.length, 2);
  const health = d.meals.find((m) => m.source === "health");
  assert.equal(health.quelle, "YAZIO");
  assert.equal(health.entries[0].kcal, 300);
  assert.equal(d.healthUebersprungen[0].kcal, 640);
  assert.equal(d.healthUebersprungen[0].eigeneUm, "12:50");
  assert.ok(NAHRUNG_GLEICH_MINUTEN >= 20);
});

test("Ein zweiter Abgleich legt nichts doppelt an und übernimmt Änderungen und Löschungen", () => {
  frisch();
  ernaehrungSchreiben([wert("kcal", 500), wert("kcal", 200, { uhrzeit: "18:00" })], { store, heute: HEUTE, von: "2026-10-10" });
  ernaehrungSchreiben([wert("kcal", 550)], { store, heute: HEUTE, von: "2026-10-10" });
  const d = store.getDay("2026-10-18");
  assert.equal(d.meals.length, 1, "die gelöschte Mahlzeit von 18 Uhr ist weg");
  assert.equal(d.meals[0].entries[0].kcal, 550);
});

test("Hier gelöscht bleibt gelöscht, hier korrigiert bleibt korrigiert", () => {
  frisch();
  ernaehrungSchreiben([wert("kcal", 500), wert("kcal", 200, { uhrzeit: "18:00" })], { store, heute: HEUTE, von: "2026-10-10" });
  const [a, b] = store.getDay("2026-10-18").meals;
  store.removeMeal("2026-10-18", a.id);
  const day = store.getDay("2026-10-18");
  day.meals = day.meals.map((m) => (m.id === b.id ? { ...m, korrigiert: true, entries: [{ ...m.entries[0], kcal: 150 }] } : m));
  store.setDay("2026-10-18", day);
  ernaehrungSchreiben([wert("kcal", 500), wert("kcal", 200, { uhrzeit: "18:00" })], { store, heute: HEUTE, von: "2026-10-10" });
  const danach = store.getDay("2026-10-18").meals;
  assert.equal(danach.length, 1);
  assert.equal(danach[0].entries[0].kcal, 150);
});

test("Ausgeschaltet entfernt die Mahlzeiten aus Health, eigene bleiben", () => {
  frisch();
  store.addMeal("2026-10-18", { id: "eigen", text: "Quark", at: "08:00", source: "llm", entries: [{ name: "Quark", quantity: "250 g", kcal: 170, proteinG: 30, fatG: 1, carbsG: 10 }], feeling: null });
  ernaehrungSchreiben([wert("kcal", 640)], { store, heute: HEUTE, von: "2026-10-10" });
  assert.equal(store.getDay("2026-10-18").meals.length, 2);
  store.setSettings({ ...store.getSettings(), healthErnaehrungAus: true });
  ernaehrungSchreiben([wert("kcal", 640)], { store, heute: HEUTE, von: "2026-10-10" });
  const d = store.getDay("2026-10-18");
  assert.deepEqual(d.meals.map((m) => m.id), ["eigen"]);
});

test("Eine ältere Hülle ohne Ernährung lässt Mahlzeiten aus Health stehen", () => {
  frisch();
  ernaehrungSchreiben([wert("kcal", 640)], { store, heute: HEUTE, von: "2026-10-10" });
  healthkitSchreiben({ tage: [], workouts: [] }, { store, heute: HEUTE });
  assert.equal(store.getDay("2026-10-18").meals.length, 1);
});

test("Wer vor der Ernährung schon zugestimmt hat, wird für die neuen Typen noch einmal gefragt", async () => {
  frisch();
  store.setSettings({ ...store.getSettings(), healthNativGefragt: true });
  const aufrufe = [];
  const aufruf = async (plugin, methode) => { aufrufe.push(methode); return methode === "lesen" ? { tage: [], workouts: [], nahrung: [] } : {}; };
  await healthkitAbgleichen({ aufruf, store, heute: HEUTE });
  await healthkitAbgleichen({ aufruf, store, heute: HEUTE });
  assert.deepEqual(aufrufe, ["berechtigen", "lesen", "lesen"]);
});

test("der Blick auf morgen kommt abends und geht vor die Impulse", async () => {
  frisch();
  const { mitteilungsPlan, MAX_GEPLANT } = await import("./mitteilungen.js");
  const vorausblicke = [{ tag: HEUTE, uhrzeit: "20:00", titel: "Für morgen vorkochen", text: "Koch heute eine Portion mehr." }];
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "12:00" }, vorausblicke });
  const v = plan.find((m) => m.art === "vorausblick");
  assert.equal(v.id, `voraus-${HEUTE}`);
  assert.equal(v.uhrzeit, "20:00");
  // Vorbei ist vorbei, wie bei allen anderen.
  assert.equal(mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "21:00" }, vorausblicke }).some((m) => m.art === "vorausblick"), false);
  // Ausgeschaltet heisst ausgeschaltet.
  store.setSettings({ ...store.getSettings(), mitteilungenAus: { vorausblick: true } });
  assert.equal(mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "12:00" }, vorausblicke }).some((m) => m.art === "vorausblick"), false);
  assert.ok(MAX_GEPLANT >= 1);
});

test("eine Überschneidung kommt als eigene Art, auch bei ausgeschaltetem Blick auf morgen und anderer Bereichswahl", async () => {
  frisch();
  const { mitteilungsPlan } = await import("./mitteilungen.js");
  const vorausblicke = [{ tag: HEUTE, uhrzeit: "20:00", titel: "Zwei Termine überschneiden sich", text: "Morgen überschneiden sich zwei Termine.", art: "ueberschneidung" }];
  store.setSettings({ ...store.getSettings(), mitteilungenAus: { vorausblick: true }, mitteilungsBereiche: ["trinken"] });
  const m = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "19:00" }, vorausblicke }).find((x) => x.art === "ueberschneidung");
  assert.ok(m, "kommt trotzdem");
  assert.match(m.text, /überschneiden/);
  // Der eigene Schalter schaltet sie ab.
  store.setSettings({ ...store.getSettings(), mitteilungenAus: { ueberschneidung: true } });
  assert.equal(mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "19:00" }, vorausblicke }).some((x) => x.art === "ueberschneidung"), false);
});

test("die Periode aus Apple Health landet im Zyklus, eingeschaltet nur bei Frauen", async () => {
  const { healthkitSchreiben } = await import("./healthkit.js");
  const speicher = (sex, zyklus) => {
    let settings = zyklus ? { zyklus } : {};
    return { getSettings: () => settings, setSettings: (s) => { settings = s; }, getProfile: () => ({ sex }), getDay: () => ({}), setDay() {}, allDays: () => [] };
  };
  const antwort = { tage: [], periode: [{ tag: "2026-10-07", staerke: "mittel" }, { tag: "2026-10-08", staerke: "stark" }] };
  const frau = speicher("female");
  const r = healthkitSchreiben(antwort, { store: frau, heute: "2026-10-20" });
  assert.equal(r.perioden, 1);
  assert.equal(frau.getSettings().zyklus.an, true);
  const aus = speicher("female", { an: false });
  healthkitSchreiben(antwort, { store: aus, heute: "2026-10-20" });
  assert.equal(aus.getSettings().zyklus.an, false);
  assert.equal(aus.getSettings().zyklus.perioden.length, 1);
});

test("ein Impuls kommt nur, wenn das Passende noch nicht eingetragen ist", async () => {
  frisch();
  const { mitteilungsPlan } = await import("./mitteilungen.js");
  const arten = () => mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "08:00" } }).filter((m) => m.tag === HEUTE).map((m) => m.art);
  assert.ok(arten().includes("shake") && arten().includes("protein") && arten().includes("trinken"));
  // Frühstück um 7:30 und Mittagessen um 13 Uhr: keine Frage nach Eiweiß am Morgen
  // und keine, ob das Mittagessen ausgefallen ist.
  const eintrag = { name: "Quark", amount: "250 g", kcal: 170, proteinG: 30, fatG: 1, carbsG: 10 };
  store.addMeal(HEUTE, { id: "m1", at: "07:30", entries: [eintrag] });
  store.addMeal(HEUTE, { id: "m2", at: "13:00", entries: [eintrag] });
  // Ein Glas am Morgen beantwortet die Frage um 11 Uhr nicht: unter einem Viertel des Ziels kommt sie weiter.
  const d = store.getDay(HEUTE); d.waterMl = 250; store.setDay(HEUTE, d);
  assert.ok(arten().includes("trinken"), "250 ml sind zu wenig, die Erinnerung bleibt");
  d.waterMl = 1500; store.setDay(HEUTE, d);
  store.setSettings({ ...store.getSettings(), impulsBeantwortet: { stress: HEUTE } });
  const rest = arten();
  for (const art of ["protein", "shake", "trinken", "stress"]) assert.ok(!rest.includes(art), art);
  assert.ok(rest.includes("energie") && rest.includes("pause"));
  // Morgen gilt das nicht, dort ist noch nichts eingetragen.
  assert.ok(mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "08:00" } }).some((m) => m.tag > HEUTE && m.art === "shake"));
});

test("Wochenrückblick mittwochs und sonntags im Plan, ohne Zahlen in der Mitteilung", async () => {
  frisch();
  const { mitteilungsPlan } = await import("./mitteilungen.js");
  const r = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "08:00" } }).filter((m) => m.art === "rueckblick");
  assert.deepEqual(r.map((m) => [m.tag, m.uhrzeit]), [["2026-10-21", "18:30"], ["2026-10-25", "20:00"]]);
  assert.ok(r.every((m) => !/\d/.test(m.text)));
});

test("Kalorien und Puls aus Health kommen an ein schon eingetragenes Training, statt mit ihm wegzufallen", () => {
  frisch();
  store.addTraining("2026-10-18", { id: "eigen", type: "strength", minutes: 60, at: "12:00", note: "Freies Training" });
  const w = [{ id: "B2", tag: "2026-10-18", uhrzeit: "12:02", minuten: 61, art: "strength", kcal: 287, puls: 118, pulsMax: 162 }];
  assert.equal(workoutsSchreiben(w, { store, heute: HEUTE }), 0);
  const t = store.getDay("2026-10-18").trainings;
  assert.equal(t.length, 1);
  assert.equal(t[0].kcal, 287);
  assert.equal(t[0].puls, 118);
  assert.equal(t[0].pulsMax, 162);
  // Beim nächsten Lesen nicht noch einmal und nicht als zweites Training.
  workoutsSchreiben(w, { store, heute: HEUTE });
  assert.equal(store.getDay("2026-10-18").trainings.length, 1);
});

test("Aktive Kalorien über der Planung heben das Tagesziel, darunter bleibt es", async () => {
  frisch();
  const { dayNumbers } = await import("./assistant.js");
  const ohne = dayNumbers("2026-10-18").targets.kcal;
  healthkitSchreiben({ tage: [{ tag: "2026-10-18", aktivKcal: 100 }] }, { store, heute: HEUTE });
  assert.equal(dayNumbers("2026-10-18").targets.kcal, ohne);
  healthkitSchreiben({ tage: [{ tag: "2026-10-18", aktivKcal: 2500 }] }, { store, heute: HEUTE });
  const n = dayNumbers("2026-10-18");
  assert.ok(n.targets.kcal > ohne, `${n.targets.kcal} > ${ohne}`);
  assert.equal(n.targets.kcal - ohne, n.aktivitaet.zuschlagKcal);
  store.setSettings({ ...store.getSettings(), aktivZumZiel: false });
  assert.equal(dayNumbers("2026-10-18").targets.kcal, ohne);
});

const lokalISO = (h, m) => { const d = new Date(); d.setHours(h, m, 0, 0); return d.toISOString(); };

test("Läuft ein Training in daevo, wartet die kurze Aufzeichnung der Uhr", () => {
  frisch();
  const tag = HEUTE;
  store.setSettings({ ...store.getSettings(), trainingEntwurf: { datum: tag, titel: "Pull", start: lokalISO(14, 9), uebungen: [] } });
  const w = [{ id: "K1", tag, uhrzeit: "14:59", minuten: 10, art: "strength", kcal: 60 }];
  assert.equal(workoutsSchreiben(w, { store, heute: HEUTE }), 0);
  assert.equal((store.getDay(tag).trainings || []).length, 0);
});

test("Beim Beenden geht die Uhr in den Eintrag aus daevo, Kalorien auf die Dauer hochgerechnet", () => {
  frisch();
  const tag = HEUTE;
  // Die Uhr war schon eingetragen, etwa von einem früheren Abgleich.
  store.addTraining(tag, { id: "hk-K1", type: "strength", minutes: 10, at: "14:59", quelle: "health", kcal: 60, puls: 118 });
  store.addTraining(tag, { id: "d1", type: "strength", minutes: 55, at: "14:09", note: "Pull" });
  const neu = healthEinfangen(store, tag, store.getDay(tag).trainings.at(-1));
  const t = store.getDay(tag).trainings;
  assert.equal(t.length, 1);
  assert.equal(neu.minutes, 55);
  assert.equal(neu.kcal, 330);
  assert.equal(neu.kcalHochgerechnet, true);
  assert.equal(neu.puls, 118);
  // Der nächste Abgleich legt die Aufzeichnung nicht noch einmal an.
  assert.equal(workoutsSchreiben([{ id: "K1", tag, uhrzeit: "14:59", minuten: 10, art: "strength", kcal: 60 }], { store, heute: HEUTE }), 0);
  assert.equal(store.getDay(tag).trainings.length, 1);
});

test("Eine Aufzeichnung in passender Länge wird nicht hochgerechnet", () => {
  frisch();
  store.addTraining(HEUTE, { id: "hk-K2", type: "strength", minutes: 50, at: "14:15", quelle: "health", kcal: 300 });
  store.addTraining(HEUTE, { id: "d2", type: "strength", minutes: 55, at: "14:09", note: "Pull" });
  const neu = healthEinfangen(store, HEUTE, store.getDay(HEUTE).trainings.at(-1));
  assert.equal(neu.kcal, 300);
  assert.equal(neu.kcalHochgerechnet, undefined);
});

test("Abend nach Mitternacht fällt auf den nächsten Tag, nach einem belastenden Gespräch bleibt nur Ruhiges", async () => {
  frisch();
  const { mitteilungsPlan } = await import("./mitteilungen.js");
  store.setProfile({ ...store.getProfile(), wakeTime: "09:00", sleepTime: "01:30" });
  store.setSettings({ ...store.getSettings(), mitteilungenAlle: true });
  const plan = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "08:00" } });
  const abend = plan.find((m) => m.art === "runterfahren" && m.id === `runterfahren-${HEUTE}`);
  assert.ok(abend, "Abendroutine für heute fehlt");
  assert.equal(abend.uhrzeit, "00:00");
  assert.ok(abend.tag > HEUTE, "00:00 gehört zum nächsten Kalendertag");
  store.setSettings({ ...store.getSettings(), belastetBis: Date.now() + 3600e3 });
  const still = mitteilungsPlan({ store, jetzt: { tag: HEUTE, uhrzeit: "08:00" } });
  const erlaubt = new Set(["eigene", "nachfrage", "runterfahren", "kalender", "morgen", "antwort"]);
  assert.ok(still.length > 0 && still.every((m) => erlaubt.has(m.art)), still.map((m) => m.art).join(","));
});

test("entzerren: der Abend rückt vor statt zu verschwinden, Überlauf geht auf den nächsten Tag", async () => {
  const { entzerren } = await import("./mitteilungen.js");
  const abend = { id: "a", tag: "2026-12-10", uhrzeit: "21:30", art: "runterfahren" };
  const eigene = { id: "e", tag: "2026-12-10", uhrzeit: "21:40", art: "eigene" };
  const aus = entzerren([abend, eigene], () => 1380);
  const a = aus.find((m) => m.id === "a");
  assert.ok(a, "Abend fehlt");
  assert.ok(Math.abs(Number(a.uhrzeit.slice(0, 2)) * 60 + Number(a.uhrzeit.slice(3)) - (21 * 60 + 40)) >= 25);
  // Spät am Abend: das Ergebnis liegt nach Mitternacht und gehört zum nächsten Tag.
  const spaet = entzerren([
    { id: "s", tag: "2026-12-10", uhrzeit: "23:50", art: "shake" },
    { id: "x", tag: "2026-12-10", uhrzeit: "23:45", art: "eigene" },
  ], () => 1500);
  const s = spaet.find((m) => m.id === "s");
  assert.ok(!s || s.tag === "2026-12-11" || s.uhrzeit >= "23:50", JSON.stringify(s));
});

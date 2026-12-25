/** Sätze, Übungen und ganze Tage aus dem Chat, ohne KI. Uhr fest: Mittwoch, 14. Oktober 2026, 19 Uhr. */
import test, { mock } from "node:test";
import assert from "node:assert/strict";

mock.timers.enable({ apis: ["Date"], now: new Date(2026, 9, 14, 19, 0, 0) });
class Speicher {
  constructor() { this.i = new Map(); }
  get length() { return this.i.size; }
  key(n) { return [...this.i.keys()][n] ?? null; }
  getItem(k) { return this.i.has(k) ? this.i.get(k) : null; }
  setItem(k, v) { this.i.set(String(k), String(v)); }
  removeItem(k) { this.i.delete(k); }
  clear() { this.i.clear(); }
}
globalThis.localStorage = new Speicher();
globalThis.fetch = async () => { throw new TypeError("kein Netz im Test"); };

const { store, todayIso } = await import("./storage.js");
const echt = await import("./assistant.js");
/** Wie echt, nur bestätigt es jeden Vorschlag sofort, wie ein Tipp auf Eintragen. */
const A = { ...echt, ask: async (s, o) => { const r = await echt.ask(s, o); for (const id of r.entwuerfe || []) echt.vorschlagEintragen(id); return r; } };
const { entwurfNeu } = await import("./training.js");
const { STANDARD_WUNSCH, einheitHtml, verlaufHtml } = await import("./plaene.js");

const pos = (id, name, saetze = 3, wdh = "8-12") => ({ id, name, saetze, wdh, pauseSek: 90, reserve: 2 });
const PLAN = {
  wunsch: { ...STANDARD_WUNSCH, tage: 2, minuten: 60 }, wochensaetze: {}, hinweise: [], quellen: [],
  einheiten: [
    { titel: "Push", fokus: "Brust", dauerMin: 50, positionen: [pos("bankdruecken", "Bankdrücken"), pos("dips", "Dips"), pos("trizeps-druecken-kabel", "Trizepsdrücken am Kabel (beidarmig)")] },
    { titel: "Pull", fokus: "Rücken", dauerMin: 50, positionen: [pos("latzug", "Latzug"), pos("rudern-kabel", "Rudern am Kabel (sitzend)"), pos("kurzhantel-curl", "Kurzhantel-Curl", 2)] },
  ],
};
function frisch(mehr = {}) {
  localStorage.clear();
  store.setProfile({ name: "Aaron", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:00", sessions: [{ type: "strength", weekday: 3, startsAt: "18:00", minutes: 60 }] });
  store.setGespraeche([{ id: "g1", titel: "", nachrichten: [], zuletzt: new Date().toISOString() }]);
  store.setAktivesGespraech("g1");
  store.setSettings({ ...store.getSettings(), plan: structuredClone(PLAN), trainingslog: [{ datum: "2026-10-10", uebung: "seitheben-kabel", einheit: "Pull", saetze: [{ kg: 7.5, wdh: 14, rir: 1 }] }], ...mehr });
}
const sag = async (...s) => { let r; for (const x of s) r = await A.ask(x); return r.text; };
const heute = (id) => store.getSettings().trainingslog.find((e) => e.datum === todayIso() && e.uebung === id);
const plan = () => store.getSettings().plan.einheiten.map((e) => e.positionen.map((p) => p.id));

test("Sätze mit Gewicht stehen im Protokoll, in jeder üblichen Schreibweise", async () => {
  const acht = [80, 80, 80].map((kg) => ({ kg, wdh: 8, rir: null }));
  for (const s of ["Bankdrücken 3x8 80 kg", "Bankdrücken 3 Sätze 8 Wiederholungen mit 80 Kilo", "3x8 Bankdrücken mit 80kg", "Hab drei mal acht Bankdrücken mit 80 Kilo gemacht", "Trag Bankdrücken 3x8 mit 80 kg ein", "Bankdrücken 3x8x80", "Bankdrücken 80 kg 8 8 8", "Bankdrücken 80x8, 80x8, 80x8"]) {
    frisch();
    assert.match(await sag(s), /^Im Protokoll unter Push:\n- Bankdrücken: 3 x 8, 80 kg/, s);
    assert.deepEqual(heute("bankdruecken").saetze, acht, s);
  }
  frisch();
  await sag("Bankdrücken 100 kg 5 Wdh, 90 kg 8 Wdh und Klimmzüge 8, 7, 6");
  assert.deepEqual(heute("bankdruecken").saetze.map((x) => [x.kg, x.wdh]), [[100, 5], [90, 8]]);
  assert.deepEqual(heute("klimmzug").saetze.map((x) => [x.kg, x.wdh]), [[0, 8], [0, 7], [0, 6]]);
  assert.equal(store.getDay(todayIso()).trainings.length, 1, "ein Training im Tag, nicht zwei");
});

test("nur ein Teil vom Plan, dafür etwas anderes: der Plan bleibt, das Gemachte steht da", async () => {
  frisch();
  const t = await sag("Hey, ich habe heute in dem Plan nur Bankdrücken und Dips gemacht und habe stattdessen aber noch zwei Sätze Seitheben am Kabelzug gemacht");
  assert.match(t, /- Bankdrücken: 3 Sätze\n- Dips: 3 Sätze\n- Einarmiges Seitheben am Kabel: 2 Sätze\nAusgelassen: Trizepsdrücken am Kabel \(beidarmig\)\. Dein Plan bleibt/);
  assert.deepEqual(plan(), PLAN.einheiten.map((e) => e.positionen.map((p) => p.id)));
  assert.equal(heute("seitheben-kabel").saetze.every((x) => x.wdh === 0 && x.offen), true, "nichts geraten");
  assert.doesNotMatch(verlaufHtml(store.getSettings().trainingslog), /0 kg × 0/);
  await sag("wie letztes Mal");
  assert.deepEqual(heute("seitheben-kabel").saetze.map((x) => [x.kg, x.wdh]), [[7.5, 14], [7.5, 14]]);
  await sag("Bankdrücken 3x8 80 kg");
  assert.equal(heute("bankdruecken").saetze.length, 3, "gefüllt und nicht verdoppelt");
  assert.equal(heute("bankdruecken").saetze[0].kg, 80);
});

test("nachreichen, korrigieren, zurücknehmen", async () => {
  frisch();
  await sag("2 Sätze Seitheben am Kabelzug gemacht", "12 mit 10 kg");
  assert.deepEqual(heute("seitheben-kabel").saetze.map((x) => [x.kg, x.wdh]), [[10, 12], [10, 12]]);
  frisch();
  const z = await sag("Nur Kreuzheben gemacht und stattdessen 2 Sätze Seitheben am Kabelzug", "12 mit 10 kg");
  assert.match(z, /Seitheben am Kabel: 2 x 12, 10 kg/, "zwei Fragen in einer Antwort: die Zahl gehört zur letzten");
  assert.equal(heute("kreuzheben"), undefined);
  frisch();
  await sag("Rudern 3x10 60 kg", "nein, das war Rudern mit der Langhantel");
  assert.equal(heute("rudern-kabel"), undefined);
  assert.equal(heute("rudern-langhantel").saetze.length, 3);
  frisch();
  assert.match(await sag("Bankdrücken 3x8 80 kg", "lösch das wieder"), /^Zurückgenommen/);
  assert.equal(heute("bankdruecken"), undefined);
  assert.equal(store.getDay(todayIso()).trainings.length, 0);
  frisch();
  assert.match(await sag("Bankdrücken 3x8 80 kg", "Bankdrücken 3x8 80 kg"), /steht mit genau diesen Sätzen schon drin/);
  await sag("60 Minuten trainiert");
  assert.deepEqual(store.getDay(todayIso()).trainings.map((x) => x.minutes), [60], "die Dauer gehört zu denselben Sätzen");
});

test("Übungen im Plan ändern, dauerhaft oder nur heute", async () => {
  frisch();
  assert.match(await sag("Tausch Dips gegen Brustpresse"), /^Im Plan geändert, gilt ab jetzt:\n- Dips raus, Brustpresse rein/);
  assert.deepEqual(plan()[0], ["bankdruecken", "brustpresse", "trizeps-druecken-kabel"]);
  assert.match(await sag("rückgängig"), /^Zurückgenommen/);
  assert.deepEqual(plan()[0], PLAN.einheiten[0].positionen.map((p) => p.id));
  await sag("Nimm Dips aus dem Plan");
  await sag("Pack Seitheben am Kabel 3x15 in den Push Tag");
  assert.deepEqual(plan()[0], ["bankdruecken", "trizeps-druecken-kabel", "seitheben-kabel"]);
  await sag("Bankdrücken im Plan auf 4x6");
  const b = store.getSettings().plan.einheiten[0].positionen[0];
  assert.deepEqual([b.saetze, b.wdh], [4, "6"]);
  frisch();
  assert.match(await sag("Heute statt Dips Brustpresse"), /^Nur für heute geändert/);
  assert.deepEqual(plan()[0], PLAN.einheiten[0].positionen.map((p) => p.id), "der Plan bleibt");
  assert.deepEqual(store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id), ["bankdruecken", "brustpresse", "trizeps-druecken-kabel"]);
  assert.match(await sag("Was trainiere ich heute"), /- Brustpresse/);
  assert.ok(einheitHtml(store.getSettings().heuteTraining.einheit));
});

test("ein laufendes Training bekommt die Sätze, das Protokoll noch nicht", async () => {
  frisch();
  store.setSettings({ ...store.getSettings(), trainingEntwurf: entwurfNeu(PLAN, 0, [], todayIso()) });
  assert.match(await sag("Bankdrücken 2x8 80 kg"), /^Im laufenden Training abgehakt:\n- Bankdrücken: 2 x 8, 80 kg/);
  const u = store.getSettings().trainingEntwurf.uebungen[0];
  assert.deepEqual(u.saetze.map((x) => [x.kg, x.wdh, x.fertig]), [[80, 8, true], [80, 8, true], [null, 8, false]]);
  assert.equal(heute("bankdruecken"), undefined);
  await sag("Seitheben 2x12 10 kg");
  assert.equal(store.getSettings().trainingEntwurf.uebungen.at(-1).saetze.filter((x) => x.fertig).length, 2);
});

test("was kein eigener Satz ist, bleibt draußen", async () => {
  for (const s of ["2 Bananen", "Mein Kunde hat heute 100 kg Bankdrücken geschafft", "2 Sätze Vokabeln gelernt", "Ich will morgen Bankdrücken 3x8 mit 80 kg machen", "Ich hab gerade ne Pizza gegessen, war aber nur die Hälfte", "Wie steigere ich mich beim Bankdrücken?", "Hab Dips weggelassen"]) {
    frisch();
    await sag(s);
    assert.equal(store.getSettings().trainingslog.length, 1, s);
    assert.deepEqual(plan(), PLAN.einheiten.map((e) => e.positionen.map((p) => p.id)), s);
  }
  for (const w of ["nach", "zwei", "Kopf", "Hälfte", "Push", "Brust", "drücken", "Angebot"]) assert.equal(A.uebungKennen(w), null, w);
});

test("Essen und Sätze in einer Nachricht", async () => {
  frisch();
  const t = await sag("200 g Reis gegessen, 3x8 Bankdrücken mit 80 kg und danach 500 ml Wasser getrunken");
  assert.match(t, /Bankdrücken: 3 x 8, 80 kg[\s\S]*500 ml[\s\S]*Soll ich das Essen so eintragen\?$/);
  assert.deepEqual(store.getDay(todayIso()).meals.flatMap((m) => m.entries.map((e) => `${e.quantity} ${e.name}`)), ["200 g Reis"]);
  assert.equal(store.getDay(todayIso()).waterMl, 500);
});

test("ganztägige Termine: ein Tag, mehrere Tage, Geburtstag, löschen", async () => {
  const termine = () => store.getKalender().termine || [];
  frisch();
  assert.match(await sag("Trag vom 20. bis 27. Dezember Urlaub ein"), /^Termin steht: Urlaub, So\., 20\. Dezember bis So\., 27\. Dezember, ganztägig/);
  assert.equal(termine()[0].ganztags, true);
  assert.equal(termine()[0].bis, new Date(2026, 11, 28).getTime());
  await sag("rückgängig");
  assert.equal(termine().length, 0);
  assert.match(await sag("Trag Samstag ganztägig Messe ein"), /Messe, Samstag, 17\. Oktober, ganztägig/);
  assert.match(await sag("Am 24.10. hat Lisa Geburtstag"), /Geburtstag Lisa, Samstag, 24\. Oktober, ganztägig/);
  await sag("Urlaub von Montag bis Freitag");
  assert.equal(termine().length, 3);
  assert.match(await sag("Lösch die Messe"), /^Termin gelöscht: Messe/);
  assert.equal(termine().length, 2);
  await sag("Ich bin ab morgen im Urlaub");
  assert.equal(termine().length, 2, "erzählt ist nicht bestellt");
});

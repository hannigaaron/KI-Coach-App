import test, { mock } from "node:test";
import assert from "node:assert/strict";

// Mittag, nicht die Uhr des Rechners: bis drei Uhr nachts gehört Essen zum Vortag
// (`essensTag`), und das würde die Tests von der Uhrzeit abhängig machen. Die
// Nacht prüfen eigene Tests mit einer übergebenen Zeit.
mock.timers.enable({ apis: ["Date"], now: new Date(2026, 9, 17, 12, 0, 0) });

/**
 * Die Werkzeuge, die in die Tagesdaten schreiben.
 *
 * Diese Datei gibt es, weil jeder Fehler aus dem ersten Betriebswochenende in
 * genau dieser Schicht lag: doppelt gezählte Kalorien, ein Tagesplan als
 * Mahlzeit erfasst, eine Kalenderantwort, die an der Frage vorbeiging. Der
 * Rechenkern hatte über fünfhundert Tests, `assistant.js` mit 2300 Zeilen
 * hatte keinen einzigen.
 *
 * Getestet wird ohne Browser. `storage.js` und `assistant.js` fassen weder
 * `document` noch `window` an, sie brauchen nur `localStorage`. Der Ersatz
 * unten reicht deshalb aus, und damit läuft die Schicht, die die Daten des
 * Nutzers verändert, bei jedem `npm test` mit.
 *
 * Es gibt keinen API Schlüssel in dieser Umgebung. Alle Aufrufe laufen also
 * über den Regelweg, und genau der ist hier gemeint: er ist der Weg, der bei
 * jedem Fehler des Modells einspringt, und er ist die kostenlose Stufe des
 * Produkts.
 */

/** Ein Schlüsselspeicher im Arbeitsspeicher, mit demselben Verhalten. */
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
const { ask, buildActions, uebungZuName, einheitAusDiktat, heuteGetauscht, heuteVerschoben, aufgabenAufraeumen, kalenderNotizAufraeumen, erinnerungenAufgeraeumt, dayNumbers, kalenderStandText, koerperText, plausibelHinweis, trifftPosten, nachtragZeit, energieCheck } = await import("./assistant.js");

const PROFIL = {
  name: "Aaron", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87,
  goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:00",
  sessions: [],
};

function frischerTag() {
  localStorage.clear();
  store.setProfile(PROFIL);
  return todayIso();
}

function postenVon(tag) {
  return store.getDay(tag).meals.flatMap((m) => (m.entries || []).map((e) => `${e.quantity} ${e.name}`));
}

function kcalVon(tag) {
  return Math.round(
    store.getDay(tag).meals.reduce((s, m) => s + (m.entries || []).reduce((t, e) => t + e.kcal, 0), 0),
  );
}

/* ---------- Mahlzeiten ---------- */

test("eine erfasste Mahlzeit landet mit Menge und Kalorien im Tag", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  const antwort = await aktionen.mahlzeitErfassen("200 g Magerquark");
  assert.match(antwort, /Eingetragen/);
  assert.deepEqual(postenVon(tag), ["200 g Magerquark"]);
  assert.ok(kcalVon(tag) > 0, "die Mahlzeit muss Kalorien tragen");
});

test("Essen im Chat ist erst ein Vorschlag und steht nach dem Ja genau einmal im Tag", async () => {
  const tag = frischerTag();
  store.setGespraeche([{ id: "g1", titel: "", nachrichten: [], zuletzt: new Date().toISOString() }]);
  store.setAktivesGespraech("g1");
  await ask("Ich hatte 200 g Magerquark");
  const antwort = store.getChat().at(-1);
  assert.equal(antwort.entwuerfe?.length, 1);
  assert.match(antwort.text, /^Soll ich das so eintragen\?$/);
  assert.match(antwort.sprich, /200 g Magerquark/, "Vorlesen und Uhr nennen, was gemeint ist");
  assert.deepEqual(postenVon(tag), [], "ohne Ja steht nichts im Tag");
  const ja = await ask("ja");
  assert.match(ja.text, /^Eingetragen\. Offen sind noch/);
  assert.deepEqual(postenVon(tag), ["200 g Magerquark"]);
  await ask("ja");
  assert.deepEqual(postenVon(tag), ["200 g Magerquark"], "ein zweites Ja trägt nichts nach");
  await ask("Wie viel Protein fehlt mir noch?");
  assert.equal(store.getChat().at(-1).entwuerfe, undefined);
});

test("gestern Abend landet gestern um 19 Uhr und nicht jetzt", async () => {
  frischerTag();
  const d = new Date(); d.setDate(d.getDate() - 1);
  const gestern = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  store.setDay(gestern, { ...store.getDay(gestern), meals: [] });
  const antwort = await buildActions({}).mahlzeitErfassen("gestern Abend 200 g Magerquark");
  const mahlzeit = store.getDay(gestern).meals.at(-1);
  assert.equal(mahlzeit?.at, "19:00");
  assert.match(antwort, /Für gestern, 19:00 Uhr \(abends\)/);
  assert.match(antwort, /Gestern liegst du damit bei/);
  assert.equal(store.getDay(todayIso()).meals.length, 0, "heute bleibt leer");
});

test("heute Morgen ist Frühstück, nie eine Uhrzeit, die noch nicht war", async () => {
  const tag = frischerTag();
  await buildActions({}).mahlzeitErfassen("heute Morgen 200 g Magerquark");
  const at = store.getDay(tag).meals.at(-1)?.at;
  const jetzt = new Date().toTimeString().slice(0, 5);
  assert.equal(at, jetzt < "08:00" ? jetzt : "08:00");
});

test("eine Uhrzeit vom Modell schlägt das Lesen des Satzes", async () => {
  const tag = frischerTag();
  await buildActions({}).mahlzeitErfassen("200 g Magerquark", { uhrzeit: "00:01" });
  assert.equal(store.getDay(tag).meals.at(-1)?.at, "00:01");
});

test("derselbe Posten wird innerhalb von zwei Stunden nicht zweimal gezählt", async () => {
  // Der Fehler aus dem Betrieb: das Modell schickt beim nächsten Eintrag die
  // ganze bisherige Liste nochmal mit, und aus 1700 wurden 5172 Kalorien.
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.mahlzeitErfassen("200 g Magerquark");
  const einmal = kcalVon(tag);

  const antwort = await aktionen.mahlzeitErfassen("200 g Magerquark und 150 g Reis");
  assert.equal(kcalVon(tag) > einmal, true, "der Reis muss dazukommen");
  assert.equal(postenVon(tag).filter((p) => p.includes("Magerquark")).length, 1);
  assert.match(antwort, /stand schon drin/);
});

test("wer wirklich zweimal dasselbe isst, erfährt warum es fehlt", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.mahlzeitErfassen("200 g Magerquark");
  const antwort = await aktionen.mahlzeitErfassen("200 g Magerquark");
  // Ein stiller Filter, der Essen verschluckt, wäre derselbe Fehler nochmal.
  assert.match(antwort, /zweimal/);
  assert.equal(postenVon(tag).length, 1);
});

test("aus einem Satz ohne Essen wird keine Mahlzeit", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  const antwort = await aktionen.mahlzeitErfassen("ich möchte heute zwei gute Mahlzeiten essen");
  assert.equal(store.getDay(tag).meals.length, 0);
  // Und die Antwort fragt nicht nach Mengen, sondern sagt, was los ist.
  assert.equal(/Wie viel war das ungefähr/.test(antwort), false, antwort);
});

/* ---------- Wasser, Gewicht, Training ---------- */

test("Wasser summiert sich und geht nicht ins Minus", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.wasserEintragen(500);
  await aktionen.wasserEintragen(300);
  assert.equal(store.getDay(tag).waterMl, 800);
  await aktionen.wasserEintragen(-5000);
  assert.equal(store.getDay(tag).waterMl >= 0, true, "eine negative Menge darf nichts kaputtmachen");
});

test("ein Gewicht landet im Tag und im Profil", async () => {
  // Beides ist nötig. Der Tag trägt den Verlauf, das Profil trägt die Ziele:
  // Grundumsatz, Protein, Fett und Wasser rechnen gegen `profile.weightKg`.
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.gewichtEintragen(86.4);
  assert.equal(store.getDay(tag).weightKg, 86.4);
  assert.equal(store.getProfile().weightKg, 86.4);
});

test("ein neues Gewicht verschiebt die Tagesziele", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  const vorher = dayNumbers(tag).targets;
  await aktionen.gewichtEintragen(78);
  const nachher = dayNumbers(tag).targets;
  assert.notEqual(nachher.kcal, vorher.kcal, "neun Kilo weniger müssen das Kalorienziel bewegen");
  assert.ok(nachher.kcal < vorher.kcal, "weniger Gewicht heisst weniger Grundumsatz");
});

test("ein unmögliches Gewicht lässt das Profil in Ruhe", async () => {
  frischerTag();
  const aktionen = buildActions({});
  await aktionen.gewichtEintragen(870);
  assert.equal(store.getProfile().weightKg, 87, "ein Tippfehler darf die Ziele nicht kippen");
});

test("ein Training landet mit Dauer im Tag", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.trainingEintragen({ art: "Krafttraining", minuten: 75 });
  const trainings = store.getDay(tag).trainings || [];
  assert.equal(trainings.length, 1);
  assert.equal(trainings[0].minutes, 75);
});

/* ---------- Aufgaben ---------- */

test("eine Aufgabe wird angelegt und lässt sich abhaken", async () => {
  frischerTag();
  const aktionen = buildActions({});
  await aktionen.aufgabeAnlegen({ text: "Angebot für YAN schreiben" });
  const offen = store.getAufgaben().filter((a) => !a.erledigt);
  assert.equal(offen.length, 1);
  assert.match(offen[0].text, /Angebot/);

  await aktionen.aufgabeAbhaken({ text: "Angebot" });
  assert.equal(store.getAufgaben().filter((a) => !a.erledigt).length, 0);
});

/* ---------- Die Zahlen des Tages ---------- */

test("die Tageszahlen zählen jede Mahlzeit genau einmal", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.mahlzeitErfassen("200 g Magerquark");
  await aktionen.mahlzeitErfassen("150 g Reis");
  const n = dayNumbers(tag);
  assert.equal(n.totals.kcal, kcalVon(tag), "Tageszahl und Summe der Posten müssen gleich sein");
  assert.ok(n.targets.kcal > 0, "ohne Ziel lässt sich kein Rest rechnen");
});

test("ein leerer Tag meldet null und nicht undefined", () => {
  const tag = frischerTag();
  const n = dayNumbers(tag);
  assert.equal(n.totals.kcal, 0);
  assert.equal(Number.isFinite(n.rest.kcal), true);
});

/* ---------- Kalender ---------- */

test("ohne Kalender sagt der Stand das, statt Termine zu erfinden", () => {
  frischerTag();
  const text = kalenderStandText();
  assert.match(text, /kein Kalender verbunden/i);
  assert.equal(/Termine liegen hier/.test(text), false);
});

test("mit Kalender nennt der Stand Anzahl und Quelle", () => {
  frischerTag();
  const jetzt = Date.now();
  store.setKalender({
    quellen: [{ name: "Google", anzahl: 2, stand: new Date().toISOString() }],
    termine: [
      { titel: "Kunde", von: jetzt + 3600000, bis: jetzt + 7200000, quelle: "Google" },
      { titel: "Training", von: jetzt + 86400000, bis: jetzt + 90000000, quelle: "Google" },
    ],
    stand: new Date().toISOString(),
  });
  const text = kalenderStandText();
  assert.match(text, /verbunden/);
  assert.match(text, /2 Termine/);
  assert.match(text, /Google/);
  // Der Grund, warum sich ein Kalender falsch anfühlt, gehört in die Antwort.
  assert.match(text, /Kopie und kein Abo/);
});

/* ---------- Zurücknehmen ---------- */

test("die letzte Mahlzeit lässt sich im Gespräch zurücknehmen", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.mahlzeitErfassen("200 g Magerquark");
  await aktionen.mahlzeitErfassen("150 g Reis");
  const antwort = await aktionen.eintragZuruecknehmen({});
  // Was weg ist, steht mit seinen Zahlen da, damit es sich neu eintragen lässt.
  assert.match(antwort, /Reis/);
  assert.match(antwort, /kcal/);
  assert.deepEqual(postenVon(tag), ["200 g Magerquark"]);
});

test("zurückgenommen wird genau ein Eintrag, nicht alles", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.mahlzeitErfassen("200 g Magerquark");
  await aktionen.mahlzeitErfassen("150 g Reis");
  await aktionen.mahlzeitErfassen("100 g Hähnchen");
  await aktionen.eintragZuruecknehmen({});
  assert.equal(store.getDay(tag).meals.length, 2, "ein Satz darf nicht den halben Tag löschen");
});

test("ein genannter Posten wird gezielt entfernt", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.mahlzeitErfassen("200 g Magerquark");
  await aktionen.mahlzeitErfassen("150 g Reis");
  await aktionen.eintragZuruecknehmen({ suche: "magerquark" });
  assert.equal(postenVon(tag).some((p) => p.includes("Magerquark")), false);
  assert.equal(postenVon(tag).some((p) => p.includes("Reis")), true);
});

test("ohne Eintrag wird nichts behauptet", async () => {
  frischerTag();
  const aktionen = buildActions({});
  const antwort = await aktionen.eintragZuruecknehmen({});
  assert.match(antwort, /keine Mahlzeit/);
});

test("ein Training lässt sich zurücknehmen", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.trainingEintragen({ art: "strength", minuten: 75 });
  await aktionen.eintragZuruecknehmen({ art: "training" });
  assert.equal((store.getDay(tag).trainings || []).length, 0);
});

/* ---------- Plausibilität ---------- */

test("ein normaler Tag bekommt keinen Hinweis", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.mahlzeitErfassen("200 g Magerquark");
  assert.equal(plausibelHinweis(tag), "");
});

test("ein unmöglicher Posten wird beim Eintragen gemeldet", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  // Von Hand gesetzt, weil der Regelweg solche Werte gar nicht erst erzeugt.
  // Geprüft wird die zweite Ebene: was passiert, wenn trotzdem so etwas steht.
  store.addMeal(tag, {
    id: "x1", text: "Reis", at: "16:00", source: "test", feeling: null,
    entries: [{ name: "Reis", quantity: "150 g", kcal: 1800, proteinG: 4, fatG: 1, carbsG: 30 }],
  });
  const hinweis = plausibelHinweis(tag);
  assert.match(hinweis, /kann so nicht stimmen/);
  assert.match(hinweis, /je Gramm/);
});

/* ---------- Korrigieren ---------- */

test("eine zu grosse Menge lässt sich korrigieren statt löschen", async () => {
  // Der echte Fall vom 15. September: statt eines Rippchens stand eine ganze
  // Tafel Milka im Tag, und das Fett lag bei 167 g gegen ein Ziel von 69.
  const tag = frischerTag();
  const aktionen = buildActions({});
  store.addMeal(tag, {
    id: "m1", text: "Milka", at: "22:30", source: "test", feeling: null,
    entries: [{ name: "Milka Nuss Nougat", quantity: "100 g", kcal: 530, proteinG: 6, fatG: 30, carbsG: 57 }],
  });

  const antwort = await aktionen.mahlzeitKorrigieren({ posten: "Milka", neueMenge: 16 });
  const posten = store.getDay(tag).meals[0].entries[0];
  assert.equal(posten.quantity, "16 g");
  assert.equal(posten.kcal, 85, "530 mal 0,16 sind 84,8 und gerundet 85");
  assert.equal(posten.fatG, 4.8);
  // Beide Zahlen stehen in der Antwort, damit die Korrektur nachrechenbar ist.
  assert.match(antwort, /530/);
  assert.match(antwort, /85/);
});

test("eine korrigierte Mahlzeit ist keine Schätzung mehr", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  await aktionen.mahlzeitErfassen("200 g Magerquark");
  await aktionen.mahlzeitKorrigieren({ neueMenge: 250 });
  assert.equal(store.getDay(tag).meals[0].korrigiert, true);
});

test("ohne Zahl in der Menge sagt die Korrektur warum sie nicht geht", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  store.addMeal(tag, {
    id: "m2", text: "Reste", at: "12:00", source: "test", feeling: null,
    entries: [{ name: "Reste", quantity: "eine Portion", kcal: 400, proteinG: 20, fatG: 10, carbsG: 50 }],
  });
  const antwort = await aktionen.mahlzeitKorrigieren({ posten: "Reste", neueMenge: 200 });
  assert.match(antwort, /Ohne Zahl/);
  assert.equal(store.getDay(tag).meals[0].entries[0].kcal, 400, "nichts darf sich still ändern");
});

test("ein nicht gefundener Posten wird gesagt, nicht geraten", async () => {
  frischerTag();
  const aktionen = buildActions({});
  const antwort = await aktionen.mahlzeitKorrigieren({ posten: "Pizza", neueMenge: 100 });
  assert.match(antwort, /keinen Eintrag/);
});

test("der Posten wird in beide Richtungen gefunden", () => {
  // Das Modell schickt "Milka", der Regelweg den ganzen Satz. Ein Abgleich,
  // der nur eine Richtung kann, findet den Eintrag in der anderen nie.
  assert.equal(trifftPosten("Milka Nuss Nougat", "milka"), true);
  assert.equal(trifftPosten("Milka Nuss Nougat", "das war nur ein Rippchen Milka"), true);
  assert.equal(trifftPosten("Magerquark", "das war nur ein Rippchen Milka"), false);
  // Kurze Silben treffen sonst zufällig: "Ei" steckt in "Eintrag".
  assert.equal(trifftPosten("Ei", "korrigier den Eintrag"), false);
});

test("der ganze Satz findet den richtigen Posten und nicht den erstbesten", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  store.addMeal(tag, {
    id: "m3", text: "Milka", at: "22:30", source: "test", feeling: null,
    entries: [{ name: "Milka Nuss Nougat", quantity: "100 g", kcal: 530, proteinG: 6, fatG: 30, carbsG: 57 }],
  });
  const antwort = await aktionen.mahlzeitKorrigieren({
    posten: "Das war nur ein Rippchen Milka, nicht die ganze Packung",
    neueMenge: 16,
  });
  assert.match(antwort, /Milka/);
  assert.equal(store.getDay(tag).meals[0].entries[0].quantity, "16 g");
});

/* ---------- Belastung und Bereitschaft ---------- */

test("Belastung rechnet über die wirklich gespeicherten Tage", async () => {
  frischerTag();
  const aktionen = buildActions({});
  const heute = new Date();
  // Vier Wochen, jeden zweiten Tag eine Stunde. Danach liegt die letzte Woche
  // im gewohnten Bereich.
  for (let i = 0; i < 28; i += 2) {
    // Ortszeit wie todayIso: mit toISOString lag der Tag kurz nach
    // Mitternacht in Berlin noch auf gestern, und der Test fiel um.
    const d = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() - i);
    const tag = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    store.addTraining(tag, { id: `t${i}`, type: "strength", minutes: 60, at: "18:00", note: "" });
  }
  const text = await aktionen.belastungAbrufen();
  assert.match(text, /240 Minuten in 7 Tagen/);
  assert.match(text, /gewohnten Bereich/);
});

test("Ohne genug Einheiten sagt die Belastung das, statt zu rechnen", async () => {
  frischerTag();
  assert.match(await buildActions({}).belastungAbrufen(), /mindestens 4 Einheiten/);
});

test("Bereitschaft braucht den Morgen Check-in", async () => {
  const tag = frischerTag();
  const aktionen = buildActions({});
  assert.match(await aktionen.bereitschaftAbrufen(), /Mach den Morgen Check-in/);

  store.addCheckin(tag, { kind: "morning", at: "07:30", note: "", energy: 8, sleepQuality: 7, mood: 7 });
  const text = await aktionen.bereitschaftAbrufen();
  assert.match(text, /Bereitschaft \d+ von 100/);
  assert.doesNotMatch(text, /keine Messung/);
});

test("Der Bericht rechnet über die wirklich gespeicherten Tage", async () => {
  const heute = frischerTag();
  const aktionen = buildActions({});
  // Vierzehn Tage mit Essen, jeden zweiten Tag ein Training.
  for (let i = 0; i < 14; i++) {
    const tag = new Date(Date.parse(`${heute}T00:00:00Z`) - i * 86400000).toISOString().slice(0, 10);
    const day = store.getDay(tag);
    day.meals = [{ id: `m${i}`, at: "12:00", entries: [
      { name: "Reis", quantity: "300 g", kcal: 390, proteinG: 8, fatG: 1, carbsG: 85 },
      { name: "Hähnchen", quantity: "200 g", kcal: 330, proteinG: 62, fatG: 7, carbsG: 0 },
    ] }];
    day.waterMl = 3000;
    if (i % 2 === 0) day.trainings = [{ id: `t${i}`, type: "strength", minutes: 60, at: "18:00", note: "" }];
    store.setDay(tag, day);
  }

  const text = await aktionen.berichtErstellen({ tage: 7 });
  assert.match(text, /daevo Bericht/);
  assert.match(text, /Kalorien: 720 kcal im Schnitt/);
  assert.match(text, /Einheiten: 4/);
  assert.match(text, /7 von 7 Tagen mit Eintrag/);
});

test("Der Bericht rundet auf Woche oder Monat, statt eine freie Zahl zu nehmen", async () => {
  frischerTag();
  const aktionen = buildActions({});
  const woche = await aktionen.berichtErstellen({ tage: 9 });
  const monat = await aktionen.berichtErstellen({ tage: 25 });
  const spanne = (t) => t.split("\n")[0];
  assert.notEqual(spanne(woche), spanne(monat));
});

/* ---------- Tagesplan, Wochenplan, Todoist, Trainingsanpassung ---------- */

const planung = await import("./assistant.js");

function antwortJson(status, json) {
  return new Response(json === undefined ? null : JSON.stringify(json), {
    status,
    headers: json === undefined ? {} : { "content-type": "application/json" },
  });
}

/** Heute um diese Ortszeit, als Millisekunden. */
function heuteUm(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  const d = new Date(`${todayIso()}T00:00:00`);
  d.setHours(h, m, 0, 0);
  return d.getTime();
}

test("Todoist Aufgaben kommen in den Plan, solange ein Token da ist", async () => {
  frischerTag();
  store.setSettings({ ...store.getSettings(), todoistToken: "abc" });
  const fetchImpl = async () => antwortJson(200, { results: [{ id: "77", content: "Rechnung schreiben", priority: 4 }], next_cursor: null });
  assert.equal(await planung.todoistAktualisieren({ erzwingen: true, fetchImpl }), "");
  const texte = planung.alleAufgaben().map((a) => a.text);
  assert.deepEqual(texte, ["Rechnung schreiben"]);

  store.setSettings({ ...store.getSettings(), todoistToken: "" });
  assert.deepEqual(planung.alleAufgaben(), []);
});

test("ein Fehler bei Todoist behält den letzten Stand und sagt das", async () => {
  frischerTag();
  store.setSettings({ ...store.getSettings(), todoistToken: "abc" });
  store.setTodoist({ abgerufen: new Date(Date.now() - 3600000).toISOString(), aufgaben: [{ id: "todoist:1", text: "Alt", minuten: 30, wichtigkeit: 2, erledigt: false, erstellt: todayIso() }] });
  const fetchImpl = async () => antwortJson(401, { error: "nein" });
  const hinweis = await planung.todoistAktualisieren({ erzwingen: true, fetchImpl });
  assert.match(hinweis, /Token abgelehnt/);
  assert.match(hinweis, /Stand von \d\d:\d\d Uhr/);
  assert.deepEqual(planung.alleAufgaben().map((a) => a.text), ["Alt"]);
});

test("Abhaken einer Todoist Aufgabe schliesst sie dort und erst dann hier", async () => {
  frischerTag();
  store.setSettings({ ...store.getSettings(), todoistToken: "abc" });
  store.setTodoist({ abgerufen: new Date().toISOString(), aufgaben: [{ id: "todoist:9", text: "Angebot", minuten: 30, wichtigkeit: 2, erledigt: false, erstellt: todayIso(), quelle: "todoist" }] });

  const fehlschlag = await planung.aufgabeErledigen("todoist:9", { fetchImpl: async () => antwortJson(500) });
  assert.equal(fehlschlag.ok, false);
  assert.equal(planung.alleAufgaben().length, 1, "bei einem Fehler bleibt sie offen");

  let ziel = "";
  const ok = await planung.aufgabeErledigen("todoist:9", { fetchImpl: async (url) => { ziel = url; return antwortJson(204); } });
  assert.equal(ok.ok, true);
  assert.match(ok.text, /auch in Todoist/);
  assert.match(ziel, /tasks\/9\/close/);
  assert.equal(planung.alleAufgaben().length, 0);
});

test("der Tagesplan legt keine Aufgabe auf das Training aus dem Profil", () => {
  frischerTag();
  const wochentag = new Date(`${todayIso()}T12:00:00`).getDay();
  store.setProfile({ ...PROFIL, sessions: [{ type: "strength", minutes: 75, weekday: wochentag, startsAt: "07:00" }] });
  store.setAufgaben([{ id: "a1", text: "Angebot", minuten: 60, wichtigkeit: 3, erledigt: false, erstellt: `${todayIso()}T06:00:00` }]);
  const { zeiten } = planung.tagesplan(heuteUm("06:00"));
  assert.equal(zeiten.bloecke.length, 1);
  assert.ok(zeiten.bloecke[0].von >= heuteUm("08:15"), "beginnt erst nach dem Training");
  assert.match(planung.tagesplanText(heuteUm("06:00")), /\d\d:\d\d bis \d\d:\d\d: Angebot \(wichtig\)/);
});

test("angenommene Dauern aus Todoist stehen im Plan dabei", () => {
  frischerTag();
  store.setSettings({ ...store.getSettings(), todoistToken: "abc" });
  store.setTodoist({ abgerufen: new Date().toISOString(), aufgaben: [{ id: "todoist:5", text: "Mails", minuten: 30, wichtigkeit: 2, erledigt: false, erstellt: todayIso(), quelle: "todoist", dauerAngenommen: true }] });
  assert.match(planung.tagesplanText(heuteUm("06:00")), /keine Dauer, gerechnet ist mit 30 Minuten/);
});

test("der Wochenplan sagt, wenn kein Kalender verbunden ist", () => {
  frischerTag();
  store.setAufgaben([{ id: "a1", text: "Steuer", minuten: 90, wichtigkeit: 3, erledigt: false, erstellt: `${todayIso()}T06:00:00` }]);
  const text = planung.wochenplanTextFuer(heuteUm("06:00"));
  assert.match(text, /Steuer \(90 min, wichtig\)/);
  assert.match(text, /Kein Kalender verbunden/);
});

test("die Trainingsanpassung liest Schlaf aus dem Health Import und den Plan aus dem Profil", () => {
  frischerTag();
  const tag = todayIso();
  const wochentag = new Date(`${tag}T12:00:00`).getDay();
  store.setProfile({ ...PROFIL, sessions: [{ type: "strength", minutes: 75, weekday: wochentag, startsAt: "18:00" }] });
  store.setDay(tag, { ...store.getDay(tag), gesundheit: { schlafMinuten: 310 } });
  const text = planung.trainingsanpassungText({ gestresst: true });
  assert.match(text, /^Heute deutlich leichter\./);
  assert.match(text, /Krafttraining, 75 Minuten, aus deinem Trainingsplan, 18:00 Uhr/);
  assert.match(text, /5 Stunden 10 Minuten Schlaf/);
  assert.match(text, /Du hast gesagt, dass du gestresst bist/);
});

test("ohne Einheit im Profil sagt die Anpassung das dazu", () => {
  frischerTag();
  assert.match(planung.trainingsanpassungText(), /keine Einheit/);
});

/* ---------- Rezepte ---------- */

test("Rezepte: eine Sojaallergie aus dem Fragebogen sperrt jedes Sojagericht", async () => {
  const { rezeptVorschlaege } = await import("./assistant.js");
  const { ZUTATEN } = await import("@daevo/core");
  frischerTag();
  store.setProfile({ ...PROFIL, ernaehrung: { allergien: ["Soja"] } });
  for (const art of ["fruehstueck", "mittagessen", "abendessen", "snack"]) {
    const r = rezeptVorschlaege({ art, jetzt: new Date(2026, 9, 12, 7, 0) });
    assert.ok(r.empfehlungen.length > 0, art);
    for (const e of r.empfehlungen) {
      for (const { z } of e.rezept.zutaten) {
        assert.ok(!(ZUTATEN[z].allergene || []).includes("Soja"), `${e.rezept.id} enthält Soja`);
      }
    }
  }
});

test("Rezepte: eintragen schreibt Posten, deren Summe die angezeigte Summe ist", async () => {
  const { rezeptVorschlaege, rezeptEintragen } = await import("./assistant.js");
  const tag = frischerTag();
  const r = rezeptVorschlaege({ art: "mittagessen", jetzt: new Date(2026, 9, 12, 12, 0) });
  const e = r.empfehlungen[0];
  rezeptEintragen(e, { day: tag });
  assert.equal(store.getDay(tag).meals.at(-1).text, e.rezept.name);
  assert.ok(Math.abs(kcalVon(tag) - e.summe.kcal) <= 2, `${kcalVon(tag)} gegen ${e.summe.kcal}`);
});

test("Rezepte: eine vorbeigegangene Mahlzeit rechnet mit dem vollen Tag, für morgen", async () => {
  const { rezeptVorschlaege } = await import("./assistant.js");
  frischerTag();
  const r = rezeptVorschlaege({ art: "fruehstueck", jetzt: new Date(2026, 9, 12, 21, 0) });
  assert.equal(r.morgen, true);
  assert.ok(r.ziel.kcal > 400, String(r.ziel.kcal));
});

test("Verschieben setzt den Tag, nimmt die Aufgabe aus heute und zieht eine frühere Frist mit", () => {
  frischerTag();
  const morgen = new Date(`${todayIso()}T12:00:00`);
  morgen.setDate(morgen.getDate() + 2);
  const tag = morgen.toISOString().slice(0, 10);
  store.setAufgaben([{ id: "a1", text: "Angebot", minuten: 30, wichtigkeit: 3, erledigt: false, faellig: todayIso(), erstellt: `${todayIso()}T06:00:00` }]);
  const a = planung.aufgabeVerschieben("a1", tag);
  assert.equal(a.ab, tag);
  assert.equal(a.faellig, tag);
  assert.equal(planung.aufgabenPlan().heute.length, 0);
  assert.equal(planung.aufgabeVerschieben("a1", "morgen"), null);
  assert.equal(planung.aufgabeVerschieben("fehlt", tag), null);
});

test("Tagesnutzung zählt einen heute bestätigten Standard als gehalten", async () => {
  const tag = frischerTag();
  const { tagesnutzungFuer } = await import("./assistant.js");
  store.setStandards([
    { id: "s1", kind: "frei", text: "Handy ab 22 Uhr weg", kadenz: "taeglich", ziel: 1, aktiv: true, seit: tag },
    { id: "s2", kind: "frei", text: "Zehn Minuten lesen", kadenz: "taeglich", ziel: 1, aktiv: true, seit: tag },
  ]);
  const data = store.getDay(tag);
  data.standards = { s1: true };
  store.setDay(tag, data);
  const teil = tagesnutzungFuer(tag).teile.find((t) => t.name === "Standards");
  // Vorher las die Zählung ein Feld, das es nicht gibt, und meldete immer null.
  assert.equal(teil.erklaerung, "1 von 2 Standards gehalten.");
});

test("Ein frischer Start legt kein zweites leeres Gespräch an und behält das alte", async () => {
  frischerTag();
  const { frischesGespraech, gespraecheMitInhalt } = await import("./assistant.js");
  const erstes = frischesGespraech();
  store.setChat([{ role: "user", text: "Wie viel Protein brauche ich?", at: new Date().toISOString() }]);
  const zweites = frischesGespraech();
  const drittes = frischesGespraech();
  assert.notEqual(zweites.id, erstes.id);
  // Zwei Starts ohne ein Wort dazwischen dürfen kein zweites leeres Gespräch erzeugen,
  // sonst schieben leere Starts die echten aus der Liste mit vierzig Plätzen.
  assert.equal(drittes.id, zweites.id);
  assert.equal(store.getGespraeche().length, 2);
  assert.deepEqual(gespraecheMitInhalt().map((g) => g.id), [erstes.id]);
  assert.equal(store.getChat().length, 0);
});

test("Nachtrag aus der Mediathek: Tag und Uhrzeit nur im erlaubten Rahmen", () => {
  const jetzt = new Date(2026, 9, 17, 21, 10);
  assert.deepEqual(nachtragZeit("2026-10-16", "13:05", jetzt), { day: "2026-10-16", at: "13:05" });
  assert.deepEqual(nachtragZeit("2026-10-15", "08:00", jetzt), { day: "2026-10-15", at: "08:00" });
  // Drei Tage zurück bietet das Blatt nicht an, also gilt jetzt.
  assert.deepEqual(nachtragZeit("2026-10-14", "08:00", jetzt), { day: "2026-10-17", at: "21:10" });
  // Heute später als jetzt ist noch nicht gegessen.
  assert.deepEqual(nachtragZeit("2026-10-17", "22:30", jetzt), { day: "2026-10-17", at: "21:10" });
  assert.deepEqual(nachtragZeit(undefined, "25:00", jetzt), { day: "2026-10-17", at: "21:10" });
});

test("Das Kalorienziel rechnet mit gemessenen Schritten, sobald die Woche genug davon hat", async () => {
  const { gemesseneSchritte } = await import("./assistant.js");
  const heute = frischerTag();
  const tag = (i) => { const d = new Date(`${heute}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - i); return d.toISOString().slice(0, 10); };
  const ohne = dayNumbers(heute).targets.kcal;
  for (const i of [1, 2, 3]) { const d = store.getDay(tag(i)); d.steps = 4000; store.setDay(tag(i), d); }
  assert.equal(gemesseneSchritte(heute), null, "drei Tage reichen nicht");
  const d4 = store.getDay(tag(4)); d4.steps = 4000; store.setDay(tag(4), d4);
  // Der heutige Tag zählt nicht mit, sonst fiele das Ziel jeden Morgen.
  const h = store.getDay(heute); h.steps = 300; store.setDay(heute, h);
  assert.equal(gemesseneSchritte(heute), 4000);
  assert.ok(dayNumbers(heute).targets.kcal < ohne, "weniger Schritte als angegeben heisst ein niedrigeres Ziel");
});

/* ---------- Dauerhafte Änderungen aus dem Gespräch ---------- */

test("eine Änderung der Trainingstage landet im Profil und im Tagesziel", async () => {
  frischerTag();
  store.setProfile({ ...PROFIL, sessions: [
    { type: "team_sport", minutes: 120, weekday: 2, startsAt: "19:00" },
    { type: "strength", minutes: 75, weekday: 1, startsAt: "07:00" },
  ] });
  const aktionen = buildActions({});
  const antwort = await aktionen.trainingsplanAendern({
    modus: "ersetzen", nurArt: "team_sport", einheiten: [{ wochentag: 4 }],
  });
  assert.match(antwort, /Trainingsplan gespeichert/);
  const plan = store.getProfile().sessions;
  assert.deepEqual(plan.map((s) => `${s.weekday}:${s.type}:${s.startsAt}`), ["1:strength:07:00", "4:team_sport:19:00"]);
});

test("ein Standard derselben Art wird geändert und nicht verdoppelt", async () => {
  frischerTag();
  const aktionen = buildActions({});
  await aktionen.standardSetzen({ text: "Ich lege das Handy jeden Tag vor 22 Uhr weg", kadenz: "taeglich", art: "handy_aus", ziel: 1, uhrzeit: "22:00" });
  const vorher = store.getStandards().filter((s) => s.kind === "handy_aus").length;
  const antwort = await aktionen.standardAusSatz("Passe meinen Mindeststandard an, nur noch dreimal die Woche vor 23 Uhr weg");
  assert.match(antwort, /Standard geändert/);
  const handy = store.getStandards().filter((s) => s.kind === "handy_aus");
  assert.equal(handy.length, vorher);
  assert.equal(handy[0].ziel, 3);
  assert.equal(handy[0].kadenz, "woechentlich");
  assert.equal(handy[0].uhrzeit, "23:00");
});

test("eigene Posten stehen auf der Einkaufsliste und überleben das Neurechnen", async () => {
  localStorage.clear();
  store.setProfile(PROFIL);
  const a = buildActions();
  const antwort = await a.einkaufslisteErgaenzen({ posten: ["Hähnchenbrust 500 g", "Brokkoli"] });
  assert.match(antwort, /Hähnchenbrust 500 g, Brokkoli/);
  let liste = store.getShoppingList();
  assert.deepEqual(liste.items.map((i) => [i.name, i.menge]), [["Hähnchenbrust", "500 g"], ["Brokkoli", ""]]);
  await a.einkaufslisteErstellen({ tage: 7 });
  liste = store.getShoppingList();
  assert.ok(liste.items.some((i) => i.name.toLowerCase().includes("brokkoli")), "Brokkoli bleibt");
  assert.ok(liste.items.some((i) => i.name.toLowerCase() === "hähnchenbrust"), "Hähnchenbrust bleibt");
});

test("eine Korrektur in einer anderen Einheit wird über Gramm umgerechnet", async () => {
  localStorage.clear();
  store.setProfile(PROFIL);
  const day = todayIso();
  store.addMeal(day, { id: "m1", text: "Honig", at: "08:00", entries: [{ name: "Honig", quantity: "15 g", kcal: 46, proteinG: 0, fatG: 0, carbsG: 11.4 }] });
  const antwort = await buildActions().mahlzeitKorrigieren({ posten: "Honig", neueMenge: 1, mengeText: "1 Teelöffel" });
  const e = store.getDay(day).meals[0].entries[0];
  assert.equal(e.quantity, "1 Teelöffel");
  assert.equal(e.kcal, 15, antwort);
});

test("Apple Health im Kontext: Nacht mit Phasen, HRV gegen den eigenen Schnitt", () => {
  const heute = "2030-01-28";
  for (let i = 0; i < 10; i++) {
    const tag = new Date(Date.parse(`${heute}T00:00:00Z`) - i * 86400000).toISOString().slice(0, 10);
    store.setDay(tag, { ...store.getDay(tag), gesundheit: { hrv: i === 0 ? 30 : 50, ruhepuls: 55 } });
  }
  store.setDay(heute, { ...store.getDay(heute), gesundheit: { hrv: 30, ruhepuls: 55, schlafMinuten: 400, tiefschlafMinuten: 50, vo2max: 47.5 } });
  const t = koerperText(heute);
  assert.match(t, /Schlaf letzte Nacht 6 h 40 \(davon 0 h 50 Tiefschlaf\)/);
  assert.match(t, /HRV 30 ms, Schnitt 28 Tage 48/);
  assert.match(t, /VO2max 47,5 ml\/kg\/min/);
  assert.equal(koerperText("2031-06-01"), "");
});

test("einmalige Erinnerung wird angelegt, vorbei heisst abgelehnt und weggeräumt", async () => {
  const aktionen = buildActions({});
  const morgen = new Date(Date.now() + 86400000);
  const z = (n) => String(n).padStart(2, "0");
  const datum = `${morgen.getFullYear()}-${z(morgen.getMonth() + 1)}-${z(morgen.getDate())}`;
  const ok = await aktionen.erinnerungAnlegen({ text: "die Wäsche", uhrzeit: "22:30", tage: [], datum });
  assert.match(ok, /^Erinnerung angelegt: Wäsche, morgen, 22:30, einmalig\./);
  const vorbei = await aktionen.erinnerungAnlegen({ text: "Ofen", uhrzeit: "00:00", tage: [], datum: "2020-01-01" });
  assert.doesNotMatch(vorbei, /angelegt/);
  // Eine einmalige von gestern fällt beim nächsten Lesen aus der Liste.
  const s = store.getSettings();
  store.setSettings({ ...s, eigeneErinnerungen: [...s.eigeneErinnerungen, { id: "alt", text: "Alt", uhrzeit: "08:00", tage: [], datum: "2020-01-01" }] });
  const offen = erinnerungenAufgeraeumt();
  assert.ok(offen.some((e) => e.text === "Wäsche"));
  assert.ok(!offen.some((e) => e.id === "alt"));
});

test("eine wiederkehrende Erinnerung mit gleichem Text ersetzt die alte, statt doppelt zu kommen", async () => {
  const aktionen = buildActions({});
  const s = store.getSettings();
  store.setSettings({ ...s, eigeneErinnerungen: [{ id: "fest", text: "Schlaf Supplements", uhrzeit: "21:54", tage: [] }] });
  const antwort = await aktionen.erinnerungAnlegen({ text: "meine Schlaf Supplements", bezug: "schlafen", versatz: -60, tage: [] });
  assert.match(antwort, /^Erinnerung angelegt: Schlaf Supplements, täglich, 1 Stunde vor dem Schlafen\. Die bisherige \(täglich, 21:54\) ist ersetzt\./);
  const liste = store.getSettings().eigeneErinnerungen.filter((e) => /supplements/i.test(e.text));
  assert.equal(liste.length, 1);
  assert.equal(liste[0].bezug, "schlafen");
});

test("Training für heute: dieselben Partien bringen dieselben Übungen samt Tausch, neu bringt andere", async () => {
  const a = buildActions({});
  const s0 = store.getSettings();
  store.setSettings({ ...s0, heuteTraining: undefined, heuteVerlauf: [] });
  await a.trainingHeute({ gruppen: ["brust", "schultern", "trizeps"], minuten: 60 });
  const erst = store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id);
  // Getauscht im Training: die erste Übung gegen eine andere für dieselbe Bewegung.
  heuteGetauscht(erst[0], "liegestuetz");
  // Der Eintrag rückt einen Tag zurück, als wäre das letzte Woche gewesen.
  const s = store.getSettings();
  const gestern = { ...s.heuteVerlauf[0], tag: "2000-01-01" };
  store.setSettings({ ...s, heuteTraining: undefined, heuteVerlauf: [gestern] });
  const text = await a.trainingHeute({ gruppen: ["trizeps", "brust", "schultern"] });
  assert.match(text, /Dieselben Übungen wie am/);
  const wieder = store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id);
  assert.deepEqual(wieder, ["liegestuetz", ...erst.slice(1)]);
  const neuText = await a.trainingHeute({ gruppen: [], neu: true });
  assert.match(neuText, /Neue Übungen/);
  const neu = store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id);
  assert.notDeepEqual(neu, wieder);
  store.setSettings(s0);
});

test("Training für heute: eine verschobene Reihenfolge kommt beim nächsten Mal wieder", async () => {
  const a = buildActions({});
  const s0 = store.getSettings();
  store.setSettings({ ...s0, heuteTraining: undefined, heuteVerlauf: [] });
  await a.trainingHeute({ gruppen: ["ruecken", "bizeps"], minuten: 60 });
  const erst = store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id);
  const umgestellt = [erst.at(-1), ...erst.slice(0, -1)];
  heuteVerschoben(umgestellt);
  const s = store.getSettings();
  store.setSettings({ ...s, heuteTraining: undefined, heuteVerlauf: [{ ...s.heuteVerlauf[0], tag: "2000-01-01" }] });
  await a.trainingHeute({ gruppen: ["ruecken", "bizeps"], minuten: 60 });
  assert.deepEqual(store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id), umgestellt);
  store.setSettings(s0);
});

test("Pull für morgen um 14 Uhr überschreibt heute nicht und steht morgen bereit", async () => {
  const heute = frischerTag();
  const a = buildActions({});
  await a.trainingHeute({ gruppen: ["push"], minuten: 60 });
  const d = new Date(`${heute}T12:00:00`); d.setDate(d.getDate() + 1);
  const morgen = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const text = await a.trainingHeute({ gruppen: ["pull"], tag: morgen, uhrzeit: "14:00" });
  assert.match(text, /um 14:00 steht: Rücken, Bizeps/);
  const s = store.getSettings();
  assert.equal(s.heuteTraining.tag, heute);
  assert.deepEqual(s.heuteTraining.gruppen, ["brust", "schultern", "trizeps"]);
  const geplant = s.heuteVerlauf.find((v) => v.tag === morgen);
  assert.equal(geplant.geplant, true);
  assert.equal(geplant.uhrzeit, "14:00");
  assert.deepEqual(geplant.gruppen, ["ruecken", "bizeps"]);
  // Ein Tag in der Vergangenheit wird heute.
  await a.trainingHeute({ gruppen: ["beine"], tag: "2000-01-01" });
  assert.equal(store.getSettings().heuteTraining.tag, heute);
});

test("die falsch verstandene Kalendernotiz verschwindet einmal, andere bleiben", () => {
  frischerTag();
  store.setMemories([
    { id: "1", text: "Alles, was daevo empfiehlt, kommt direkt in den Kalender.", kind: "fakt", tags: [], wichtigkeit: 3, erstellt: "2026-11-02" },
    { id: "2", text: "Therapie freitags um 13 Uhr, nicht in den Kalender eintragen.", kind: "fakt", tags: [], wichtigkeit: 3, erstellt: "2026-11-02" },
  ]);
  assert.equal(kalenderNotizAufraeumen(), 1);
  assert.deepEqual(store.getMemories().map((m) => m.id), ["2"]);
  store.setMemories([{ id: "3", text: "Alles, was daevo empfiehlt, kommt direkt in den Kalender.", kind: "fakt", tags: [], wichtigkeit: 3, erstellt: "2026-11-02" }]);
  assert.equal(kalenderNotizAufraeumen(), 0);
});

test("Abhaken lässt sich zurücknehmen, in Todoist und lokal", async () => {
  frischerTag();
  store.setSettings({ ...store.getSettings(), todoistToken: "abc" });
  store.setTodoist({ abgerufen: new Date().toISOString(), aufgaben: [{ id: "todoist:9", text: "Angebot", minuten: 30, wichtigkeit: 2, erledigt: false, erstellt: todayIso(), quelle: "todoist" }] });
  const ok = await planung.aufgabeErledigen("todoist:9", { fetchImpl: async () => antwortJson(204) });
  assert.equal(planung.alleAufgaben().length, 0);
  let ziel = "";
  const zurueck = await planung.aufgabeWiederOeffnen(ok.rueck, { fetchImpl: async (url) => { ziel = url; return antwortJson(204); } });
  assert.equal(zurueck.ok, true);
  assert.match(ziel, /tasks\/9\/reopen/);
  assert.deepEqual(planung.alleAufgaben().map((a) => a.text), ["Angebot"]);

  store.setSettings({ ...store.getSettings(), todoistToken: "" });
  store.setAufgaben([{ id: "a1", text: "Steuer", minuten: 30, wichtigkeit: 2, erledigt: false, erstellt: todayIso() }]);
  const lokal = await planung.aufgabeErledigen("a1");
  assert.equal(store.getAufgaben()[0].erledigt, true);
  await planung.aufgabeWiederOeffnen(lokal.rueck);
  assert.equal(store.getAufgaben()[0].erledigt, false);
});

test("ein Markenprodukt wird gefunden, eingetragen und beim nächsten Mal ohne Netz aus der eigenen Liste genommen", async () => {
  frischerTag();
  const echt = globalThis.fetch;
  const aufrufe = [];
  // Die alte Suche antwortet mit 503, die Suche nach Marke liefert ESN.
  globalThis.fetch = async (url) => {
    aufrufe.push(String(url));
    if (String(url).includes("brands_tags=esn")) {
      return new Response(JSON.stringify({ products: [
        { code: "4260682262912", product_name: "Instant Rice Pudding", brands: "ESN", nutriments: { "energy-kcal_100g": 373, proteins_100g: 7.7, fat_100g: 0.7, carbohydrates_100g: 83 } },
        { code: "4250519650715", product_name: "Designer Whey", brands: "ESN", nutriments: { "energy-kcal_100g": 523, proteins_100g: 73, fat_100g: 5.2, carbohydrates_100g: 9.2 } },
      ] }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("<html>", { status: 503, headers: { "content-type": "text/html" } });
  };
  try {
    const aktionen = buildActions({});
    const a = await aktionen.produktNachschlagen({ suche: "ESN Instant Rice Pudding", gramm: 75, erfassen: true });
    assert.match(a, /Auf 75 g: 280 kcal/);
    assert.match(a, /Eingetragen\./);
    const w = await aktionen.produktNachschlagen({ suche: "ESN Designer Whey", gramm: 45 });
    assert.match(w, /Je 100 g: 376 kcal/);
    assert.match(w, /aus den Makros gerechnet/);
    globalThis.fetch = async () => { throw new Error("kein Netz"); };
    const b = await aktionen.produktNachschlagen({ suche: "esn instant rice pudding", gramm: 75 });
    assert.match(b, /schon einmal nachgeschlagen/);
    const nichts = await aktionen.produktNachschlagen({ suche: "Marke Unbekannt Riegel" });
    assert.match(nichts, /^Noch nicht gespeichert\./);
  } finally {
    globalThis.fetch = echt;
  }
});

test("ein eigenes Lebensmittel gilt beim Erfassen, beim Nachschlagen und im Gespräch", async () => {
  frischerTag();
  const aktionen = buildActions({});
  const a = await aktionen.lebensmittelAnlegen({ name: "Omas Zimtkringel", kcal: 350, proteinG: 5, fatG: 18, carbsG: 40 });
  assert.match(a, /^Angelegt: Omas Zimtkringel, je 100 g 350 kcal/);
  // Der Regelweg kennt Omas Zimtkringel nicht, mit der eigenen Liste wird er eingetragen.
  const e = await aktionen.mahlzeitErfassen("200 g Omas Zimtkringel");
  assert.match(e, /700 kcal|Omas Zimtkringel/);
  const tag = store.getDay(todayIso());
  const posten = tag.meals.at(-1).entries.find((x) => x.name === "Omas Zimtkringel");
  assert.equal(posten.kcal, 700);
  const n = await aktionen.produktNachschlagen({ suche: "Omas Zimtkringel", gramm: 100 });
  assert.match(n, /dein eigenes Lebensmittel/);
  const f = await aktionen.lebensmittelAnlegen({ name: "X", kcal: 300, proteinG: 90, fatG: 20, carbsG: 10 });
  assert.match(f, /^Noch nicht gespeichert\./);
});

test("der Zyklus wird im Gespräch eingetragen und mit Empfehlung zurückgegeben", async () => {
  const aktionen = buildActions({});
  const heute = todayIso();
  const a = await aktionen.zyklus({ aktion: "periode_beginn" });
  assert.match(a, /^Eingetragen: Periode ab /);
  assert.match(a, /Zyklustag 1, Periode\./);
  const b = await aktionen.zyklus({ aktion: "symptome", symptome: ["kraempfe", "unsinn"] });
  assert.match(b, /drei Vierteln der Sätze/);
  assert.deepEqual(store.getSettings().zyklus.symptome[heute], ["kraempfe"]);
  assert.match(await aktionen.zyklus({ aktion: "symptome", symptome: ["unsinn"] }), /^Noch nicht gespeichert\./);
});

test("Der Coach streicht und tauscht einzelne Übungen selbst, und es gilt beim nächsten Mal", async () => {
  frischerTag();
  const a = buildActions({});
  const s0 = store.getSettings();
  store.setSettings({ ...s0, heuteTraining: undefined, heuteVerlauf: [] });
  await a.trainingHeute({ gruppen: ["pull"], minuten: 60 });
  const vorher = store.getSettings().heuteTraining.einheit.positionen;
  const erste = vorher[0];
  const letzte = vorher[vorher.length - 1];
  const text = await a.trainingHeute({ weglassen: [letzte.name], tauschen: [erste.name.split(" ")[0] + " " + (erste.name.split(" ")[1] ?? "")] });
  assert.match(text, /Gestrichen: /);
  assert.match(text, /Getauscht: /);
  const nachher = store.getSettings().heuteTraining.einheit.positionen;
  assert.equal(nachher.length, vorher.length - 1);
  assert.ok(!nachher.some((p) => p.id === letzte.id));
  assert.notEqual(nachher[0].id, erste.id);
  // Eine Übung, die es in der Einheit nicht gibt, meldet das, statt still nichts zu tun.
  assert.match(await a.trainingHeute({ weglassen: ["Bankdrücken"] }), /^NICHT_GESPEICHERT|steht nicht in der Einheit/);
  // Am nächsten Mal mit denselben Partien bleibt es so.
  const s = store.getSettings();
  store.setSettings({ ...s, heuteTraining: undefined, heuteVerlauf: s.heuteVerlauf.map((v) => ({ ...v, tag: "2000-01-01" })) });
  await a.trainingHeute({ gruppen: ["pull"], minuten: 60 });
  const wieder = store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id);
  assert.deepEqual(wieder, nachher.map((p) => p.id));
  store.setSettings(s0);
});

test("aufgabenAufraeumen nimmt Satzreste wie „dass ich das machen muss“ einmal weg", () => {
  const s0 = store.getSettings();
  store.setSettings({ ...s0, aufgabenGeprueft: false });
  const jetzt = new Date().toISOString();
  store.setAufgaben([
    { id: "a", text: "dass ich das machen muss", minuten: 30, wichtigkeit: 2, erledigt: false, erstellt: jetzt },
    { id: "b", text: "Angebot schreiben", minuten: 30, wichtigkeit: 2, erledigt: false, erstellt: jetzt },
    { id: "c", text: "Dass Formular", minuten: 30, wichtigkeit: 2, erledigt: false, erstellt: jetzt, quelle: "todoist" },
  ]);
  assert.equal(aufgabenAufraeumen(), 1);
  assert.deepEqual(store.getAufgaben().map((a) => a.id), ["b", "c"]);
  assert.equal(aufgabenAufraeumen(), 0);
  store.setSettings({ ...store.getSettings(), aufgabenGeprueft: s0.aufgabenGeprueft });
});

test("Abneigungen aus dem Gespräch sperren Rezepte, Frischkäse auch Hüttenkäse", async () => {
  const { meidenAusNotizen } = await import("./assistant.js");
  const { rezeptGesperrt, REZEPTE } = await import("@daevo/core");
  const meiden = meidenAusNotizen([
    { text: "Mag keinen Frischkäse.", tags: ["ernährung"] },
    { text: "Hat heute keine Zeit für Training.", tags: ["training"] },
  ]);
  assert.deepEqual(meiden, ["Frischkäse"]);
  const huette = REZEPTE.find((r) => r.id === "huettenkaese-reiswaffeln");
  assert.ok(rezeptGesperrt(huette, { meiden }));
  const quark = REZEPTE.find((r) => r.id === "quark-beeren");
  assert.equal(rezeptGesperrt(quark, { meiden }), null);
});

test("Diktierte Übungen finden die Übung in der Datenbank, so wie sie im Studio heissen", () => {
  const faelle = {
    "Seitheben im Kabelzug": "Einarmiges Seitheben am Kabel",
    Pushdowns: "Trizepsdrücken am Kabel (beidarmig)",
    "Cable Crunches": "Cable Crunch",
    Kniebeugen: "Kniebeuge (Langhantel)",
    Klimmzüge: "Klimmzug",
    "Hammer Curls": "Hammer-Curl",
    "Bizeps Curls Kurzhantel": "Kurzhantel-Curl",
    "Curls am Kabel": "Bizeps Curl am Kabel (Stange)",
    "Latziehen eng": "Latzug enger Griff",
    "Kurzhantel Schulterdrücken": "Schulterdrücken (Kurzhantel)",
  };
  for (const [gesagt, name] of Object.entries(faelle)) assert.equal(uebungZuName(gesagt, { ort: "studio" })?.name, name, gesagt);
  // Was keine Übung ist, wird nicht geraten.
  assert.equal(uebungZuName("Fahrrad"), null);
});

test("Diktierte Einheit: Sätze wie gesagt, Supersatz als Paar hintereinander, Unbekanntes bleibt drin", () => {
  const r = einheitAusDiktat([
    { name: "Pushdowns", saetze: 3, superset: "Cable Crunches" },
    { name: "Bankdrücken", saetze: 4, wdh: "6 bis 8" },
    { name: "Cable Crunches", saetze: 3 },
    { name: "Sandsack Schlagen", saetze: 2 },
  ], { ort: "studio" });
  assert.deepEqual(r.positionen.map((p) => p.saetze), [3, 3, 4, 2]);
  assert.equal(r.positionen[0].superset, "A");
  assert.equal(r.positionen[1].name, "Cable Crunch");
  assert.equal(r.positionen[1].superset, "A");
  assert.equal(r.positionen[2].wdh, "6-8");
  assert.deepEqual(r.unbekannt, ["Sandsack Schlagen"]);
  assert.match(r.positionen[3].id, /^eigen-/);
});

test("Training für heute aus dem Diktat: genau diese Einheit, mit Cardio, danach ergänzbar", async () => {
  const a = buildActions({});
  store.setSettings({ ...store.getSettings(), heuteTraining: undefined, heuteVerlauf: [] });
  const text = await a.trainingHeute({
    uebungen: [
      { name: "Bankdrücken", saetze: 3 }, { name: "Seitheben im Kabelzug", saetze: 3 },
      { name: "Pushdowns", saetze: 3, superset: "Cable Crunches" }, { name: "Cable Crunches", saetze: 3 },
    ],
    cardio: [{ art: "Fahrrad", minuten: 30, km: 15 }],
  });
  assert.doesNotMatch(text, /NICHT_GESPEICHERT/);
  assert.match(text, /so wie du sie gesagt hast/);
  assert.match(text, /im Supersatz mit Cable Crunch/);
  assert.match(text, /Fahrrad, 30 Minuten, 15 km/);
  const ht = store.getSettings().heuteTraining;
  assert.equal(ht.eigen, true);
  assert.deepEqual(ht.einheit.positionen.map((p) => p.name), ["Bankdrücken", "Einarmiges Seitheben am Kabel", "Trizepsdrücken am Kabel (beidarmig)", "Cable Crunch"]);
  assert.ok(ht.einheit.dauerMin >= 30 + 10);
  // Dazu kommt eine Übung, eine andere bekommt mehr Sätze. Der Rest bleibt.
  await a.trainingHeute({ hinzufuegen: [{ name: "Bankdrücken", saetze: 5 }, { name: "Face Pulls", saetze: 2 }] });
  const neu = store.getSettings().heuteTraining.einheit.positionen;
  assert.equal(neu.length, 5);
  assert.equal(neu[0].saetze, 5);
  assert.equal(neu[4].name, "Face Pull");
  assert.equal(store.getSettings().heuteTraining.cardio[0].art, "Fahrrad");
});

const importe = await import("./assistant.js");

test("ein abfotografierter Trainingsplan wird der eigene Plan, Unbekanntes bleibt mit Namen", () => {
  frischerTag();
  const text = importe.planImportieren([
    { titel: "Push", uebungen: [{ name: "Bankdrücken", saetze: 4, wdh: "6-8" }, { name: "Seitheben", saetze: 3, wdh: "12-15" }] },
    { titel: "Pull", uebungen: [{ name: "Klimmzüge", saetze: 3, wdh: "6-10" }, { name: "Zirkusnummer Spezial", saetze: 3, wdh: "10" }] },
  ], "2026-11-24");
  const plan = store.getSettings().plan;
  assert.equal(plan.einheiten.length, 2);
  assert.equal(plan.beginn, "2026-11-24");
  assert.equal(plan.einheiten[0].positionen[0].saetze, 4);
  assert.equal(plan.einheiten[0].positionen[0].wdh, "6-8");
  assert.ok(plan.einheiten[1].positionen.some((p) => p.id.startsWith("eigen-")));
  assert.match(text, /Zirkusnummer Spezial/);
});

test("ein Ernährungsplan wird zu eigenen Rezepten mit Abgleich am Ziel", () => {
  frischerTag();
  const posten = (kcal, p) => [{ name: "Test", quantity: "100 g", kcal, proteinG: p, fatG: 10, carbsG: 40 }];
  const text = importe.ernaehrungsplanImportieren([
    { art: "fruehstueck", name: "Porridge", posten: posten(500, 30), offen: [] },
    { art: "abendessen", name: "Reis mit Hähnchen", posten: posten(700, 50), offen: ["Geheimsauce"] },
  ]);
  assert.equal(store.getSettings().eigeneRezepte.length, 2);
  assert.match(text, /1200 kcal/);
  assert.match(text, /jede Menge mal/);
  assert.match(text, /Geheimsauce/);
});

test("eine Frist vom Modell bleibt, auch ohne Wichtigkeit", async () => {
  frischerTag();
  await buildActions({}).aufgabeAnlegen({ text: "Rechnung Müller verschicken", minuten: 15, faellig: "2026-12-01" });
  const a = store.getAufgaben().find((x) => x.text.startsWith("Rechnung"));
  assert.equal(a.faellig, "2026-12-01");
  assert.equal(a.minuten, 15);
});

test("eine gewählte Mahlzeit von heute geht mit einem Tipp in den Tag, nie in die Zukunft", () => {
  const tag = frischerTag();
  const frueh = new Date(`${tag}T07:00:00`).getTime();
  importe.essenWahlSetzen(tag, "abendessen", { name: "Reis mit Hähnchen", posten: [{ name: "Reis", quantity: "200 g", kcal: 260, proteinG: 5, fatG: 1, carbsG: 57 }] });
  const r = importe.geplanteMahlzeitEintragen("abendessen", frueh);
  assert.ok(r);
  assert.equal(r.kcal, 260);
  assert.equal(r.at, "07:00", "eine geplante Uhrzeit nach jetzt wird jetzt");
  const mahlzeit = store.getDay(tag).meals.find((m) => m.id === r.id);
  assert.equal(mahlzeit.entries[0].name, "Reis");
  assert.equal(importe.essenWahlFuer(tag).length, 0, "die Wahl fällt weg, der Eintrag gilt");
});

test("der Vorschlag von daevo lässt sich ebenso eintragen", () => {
  const tag = frischerTag();
  const frueh = new Date(`${tag}T06:30:00`).getTime();
  const plan = importe.tagesessenFuer(tag, frueh).mahlzeiten.find((m) => m.rezept?.posten?.length);
  if (!plan) return;
  const r = importe.geplanteMahlzeitEintragen(plan.art, frueh);
  assert.ok(r);
  assert.equal(store.getDay(tag).meals.find((m) => m.id === r.id).entries.length, plan.rezept.posten.length);
});

test("ein eigenes Lebensmittel schlägt den Tabelleneintrag mit demselben Wort", async () => {
  frischerTag();
  const aktionen = buildActions({});
  await aktionen.lebensmittelAnlegen({ name: "Omas Kuchen", kcal: 350, proteinG: 5, fatG: 18, carbsG: 40 });
  await aktionen.mahlzeitErfassen("200 g Omas Kuchen");
  const posten = store.getDay(todayIso()).meals.at(-1).entries.find((x) => x.name === "Omas Kuchen");
  assert.ok(posten, "Omas Kuchen fehlt");
  assert.equal(posten.kcal, 700);
  // Ohne den Zusatz bleibt ein Kuchen aus der Tabelle.
  await aktionen.mahlzeitErfassen("100 g Kuchen");
  assert.ok(store.getDay(todayIso()).meals.at(-1).entries.some((x) => x.name === "Kuchen"));
});

/* ---------- Energie: Ursachen und Muster ---------- */

function tagMit(tag, mahlzeiten) {
  const d = store.getDay(tag);
  d.meals = mahlzeiten.map(({ at, kcal, proteinG, carbsG }) => ({
    at, text: "Test", entries: [{ name: "Test", quantity: "1 Portion", kcal, proteinG, fatG: 10, carbsG }],
  }));
  store.setDay(tag, d);
}

test("niedrige Energie nennt die Ursachen aus den Zahlen des Tages", () => {
  const tag = frischerTag();
  const gestern = (() => { const x = new Date(`${tag}T12:00:00`); x.setDate(x.getDate() - 1); return todayIso(x); })();
  tagMit(gestern, [{ at: "23:10", kcal: 700, proteinG: 30, carbsG: 60 }]);
  tagMit(tag, [{ at: "00:00", kcal: 2000, proteinG: 80, carbsG: 150 }]);
  const { analyse } = energieCheck(3);
  assert.equal(analyse.niedrig, true);
  const ids = analyse.ursachen.map((u) => u.id);
  assert.ok(ids.includes("menge"), ids.join());
  assert.ok(ids.includes("spaetEssen") || analyse.weitere > 0, ids.join());
  assert.ok(analyse.ursachen.length <= 3);
});

test("gute Energie nennt keine Ursachen", () => {
  frischerTag();
  const { analyse } = energieCheck(8);
  assert.equal(analyse.niedrig, false);
  assert.equal(analyse.ursachen.length, 0);
});

test("Berichtszeiträume: Monate erst ab dem Starttag, Seit ich daevo nutze, Bericht ohne Vergleich", async () => {
  const { berichtZeitraeume, berichtFuer, nutztSeit } = await import("./assistant.js");
  const { store } = await import("./storage.js");
  const meal = { id: "m", text: "Reis", at: "12:00", source: "hand", entries: [{ name: "Reis", quantity: "100 g", kcal: 130, proteinG: 3, fatG: 0, carbsG: 28 }], feeling: null };
  for (const tag of ["2025-09-10", "2026-04-02", "2026-11-20", "2026-12-10"]) {
    const d = store.getDay(tag); d.meals = [{ ...meal, id: `m${tag}` }]; store.setDay(tag, d);
  }
  const heute = "2026-12-15";
  store.setSettings({ ...store.getSettings(), nutztSeit: undefined });
  assert.equal(nutztSeit(heute), "2025-09-10");
  store.setSettings({ ...store.getSettings(), nutztSeit: "2026-11-01" });
  assert.equal(nutztSeit(heute), "2026-11-01");
  const z = berichtZeitraeume(heute);
  assert.ok(z.some((x) => x.wert === "seit" && /daevo nutze/.test(x.name)));
  assert.deepEqual(z.filter((x) => /^\d{4}-\d{2}$/.test(x.wert)).map((x) => x.wert), ["2026-12", "2026-11"]);
  const b = berichtFuer("seit", heute);
  assert.equal(b.von, "2026-11-01");
  assert.equal(b.bis, heute);
  // Ein Monat beginnt nie vor dem Start.
  assert.equal(berichtFuer("2026-11", heute).von, "2026-11-01");
  store.setSettings({ ...store.getSettings(), nutztSeit: "2026-11-10" });
  assert.equal(berichtFuer("2026-11", heute).von, "2026-11-10");
  // Ein Starttag in der Zukunft gilt nicht.
  store.setSettings({ ...store.getSettings(), nutztSeit: "2027-01-01" });
  assert.equal(nutztSeit(heute), "2025-09-10");
});

test("Ein gespeichertes Rezept wird mit den hinterlegten Mengen eingetragen, ohne Zutatenfrage", async () => {
  const tag = frischerTag();
  store.setSettings({
    ...store.getSettings(),
    eigeneRezepte: [{ id: "r1", name: "Overnight Oats Classic", posten: [
      { name: "Haferflocken", quantity: "50 g", kcal: 186, proteinG: 6.8, fatG: 3.3, carbsG: 30 },
      { name: "Milch", quantity: "150 ml", kcal: 71, proteinG: 5, fatG: 2.5, carbsG: 7 },
      { name: "Joghurt", quantity: "150 g", kcal: 110, proteinG: 6, fatG: 4, carbsG: 7 },
    ] }],
  });
  const antwort = await buildActions({}).mahlzeitErfassen("Heute Morgen meine Overnight Oats Classic gegessen");
  assert.equal(kcalVon(tag), 367);
  assert.deepEqual(postenVon(tag), ["50 g Haferflocken", "150 ml Milch", "150 g Joghurt"]);
  assert.match(antwort, /wie immer/);
  assert.doesNotMatch(antwort, /wie viel (Milch|Joghurt|Haferflocken)/i);
});

test("Ein Rezept mit halber Portion und einem zweiten Lebensmittel im Satz", async () => {
  const tag = frischerTag();
  store.setSettings({
    ...store.getSettings(),
    eigeneRezepte: [{ id: "r1", name: "Overnight Oats Classic", posten: [
      { name: "Haferflocken", quantity: "50 g", kcal: 186, proteinG: 6.8, fatG: 3.3, carbsG: 30 },
    ] }],
  });
  await buildActions({}).mahlzeitErfassen("halbe Overnight Oats Classic und 1 Apfel");
  const posten = postenVon(tag);
  assert.ok(posten.includes("25 g Haferflocken"), posten.join(", "));
  assert.ok(posten.some((p) => /Apfel/i.test(p)), posten.join(", "));
});

test("Zu Hause: alle genannten Posten in einem Aufruf, Vorrat gemerkt, Frage nach Ideen", async () => {
  frischerTag();
  store.setShoppingList({ erstelltAm: "2026-12-16T10:00:00Z", tage: 7, items: [
    { key: "eier", name: "Eier", stand: "offen" },
    { key: "reis", name: "Reis", stand: "offen" },
    { key: "kartoffeln", name: "Kartoffeln", stand: "offen" },
    { key: "suesskartoffeln", name: "Süßkartoffeln", stand: "offen" },
    { key: "tomaten", name: "Tomaten", stand: "offen" },
    { key: "huhn", name: "Hähnchenbrust", stand: "offen" },
  ] });
  const antwort = await buildActions({}).einkaufslisteAbhaken({ posten: "Eier, Reis, Kartoffeln, Tomate, Tofu", stand: "zuhause" });
  const stand = Object.fromEntries(store.getShoppingList().items.map((i) => [i.name, i.stand]));
  assert.equal(stand.Eier, "zuhause");
  assert.equal(stand.Reis, "zuhause");
  assert.equal(stand.Kartoffeln, "zuhause");
  assert.equal(stand.Tomaten, "zuhause");
  // Kartoffeln trifft nicht die Süßkartoffeln, und Hähnchenbrust bleibt offen.
  assert.equal(stand["Süßkartoffeln"], "offen");
  assert.equal(stand["Hähnchenbrust"], "offen");
  assert.match(antwort, /Nicht auf der Liste: Tofu/);
  assert.match(antwort, /Soll ich dir Ideen geben/);
  assert.ok(store.getFridge().includes("Tofu"));
  assert.ok(store.getFridge().includes("Eier"));
});

test("Einzelner Posten gekauft: die kurze Antwort bleibt", async () => {
  frischerTag();
  store.setShoppingList({ erstelltAm: "2026-12-16T10:00:00Z", tage: 7, items: [{ key: "reis", name: "Reis", stand: "offen" }, { key: "eier", name: "Eier", stand: "offen" }] });
  const antwort = await buildActions({}).einkaufslisteAbhaken({ posten: "Reis", stand: "gekauft" });
  assert.equal(antwort, "Reis: gekauft. Noch 1 Posten offen.");
});

/** Der Plan ohne Fettdruck und Striche, für die Prüfung Zeile für Zeile. */
const ohneForm = (t) => t.replace(/\*\*/g, "").replace(/^- /gm, "");

test("Plan aus dem Vorrat: nur Vorrat, Frühstück ohne Kartoffeln, nie dieselbe Eiweißquelle zweimal am Tag", async () => {
  frischerTag();
  store.setFridge(["Eier", "Reis", "Kartoffeln", "Süßkartoffeln", "Paprika", "Tomaten", "TK Gemüse", "Putenhackfleisch", "Tofu", "Fisch"]);
  const text = ohneForm(await buildActions({}).vorratsplanErstellen({ tage: 3 }));
  assert.doesNotMatch(text.split("Das Frühstück bleibt klein")[0], /Linsen|Kichererbsen|Kidneybohnen|Vollkorn|Spinat|Haferflocken/);
  const tage = text.split(/\n(?=\w+, \d+\. )/).filter((t) => /^\w+, \d+\. /.test(t));
  assert.equal(tage.length, 3);
  for (const t of tage) {
    const frueh = /Frühstück: ([^.]+)\./.exec(t)?.[1] ?? "";
    assert.doesNotMatch(frueh, /Kartoffel|Reis|Fisch|Putenhack/, `Frühstück: ${frueh}`);
    const zeilen = t.split("\n").filter((l) => /^(Frühstück|Mittag|Abend):/.test(l));
    assert.equal(zeilen.length, 3);
    const eiweiss = zeilen.map((l) => (/Tofu/.test(l) ? "tofu" : /Eier|Rührei/.test(l) ? "ei" : /Putenhack/.test(l) ? "pute" : /Fisch/.test(l) ? "fisch" : "?"));
    assert.equal(new Set(eiweiss).size, 3, `dieselbe Eiweißquelle am selben Tag: ${eiweiss.join(",")}`);
    const hauptBeilagen = zeilen.slice(1).map((l) => (/Reis/.test(l) ? "reis" : /Süßkartoffel/.test(l) ? "sk" : /Kartoffeln/.test(l) ? "k" : "?"));
    assert.notEqual(hauptBeilagen[0], hauptBeilagen[1], "dieselbe Beilage zu Mittag und Abend");
  }
  // Mittag von Tag eins und zwei sind nicht gleich.
  const mittag = tage.map((t) => /Mittag: ([^.]+)\./.exec(t)?.[1]);
  assert.notEqual(mittag[0], mittag[1]);
});

test("Plan aus dem Vorrat: leerer Vorrat, nicht Erkanntes und fehlende Frühstückszutat werden gesagt", async () => {
  frischerTag();
  assert.match(await buildActions({}).vorratsplanErstellen({}), /Vorrat ist leer/);
  store.setFridge(["Reis", "Hähnchenbrust", "Brokkoli", "Zaubermehl"]);
  const text = ohneForm(await buildActions({}).vorratsplanErstellen({ tage: 1 }));
  assert.match(text, /Fürs Frühstück ist nichts im Vorrat/);
  assert.match(text, /Nicht erkannt und nicht verplant: Zaubermehl/);
  assert.match(text, /Mittag: Hähnchenbrust/);
});

test("Foto vom Kühlschrank: der alte Vorrat kommt nicht in den Plan, der Nachtrag baut auf dem Plan auf", async () => {
  frischerTag();
  store.setFridge(["Vollkornbrot", "Hähnchenbrust", "Putenhackfleisch", "Nudeln"]);
  const nachricht = "Das hab ich noch in meinem Kühlschrank, mach mir daraus einen Plan für zwei Tage, ich hab zusätzlich noch Haferflocken Reis und Kartoffeln";
  const anbieter = { available: true, generateJson: async () => ({ beschreibung: "Kühlschrank", zutaten: ["Skyr", "Eier", "Zucchini"], unsicher: ["Maultaschen"] }) };
  const anhaenge = [{ mediaType: "image/jpeg", data: "x" }];
  const aktionen = buildActions({ anbieter, anhaenge, nachricht });
  // Das Modell nennt Brot, das niemand gesagt hat. Es kommt nicht hinein.
  const text = await aktionen.vorratsplanErstellen({ tage: 2, zutaten: ["Vollkornbrot"] });
  const plan = text.split("Gut passen würde noch")[0];
  assert.match(plan, /^Nur aus dem, was du hast: Skyr, Eier, Zucchini, Haferflocken, Reis, Kartoffeln\./);
  assert.doesNotMatch(plan, /brot|Hähnchen|Pute|Nudeln/i);
  assert.match(text, /unsicher und deshalb nicht verplant: Maultaschen/);
  assert.match(text, /Gut passen würde noch: Hähnchenbrust/);
  assert.equal(aktionen.vorratsplanPruefen(`${text.replace("Zucchini", "Zucchini und Vollkornbrot")}`), text);
  assert.equal(aktionen.vorratsplanPruefen(text), null);

  const neu = await buildActions({ nachricht: "Hab ich da" }).vorratsplanErstellen({ dazu: ["Hähnchenbrust", "Beeren"] });
  assert.match(neu, /Hähnchenbrust mit/);
  assert.doesNotMatch(neu, /brot|Pute|Nudeln/i);
  assert.equal(neu.split("\n").filter((z) => /^- Am Tag:/.test(z)).length, 2);
});

test("Foto nicht lesbar: kein geratener Plan aus altem Vorrat", async () => {
  frischerTag();
  store.setFridge(["Vollkornbrot", "Eier"]);
  const anbieter = { available: true, generateJson: async () => { throw new Error("Failed to fetch"); } };
  const text = await buildActions({ anbieter, anhaenge: [{ mediaType: "image/jpeg", data: "x" }], nachricht: "Mach mir daraus einen Plan" }).vorratsplanErstellen({});
  assert.match(text, /^Das Foto konnte ich nicht lesen/);
  assert.doesNotMatch(text, /Vollkornbrot/);
});

test("Plan ohne Foto und ohne Liste sagt, womit er rechnet, und wirft Verneintes raus", async () => {
  frischerTag();
  store.setFridge(["Vollkornbrot", "Eier", "Reis", "Hähnchenbrust"]);
  const text = await buildActions({ nachricht: "Mach mir einen Plan aus meinem Kühlschrank, kein Brot mehr da" }).vorratsplanErstellen({ tage: 1 });
  assert.match(text, /^Aus deinem gespeicherten Vorrat: Eier, Reis, Hähnchenbrust\. Ist davon etwas weg, sag es mir/);
  assert.ok(!store.getFridge().includes("Vollkornbrot"));
});

test("Gewohnte Zutaten: nur was in den letzten Wochen eingetragen wurde", async () => {
  const tag = frischerTag();
  const { gewohnteZutaten } = await import("./assistant.js");
  const d = store.getDay(tag);
  d.meals = [{ id: "m", text: "x", at: "12:00", source: "hand", feeling: null, entries: [
    { name: "Hähnchenbrust", quantity: "200 g", kcal: 220, proteinG: 46, fatG: 2, carbsG: 0 },
    { name: "Reis", quantity: "250 g", kcal: 325, proteinG: 7, fatG: 1, carbsG: 70 },
    { name: "Ei", quantity: "3", kcal: 215, proteinG: 19, fatG: 14, carbsG: 1 },
  ] }];
  store.setDay(tag, d);
  const keys = gewohnteZutaten();
  assert.ok(keys.includes("reis"), keys.join(","));
  assert.ok(keys.includes("ei"));
  assert.ok(!keys.includes("linsen"));
  assert.ok(!keys.includes("kichererbsen"));
});

test("Essen bis drei Uhr nachts gehört zum Vortag", () => {
  // Sonntag, 20. Dezember, 1:34 Uhr: die Pide ist das Essen vom Samstag.
  const nacht = new Date(2026, 11, 20, 1, 34, 0);
  assert.deepEqual(nachtragZeit(undefined, undefined, nacht), { day: "2026-12-19", at: "01:34" });
  // Eine genannte Uhrzeit vom Abend davor liegt nicht in der Zukunft.
  assert.deepEqual(nachtragZeit(undefined, "20:00", nacht), { day: "2026-12-19", at: "20:00" });
  // Ab drei Uhr gilt der Kalendertag.
  const frueh = new Date(2026, 11, 20, 3, 0, 0);
  assert.deepEqual(nachtragZeit(undefined, undefined, frueh), { day: "2026-12-20", at: "03:00" });
});

test("Unverträglichkeit und Muskelkater, im Gespräch gesagt, wirken in der App", async () => {
  const { ernaehrungMitNotizen } = await import("./assistant.js");
  const { katerAusSatz } = await import("./regeneration-daten.js");
  for (const text of ["Ich bin laktoseintolerant", "Ich bin allergisch gegen Paprika und Nüsse", "Bin Vegetarier", "Meine Schwester ist vegan"]) await buildActions().merken({ text, art: "fakt", wichtigkeit: 5, schlagworte: ["ernährung"] });
  const e = ernaehrungMitNotizen({ ernaehrung: { form: "omnivor", unvertraeglichkeiten: ["Histamin"] } });
  assert.deepEqual(e.unvertraeglichkeiten, ["Histamin", "Laktose"]);
  assert.ok(e.allergien.includes("Schalenfrüchte"));
  assert.ok(e.meiden.includes("Paprika"));
  assert.equal(e.form, "vegetarisch");
  assert.deepEqual(katerAusSatz("Hab voll Muskelkater in den Beinen"), ["quadrizeps", "beinbeuger"]);
  assert.deepEqual(katerAusSatz("Der Muskelkater in den Beinen ist weg"), []);
});

test("Übungsnamen in Mehrzahl und anderer Reihenfolge treffen die richtige Übung", () => {
  for (const [name, id] of [["Air Squats", "kniebeuge-ohne-gewicht"], ["einarmiger Latzug", "latzug-einarmig"], ["Hammercurls", "hammer-curl"],
    ["Unterarmstütz", "plank"], ["Schulterdrücken Maschine", "schulterdruecken-maschine"], ["Kniebeugen", "kniebeuge-langhantel"], ["Ausfallschritte", "ausfallschritt"]]) {
    assert.equal(uebungZuName(name)?.id, id, name);
  }
});

test("Diktat: eigene Wörter aus Protokoll und Verbesserungen, ohne KI bleibt der Satz", async () => {
  const { diktatEigene, diktatVerbessern, hoerfehlerMerken } = await import("./assistant.js");
  const vorher = store.getSettings();
  store.setSettings({ ...vorher, apiKey: "", trainingslog: [{ datum: "2026-12-20", uebung: "bankdruecken", saetze: [] }], hoerfehler: {} });
  assert.equal(hoerfehlerMerken({ trizoma: "Trizeps" }), true);
  assert.equal(hoerfehlerMerken({}), false);
  assert.deepEqual(diktatEigene().slice(0, 2), ["Trizeps", "Bankdrücken"]);
  assert.equal(await diktatVerbessern("Fokus Brust und Schulter"), "Fokus Brust und Schulter");
  store.setSettings(vorher);
});

const vorTagen = (n) => new Date(Date.parse(`${todayIso()}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
const satz3 = [{ kg: 40, wdh: 10, rir: 2 }, { kg: 40, wdh: 9, rir: 1 }, { kg: 40, wdh: 8, rir: 1 }];
const protokoll = (tage, ids) => tage.flatMap((n) => ids.map((uebung) => ({ datum: vorTagen(n), uebung, einheit: "Push", saetze: satz3 })));

test("Training für heute kommt aus dem Protokoll, nicht aus einem alten Vorschlag", async () => {
  frischerTag();
  const a = buildActions({});
  const s0 = store.getSettings();
  // Aus dem Betrieb vom 28. Dezember 2026: diese Einheit hatte daevo einmal
  // vorgeschlagen, gemacht hat er sie nie.
  const fremd = ["push-press", "reverse-curl"].map((id) => ({ id, name: id, saetze: 2, wdh: "6-10", reserve: 2, pauseSek: 90 }));
  const gemacht = ["bankdruecken", "butterfly-maschine", "seitheben-maschine", "schulterdruecken-maschine", "preacher-curl", "eigen-curl-am-turm"];
  store.setSettings({ ...s0, plan: undefined, heuteTraining: undefined, trainingslog: [...protokoll([4, 11], gemacht), ...protokoll([90], ["dips"])],
    heuteVerlauf: [{ tag: vorTagen(7), schluessel: "bizeps+brust+schultern", gruppen: ["brust", "schultern", "bizeps"], minuten: 45, variante: 0, ersetzt: {}, einheit: { titel: "x", fokus: "x", dauerMin: 45, positionen: fremd } }] });
  const text = await a.trainingHeute({ gruppen: ["brust", "schultern", "bizeps"], minuten: 45 });
  const ids = store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id);
  assert.ok(ids.length >= 4, ids.join());
  assert.deepEqual(ids.filter((id) => !gemacht.includes(id)), []);
  assert.match(text, /Alle Übungen stammen aus deinen Trainings/);
  assert.doesNotMatch(text, /Dieselben Übungen|\(neu\)/);
  // Ohne KI, mit seinem Satz: eine Einheit für heute, kein Hinweis auf den Wochenplan.
  const { text: offline } = await ask("Erstell mir bitte kurz ein Trainingsplan für heute Fokus Brust, Schulter, Bizeps, für 45 bis 50 Minuten, guck dabei, welche Übungen ich auf die letzten Trainings gemacht hatte", {});
  assert.match(offline, /Alle Übungen stammen aus deinen Trainings/);
  // Am selben Tag noch einmal gefragt: dieselbe Einheit.
  await a.trainingHeute({ gruppen: ["brust", "schultern", "bizeps"], minuten: 45 });
  assert.deepEqual(store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id), ids);
  store.setSettings(s0);
});

test("Training für heute: fehlt eine Partie im Protokoll, steht neu dabei", async () => {
  frischerTag();
  const a = buildActions({});
  const s0 = store.getSettings();
  store.setSettings({ ...s0, plan: undefined, heuteTraining: undefined, heuteVerlauf: [], trainingslog: protokoll([3], ["bankdruecken", "schraegbankdruecken", "butterfly-maschine"]) });
  const text = await a.trainingHeute({ gruppen: ["brust", "bizeps"], minuten: 45 });
  const pos = store.getSettings().heuteTraining.einheit.positionen.map((p) => p.id);
  assert.ok(pos.includes("bankdruecken") && pos.includes("schraegbankdruecken"));
  assert.match(text, /Neu für dich, weil im Protokoll dafür zu wenig steht/);
  assert.match(text, /\(neu\)/);
  // Ohne Protokoll behauptet niemand etwas anderes.
  store.setSettings({ ...s0, plan: undefined, heuteTraining: undefined, heuteVerlauf: [], trainingslog: [] });
  assert.match(await a.trainingHeute({ gruppen: ["brust"], minuten: 45 }), /nicht nach deinen letzten Trainings gebaut/);
  store.setSettings(s0);
});

test("Anderes Gym: gilt nur heute, markiert auch früher Gemachtes und lässt sich zurücknehmen", async () => {
  frischerTag();
  const { anderesGymAn } = await import("./assistant.js");
  const s0 = store.getSettings();
  store.setSettings({ ...s0, plan: undefined, heuteTraining: undefined, heuteVerlauf: [], anderesGym: null, trainingslog: protokoll([1, 8], ["bankdruecken", "butterfly-maschine", "preacher-curl"]) });
  const sag = async (t) => (await ask(t, {})).text;
  // Im selben Satz ein Training: beides passiert, ohne Gewichte von zu Hause.
  const text = await sag("Ich bin heute in einem anderen Gym, stell mir ein Training für Brust und Bizeps zusammen, 45 Minuten");
  assert.equal(anderesGymAn(), true);
  assert.match(text, /Training für heute steht/);
  assert.match(text, /anderen Gym: die Gewichte zählen nicht/);
  assert.doesNotMatch(text, /Heute \d+ kg/);
  assert.match(await sag("Bin doch wieder im normalen Gym"), /Heute dein normales Gym/);
  assert.equal(anderesGymAn(), false);
  // Rückwirkend, und nur an diesem Tag.
  assert.match(await sag("Das Training gestern war in einem anderen Gym"), /Die Gewichte zählen nicht/);
  const markiert = store.getSettings().trainingslog.filter((e) => e.anderesGym).map((e) => e.datum);
  assert.deepEqual([...new Set(markiert)], [vorTagen(1)]);
  assert.equal(anderesGymAn(), false);
  store.setSettings(s0);
});

test("ein Training zählt im Balance Board einmal, auch wenn es im Kalender steht", async () => {
  frischerTag();
  const { balanceFuer } = await import("./assistant.js");
  const tag = "2026-10-13";
  const t = (uid, von, bis, titel) => ({ uid, titel, von: new Date(`${tag}T${von}:00`).getTime(), bis: new Date(`${tag}T${bis}:00`).getTime(), ganztags: false });
  const fitness = () => balanceFuer(1, tag).bereiche.find((b) => b.bereich === "fitness").minuten;
  store.setKalender({ ...store.getKalender(), termine: [t("a", "16:00", "17:30", "Training: Krafttraining"), t("b", "20:00", "22:00", "Volleyball")] });
  store.setDay(tag, { ...store.getDay(tag), trainings: [{ id: "x", type: "strength", at: "16:05", minutes: 70 }] });
  assert.equal(fitness(), 70 + 120);
  // Ohne Uhrzeit ersetzt es den Termin, zu dem kein anderes Training gehört.
  store.setDay(tag, { ...store.getDay(tag), trainings: [{ id: "x", type: "strength", at: "16:05", minutes: 70 }, { id: "y", type: "team_sport", minutes: 100 }] });
  assert.equal(fitness(), 70 + 100);
});

test("ein Termin von später zählt im Balance Board noch nicht, für den Rat schon", async () => {
  frischerTag();
  const { balanceFuer } = await import("./assistant.js");
  const heute = todayIso();
  const jetzt = Date.now();
  const ende = jetzt + 3600000;
  store.setKalender({ ...store.getKalender(), termine: [{ uid: "s", titel: "Volleyball", von: jetzt + 60000, bis: ende, ganztags: false }] });
  const fitness = (o) => balanceFuer(1, heute, o).bereiche.find((b) => b.bereich === "fitness").minuten;
  assert.equal(fitness(), 0);
  assert.ok(fitness({ mitGeplantem: true }) > 0);
});

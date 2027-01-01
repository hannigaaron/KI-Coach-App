/**
 * Über hundert Sätze aus dem Alltag, ohne KI, jeder mit der Antwort, die
 * stimmen muss. Die Uhr steht fest auf Mittwoch, 14. Oktober 2026, 14:00.
 * ">>" trennt Sätze eines Gesprächs, geprüft wird die letzte Antwort.
 */
import { test, mock } from "node:test";
import assert from "node:assert/strict";

mock.timers.enable({ apis: ["Date"], now: new Date(2026, 9, 14, 14, 0, 0) });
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
globalThis.fetch = async () => { throw new TypeError("kein Netz"); };
const { store } = await import("./storage.js");
const echt = await import("./assistant.js");
/** Wie echt, nur bestätigt es jeden Vorschlag sofort, wie ein Tipp auf Eintragen. */
const A = { ...echt, ask: async (s, o) => { const r = await echt.ask(s, o); for (const id of r.entwuerfe || []) echt.vorschlagEintragen(id); return r; } };
const { ausTerminHeraus } = await import("./mitteilungen.js");
const { terminGedaechtnisLeeren } = await import("./termin-sprache.js");

function frisch() {
  localStorage.clear();
  terminGedaechtnisLeeren();
  store.setProfile({ name: "Aaron", sex: "male", ageYears: 23, heightCm: 184, weightKg: 87, goal: "maintain", dailySteps: 12000, wakeTime: "07:00", sleepTime: "23:00",
    sessions: [{ type: "strength", weekday: 1, startsAt: "18:00", minutes: 60 }, { type: "strength", weekday: 4, startsAt: "18:00", minutes: 60 }] });
  A.ensureStandards();
  store.setGespraeche([{ id: "g1", titel: "", nachrichten: [], zuletzt: new Date().toISOString() }]);
  store.setAktivesGespraech("g1");
  for (const text of ["Steuer machen", "Zahnarzt anrufen", "Angebot schreiben"]) A.aufgabeAnlegen({ text });
}
async function sag(gespraech) {
  frisch();
  let r;
  for (const satz of gespraech.split(" >> ")) r = await A.ask(satz);
  return r.sprich || r.text;
}

const ZAHN = "Trag morgen um 15 Uhr Zahnarzt ein";
const SZENARIEN = {
  Termine: [
    [ZAHN, /^Termin steht: Zahnarzt, morgen, 15:00 bis 16:00\./],
    ["Morgen 15 Uhr Zahnarzt", /^Termin steht: Zahnarzt, morgen, 15:00/],
    ["Ich hab am Freitag um 10 einen Termin beim Friseur", /Friseur, Freitag, 16\. Oktober, 10:00/],
    ["Neuer Termin Dienstag 18 Uhr Essen mit Max", /Essen mit Max, Dienstag, 20\. Oktober, 18:00/],
    ["Trag mir bitte für übermorgen von 9 bis 11 Meeting mit David ein", /Meeting mit David, Freitag, 16\. Oktober, 09:00 bis 11:00/],
    ["Donnerstag um halb vier Physio", /Physio, morgen, 15:30/],
    ["Am 20. Oktober um 14 Uhr Steuerberater", /Steuerberater, Dienstag, 20\. Oktober, 14:00/],
    ["äh trag mal bitte morgen so um viertel nach drei zahnarzt ein", /Zahnarzt, morgen, 15:15/],
    ["morgen von zehn bis zwölf uhr kunde schmidt und danach um 14 uhr meeting mit david", /Kunde Schmidt, morgen, 10:00 bis 12:00[\s\S]*Meeting mit David, morgen, 14:00/],
    ["hey kannst du mir für nächsten Dienstag um 9 den Steuerberater eintragen", /^Termin steht: Steuerberater, Dienstag, 20\. Oktober, 09:00/],
    ["ich treff mich am Samstag um 19 Uhr mit Jonas", /Treffen mit Jonas, Samstag, 17\. Oktober, 19:00/],
    ["Wir haben Donnerstag um 11 ein Zoom Meeting mit dem Marketing Team", /Zoom Meeting mit dem Marketing Team, morgen, 11:00/],
    ["Trag morgen um 20 Uhr Volleyball bis 22 Uhr ein", /Volleyball, morgen, 20:00 bis 22:00/],
    ["Am Freitag 20 bis 22 Uhr Training", /Training, Freitag, 16\. Oktober, 20:00 bis 22:00/],
    ["Kannst du mir morgen von 8 bis 10 Zeit für Content blocken", /Termin steht: Content, morgen, 08:00 bis 10:00/],
    ["Ich muss am 3. November um 12 zum Bürgeramt", /Bürgeramt, Dienstag, 3\. November, 12:00/],
    ["Blockier mir morgen 2 Stunden für Content", /^Um wie viel Uhr ist „Content“/],
    ["Trag Kino am Freitag ein >> um 20 Uhr", /Kino, Freitag, 16\. Oktober, 20:00/],
    [`${ZAHN} >> verschieb den Zahnarzt auf 16 Uhr`, /^Termin verschoben: Zahnarzt, jetzt morgen, 16:00/],
    [`${ZAHN} >> verschieb das auf übermorgen`, /verschoben: Zahnarzt, jetzt Freitag, 16\. Oktober, 15:00/],
    [`${ZAHN} >> nee warte um 14 Uhr`, /verschoben: Zahnarzt, jetzt morgen, 14:00/],
    [`${ZAHN} >> doch um 16 Uhr >> dauert 2 Stunden`, /morgen, 16:00 bis 18:00/],
    [`${ZAHN} >> sag den Zahnarzt ab`, /^Termin gelöscht: Zahnarzt/],
    [`${ZAHN} >> sag den Zahnarzt ab >> rückgängig`, /steht wieder: morgen, 15:00/],
    [`${ZAHN} >> kannst du den Termin löschen`, /„Zahnarzt“ ist wieder raus/],
    [`${ZAHN} >> Mein Termin um 15 Uhr morgen wurde abgesagt`, /^Termin gelöscht: Zahnarzt/],
    [`${ZAHN} >> Bin ich morgen um 15 Uhr frei`, /^Nein, morgen um 15:00 liegt „Zahnarzt“/],
    [`${ZAHN} >> passt morgen um 15:30 noch was rein`, /^Nein, morgen um 15:30 liegt „Zahnarzt“/],
    [`${ZAHN} >> Wann hab ich morgen Zeit`, /07:00 bis 15:00[\s\S]*16:00 bis 23:00/],
    [`${ZAHN} >> Wann ist mein Zahnarzt Termin`, /^Zahnarzt: morgen, 15:00/],
    [`${ZAHN} >> Trag morgen um 15:30 Uhr Friseur ein`, /überschneidet sich mit „Zahnarzt“/],
    [`${ZAHN} >> erinner mich eine Stunde vorher daran`, /^Erinnerung angelegt: Zahnarzt, morgen, 14:00/],
    ["Trag morgen 15 Uhr Zahnarzt ein und erinner mich um 14 Uhr daran", /Termin steht: Zahnarzt[\s\S]*Erinnerung angelegt: Zahnarzt, morgen, 14:00/],
    ["Trag Donnerstag 15 Uhr Kundin Anna ein >> Kundin Anna kommt Donnerstag um 16 Uhr statt 15 Uhr", /verschoben: Kundin Anna, jetzt morgen, 16:00/],
    ["Trag Donnerstag 15 Uhr Kundin Anna ein >> Anna hat abgesagt", /^Termin gelöscht: Kundin Anna/],
    ["Mach morgen um 9 einen Block für Buchhaltung bis 11", /Buchhaltung, morgen, 09:00 bis 11:00/],
    ["Der Termin mit Max fällt aus", /„Max“ finde ich nicht/],
    ["Sag alle Termine morgen ab", /Alle auf einmal lösche ich nicht/],
    ["Wann hab ich am Wochenende Zeit", /Samstag[\s\S]*Sonntag/],
    ["Bin ich morgen um 15 Uhr frei", /^Ja, morgen um 15:00 ist frei/],
  ],
  Aufgaben: [
    ["Ich muss morgen das Paket abholen", /^Steht auf der Liste: Paket abholen, .*fällig morgen/],
    ["Ich muss bis Freitag das Angebot rausschicken", /Angebot rausschicken, .*fällig Fr 16\. Okt\./],
    ["Ich muss bis morgen 15 Uhr das Angebot rausschicken", /Angebot rausschicken \(bis 15:00\)/],
    ["Schreib auf dass ich Mama anrufen muss", /Liste: Mama anrufen/],
    ["Kannst du aufschreiben dass ich Zahnpasta kaufen muss", /Liste: Zahnpasta kaufen/],
    ["Denk dran dass ich Freitag Miete überweisen muss", /Liste: Miete überweisen, .*fällig Fr 16\. Okt\./],
    ["Notier mal Reifen wechseln", /Liste: Reifen wechseln/],
    ["Schreib auf Hund impfen lassen", /Liste: Hund impfen lassen/],
    ["Ich muss heute noch einkaufen, die Wäsche machen und Mama anrufen", /Einkaufen[\s\S]*Wäsche machen[\s\S]*Mama anrufen/],
    ["Ich muss heute noch einkaufen, dem Steuerberater antworten und mit Mia zum Zahnarzt", /^Auf deiner Liste:\n- Einkaufen, 45 Min\., fällig heute\n- Steuerberater antworten, .*fällig heute\n- Zahnarzt mit Mia, .*fällig heute$/],
    ["Ich muss bis Freitag das Angebot rausschicken, einkaufen und Mama anrufen", /^Auf deiner Liste:\n- Angebot rausschicken, 45 Min\., wichtig, fällig Fr 16\. Okt\.\n- Einkaufen, 45 Min\.\n- Mama anrufen, 15 Min\.$/],
    ["muss noch dringend die Versicherung kündigen bis Ende des Monats", /Versicherung kündigen, .*wichtig, fällig Sa 31\. Okt\./],
    ["Ich darf nicht vergessen den Müll rauszubringen", /Liste: Müll rausbringen/],
    ["todo website texte schreiben", /Liste: Website texte schreiben/],
    ["Hak Steuer machen ab", /^Abgehakt: Steuer machen/],
    ["Angebot ist fertig geschrieben", /^Abgehakt: Angebot schreiben/],
    ["Ich hab die Steuer endlich fertig", /^Abgehakt: Steuer machen/],
    ["Hab Steuer und Angebot erledigt", /Steuer machen[\s\S]*Angebot schreiben/],
    ["Streich das Angebot", /^Gelöscht: Angebot schreiben/],
    ["Ich muss nicht mehr zum Zahnarzt", /^Gelöscht: Zahnarzt anrufen/],
    ["Mach die Steuer auf Priorität 1", /Steuer machen ist jetzt wichtig/],
    ["Steuer machen ist wichtig", /Steuer machen ist jetzt wichtig/],
    ["Verschieb die Steuer auf morgen", /^Verschoben: Steuer machen, jetzt morgen/],
    ["Verschieb alle Aufgaben auf morgen", /^Verschoben auf morgen: Steuer machen, Zahnarzt anrufen, Angebot schreiben/],
    ["Welche Aufgaben sind offen", /Angebot schreiben[\s\S]*Steuer machen/],
    ["Wir brauchen noch Haferflocken und Milch", /^Auf der Liste: Haferflocken, Milch/],
    ["Die Steuer kann ich erst nächste Woche machen", /^Verschoben: Steuer machen, jetzt Montag, 19\. Oktober/],
    ["Steuer hab ich schon", /^Abgehakt: Steuer machen/],
    ["Muss ich Aufwärmsätze machen", /^Fünf Minuten locker/],
    ["Milch und Eier kaufen auf die Liste", /Auf der Liste: Milch, Eier/],
  ],
  Training: [
    ["2 Stunden Volleyball", /^Mannschaftssport, 120 Minuten/],
    ["anderthalb Stunden Gym", /^Kraft, 90 Minuten/],
    ["Training beendet nach 75 Minuten", /^Kraft, 75 Minuten/],
    ["war beim Volleyball von 20 bis 22 Uhr", /^Mannschaftssport, 120 Minuten/],
    ["Am Samstag war ich 90 Minuten wandern", /^Ausdauer, 90 Minuten eingetragen, Samstag/],
    ["War heute Morgen 45 Minuten laufen und danach 20 Minuten dehnen", /Ausdauer, 45[\s\S]*Mobility, 20/],
    ["Bin fertig mit dem Training >> 75 Minuten", /^Kraft, 75 Minuten/],
    ["Hab 45 min Push gemacht", /^Kraft, 45 Minuten/],
    ["Ich hab gestern und heute je eine Stunde trainiert", /60 Minuten eingetragen, gestern\.\nKraft, 60 Minuten eingetragen\. Heute 1/],
    ["ich muss noch 3 Eier essen", /^Mach das/],
    ["Heute Pause", /Ruhetag/],
    ["Hab nur 30 Minuten Zeit fürs Training", /^Training für heute steht: Ganzkörper, etwa 2\d Minuten/],
    ["Meine Schulter zwickt was soll ich trainieren", /^Heute ohne Schulter\. Nimm Beine/],
    ["Mein Knie tut weh kann ich Beine machen", /^Heute ohne Knie/],
    ["Training fällt heute aus dafür morgen um 17 Uhr", /^Verschoben: Krafttraining, Do\., 15\. Okt\., 17:00/],
    ["Ab jetzt dienstags und freitags 20 bis 22 Uhr Volleyball", /Dienstag 20:00 Mannschaftssport 120 Minuten.*Freitag 20:00 Mannschaftssport 120 Minuten/],
    ["Jeden Montag um 18 Uhr Volleyball", /Montag 18:00 Mannschaftssport/],
  ],
  Gemischt: [
    ["Hab 3 Eier gegessen und morgen um 15 Uhr Zahnarzt", /Termin steht: Zahnarzt, morgen[\s\S]*Soll ich das Essen so eintragen/],
    ["Morgen um 10 Kunde Müller und ich muss noch das Angebot schreiben", /^In deinem Kalender:\n- Kunde Müller, morgen, 10:00 bis 11:00\n\nAuf deiner Liste:\n- Angebot schreiben/],
    ["500 ml Wasser getrunken und 45 Minuten Gym und ich muss noch einkaufen", /500 ml[\s\S]*Kraft, 45[\s\S]*Einkaufen/],
    ["Morgen 14 Uhr Push und um 18 Uhr Essen mit Max", /Donnerstag, 15\. Oktober um 14:00 steht: Brust[\s\S]*Essen mit Max, morgen, 18:00/],
    ["Ich hab 84 kg heute morgen", /^84 kg eingetragen/],
    ["Bin um 1 ins Bett und um 7 aufgestanden", /^Check-in gespeichert/],
    ["Hab Kreatin und Magnesium genommen", /^Gut\. Kalorien haben sie keine/],
    ["drei Eier zwei Scheiben Brot", /174 g Ei[\s\S]*brot/],
    ["200 g Reis gegessen", /200 g Reis/],
  ],
  Fragen: [
    ["Wie viel Protein brauche ich am Tag?", /^Dein Ziel sind 139 g am Tag/],
    ["Wie viel Kreatin soll ich nehmen?", /^3 bis 5 g/],
    ["Macht Kreatin Haarausfall?", /keinen Beleg/],
    ["Hilft Magnesium gegen Krämpfe?", /^Meist nicht/],
    ["Wie viel Vitamin D soll ich nehmen?", /20 µg/],
    ["Welche Supplements sind sinnvoll?", /Kreatin.*Vitamin D/],
    ["Brauche ich BCAAs?", /^Spar dir das Geld/],
    ["Bis wann darf ich heute noch Kaffee trinken?", /^Bis etwa 14:00\. Du willst heute um 23:00/],
    ["Machen Kohlenhydrate abends dick?", /^Die Uhrzeit ist egal/],
    ["Darf ich abends Kohlenhydrate essen?", /^Die Uhrzeit ist egal/],
    ["Wie schnell kann ich abnehmen?", /pro Woche/],
    ["Warum nehme ich nicht ab?", /Öl, Soßen/],
    ["Wie nehme ich am Bauch ab?", /Gezielt am Bauch geht nicht/],
    ["Wie viele Sätze pro Muskel?", /10 bis 20/],
    ["Wie lange Pause zwischen den Sätzen?", /Zwei bis drei Minuten/],
    ["Was hilft gegen Muskelkater?", /Lockere Bewegung/],
    ["Cardio vor oder nach dem Krafttraining?", /^Kraft zuerst/],
    ["Wie viel Schlaf brauche ich?", /Sieben Stunden.*Bett um 23:00, Wecker um 07:00/],
    ["Wann soll ich heute ins Bett?", /^Um 23:00\. Dein Wecker geht um 07:00/],
    ["Trag heute 20 bis 22 Uhr Training Termin ein >> Was soll ich nach dem Training essen?", /Heute bist du erst um 22:00 fertig/],
    ["Trag heute 20 bis 22:30 Uhr Volleyball ein >> Wann soll ich heute ins Bett?", /wegen „Volleyball“/],
    ["Ich kann nicht einschlafen", /gleichen Zeit auf/],
    ["Was hilft gegen Stress?", /langsam atmen/],
    ["Ist Kreatin sinnvoll? >> Woher weißt du das?", /^Das stammt aus: Kreider et al\. 2017/],
    ["Ist mein Kalorienziel richtig?", /^Dein Ziel heute sind \d+ kcal/],
  ],
};

// Sätze, bei denen Eintragen der Fehler ist.
SZENARIEN["nicht eintragen"] = [
  ["Ich überlege morgen um 18 Uhr ins Kino zu gehen", /^Noch nicht eingetragen/],
  ["Vielleicht treffe ich Samstag um 15 Uhr Lisa", /^Noch nicht eingetragen/],
  ["Kaffee ist lecker", /^(?!Eingetragen:)/],
  ["Hätte ich mal keine Pizza gegessen", /die Woche zählt/],
  ["Ich sollte weniger Zucker essen", /^Guter Vorsatz/],
  ["Ich muss dir was erzählen", /^(?!Steht auf der Liste)/],
  ["Ich muss nichts mehr machen heute", /^(?!Steht auf der Liste)/],
  ["Notier dass ich Fisch nicht mag", /^Notiert/],
];

for (const [bereich, liste] of Object.entries(SZENARIEN)) {
  test(`Szenarien ohne KI, ${bereich}: ${liste.length} Sätze`, async () => {
    for (const [satz, muster] of liste) assert.match(await sag(satz), muster, satz);
  });
}

test("keine Wissensantwort ist länger als eine Handvoll Zeilen, keine trägt einen Gedankenstrich", async () => {
  for (const [satz] of SZENARIEN.Fragen) {
    const t = await sag(satz);
    assert.ok(t.length <= 330, `${satz}: ${t.length} Zeichen`);
    assert.doesNotMatch(t, /[–—]/, satz);
  }
});

test("eine Mitteilung kommt nicht mitten im Termin", () => {
  const am = (u) => new Date(`2026-10-16T${u}:00`).getTime();
  const profil = { sessions: [{ weekday: 2, startsAt: "20:00", minutes: 120 }] };
  const bis2300 = () => 1380, bis2200 = () => 1320;
  const training = [{ titel: "Training", von: am("20:00"), bis: am("22:00") }];
  const pause = { art: "pause", tag: "2026-10-16", uhrzeit: "21:00" };
  assert.equal(ausTerminHeraus(pause, training, profil, bis2300).uhrzeit, "22:10");
  assert.equal(ausTerminHeraus(pause, training, profil, bis2200), null, "zu nah am Schlafen");
  assert.equal(ausTerminHeraus({ ...pause, tag: "2026-10-13" }, [], profil, bis2300).uhrzeit, "22:10", "Training aus dem Wochenplan zählt auch");
  assert.equal(ausTerminHeraus({ ...pause, art: "eigene" }, training, profil, bis2300).uhrzeit, "21:00", "eigene Erinnerungen bleiben");
  assert.equal(ausTerminHeraus(pause, [{ titel: "Schicht", von: am("14:00"), bis: am("22:00") }], profil, bis2300).uhrzeit, "21:00");
});

test("am Feiertag bleibt nur das Nötigste, der Rest geht auf freie Tage und kommt zurück", async () => {
  mock.timers.setTime(new Date(2026, 11, 25, 10, 0, 0).getTime());
  frisch();
  store.setAufgaben(store.getAufgaben().map((a, i) => (i === 0 ? { ...a, faellig: "2026-12-25" } : a)));
  const plan = A.aufgabenPlan();
  assert.deepEqual(plan.heute.map((a) => a.text), ["Steuer machen"]);
  assert.match(plan.feiertag.text, /^Heute ist Feiertag: 1\. Weihnachtstag\. Mach nur das Nötigste, das ist eine Aufgabe\./);
  assert.match(A.tagesbriefingFuer("morgen").text, /Heute ist Feiertag: 1\. Weihnachtstag/);
  assert.match((await A.ask("Was muss ich heute machen")).text, /Heute ist Feiertag[\s\S]*Steuer machen[\s\S]*verschieb den Rest/);
  assert.match((await A.ask("verschieb den Rest")).text, /^2 Aufgaben verschoben, heute bleibt nur das Nötigste\.\n- Montag: Zahnarzt anrufen, Angebot schreiben$|^2 Aufgaben verschoben[\s\S]*- Montag: /);
  assert.ok(store.getAufgaben().slice(1).every((a) => a.ab >= "2026-12-28"), "nie auf den 26. oder den Sonntag");
  frisch();
  store.setSettings({ ...store.getSettings(), feiertagVoll: "2026-12-25" });
  assert.equal(A.aufgabenPlan().feiertag, undefined, "wer alles sehen will, sieht alles");
  mock.timers.setTime(new Date(2026, 9, 14, 14, 0, 0).getTime());
});

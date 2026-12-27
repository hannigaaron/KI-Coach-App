import test, { mock } from "node:test";
import assert from "node:assert/strict";

// Mittwoch, 14 Uhr: spät genug für Frühstück und Mittag, zu früh für "heute Abend".
const MITTWOCH = (h = 14, min = 0) => new Date(2026, 9, 14, h, min, 0);
mock.timers.enable({ apis: ["Date"], now: MITTWOCH() });

/**
 * Was der Regelweg aus gesprochenen Sätzen macht, durch die ganze Kette: `ask`,
 * Regelweg, Aktion, Speicher. Geprüft wird, was danach im Tag steht. Eine
 * Antwort kann richtig klingen, während ein falscher Eintrag dasteht, und genau
 * das ist der teuerste Fehler dieser App.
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
globalThis.fetch = async () => { throw new TypeError("fetch failed"); };

const { store } = await import("./storage.js");
const { ask: fragen, aufgabeAnlegen, vorschlagEintragen } = await import("./assistant.js");
/** Fragt und bestätigt jeden Vorschlag, wie ein Tipp auf Eintragen. */
const ask = async (s) => { const r = await fragen(s); if (bestaetigen) for (const id of r.entwuerfe || []) vorschlagEintragen(id); return r; };
let bestaetigen = true;

const HEUTE = "2026-10-14";
const GESTERN = "2026-10-13";
const VORGESTERN = "2026-10-12";

/** Spricht die Sätze nacheinander und gibt die letzte Antwort und den Speicher zurück. */
async function sag(...saetze) {
  localStorage.clear();
  store.setProfile({ name: "Test", sex: "male", ageYears: 30, heightCm: 180, weightKg: 87, goal: "maintain", dailySteps: 9000, wakeTime: "07:00", sleepTime: "23:00", sessions: [] });
  store.setGespraeche([{ id: "g1", titel: "", nachrichten: [], zuletzt: new Date().toISOString() }]);
  store.setAktivesGespraech("g1");
  aufgabeAnlegen({ text: "Steuer machen" });
  aufgabeAnlegen({ text: "Zahnarzt anrufen" });
  let antwort;
  for (const s of saetze) antwort = await ask(s);
  return antwort;
}
const essen = (tag = HEUTE) => store.getDay(tag).meals.flatMap((m) => m.entries.map((e) => `${e.quantity} ${e.name}`));
const sport = (tag = HEUTE) => (store.getDay(tag).trainings || []).map((t) => `${t.type} ${t.minutes}`);
const wasser = (tag = HEUTE) => store.getDay(tag).waterMl;
function leer(satz) {
  for (const tag of [HEUTE, GESTERN, VORGESTERN]) {
    assert.deepEqual(essen(tag), [], `${satz}: Essen am ${tag}`);
    assert.deepEqual(sport(tag), [], `${satz}: Training am ${tag}`);
    assert.equal(wasser(tag), 0, `${satz}: Wasser am ${tag}`);
  }
  assert.equal(store.getDay(HEUTE).weightKg, null, `${satz}: Gewicht`);
}

/* ---------- Nichts eintragen, was nicht passiert ist ---------- */

const NICHTS = {
  "ein Vorhaben": ["ich will heute noch trainieren", "morgen esse ich Pizza", "heute abend gibts Lasagne", "ich geh gleich 60 Minuten ins Gym",
    "morgen 45 min laufen", "ich werde heute 2 Liter Wasser trinken", "ich gönn mir später ein Eis", "Hab vor 60 Minuten Volleyball zu spielen",
    "ich nehm gleich 200 g Skyr", "wir gehen morgen Burger essen", "trag morgen 200 g Skyr ein", "Sonntag spiele ich 2 Stunden Tennis", "ich hab so Bock auf Schokolade"],
  "eine Verneinung": ["hab heute nicht 60 Minuten trainiert", "kein Frühstück gehabt", "Pizza vertrag ich nicht", "beinahe eine Pizza gegessen, aber dann doch nicht"],
  "ein Gedankenspiel": ["wenn ich eine Pizza esse, wie viel bleibt dann noch", "wenn ich eine Pizza esse komme ich drüber", "angenommen ich esse 300 g Reis", "ich hätte fast ein Eis gegessen"],
  "jemand anderes": ["meine Schwester hat Pizza und Salat gegessen", "meine Freundin hat 60 Minuten trainiert", "mein Bruder hat gestern 2 Döner gegessen", "Lisa hat 3 Eier gegessen",
    "die Kinder hatten Nudeln", "gestern hat mein Bruder 500 ml Wasser getrunken", "mein Hund hat 200 g Hähnchen gefressen", "mein Kumpel wiegt 95 kg"],
  "eine Gewohnheit": ["immer wenn ich Schokolade esse bekomme ich Bauchweh", "ich esse jeden Morgen Haferflocken"],
  "noch nicht gegessen": ["ich hab einen Döner bestellt", "ich hab Reis gekocht", "ich mach mir gerade Nudeln"],
  "zu lange her oder ungenau": ["am Freitag hab ich Pizza gegessen", "mein Gewicht war letzte Woche 88 kg"],
};
for (const [was, saetze] of Object.entries(NICHTS)) {
  test(`${was} ist kein Eintrag`, async () => {
    for (const satz of saetze) {
      const r = await sag(satz);
      leer(satz);
      assert.ok(!r.ausgeführt.some((a) => /eingetragen/.test(a)), `${satz}: Vermerk ${r.ausgeführt}`);
      // Und die Antwort bleibt beim Thema, statt aufzuzählen, was die App kann.
      assert.doesNotMatch(r.text, /^(Das habe ich nicht verstanden|Dafür brauche ich die KI|Daraus konnte ich)/, satz);
    }
  });
}

test("ein Gedankenspiel bekommt die Zahlen dazu", async () => {
  const r = await sag("wenn ich eine Pizza esse komme ich drüber");
  assert.match(r.text, /952 kcal/);
  assert.match(r.text, /Eingetragen habe ich nichts/);
});

test("der passierte Teil wird eingetragen, der andere nicht", async () => {
  await sag("ich habe Pizza gegessen und heute Abend will ich 60 Minuten trainieren");
  assert.deepEqual([essen().length, sport().length], [1, 0]);
  await sag("eigentlich wollte ich trainieren, hab aber Pizza gegessen");
  assert.deepEqual(essen(), ["400 g Pizza Margherita"]);
  await sag("keine Pizza sondern einen Salat gegessen");
  assert.deepEqual(essen(), ["80 g Salat"]);
  await sag("statt Pizza hab ich Salat gegessen");
  assert.deepEqual(essen(), ["80 g Salat"]);
  await sag("meine Schwester hat Pizza gegessen und ich einen Salat");
  assert.deepEqual(essen(), ["80 g Salat"]);
  await sag("hab nicht so viel gegessen, nur 2 Eier");
  assert.deepEqual(essen(), ["116 g Ei"]);
  await sag("hab Pizza bestellt und gegessen");
  assert.deepEqual(essen(), ["400 g Pizza Margherita"]);
  await sag("ich hab mit meiner Schwester Pizza gegessen");
  assert.deepEqual(essen(), ["400 g Pizza Margherita"]);
});

/* ---------- Der richtige Tag ---------- */

test("ein früherer Tag gilt für Training, Wasser und Gewicht, nicht nur für Essen", async () => {
  await sag("gestern 90 Minuten Volleyball gespielt");
  assert.deepEqual([sport(), sport(GESTERN)], [[], ["team_sport 90"]]);
  await sag("Montag war ich 60 Minuten laufen");
  assert.deepEqual([sport(), sport(VORGESTERN)], [[], ["cardio 60"]]);
  await sag("gestern hab ich 2 Liter Wasser getrunken");
  assert.deepEqual([wasser(), wasser(GESTERN)], [0, 2000]);
  await sag("gestern hab ich 86 kg gewogen");
  assert.deepEqual([store.getDay(HEUTE).weightKg, store.getDay(GESTERN).weightKg], [null, 86]);
  await sag("am Montag hab ich eine Pizza gegessen");
  assert.deepEqual([essen(), essen(VORGESTERN)], [[], ["400 g Pizza Margherita"]]);
  await sag("gestern 3 Eier gegessen und 60 Minuten trainiert");
  assert.deepEqual([essen(GESTERN), sport(GESTERN), sport()], [["174 g Ei"], ["strength 60"], []]);
});

test("nach Mitternacht meint heute den Tag, der gerade zu Ende geht", async () => {
  mock.timers.setTime(MITTWOCH(0, 30).getTime());
  await sag("hab heute 60 Minuten trainiert");
  assert.deepEqual([sport(), sport(GESTERN)], [[], ["strength 60"]]);
  await sag("vor 2 Stunden 200 g Skyr gegessen");
  assert.equal(store.getDay(GESTERN).meals[0].at, "22:30");
  mock.timers.setTime(MITTWOCH().getTime());
});

test("eine Uhrzeit und eine Dauer sind keine Menge", async () => {
  await sag("um 9 hab ich 3 Eier gegessen");
  assert.deepEqual([essen(), store.getDay(HEUTE).meals[0].at], [["174 g Ei"], "09:00"]);
  await sag("hab heute früh um halb acht drei Eier gegessen");
  assert.deepEqual([essen(), store.getDay(HEUTE).meals[0].at], [["174 g Ei"], "07:30"]);
  await sag("vor zwei Stunden hab ich 3 Eier gegessen");
  assert.deepEqual([essen(), store.getDay(HEUTE).meals[0].at], [["174 g Ei"], "12:00"]);
  await sag("nach 60 Minuten Training hatte ich einen Shake");
  assert.deepEqual(essen(), ["30 g Proteinpulver"]);
});

/* ---------- Was die Spracherkennung schreibt ---------- */

test("Zahlwörter, Brüche, fehlende Kommas, Tippfehler und getrennte Wörter", async () => {
  const erwartet = {
    "ich hab zweihundert Gramm Magerquark gegessen": ["200 g Magerquark"],
    "Hey Davo, ich hab zwei Eier gegessen": ["116 g Ei"],
    "200 g Reis 150 g Hähnchen 100 g Brokkoli gegessen": ["200 g Reis", "150 g Hähnchenbrust", "100 g Brokkoli"],
    "80 g Haferflocken 250 ml Milch 1 Banane 30 g Whey": ["80 g Haferflocken", "250 ml Milch", "120 g Banane", "30 g Proteinpulver"],
    "200 g Magerquarck gegessen": ["200 g Magerquark"],
    "200 Gramm Süß Kartoffel": ["200 g Süßkartoffel"],
    "ein Drittel Pizza": ["133 g Pizza Margherita"],
    "hab die Hälfte der Pizza gegessen": ["200 g Pizza Margherita"],
    "ein Viertel Liter Milch": ["250 ml Milch"],
    "ich hab Pizza ohne Käse gegessen": ["400 g Pizza Margherita"],
    "hat 2 Eier gegessen": ["116 g Ei"],
    "Whey mit 300 ml Wasser": ["30 g Proteinpulver", "300 ml Wasser"],
  };
  for (const [satz, posten] of Object.entries(erwartet)) {
    await sag(satz);
    assert.deepEqual(essen(), posten, satz);
  }
  for (const [satz, ml] of Object.entries({ "anderthalb Liter Wasser getrunken": 1500, "fünfhundert Milliliter Wasser": 500, "drei viertel Liter Wasser": 750, "nur ein Wasser getrunken": 250 })) {
    await sag(satz);
    assert.equal(wasser(), ml, satz);
  }
  await sag("ich war gerade im Gym, 60 Minuten Beine");
  assert.deepEqual(sport(), ["strength 60"], "in gerade steckt rad, das ist kein Radfahren");
});

test("was passiert ist, wird nicht mit einem Vorhaben oder einer Verneinung verwechselt", async () => {
  for (const [satz, posten] of Object.entries({
    "hab später noch 200 g Skyr gegessen": ["200 g Skyr"], "wie immer 80 g Haferflocken gegessen": ["80 g Haferflocken"], "muss zugeben ich hab 2 Pizzen gegessen": ["800 g Pizza Margherita"],
    "kannst du bitte 200 g Reis eintragen?": ["200 g Reis"], "ich esse normalerweise 80 g Haferflocken, heute 100 g Haferflocken gegessen": ["100 g Haferflocken"],
    "wenn du willst trag 200 g Skyr ein": ["200 g Skyr"], "das waren würde ich sagen 200 g Reis": ["200 g Reis"], "ich esse gerade 200 g Skyr": ["200 g Skyr"], "2 Brezeln": ["170 g Brezel"],
  })) {
    await sag(satz);
    assert.deepEqual(essen(), posten, satz);
  }
  await sag("hab 60 Minuten trainiert obwohl ich nicht wollte");
  assert.deepEqual(sport(), ["strength 60"]);
  const r = await sag("bald Feierabend, hab 500 ml Wasser getrunken");
  assert.deepEqual([wasser(), r.text.split("\n").length], [500, 1]);
  await sag("86,2 kg");
  assert.equal(store.getDay(HEUTE).weightKg, 86.2);
});

/* ---------- Mehreres in einem Satz ---------- */

test("jedes Anliegen in einem Satz kommt an", async () => {
  await sag("war 60 min im Gym, danach 300 g Skyr und 500 ml Wasser");
  assert.deepEqual([sport(), essen(), wasser()], [["strength 60"], ["300 g Skyr"], 500]);
  const r = await sag("ich hab 2 Eier gegessen, was fehlt mir noch an Protein");
  assert.deepEqual(essen(), ["116 g Ei"]);
  assert.match(r.text, /Protein 0 von 139 g[\s\S]*Karte ist noch nicht mitgerechnet/);
  await sag("200 g Reis gegessen und erinnere mich um 20 Uhr ans Dehnen");
  assert.deepEqual([essen(), store.getSettings().eigeneErinnerungen.length], [["200 g Reis"], 1]);
  await sag("heute früh 3 Eier, mittags Reis mit Hähnchen");
  assert.deepEqual(store.getDay(HEUTE).meals.map((m) => m.at), ["08:00", "12:30"]);
  // Eine Mahlzeit aus zwei Posten bleibt eine.
  await sag("100 g Reis und 200 g Hähnchen gegessen");
  assert.equal(store.getDay(HEUTE).meals.length, 1);
});

test("Essen und eine Aufgabe in einem Satz: beides kommt an", async () => {
  const offen = () => store.getAufgaben().map((a) => a.text).filter((x) => !["Steuer machen", "Zahnarzt anrufen"].includes(x));
  for (const [satz, aufgabe] of [
    ["Ich hab 200 g Skyr gegessen und muss noch die Reels schneiden", "Reels schneiden"],
    ["Oma anrufen und 200 g Skyr gegessen", "Oma anrufen"],
    ["200 g Skyr gegessen und muss danach noch einkaufen", "Einkaufen"],
    ["Erinner mich morgen an den Einkauf und ich hatte 200 g Skyr", "Einkauf"],
  ]) {
    await sag(satz);
    assert.deepEqual([essen(), offen()], [["200 g Skyr"], [aufgabe]], satz);
  }
  // Wer etwas tut, was keine eigene Aufgabe ist, bekommt keine.
  for (const satz of ["200 g Skyr gegessen und mein Bruder muss noch die Steuer machen", "200 g Skyr gegessen und danach will ich noch laufen", "200 g Skyr gegessen, soll ich noch was essen?"]) {
    await sag(satz);
    assert.deepEqual([essen(), offen()], [["200 g Skyr"], []], satz);
  }
});

/* ---------- Der Bezug auf den Satz davor ---------- */

test("lösch das wieder nimmt genau das Letzte zurück", async () => {
  for (const [erst, dann] of [["200 g Magerquark gegessen", "lösch das wieder"], ["500 ml Wasser", "mach das rückgängig"], ["hab 60 min trainiert", "lösch das wieder"], ["gestern 200 g Reis gegessen", "doch nicht"]]) {
    const r = await sag(erst, dann);
    leer(`${erst} >> ${dann}`);
    assert.deepEqual(r.ausgeführt, ["Eintrag zurückgenommen"]);
  }
  await sag("500 ml Wasser", "300 ml Wasser", "lösch das wieder");
  assert.equal(wasser(), 500, "nur das letzte Glas, nicht der ganze Tag");
  // Nach einem Themenwechsel wird gefragt und nichts gelöscht.
  const r = await sag("100 g Reis gegessen", "danke", "lösch das wieder");
  assert.deepEqual(essen(), ["100 g Reis"]);
  assert.match(r.text, /Was soll weg/);
  assert.deepEqual(r.ausgeführt, []);
});

test("eine Richtigstellung ändert den Eintrag, statt einen zweiten anzulegen", async () => {
  for (const [erst, dann, posten] of [
    ["100 g Reis gegessen", "nee, 200 g statt 100", ["200 g Reis"]],
    ["100 g Reis gegessen", "nein es waren 150 g", ["150 g Reis"]],
    ["100 g Reis gegessen", "das waren 200 g Reis", ["200 g Reis"]],
    ["100 g Reis gegessen", "ich meinte 200 g", ["200 g Reis"]],
    ["2 Eier gegessen", "es waren 3", ["174 g Ei"]],
    ["2 Eier gegessen", "es waren 3 Eier", ["174 g Ei"]],
    ["100 g Reis und 200 g Hähnchen gegessen", "das Hähnchen waren nur 150 g", ["100 g Reis", "150 g Hähnchenbrust"]],
    ["100 g Reis gegessen", "das war kein Reis sondern Nudeln", ["100 g Nudeln"]],
    ["100 g Reis gegessen", "das war aber Nudeln", ["100 g Nudeln"]],
    ["Toast mit Käse und Schinken", "ohne Käse", ["25 g Toastbrot", "20 g Kochschinken"]],
  ]) {
    await sag(erst, dann);
    assert.deepEqual(essen(), posten, `${erst} >> ${dann}`);
  }
  await sag("hab 60 min trainiert", "das waren nur 45 Minuten");
  assert.deepEqual(sport(), ["strength 45"]);
  await sag("500 ml Wasser", "das waren nur 300 ml");
  assert.equal(wasser(), 300);
});

test("das war gestern verschiebt den Eintrag", async () => {
  await sag("200 g Magerquark gegessen", "das war gestern");
  assert.deepEqual([essen(), essen(GESTERN)], [[], ["200 g Magerquark"]]);
  await sag("hab 60 min trainiert", "das war gestern");
  assert.deepEqual([sport(), sport(GESTERN)], [[], ["strength 60"]]);
  await sag("500 ml Wasser", "das war gestern");
  assert.deepEqual([wasser(), wasser(GESTERN)], [0, 500]);
  await sag("200 g Magerquark gegessen", "das war zum Frühstück");
  assert.equal(store.getDay(HEUTE).meals[0].at, "08:00");
});

test("Doppeltes nur auf ausdrücklichen Wunsch", async () => {
  const r = await sag("200 g Magerquark gegessen", "200 g Magerquark gegessen");
  assert.equal(essen().length, 1);
  assert.deepEqual(r.ausgeführt, [], "nichts eingetragen, also kein Vermerk");
  await sag("200 g Magerquark gegessen", "200 g Magerquark gegessen", "ja wirklich");
  assert.equal(essen().length, 2);
  await sag("200 g Magerquark gegessen", "noch 200 g Magerquark");
  assert.equal(essen().length, 2);
  await sag("2 Bananen", "und noch eine");
  assert.deepEqual(essen(), ["240 g Banane", "120 g Banane"]);
  const t = await sag("hab 60 min trainiert", "hab 60 min trainiert");
  assert.deepEqual([sport().length, t.ausgeführt], [1, []]);
  await sag("hab 60 min trainiert", "hab 60 min trainiert", "ja");
  assert.equal(sport().length, 2);
});

test("die Antwort auf eine Rückfrage wird verstanden", async () => {
  await sag("hab Krafttraining gemacht", "45 Minuten");
  assert.deepEqual(sport(), ["strength 45"]);
  await sag("erinnere mich an die Tablette", "um 20 Uhr");
  assert.equal(store.getSettings().eigeneErinnerungen[0].uhrzeit, "20:00");
  const r = await sag("was hab ich gestern gegessen", "und vorgestern?");
  assert.match(r.text, /Mo 12\. Okt/);
});

/* ---------- Aufgaben ---------- */

test("Aufgaben verschieben, abhaken und zurücknehmen", async () => {
  const r = await sag("verschieb die Steuer auf morgen");
  assert.equal(store.getAufgaben().find((a) => a.text === "Steuer machen").ab, "2026-10-15");
  assert.match(r.text, /^Verschoben: Steuer machen/);
  await sag("hab den Zahnarzt angerufen");
  assert.equal(store.getAufgaben().find((a) => a.text === "Zahnarzt anrufen").erledigt, true);
  await sag("neue Aufgabe Müll rausbringen", "lösch das wieder");
  assert.equal(store.getAufgaben().length, 2);
  await sag("neue Aufgabe Müll rausbringen", "erledigt");
  assert.deepEqual(store.getAufgaben().filter((a) => a.erledigt).map((a) => a.text), ["Müll rausbringen"]);
  // Der gewünschte Tag gilt auch, wenn das Training nicht im Kalender steht.
  const v = await sag("verschieb das Training auf Freitag um 17 Uhr");
  assert.doesNotMatch(v.text, /Mi\., 14/);
});

/* ---------- Beim Thema bleiben ---------- */

test("Befinden und Smalltalk bekommen eine passende Antwort", async () => {
  for (const [satz, muster] of [
    ["mir geht's nicht gut", /leid/], ["ich bin krank", /Gute Besserung/], ["ich hab Kopfschmerzen", /Glas Wasser/], ["bin satt", /Hunger/],
    ["hab nur 4 Stunden geschlafen", /wenig/], ["Rückenschmerzen seit gestern", /Rücken/], ["hab Schmerzen in der Brust beim Laufen", /Arzt/],
    ["ich krieg keine Luft", /112/], ["hatte einen schlechten Tag", /anstrengend/], ["heute lief alles super", /freut/], ["wer bist du", /daevo/],
    ["ok", /Alles klar/], ["Bankdrücken 80 kg 8 Wiederholungen", /^Im Protokoll:\n- Bankdrücken: 1 x 8, 80 kg/], ["hat Skyr viel Protein?", /g Protein/], ["passt noch ein Eis rein?", /105 kcal/],
    ["warum soll ich so viel Protein essen", /brauche ich die KI/], ["hab die Rechnung an Müller geschickt", /Aufgabe/],
  ]) {
    const r = await sag(satz);
    assert.match(r.text, muster, satz);
  }
  await sag("das Knie tut nicht mehr weh");
  assert.ok(!store.getMemories().some((m) => /^Beschwerden:/.test(m.text)), "keine neue Beschwerde");
});

test("die Schwester im Satz über Pizza schaltet die Mitteilungen nicht ab", async () => {
  await sag("meine Schwester hat Pizza gegessen");
  assert.equal(store.getSettings().belastetBis, undefined);
});

/* ---------- Funde aus der Prüfung vor TestFlight ---------- */

const { rezeptEintragen, essensVorschlaege } = await import("./assistant.js");
const log = () => (store.getSettings().trainingslog || []).map((e) => `${e.uebung}: ${e.saetze.map((x) => `${x.wdh}x${x.kg}`).join(" ")}`);

test("eine Korrektur stellt richtig und trägt nichts dazu ein", async () => {
  for (const [saetze, soll] of [
    [["30 g Mandeln gegessen", "Nee, waren zwei Handvoll"], ["60 g Mandeln"]],
    [["1 Banane gegessen", "nee, zwei Bananen"], ["240 g Banane"]],
    [["2 Eier gegessen", "Mach mal 4 Eier draus"], ["232 g Ei"]],
    [["Ein Glas Milch getrunken", "Doch zwei Gläser"], ["500 ml Milch"]],
    [["Kaffee mit Milch", "Es waren drei Tassen"], ["150 ml Kaffee, schwarz", "50 ml Milch"]],
  ]) {
    await sag(...saetze);
    assert.deepEqual(essen(), soll, saetze.join(" | "));
    assert.equal(wasser(), 0);
  }
});

test("ein zweites Training mit eigenem Tag überschreibt das erste nicht", async () => {
  await sag("Hab 60 min Krafttraining gemacht", "War vorgestern 30 min schwimmen");
  assert.deepEqual(sport(), ["strength 60"]);
  assert.deepEqual(sport(VORGESTERN), ["cardio 30"]);
  await sag("45 Minuten Rad gefahren", "Das Radfahren war eine Stunde");
  assert.deepEqual(sport(), ["cardio 60"]);
});

test("eine korrigierte Dauer rechnet den geschätzten Verbrauch neu", async () => {
  await sag("Bin 90 min gewandert");
  const vorher = store.getDay(HEUTE).trainings[0].kcal;
  await ask("das waren nur 45 Minuten");
  assert.ok(Math.abs(store.getDay(HEUTE).trainings[0].kcal - vorher / 2) <= 2);
});

test("aufgezählte Wiederholungen sind einzelne Sätze, ein neues Gewicht ist kein neuer Satz", async () => {
  await sag("3 Sätze Klimmzüge mit 10, 8 und 6 Wiederholungen");
  assert.deepEqual(log(), ["klimmzug: 10x0 8x0 6x0"]);
  await sag("Beinpresse 4 mal 12 mit 120", "die Beinpresse waren 140 kilo");
  assert.deepEqual(log(), ["beinpresse: 12x140 12x140 12x140 12x140"]);
  await sag("Bankdrücken 3x8 mit 80 kg", "Lösch das Bankdrücken");
  assert.deepEqual(log(), []);
});

test("die Mahlzeit von gestern kommt noch einmal, das Essen von heute bleibt", async () => {
  await sag("Gestern zum Mittag 200 g Reis", "150 g Skyr gegessen", "Das Mittagessen von gestern nochmal");
  assert.deepEqual(essen(GESTERN), ["200 g Reis"]);
  assert.deepEqual(essen(), ["150 g Skyr", "200 g Reis"]);
});

test("Lösch das Schwimmen meint das Training, Verschieben löscht nie", async () => {
  await sag("Bin 40 min geschwommen", "Lösch das Schwimmen");
  assert.deepEqual(sport(), []);
  await sag("Bin 40 min geschwommen", "Verschieb das Schwimmen auf Freitag");
  assert.deepEqual(sport(), ["cardio 40"]);
});

test("Schlafstunden sind keine Schlafnote", async () => {
  await sag("Hab schlecht geschlafen, nur 5 Stunden");
  assert.ok(!store.getDay(HEUTE).checkin?.schlaf, JSON.stringify(store.getDay(HEUTE)));
  assert.ok(!JSON.stringify(store.exportAll()).match(/"(schlaf|sleep\w*)":5\b/));
});

test("Silvester, am 30. und in zwei Wochen Montag landen am richtigen Tag", async () => {
  const tag = () => { const d = new Date(store.getKalender().termine[0].von); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  await sag("Trag Silvester um 20 Uhr Party bei Tom ein"); assert.equal(tag(), "2026-12-31");
  await sag("Am 30. um 11 Uhr Friseur"); assert.equal(tag(), "2026-10-30");
  await sag("Am 3. um 11 Uhr Friseur"); assert.equal(tag(), "2026-11-3");
  await sag("In zwei Wochen Montag 10 Uhr Zahnarzt"); assert.equal(tag(), "2026-10-26");
});

test("Alter, Größe und Kalorienziel ändern sich auch ohne KI", async () => {
  await sag("Ändere mein Alter auf 31"); assert.equal(store.getProfile().ageYears, 31);
  await sag("Meine Größe ist 1,70 m"); assert.equal(store.getProfile().heightCm, 170);
  await sag("Setz mein Kalorienziel auf 2300"); assert.ok(store.getProfile().zielKorrektur.kcal);
});

test("ein eingetragenes Rezept trägt eine Uhrzeit und seine Mahlzeit", async () => {
  await sag();
  const g = essensVorschlaege(["snack"])[0];
  rezeptEintragen(g.empfehlungen[0], { art: g.art });
  const m = store.getDay(HEUTE).meals[0];
  assert.match(m.at, /^\d{2}:\d{2}$/);
  assert.equal(m.art, "snack");
});

test("Am Freitag erinnern ist einmal, jeden Freitag ist wöchentlich", async () => {
  assert.match((await sag("Erinner mich am Freitag um 10 an Müll rausbringen")).text, /einmalig/);
  assert.doesNotMatch((await sag("Erinner mich jeden Freitag um 10 an Müll rausbringen")).text, /einmalig/);
});

/* ---------- Jeden Tag dabei ---------- */

const { taeglichEintragen, taeglichListe } = await import("./taeglich.js");

test("Omega-3-Öl jeden Tag: einmal gesagt, danach von selbst im Tag", async () => {
  const r = await sag("Trag jeden Tag um 13 Uhr 10 ml Omega-3-Öl ein");
  assert.match(r.antwort ?? r.text ?? "", /trage ich das selbst ein/);
  assert.equal(taeglichListe().length, 1);
  const auto = store.getDay(HEUTE).meals.filter((m) => m.taeglich);
  assert.deepEqual(auto.map((m) => [m.at, m.art, m.entries[0].name, m.entries[0].kcal]), [["13:00", "snack", "Omega-3-Öl", 90]]);
  // Zweimal laufen lassen trägt nicht zweimal ein, und Gelöschtes bleibt weg.
  assert.equal(taeglichEintragen(), 0);
  store.removeMeal(HEUTE, auto[0].id);
  assert.equal(taeglichEintragen(), 0);
  // Am nächsten Tag steht es von selbst da.
  assert.equal(taeglichEintragen(new Date(2026, 9, 15, 14, 0)), 1);
  assert.equal(store.getDay("2026-10-15").meals[0].entries[0].name, "Omega-3-Öl");
});

test("Abends nicht geöffnet: am nächsten Tag nachgeholt, aber nur wenn der Tag benutzt wurde", async () => {
  await sag("Trag jeden Tag um 21:30 10 ml Omega-3-Öl ein");
  assert.equal(store.getDay(HEUTE).meals.length, 0);
  assert.equal(taeglichEintragen(new Date(2026, 9, 15, 9, 0)), 0);
  store.addMeal(HEUTE, { id: "x", text: "", at: "12:00", source: "hand", entries: [{ name: "Reis", quantity: "200 g", kcal: 260, proteinG: 5, fatG: 1, carbsG: 56 }] });
  assert.equal(taeglichEintragen(new Date(2026, 9, 15, 9, 0)), 1);
  assert.deepEqual(store.getDay(HEUTE).meals.map((m) => m.at), ["12:00", "21:30"]);
});

test("Selbst gesagt und automatisch: steht nur einmal da", async () => {
  await sag("Ich habe 10 ml Omega-3-Öl getrunken", "Trag jeden Tag um 13 Uhr 10 ml Omega-3-Öl ein");
  assert.equal(store.getDay(HEUTE).meals.flatMap((m) => m.entries).filter((e) => e.name === "Omega-3-Öl").length, 1);
  await sag("Trag jeden Tag um 8 Uhr 10 ml Omega-3-Öl ein", "Ich habe 10 ml Omega-3-Öl getrunken");
  assert.equal(store.getDay(HEUTE).meals.flatMap((m) => m.entries).filter((e) => e.name === "Omega-3-Öl").length, 1);
});

test("Trag das jeden Tag ein, wieder abschalten, neu starten", async () => {
  await sag("Ich habe 80 g Haferflocken gegessen", "Trag das jeden Tag ein");
  assert.equal(taeglichListe()[0]?.entries[0].name, "Haferflocken");
  assert.equal(store.getDay(HEUTE).meals.length, 1);
  await ask("Pausier das automatische Eintragen der Haferflocken");
  assert.equal(taeglichListe()[0].aktiv, false);
  await ask("Trag die Haferflocken wieder jeden Tag ein");
  assert.equal(taeglichListe()[0].aktiv, true);
  await ask("Trag die Haferflocken nicht mehr automatisch ein");
  assert.equal(taeglichListe().length, 0);
  assert.equal(store.getDay(HEUTE).meals.length, 1);
});

test("Ein fester Termin ist kein tägliches Essen", async () => {
  await sag("Trag jeden Montag um 19 Uhr Volleyball ein");
  assert.equal(taeglichListe().length, 0);
});

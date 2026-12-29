import test from "node:test";
import assert from "node:assert/strict";
import { eigenerBogenBereinigen, fragebogenLesen } from "./checkin-eigen.js";
import { checkinText, checkinVergleich } from "./checkin.js";

const arten = (t: string) => fragebogenLesen(t).fragen.map((f) => `${f.typ}:${f.text}`);

test("ein nummerierter Bogen mit Titel, Skala, Auswahl und Pflicht", () => {
  const r = fragebogenLesen(`Wochen Check-in
Bitte ehrlich ausfüllen.

1. Wie ist dein Energielevel? (1-10) *
2. Wie war dein Schlaf? (gut / mittel / schlecht)
3. Hast du alle Trainings geschafft? (Ja/Nein)
4. Stresslevel von 0 bis 100 Prozent
5. Worauf bist du stolz?
6. Wie viele Stunden hast du im Schnitt geschlafen?`);
  assert.equal(r.titel, "Wochen Check-in");
  assert.equal(r.einleitung, "Bitte ehrlich ausfüllen.");
  assert.deepEqual(r.fragen.map((f) => f.typ), ["zahl", "auswahl", "jaNein", "zahl", "text", "dauer"]);
  assert.deepEqual([r.fragen[0]!.text, r.fragen[0]!.min, r.fragen[0]!.max, r.fragen[0]!.pflicht], ["Wie ist dein Energielevel?", 1, 10, true]);
  assert.deepEqual(r.fragen[1]!.optionen, ["gut", "mittel", "schlecht"]);
  assert.deepEqual([r.fragen[3]!.text, r.fragen[3]!.min, r.fragen[3]!.max], ["Stresslevel", 0, 100]);
});

test("Möglichkeiten unter der Frage, als Kästchen oder Striche", () => {
  const r = fragebogenLesen(`Wie motiviert bist du?
- sehr
- geht so
- gar nicht
Welche Snacks gab es? (Mehrfachauswahl möglich)
☐ Obst
☐ Süßes
☐ Shake
Was willst du ändern?`);
  assert.deepEqual(r.fragen.map((f) => [f.typ, f.optionen]), [["auswahl", ["sehr", "geht so", "gar nicht"]], ["mehrfach", ["Obst", "Süßes", "Shake"]], ["text", undefined]]);
  assert.equal(r.fragen[1]!.text, "Welche Snacks gab es?");
});

test("eine Liste aus Strichen sind die Fragen selbst", () => {
  assert.deepEqual(arten("- Wie war die Woche?\n- Was lief gut?\n- Gewicht"), ["text:Wie war die Woche?", "text:Was lief gut?", "text:Gewicht"]);
});

test("Stichworte ohne Fragezeichen und alles in einer Zeile", () => {
  assert.deepEqual(arten("Energie 1-10\nStress 1 bis 10\nGewicht in kg\nNotizen"), ["zahl:Energie", "zahl:Stress", "text:Gewicht in kg", "text:Notizen"]);
  assert.deepEqual(arten("1. Wie geht es dir? 2. Was lief gut? 3. Hattest du Schmerzen?"), ["text:Wie geht es dir?", "text:Was lief gut?", "jaNein:Hattest du Schmerzen?"]);
  assert.equal(fragebogenLesen("Wie geht es dir? Was lief gut?").fragen.length, 2);
});

test("die Enden einer Skala und ein Hinweis unter der Frage", () => {
  const r = fragebogenLesen("1. Wie satt warst du? (1 = hungrig, 5 = sehr satt)\nDenk an die ganze Woche.\n2. Was war schwer?");
  assert.deepEqual([r.fragen[0]!.min, r.fragen[0]!.max, r.fragen[0]!.vonWort, r.fragen[0]!.bisWort, r.fragen[0]!.text], [1, 5, "hungrig", "sehr satt", "Wie satt warst du?"]);
  assert.equal(r.fragen[0]!.hinweis, "Denk an die ganze Woche.");
});

test("nichts wird aus Leerem oder Zahlen erfunden", () => {
  assert.deepEqual(fragebogenLesen("  \n---\n").fragen, []);
  assert.deepEqual(fragebogenLesen(null).fragen, []);
  assert.equal(fragebogenLesen("Hast du 2 bis 3 Liter getrunken?\nWas noch?").fragen[0]!.typ, "jaNein", "2 bis 3 Liter ist keine Skala");
});

test("ein Bogen wird vor dem Speichern bereinigt", () => {
  const b = eigenerBogenBereinigen({ id: "eigen-1", titel: "", wochentag: 9, uhrzeit: "25:00", fragen: [{ text: "A", typ: "auswahl", optionen: ["x"], id: "q1" }, { text: "B", typ: "zahl", min: 10, max: 1, id: "q1" }, { text: " " }] })!;
  assert.deepEqual([b.titel, b.wochentag, b.uhrzeit, b.erinnern], ["Mein Check-in", 6, "19:00", true]);
  assert.deepEqual(b.fragen.map((f) => [f.id, f.typ]), [["q1", "text"], ["q1-2", "zahl"]]);
  assert.deepEqual([b.fragen[1]!.min, b.fragen[1]!.max], [1, 10]);
  assert.equal(eigenerBogenBereinigen({ id: "mitte", fragen: [{ text: "A" }] }), null);
  assert.equal(eigenerBogenBereinigen({ id: "eigen-1", fragen: [] }), null);
});

test("Text und Vergleich lesen die Fragen vom Eintrag, auch wenn der Bogen gelöscht ist", () => {
  const fragen = [{ id: "q1", text: "Energie", typ: "zahl" as const, min: 1, max: 10, pflicht: false }];
  const a = { bogen: "eigen-1", titel: "Mein Bogen", tag: "2026-12-20", werte: { q1: 4 }, fragen };
  const b = { ...a, tag: "2026-12-27", werte: { q1: 8 } };
  assert.equal(checkinText(b), "Mein Bogen, 2026-12-27:\n- Energie 8 von 10");
  assert.deepEqual(checkinVergleich(b, a), ["Energie: 4 auf 8, also hoch."]);
});

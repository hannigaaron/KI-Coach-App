import test from "node:test";
import assert from "node:assert/strict";
import { antwortAufFrage, antwortSatz, artAusTitel, nochGeplant, trainingErkannt } from "./training-erkannt.js";

const HEUTE = "2026-11-10"; // ein Dienstag
const profil = { sessions: [{ weekday: 2, startsAt: "18:00", minutes: 75, type: "strength" }, { weekday: 2, startsAt: "20:00", minutes: 120, type: "team_sport" }] };

test("ein Training von der Uhr wird gelobt und fragt nach dem geplanten derselben Art", () => {
  const r = trainingErkannt({ neue: [{ id: "a", tag: HEUTE, uhrzeit: "16:10", minuten: 52, art: "strength" }], heute: HEUTE, profil });
  assert.match(r.text, /^Mega stark, dass du heute schon trainiert hast: 52 Minuten Krafttraining um 16:10\./);
  assert.match(r.text, /Um 18:00 steht noch Krafttraining im Plan\. War das schon diese Einheit, oder kommt sie noch\?/);
  assert.equal(r.naechstes.um, 18 * 60);
});

test("Volleyball am Abend nach Kraft ist kein vorgezogenes Training", () => {
  const r = trainingErkannt({ neue: [{ id: "b", tag: HEUTE, uhrzeit: "18:05", minuten: 70, art: "strength" }], heute: HEUTE, profil });
  assert.equal(r.naechstes, null);
  assert.doesNotMatch(r.text, /vorgezogen/);
});

test("schon gemeldete und alte Trainings melden sich nicht", () => {
  assert.equal(trainingErkannt({ neue: [{ id: "a", tag: HEUTE, uhrzeit: "16:10", minuten: 52, art: "strength" }], heute: HEUTE, profil, gemeldet: ["a"] }), null);
  assert.equal(trainingErkannt({ neue: [{ id: "c", tag: "2026-11-09", uhrzeit: "16:10", minuten: 52, art: "strength" }], heute: HEUTE, profil }), null);
});

test("ein Training im Kalender schlägt das Profil zur selben Zeit", () => {
  const beginn = new Date(`${HEUTE}T00:00:00`).getTime();
  const termine = [{ von: beginn + 18.5 * 3600000, bis: beginn + 19.5 * 3600000, titel: "Training: Push", daevo: true, eid: "e1" }];
  const g = nochGeplant({ heute: HEUTE, abMinute: 17 * 60, profil, termine });
  assert.equal(g[0].eid, "e1");
  assert.equal(g.filter((x) => x.um === 18 * 60).length, 0);
});

test("die Antwort wird gelesen", () => {
  assert.equal(antwortAufFrage("Hab ich vorgezogen"), "vorgezogen");
  assert.equal(antwortAufFrage("nein, ich geh heute abend noch"), "zweimal");
  assert.equal(antwortAufFrage("wie viel Protein brauche ich"), null);
});

test("nach Krafttraining fragt daevo nach Übungen und Gewichten, sonst nicht", () => {
  const kraft = trainingErkannt({ neue: [{ id: "k", tag: HEUTE, uhrzeit: "10:00", minuten: 31, art: "strength" }], heute: HEUTE, profil: {} });
  assert.equal(kraft.uebungenFrage, true);
  assert.match(kraft.text, /Willst du deine Übungen und Gewichte eintragen\?$/);
  const schonDa = trainingErkannt({ neue: [{ id: "k2", tag: HEUTE, uhrzeit: "10:00", minuten: 31, art: "strength" }], heute: HEUTE, profil: {}, uebungenSchonDa: true });
  assert.equal(schonDa.uebungenFrage, false);
  const ball = trainingErkannt({ neue: [{ id: "v", tag: HEUTE, uhrzeit: "20:00", minuten: 90, art: "team_sport", name: "Volleyball" }], heute: HEUTE, profil: {} });
  assert.equal(ball.uebungenFrage, false);
  assert.doesNotMatch(ball.text, /Übungen/);
});

test("eine lange Nachricht ist keine eindeutige Antwort", () => {
  const lang = "Hab Training vorgezogen. Wenn du merkst dass sich Training mit Terminen im Kalender überschneidet dann immer mir Bescheid geben in Zukunft und fragen ob du es ändern sollst";
  assert.equal(antwortAufFrage(lang), null);
});

test("ein Kundentermin mit falschem daevo Flag gilt nicht als geplantes Training", () => {
  const heute = "2026-12-10";
  const von = new Date(`${heute}T14:00:00`).getTime();
  const termine = [{ titel: "Martina Call", von, bis: von + 3600000, daevo: true, eid: "x" }];
  assert.equal(nochGeplant({ heute, abMinute: 0, termine }).length, 0);
});

test("nachts wird kein Training mehr als noch geplant genannt, das längst vorbei ist", () => {
  const r = trainingErkannt({ neue: [{ id: "n", tag: HEUTE, uhrzeit: "14:19", minuten: 21, art: "cardio" }], heute: HEUTE, jetzt: 23 * 60 + 31, profil: { sessions: [{ weekday: 2, startsAt: "20:00", minutes: 120, type: "cardio" }] } });
  assert.equal(r.naechstes, null);
  assert.doesNotMatch(r.text, /im Plan/);
  assert.doesNotMatch(r.text, /heute schon/);
});

test("am Vormittag bleibt es bei heute schon", () => {
  const r = trainingErkannt({ neue: [{ id: "m", tag: HEUTE, uhrzeit: "08:00", minuten: 40, art: "strength" }], heute: HEUTE, jetzt: 9 * 60, profil: {} });
  assert.match(r.text, /heute schon trainiert/);
});

test("Ausdauer um 11 ist kein vorgezogenes Krafttraining um 14 Uhr", () => {
  // Der Fall des Nutzers vom 24. Dezember: 98 Minuten Ausdauer, danach Kraft im Kalender.
  const beginn = new Date(`${HEUTE}T00:00:00`).getTime();
  const termine = [{ von: beginn + 14 * 3600000, bis: beginn + 15.5 * 3600000, titel: "Training: Krafttraining", daevo: true, eid: "e" }];
  const lauf = { id: "l", tag: HEUTE, uhrzeit: "11:00", minuten: 98, art: "cardio" };
  const r = trainingErkannt({ neue: [lauf], heute: HEUTE, jetzt: 13 * 60 + 55, profil: {}, termine });
  assert.match(r.text, /Um 14:00 steht noch Krafttraining an\. Fühlst du dich fit dafür, oder machst du es kürzer\?$/);
  assert.doesNotMatch(r.text, /vorgezogen|zweimal|Training: /);
  assert.deepEqual(r.optionen.map((o) => antwortAufFrage(o.text)), ["zweimal", "kuerzer", "ausfall"]);
  assert.match(antwortSatz("zweimal", r.naechstes, 13 * 60 + 55), /Banane/);
  assert.doesNotMatch(antwortSatz("zweimal", r.naechstes, 13 * 60 + 55), /90 Minuten/);
  // Ein kurzer Lauf oder viel Abstand ist keine Frage wert.
  assert.equal(trainingErkannt({ neue: [{ ...lauf, minuten: 25 }], heute: HEUTE, jetzt: 720, profil: {}, termine }).naechstes, null);
  assert.equal(trainingErkannt({ neue: [{ ...lauf, uhrzeit: "07:00" }], heute: HEUTE, jetzt: 560, profil: {}, termine }).naechstes, null);
});

test("dieselbe Art fragt, ob es diese Einheit war", () => {
  const r = trainingErkannt({ neue: [{ id: "a", tag: HEUTE, uhrzeit: "16:10", minuten: 52, art: "strength" }], heute: HEUTE, profil });
  assert.deepEqual(r.optionen.map((o) => antwortAufFrage(o.text)), ["vorgezogen", "zweimal"]);
  assert.equal(artAusTitel("Volleyball Training"), "team_sport");
  assert.equal(artAusTitel("Training"), null);
});

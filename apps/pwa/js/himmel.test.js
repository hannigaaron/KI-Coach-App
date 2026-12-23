import test from "node:test";
import assert from "node:assert/strict";
import { bandBloecke, bandHtml, himmelHtml, freieBloecke, ringHtml, dauerText } from "./himmel.js";

const NULL = new Date("2026-12-22T00:00:00").getTime();
const um = (h) => NULL + h * 3600000;
const ablauf = (mehr = {}) => ({ wachVon: um(7), wachBis: um(23), termine: [], essensfenster: [], ...mehr });

test("das Band trägt Schlaf vorn und hinten, Termine, Training und Zeit für dich", () => {
  const t = [{ von: um(9), bis: um(17), titel: "Büro" }, { von: um(18), bis: um(19), titel: "Krafttraining" }, { von: um(20), bis: um(21), titel: "Me Time" }];
  const b = bandBloecke(ablauf({ termine: t }), { mitternacht: NULL, istTraining: (x) => x.titel === "Krafttraining", istFuerMich: (x) => x.titel === "Me Time" });
  assert.deepEqual(b.map((x) => [x.art, x.von / 60, x.bis / 60]), [["schlaf", 0, 7], ["schlaf", 23, 24], ["termin", 9, 17], ["training", 18, 19], ["ich", 20, 21]]);
});

test("wer nach Mitternacht schläft, dessen Schlaf beginnt früh und nicht um 24 Uhr", () => {
  const b = bandBloecke(ablauf({ wachVon: um(9), wachBis: um(25.5) }), { mitternacht: NULL });
  assert.deepEqual(b.map((x) => [x.art, x.von, x.bis]), [["schlaf", 90, 540]]);
});

test("Essen und Training kommen aus dem Briefing, ein Training im Kalender steht nicht doppelt", () => {
  const punkte = [{ art: "essen", um: um(12), titel: "Curry" }, { art: "training", um: um(18), titel: "Kraft" }, { art: "aufgabe", um: null, titel: "x" }];
  assert.deepEqual(bandBloecke(ablauf(), { mitternacht: NULL, punkte }).slice(2).map((x) => x.art), ["essen", "training"]);
  const t = [{ von: um(18), bis: um(19), titel: "Kraft" }];
  assert.equal(bandBloecke(ablauf({ termine: t }), { mitternacht: NULL, istTraining: () => true, punkte }).filter((x) => x.art === "training").length, 1);
});

test("Titel werden entschärft, die Legende nennt nur, was da ist", () => {
  const h = bandHtml([{ art: "termin", von: 0, bis: 60, titel: '<img src=x>"' }], { jetzt: 30 });
  assert.ok(!h.includes("<img"));
  assert.ok(h.includes("Termine") && !h.includes("Training"));
  assert.match(himmelHtml("nacht"), /hi-mond/);
  assert.match(himmelHtml("morgen"), /hi-sonne/);
});

test("Freie Zeit ist, was ab 45 Minuten zwischen den Blöcken liegt", () => {
  const f = freieBloecke([{ art: "schlaf", von: 0, bis: 420 }, { art: "arbeit", von: 540, bis: 1020 }, { art: "essen", von: 720, bis: 750 }, { art: "ich", von: 1040, bis: 1440 }]);
  assert.deepEqual(f.map((b) => [b.von, b.bis]), [[420, 540]]);
});

test("Der Ring zeigt in der Mitte, was läuft, sonst was gleich kommt, sonst die Wahl", () => {
  const b = [{ art: "schlaf", von: 0, bis: 420, titel: "Schlaf" }, { art: "arbeit", von: 420, bis: 900, titel: "Büro" }, { art: "essen", von: 720, bis: 750, titel: "Mittag <b>" }, { art: "training", von: 920, bis: 1000, titel: "Volleyball" }];
  assert.match(ringHtml(b, { jetzt: 730 }), /<small>Jetzt<\/small><b>Mittag &lt;b&gt;<\/b>/);
  assert.match(ringHtml(b, { jetzt: 910 }), /<small>Gleich<\/small><b style="font-size:20px">Volleyball<\/b><span>ab 15:20, 1 h 20/);
  assert.match(ringHtml(b, { jetzt: 910, gewaehlt: 1 }), /<b>Büro<\/b><span>8 h</);
  assert.ok(!/NaN|undefined/.test(ringHtml([], { jetzt: 10 })));
  assert.equal(dauerText(65), "1 h 05");
});

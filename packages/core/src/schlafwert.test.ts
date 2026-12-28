import { test } from "node:test";
import assert from "node:assert/strict";
import { schlafwert as rechnen, schlafZiel, phasenUrteil, PHASEN_SPANNE, schlafUrteil, schlafSatz, schlafwertSchnitt, ueblicheZeit, type UeblicheZeit } from "./schlafwert.js";

const B = Date.parse("2026-11-23T23:00:00Z");
const nacht = (min: number, tief: number, rem: number, wach = 18) => ({
  tag: "2026-11-24", beginn: B, ende: B + (min + wach) * 60000,
  tiefMin: tief, remMin: rem, kernMin: min - tief - rem, wachMin: wach, wachPhasen: 9,
});

const M = 60000;
/** Die übliche Zeit so, dass die Nacht `daneben` Minuten später begann. */
const zeit = (daneben = 0, beginn = B): UeblicheZeit => ueblicheZeit(Array.from({ length: 7 }, (_, i) => beginn - daneben * M - (i + 1) * 1440 * M));
const schlafwert = (n: ReturnType<typeof nacht>, ziel: number, daneben = 0) => rechnen(n, ziel, zeit(daneben));

test("eine gute lange Nacht liegt hoch, eine kurze tiefer", () => {
  const gut = schlafwert(nacht(480, 80, 110), 480)!;
  const kurz = schlafwert(nacht(362, 61, 67), 480)!;
  assert.ok(gut.wert >= 95);
  assert.ok(kurz.wert < gut.wert);
  assert.equal(kurz.schlafMin, 362);
  assert.equal(kurz.anteil.tief, 17);
  assert.equal(kurz.effizienz, 95);
});

// Aus dem Betrieb: 6 h 10, davon 45 min Tief, ergab 92 und "Sehr hoch".
test("sechs Stunden mit wenig Tiefschlaf sind nie eine hohe Nacht", () => {
  const w = schlafwert(nacht(370, 45, 83, 2), 420)!;
  assert.deepEqual(w.teile, { dauer: 26, rhythmus: 20, ruhe: 15, tief: 5, rem: 9 });
  assert.equal(schlafUrteil(w.wert), "Mittel");
  const spaet = schlafwert(nacht(370, 45, 83, 2), 420, 80)!;
  assert.ok(spaet.wert <= 60, String(spaet.wert));
  assert.match(schlafSatz(schlafwert(nacht(420, 70, 90, 5), 420, 80)!), /Rhythmus: 1\sh\s20\smin später eingeschlafen als üblich/);
});

test("unter sechs Stunden reicht auch alles andere perfekt nicht für Hoch", () => {
  const w = schlafwert(nacht(355, 90, 100, 0), 420)!;
  assert.ok(w.wert < 80, String(w.wert));
  assert.equal(schlafwert(nacht(240, 90, 100, 0), 420)!.teile.dauer, 0);
});

test("die Minuten zählen, nicht der Anteil an einer kurzen Nacht", () => {
  // Beide 16 Prozent Tief: in der kurzen Nacht fehlen trotzdem Minuten.
  assert.ok(schlafwert(nacht(300, 48, 63), 420)!.teile.tief < schlafwert(nacht(450, 72, 95), 420)!.teile.tief);
});

test("die übliche Zeit ist der Median über Mitternacht, vorher der Plan", () => {
  const um = (h: number, m: number, tag: number) => new Date(2026, 10, tag, h, m).getTime();
  const u = ueblicheZeit([um(23, 30, 1), um(0, 30, 3), um(23, 50, 3), um(0, 10, 5), um(4, 0, 6)]);
  assert.deepEqual(u, { minute: 730, quelle: "naechte" });
  assert.deepEqual(ueblicheZeit([um(23, 30, 1)], "22:30"), { minute: 630, quelle: "plan" });
  // Früher als üblich zählt genauso, der Satz sagt es.
  assert.equal(schlafwert(nacht(480, 80, 110), 480, -90)!.teile.rhythmus, 0);
});

test("ohne genug Schlaf gibt es keinen Wert", () => {
  assert.equal(schlafwert(nacht(40, 5, 5), 480), null);
});

test("das Ziel folgt dem eigenen Plan, nie unter sieben Stunden", () => {
  assert.equal(schlafZiel("23:00", "07:00"), 480);
  assert.equal(schlafZiel("00:30", "06:00"), 420);
  assert.equal(schlafZiel(), 480);
});

test("Phasen gegen ihre Spanne", () => {
  assert.equal(phasenUrteil(17, PHASEN_SPANNE.tief), "in der üblichen Spanne");
  assert.equal(phasenUrteil(9, PHASEN_SPANNE.tief), "unter der üblichen Spanne");
});

test("die Teile ergeben genau den Wert und bleiben unter ihrem Höchstwert", () => {
  for (const [min, tief, rem, wach] of [[480, 80, 110, 18], [362, 61, 67, 40], [300, 30, 40, 120], [455, 50, 95, 25]] as const) {
    const w = schlafwert(nacht(min, tief, rem, wach), 480)!;
    const t = w.teile;
    assert.equal(t.dauer + t.rhythmus + t.ruhe + t.tief + t.rem, w.wert);
    assert.ok(t.dauer <= 45 && t.rhythmus <= 20 && t.ruhe <= 15 && t.tief <= 10 && t.rem <= 10);
  }
});

test("Urteil und Satz nennen, was am meisten kostet", () => {
  assert.equal(schlafUrteil(100), "Sehr hoch");
  assert.equal(schlafUrteil(62), "Mittel");
  const kurz = schlafwert(nacht(362, 61, 90), 480)!;
  assert.match(schlafSatz(kurz), /Dauer: diese Nacht 1\sh\s58\smin unter deinem Ziel/);
  assert.match(schlafSatz(schlafwert(nacht(480, 80, 110), 480)!), /sehr gut geschlafen/);
});

test("der Schnitt der Woche braucht drei Nächte", () => {
  const a = schlafwert(nacht(480, 80, 110), 480);
  const b = schlafwert(nacht(362, 61, 67), 480);
  assert.equal(schlafwertSchnitt([a, b, null]), null);
  const s = schlafwertSchnitt([a, b, a])!;
  assert.equal(s.naechte, 3);
  assert.equal(s.teile.dauer + s.teile.rhythmus + s.teile.ruhe + s.teile.tief + s.teile.rem, s.wert);
  assert.match(schlafSatz(s, { woche: true }), /im Schnitt|diese Woche/);
});

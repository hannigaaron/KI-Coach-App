import assert from "node:assert/strict";
import test from "node:test";
import { abendplan, nachTerminText, schlafDauer, schlafWoche, spaeterAls, stundenText, type Nacht } from "./schlafplan.js";

test("Die Mitteilung kommt 90 Minuten vor der Schlafenszeit", () => {
  const p = abendplan("23:00", "06:30");
  assert.equal(p.start, "21:30");
  assert.equal(p.schritte[0]?.id, "fruehstueck");
  assert.equal(p.schritte[0]?.uhrzeit, "21:45");
  assert.equal(p.schritte.find((x) => x.id === "handy")?.uhrzeit, "22:00");
  assert.equal(p.schritte.at(-1)?.uhrzeit, "23:00");
  assert.equal(p.schlafMinuten, 450);
});

test("Über Mitternacht wird durchgerechnet", () => {
  assert.equal(schlafDauer("00:30", "07:00"), 390);
  assert.equal(abendplan("00:30", "07:00").start, "23:00");
  assert.equal(spaeterAls("23:30", "00:10"), 40);
  assert.equal(spaeterAls("23:30", "23:00"), -30);
});

test("Stunden werden gesagt", () => {
  assert.equal(stundenText(465), "7 h 45");
  assert.equal(stundenText(480), "8 h");
  assert.equal(stundenText(31), "31 min");
});

const nacht = (geplant: number, ist: number | null, spaeter: number | null = null): Nacht => ({
  tag: "2026-11-10", geplantMin: geplant, tatsaechlichMin: ist, quelle: ist === null ? null : "health", spaeterMin: spaeter,
});

test("Ohne gemessene Nacht gibt es keinen Vergleich", () => {
  const w = schlafWoche([nacht(480, null), nacht(480, null)]);
  assert.equal(w.tatsaechlichSchnitt, null);
  assert.equal(w.abweichung, null);
  assert.match(w.tipp, /kein Schlaf gemessen/);
});

test("Ein Plan unter sieben Stunden kommt vor allem anderen", () => {
  assert.match(schlafWoche([nacht(390, 380)]).tipp, /mindestens 7 Stunden/);
});

test("Spätes Zubettgehen bekommt den Tipp mit dem Handy", () => {
  const w = schlafWoche([nacht(480, 420, 40), nacht(480, 430, 30)]);
  assert.equal(w.abweichung, -55);
  assert.match(w.tipp, /später ins Bett/);
});

test("Wer schläft wie geplant, bekommt keinen Vorwurf", () => {
  assert.match(schlafWoche([nacht(480, 470), nacht(480, 490)]).tipp, /so, wie du es dir vorgenommen hast/);
});

import { schlafbedarf } from "./schlafplan.js";

const messNacht = (min: number | null, quelle: "health" | "app" | null = "health") => ({ tag: "2026-11-01", geplantMin: 480, tatsaechlichMin: min, quelle, spaeterMin: null });

test("Schlafbedarf: ohne drei gemessene Nächte nur das Ziel", () => {
  const b = schlafbedarf([messNacht(360), messNacht(360)], 480, "06:30");
  assert.equal(b.schuldMin, 0);
  assert.equal(b.bedarfMin, 480);
  assert.equal(b.schlafenszeit, "22:15");
});

test("Schlafbedarf: ein Viertel des Defizits, höchstens 60 Minuten", () => {
  const b = schlafbedarf([messNacht(420), messNacht(420), messNacht(420), messNacht(420)], 480, "06:30");
  assert.equal(b.schuldMin, 60);
  const wenig = schlafbedarf([messNacht(450), messNacht(450), messNacht(450)], 480, "06:30");
  assert.equal(wenig.schuldMin, 25);
  assert.match(b.satz, /Defizit/);
});

test("Schlafbedarf: Belastung und Zeit im Bett", () => {
  assert.equal(schlafbedarf([], 480, "06:30", 1.4).belastungMin, 30);
  assert.equal(schlafbedarf([], 480, "06:30", 1.15).belastungMin, 15);
  assert.equal(schlafbedarf([], 480, "06:30", 0.9).belastungMin, 0);
  // Schlaf aus der App ist Zeit im Bett und zählt nicht als Defizit.
  assert.equal(schlafbedarf([messNacht(300, "app"), messNacht(300, "app"), messNacht(300, "app")], 480, "06:30").schuldMin, 0);
  assert.equal(schlafbedarf([], 300, "06:30").basisMin, 420);
});

test("Training bis 22 Uhr: die Abendroutine rückt dahinter, statt mitten hinein", () => {
  const p = abendplan("23:00", "07:00", { titel: "Training", ende: 22 * 60, training: true });
  assert.equal(p.start, "22:05");
  assert.equal(p.schlafenszeit, "23:00");
  for (const s of p.schritte) assert.ok(s.uhrzeit >= "22:15" && s.uhrzeit <= "23:00", `${s.titel} ${s.uhrzeit}`);
  assert.match(nachTerminText(p), /„Training“ geht bis 22:00, danach die kurze Routine/);
  // Reicht die Zeit nicht, wird die ehrliche Zeit genannt.
  const spaet = abendplan("22:30", "06:30", { titel: "Training", ende: 22 * 60, training: true });
  assert.equal(spaet.schlafenszeit, "23:00");
  assert.equal(spaet.schlafMinuten, 450);
  assert.match(nachTerminText(spaet), /heute erst um 23:00 ins Bett/);
  // Ein früher Termin ändert nichts.
  const normal = abendplan("23:00", "07:00", { titel: "Call", ende: 19 * 60, training: false });
  assert.deepEqual(normal, abendplan("23:00", "07:00"));
});

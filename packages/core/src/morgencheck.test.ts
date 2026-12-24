import assert from "node:assert/strict";
import test from "node:test";
import { aufZehn, morgenAuswerten, morgenText, morgenUhrzeit, morgenVollstaendig, morgenWert, nachfrageAuswerten } from "./morgencheck.js";

const alle = (v: number) => ({ schlaf: v, einschlafen: v, erholt: v, gesund: v });
const kraft = [{ art: "strength", minuten: 60, uhrzeit: "18:00", titel: "Ganzkörper A" }];

test("Der Wert läuft von 0 bis 100", () => {
  assert.equal(morgenWert(alle(1)), 0);
  assert.equal(morgenWert(alle(5)), 100);
  assert.equal(morgenWert(alle(3)), 50);
});

test("Die Uhrzeit ist eine halbe Stunde nach dem Aufstehen, auch über Mitternacht", () => {
  assert.equal(morgenUhrzeit("06:45"), "07:15");
  assert.equal(morgenUhrzeit("23:50"), "00:20");
});

test("Unvollständig ist nicht auswertbar", () => {
  assert.ok(!morgenVollstaendig({ schlaf: 3, einschlafen: 3, erholt: 3 }));
  assert.ok(!morgenVollstaendig({ ...alle(3), gesund: 6 }));
  assert.ok(morgenVollstaendig(alle(3)));
});

test("Fünf auf zehn behält die Mitte", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(aufZehn), [1, 3, 6, 8, 10]);
});

test("Ein guter Morgen gibt hohe Belastbarkeit und Training wie geplant", () => {
  const r = morgenAuswerten({ antworten: alle(5), training: kraft, schlafenszeit: "23:00" });
  assert.equal(r.belastbarkeit, "hoch");
  assert.ok(r.training[0]!.includes("wie geplant"));
  assert.ok(r.tipps.length >= 1 && r.tipps.length <= 3);
});

test("Krank schlägt jeden guten Schlaf, das Training ist bis mittags ausgesetzt", () => {
  const r = morgenAuswerten({ antworten: { schlaf: 5, einschlafen: 5, erholt: 5, gesund: 1 }, training: kraft });
  assert.equal(r.belastbarkeit, "schonen");
  assert.ok(r.nachfrage);
  assert.ok(r.training[0]!.includes("ausgesetzt") && r.training[0]!.includes("12:30"));
  assert.ok(r.tipps.some((t) => t.includes("Arzt")));
});

test("Fitheit 2 deckelt auf reduziert und fragt mittags nach", () => {
  const r = morgenAuswerten({ antworten: { schlaf: 5, einschlafen: 5, erholt: 5, gesund: 2 }, training: kraft });
  assert.equal(r.belastbarkeit, "reduziert");
  assert.ok(r.nachfrage);
});

test("Kurzer Schlaf laut Uhr deckelt auf reduziert", () => {
  const r = morgenAuswerten({ antworten: alle(5), schlafMinuten: 320, training: kraft });
  assert.equal(r.belastbarkeit, "reduziert");
  assert.ok(r.warum.includes("5 Stunden 20 Minuten"));
});

test("Schlecht eingeschlafen nennt die Koffeingrenze aus der Schlafenszeit", () => {
  const r = morgenAuswerten({ antworten: { schlaf: 2, einschlafen: 1, erholt: 2, gesund: 4 }, schlafenszeit: "23:00", training: [] });
  assert.ok(r.tipps.some((t) => t.includes("14:00")), r.tipps.join(" | "));
  assert.ok(r.tipps.some((t) => t.includes("Tageslicht")));
  assert.ok(r.training[0]!.includes("kein Training"));
});

test("Der Text sagt, dass nichts gemessen wurde, und hat keine Gedankenstriche", () => {
  const t = morgenText(morgenAuswerten({ antworten: alle(3), training: kraft, schlafenszeit: "23:00" }));
  assert.ok(!t.includes("keine Messung"));
  assert.ok(!/[–—]/.test(t));
});

test("Unter 50 heisst nur leicht und nur, wenn man sich fit genug fühlt", () => {
  const r = morgenAuswerten({ antworten: { schlaf: 1, einschlafen: 1, erholt: 1, gesund: 5 }, training: kraft });
  assert.equal(r.belastbarkeit, "niedrig");
  assert.ok(r.training[0]!.includes("nur leicht und nur, wenn du dich fit genug fühlst"));
  assert.ok(!r.training[0]!.includes("gestrichen"));
});

test("Fitheit 3 deckelt nicht mehr", () => {
  const r = morgenAuswerten({ antworten: { schlaf: 5, einschlafen: 5, erholt: 5, gesund: 3 }, training: kraft });
  assert.equal(r.belastbarkeit, "hoch");
  assert.ok(!r.nachfrage);
});

test("Mittags 3 oder besser: Training frei, mit angepasster Last", () => {
  const e = { antworten: { schlaf: 4, einschlafen: 4, erholt: 4, gesund: 2 }, training: kraft };
  const r = nachfrageAuswerten(e, 3);
  assert.equal(r.gestrichen, false);
  assert.equal(r.belastbarkeit, "reduziert");
  assert.ok(r.training[0]!.includes("1 bis 2 Wiederholungen im Tank") && r.training[0]!.includes("Muskelversagen"));
  assert.ok(r.warum.includes("Besser als heute Morgen"));
});

test("Mittags weiter 1 oder 2: Training gestrichen, Fokus auf Erholung", () => {
  for (const jetzt of [1, 2]) {
    const r = nachfrageAuswerten({ antworten: { schlaf: 4, einschlafen: 4, erholt: 4, gesund: 2 }, training: kraft, schlafenszeit: "23:00" }, jetzt);
    assert.equal(r.gestrichen, true);
    assert.equal(r.belastbarkeit, "schonen");
    assert.ok(r.training[0]!.includes("gestrichen"));
    const alle = r.tipps.join(" ");
    for (const wort of ["Ruhe", "Vitamin C", "Zink", "früh ins Bett", "stresst"]) assert.ok(alle.includes(wort), wort);
    assert.ok(alle.includes("22:30"));
    assert.ok(!/[–—]/.test(alle));
  }
});

test("Tageslicht mit Lampe als Ausweichweg, und L-Theanin statt spätem Kaffee", () => {
  const r = morgenAuswerten({ antworten: { schlaf: 2, einschlafen: 4, erholt: 2, gesund: 4 }, schlafenszeit: "23:00", training: [] });
  assert.ok(r.tipps.some((t) => t.includes("Tageslichtlampe") && t.includes("Bildschirm")));
  assert.ok(r.tipps.some((t) => t.includes("14:00") && t.includes("L-Theanin")));
});

test("Der Grund ist ein Nebensatz mit dem Verb am Ende", () => {
  const r = morgenAuswerten({ antworten: { schlaf: 2, einschlafen: 3, erholt: 2, gesund: 2 }, training: [] });
  assert.equal(r.warum, "Weil du dich nicht ganz fit fühlst, du wenig erholt aufgewacht bist und die Nacht schlecht war.");
});

test("Liegt zur geplanten Zeit ein anderer Termin, steht nicht wie geplant da", async () => {
  const { morgenAuswerten } = await import("./morgencheck.js");
  const r = morgenAuswerten({
    antworten: { schlaf: 4, einschlafen: 4, erholt: 3, gesund: 4 },
    training: [{ art: "strength", minuten: 90, uhrzeit: "15:00", konflikt: "YAN Vertretung" }],
  });
  assert.ok(!r.training.some((z) => /wie geplant/.test(z)), r.training.join(" | "));
  assert.ok(r.training.some((z) => /YAN Vertretung/.test(z)));
});

test("Nachfrage: 12:30, bei spätem Aufstehen fünfeinhalb Stunden danach", async () => {
  const { nachfrageUhrzeit, nachfrageBis } = await import("./morgencheck.js");
  assert.equal(nachfrageUhrzeit("07:00"), "12:30");
  assert.equal(nachfrageUhrzeit("14:00"), "19:30");
  assert.equal(nachfrageUhrzeit(null), "12:30");
  assert.equal(nachfrageBis("07:00"), "20:00");
  assert.equal(nachfrageBis("14:00"), "22:30");
});
